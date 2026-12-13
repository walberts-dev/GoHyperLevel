[CmdletBinding()]
param(
    [string]$FormId = 'RGQv44',
    [string]$OutputPath = '',
    [string]$TallyApiVersion = '2026-06-23',
    [string]$FindFormTitle = '',
    [switch]$ValidateExportOnly,
    [switch]$ExportHistoricalSubmissionFieldMetadata,
    [switch]$ValidateRuntimeOnly
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$scriptRoot = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($scriptRoot)) {
    $scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
}
if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $outputName = if ($ExportHistoricalSubmissionFieldMetadata) { 'ntos-tally-submission-field-metadata.json' } else { 'ntos-tally-form-mapping.json' }
    $OutputPath = Join-Path -Path $scriptRoot -ChildPath ('..\..\docs\releases\evidence\2026-12-08-local\{0}' -f $outputName)
}

function Resolve-OutputFilePath {
    param([string]$Path)

    if ([string]::IsNullOrWhiteSpace($Path)) {
        throw 'OutputPath must not be empty.'
    }

    $candidatePath = $Path
    if (-not [IO.Path]::IsPathRooted($candidatePath)) {
        $candidatePath = Join-Path -Path (Get-Location).Path -ChildPath $candidatePath
    }

    try {
        $fullPath = [IO.Path]::GetFullPath($candidatePath)
    } catch {
        throw ('OutputPath is not a valid Windows filesystem path: {0}' -f $Path)
    }

    if ($fullPath -notmatch '^[A-Za-z]:[\\/]') {
        throw ('OutputPath did not resolve to an absolute Windows filesystem path: {0}' -f $Path)
    }

    return $fullPath
}

function Write-SanitizedMappingFile {
    param(
        [object]$Mapping,
        [string]$Path
    )

    $resolvedPath = Resolve-OutputFilePath -Path $Path
    $outputDirectory = Split-Path -Parent $resolvedPath
    New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
    $Mapping | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $resolvedPath -Encoding UTF8
    return $resolvedPath
}

if ($ValidateRuntimeOnly) {
    $resolvedRuntimePath = Resolve-OutputFilePath -Path $OutputPath
    Write-Output ('PASS: Windows PowerShell runtime initialization resolved OutputPath to {0}' -f $resolvedRuntimePath)
    exit 0
}

function Get-PrivateTokenText {
    $secureToken = Read-Host 'Enter the Tally API token' -AsSecureString
    $tokenPointer = [IntPtr]::Zero

    try {
        $tokenPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($tokenPointer)
    } finally {
        if ($tokenPointer -ne [IntPtr]::Zero) {
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($tokenPointer)
        }
        $secureToken.Dispose()
    }
}

function Get-FirstPropertyValue {
    param(
        [object]$Object,
        [string[]]$Names
    )

    foreach ($name in $Names) {
        $property = $Object.PSObject.Properties[$name]
        if ($property -and $null -ne $property.Value -and [string]$property.Value -ne '') {
            return $property.Value
        }
    }

    return $null
}

function Get-NtosCanonicalCandidates {
    param([string]$Label)

    $cleanLabel = ([string]$Label).Normalize([Text.NormalizationForm]::FormKC).Trim().ToLowerInvariant()
    $aliases = [ordered]@{
        name = @('full name')
        email = @('email address', 'email')
        roles = @('areas of interest', 'position(s) /areas of interest', 'position(s) of interest')
        city = @('city / town')
        meeting = @('brackenfell / stellenbosch meetup availability', 'brackenfell / cape town meetup availability')
        workAuthorisation = @('south african work authorisation')
        availability = @('available start date')
        collaboration = @('which collaboration models would you genuinely consider for the right long-term opportunity? select up to 3 options.', 'which collaboration models would you genuinely consider for the right long-term opportunity?')
        salary = @('preferred annual salary (if applicable)')
        builder = @("tell us about something you've built, created or significantly improved that you're most proud of. what was your role and why does it stand out to you?", "tell us about something you've built, created or significantly improved that you're most proud of.")
        problem = @("tell us about a challenging problem you've solved.")
        aiStory = @('how has ai improved the way you work?')
        leadership = @('tell us about a time you helped a team achieve something meaningful.')
        learning = @('tell us about something completely new you had to learn in a short space of time.')
        skills = @('ai & technical experience', 'which of the following have you worked with and feel confident using?')
        tools = @('which collaboration, project management or productivity tools do you regularly use?')
    }

    foreach ($entry in $aliases.GetEnumerator()) {
        if ($entry.Value -contains $cleanLabel) {
            return @($entry.Key)
        }
    }

    return @()
}

function Get-QuestionMetadata {
    param([object[]]$Blocks)

    $inputTypes = @(
        'QUESTION', 'INPUT_TEXT', 'INPUT_EMAIL', 'INPUT_NUMBER', 'INPUT_PHONE_NUMBER', 'INPUT_LINK',
        'INPUT_DATE', 'INPUT_TIME', 'TEXTAREA', 'MULTIPLE_CHOICE', 'CHECKBOXES', 'DROPDOWN',
        'MULTI_SELECT', 'FILE_UPLOAD', 'LINEAR_SCALE', 'SIGNATURE', 'MATRIX', 'HIDDEN_FIELDS',
        'CALCULATED_FIELDS'
    )
    $childTypes = @('DROPDOWN_OPTION', 'MULTIPLE_CHOICE_OPTION', 'CHECKBOX_OPTION', 'MULTI_SELECT_OPTION')
    $questions = @()

    foreach ($block in $Blocks) {
        $blockType = [string](Get-FirstPropertyValue -Object $block -Names @('type'))
        if ($childTypes -contains $blockType) {
            continue
        }

        $payload = Get-FirstPropertyValue -Object $block -Names @('payload')
        if ($null -eq $payload) {
            $payload = [pscustomobject]@{}
        }

        $fieldType = [string](Get-FirstPropertyValue -Object $payload -Names @('type', 'fieldType', 'inputType'))
        if (-not $fieldType) {
            $fieldType = $blockType
        }

        if (($inputTypes -notcontains $blockType) -and ($inputTypes -notcontains $fieldType)) {
            continue
        }

        $label = Get-FirstPropertyValue -Object $payload -Names @('label', 'question', 'title', 'text', 'name')
        $formBlockId = Get-FirstPropertyValue -Object $block -Names @('uuid', 'id')
        $groupUuid = Get-FirstPropertyValue -Object $block -Names @('groupUuid')
        $formQuestionId = Get-FirstPropertyValue -Object $payload -Names @('questionId', 'fieldId', 'id', 'key')
        $explicitWebhookKey = Get-FirstPropertyValue -Object $payload -Names @('webhookQuestionKey', 'webhookKey')
        $requiredValue = Get-FirstPropertyValue -Object $payload -Names @('required', 'isRequired')
        $optionMetadata = @()

        foreach ($optionBlock in @($Blocks | Where-Object {
            $optionType = [string](Get-FirstPropertyValue -Object $_ -Names @('type'))
            $optionGroup = Get-FirstPropertyValue -Object $_ -Names @('groupUuid')
            ($childTypes -contains $optionType) -and ([string]$optionGroup -eq [string]$groupUuid)
        })) {
            $optionPayload = Get-FirstPropertyValue -Object $optionBlock -Names @('payload')
            if ($null -eq $optionPayload) {
                $optionPayload = [pscustomobject]@{}
            }

            $optionId = Get-FirstPropertyValue -Object $optionBlock -Names @('uuid', 'id')
            $optionText = Get-FirstPropertyValue -Object $optionPayload -Names @('text', 'label', 'title', 'value', 'name')
            if ($optionId -or $optionText) {
                $optionMetadata += [ordered]@{
                    id = if ($optionId) { [string]$optionId } else { $null }
                    text = if ($optionText) { [string]$optionText } else { $null }
                }
            }
        }

        $inlineOptions = Get-FirstPropertyValue -Object $payload -Names @('options', 'choices', 'items')
        foreach ($option in @($inlineOptions)) {
            if ($null -eq $option) {
                continue
            }

            $optionId = Get-FirstPropertyValue -Object $option -Names @('uuid', 'id', 'key', 'value')
            $optionText = Get-FirstPropertyValue -Object $option -Names @('text', 'label', 'title', 'name', 'value')
            if ($optionId -or $optionText) {
                $optionMetadata += [ordered]@{
                    id = if ($optionId) { [string]$optionId } else { $null }
                    text = if ($optionText) { [string]$optionText } else { $null }
                }
            }
        }

        $optionMetadata = @($optionMetadata | Group-Object -Property id, text | ForEach-Object { $_.Group[0] })

        $questions += [ordered]@{
            ntosCanonicalCandidates = @(Get-NtosCanonicalCandidates -Label ([string]$label))
            label = if ($label) { [string]$label } else { $null }
            fieldType = $fieldType
            required = if ($null -ne $requiredValue) { [bool]$requiredValue } else { $null }
            options = $optionMetadata
            formBlockId = if ($formBlockId) { [string]$formBlockId } else { $null }
            groupUuid = if ($groupUuid) { [string]$groupUuid } else { $null }
            formQuestionId = if ($formQuestionId) { [string]$formQuestionId } else { $null }
            webhookQuestionKey = if ($explicitWebhookKey) { [string]$explicitWebhookKey } else { $null }
            webhookQuestionKeyStatus = if ($explicitWebhookKey) { 'EXPLICIT_FORM_METADATA_VALUE_UNVERIFIED' } else { 'NOT_RETURNED_BY_FORM_METADATA' }
        }
    }

    return $questions
}

function Get-SubmissionFieldMetadata {
    param([object]$Response)

    $questionMetadata = @{}
    foreach ($question in @($Response.questions)) {
        $questionId = [string](Get-FirstPropertyValue -Object $question -Names @('id'))
        if (-not $questionId) {
            continue
        }

        $questionType = [string](Get-FirstPropertyValue -Object $question -Names @('type'))
        $questionTitle = [string](Get-FirstPropertyValue -Object $question -Names @('title'))
        foreach ($field in @($question.fields)) {
            $fieldId = [string](Get-FirstPropertyValue -Object $field -Names @('uuid', 'id'))
            if (-not $fieldId) {
                continue
            }

            $questionMetadata[$questionId] = [ordered]@{
                questionId = $questionId
                fieldIdentifier = $fieldId
                label = if (Get-FirstPropertyValue -Object $field -Names @('title', 'label')) { [string](Get-FirstPropertyValue -Object $field -Names @('title', 'label')) } else { $questionTitle }
                fieldType = if ($field.type) { [string]$field.type } else { $questionType }
            }
        }
    }

    $respondedQuestionIds = @{}
    foreach ($submission in @($Response.submissions)) {
        foreach ($responseItem in @($submission.responses)) {
            $responseQuestionId = [string](Get-FirstPropertyValue -Object $responseItem -Names @('questionId'))
            if ($responseQuestionId) {
                $respondedQuestionIds[$responseQuestionId] = $true
            }
        }
    }

    $fields = @()
    foreach ($entry in $questionMetadata.GetEnumerator()) {
        $item = [ordered]@{}
        foreach ($property in $entry.Value.GetEnumerator()) {
            $item[$property.Key] = $property.Value
        }
        $item['presentInHistoricalSubmissions'] = [bool]$respondedQuestionIds.ContainsKey($entry.Key)
        $item['webhookQuestionKey'] = $null
        $item['webhookQuestionKeyStatus'] = 'NOT_VERIFIED_FROM_SUBMISSIONS_API'
        $fields += $item
    }

    return $fields | Sort-Object questionId, fieldIdentifier
}

if ($ExportHistoricalSubmissionFieldMetadata) {
    $tokenText = (Get-PrivateTokenText).Trim()
    if ([string]::IsNullOrWhiteSpace($tokenText)) {
        throw 'A non-empty Tally API token is required; no request was sent.'
    }

    $submissionsUri = 'https://api.tally.so/forms/{0}/submissions?filter=completed&limit=50&page=1' -f [Uri]::EscapeDataString($FormId)
    $submissionResponse = $null
    try {
        try {
            $submissionResponse = Invoke-RestMethod -Uri $submissionsUri -Method Get -Headers @{
                Authorization = 'Bearer {0}' -f $tokenText
                Accept = 'application/json'
                'tally-version' = $TallyApiVersion
            } -ErrorAction Stop
        } catch {
            $statusCode = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode.value__ } else { 'unavailable' }
            throw ('Tally submissions metadata request failed (HTTP {0}). No response body was stored.' -f $statusCode)
        }
    } finally {
        $tokenText = $null
    }

    $submissionFields = @(Get-SubmissionFieldMetadata -Response $submissionResponse)
    $submissionCount = @($submissionResponse.submissions).Count
    if ($submissionFields.Count -eq 0) {
        throw 'Tally returned no question field metadata; no mapping file was written.'
    }

    $sanitizedSubmissionMetadata = [ordered]@{
        schemaVersion = 1
        retrievedAt = (Get-Date).ToUniversalTime().ToString('o')
        formId = $FormId
        source = 'Tally API GET /forms/{formId}/submissions?filter=completed'
        historicalSubmissionCount = $submissionCount
        personalDataStored = $false
        answersStored = $false
        attachmentUrlsStored = $false
        webhookQuestionKeysVerified = $false
        fields = $submissionFields
        notes = @(
            'Only question and field identifiers, labels and types were retained.',
            'Historical response identifiers and answer values were not retained.',
            'Tally submission questionId/fieldIdentifier values are not assumed to be webhook fields[].key values.',
            'Verify webhookQuestionKey values only from a signed webhook payload or Tally webhook delivery event.'
        )
    }

    $resolvedSubmissionPath = Write-SanitizedMappingFile -Mapping $sanitizedSubmissionMetadata -Path $OutputPath
    $submissionResponse = $null
    Write-Output ('Tally submissions metadata request: PASS (completed submissions inspected: {0})' -f $submissionCount)
    Write-Output ('Sanitized field metadata export: PASS ({0} fields)' -f $submissionFields.Count)
    Write-Output ('Saved sanitized submission metadata: {0}' -f $resolvedSubmissionPath)
    exit 0
}

if ($ValidateExportOnly) {
    $syntheticMapping = [ordered]@{
        schemaVersion = 1
        retrievedAt = (Get-Date).ToUniversalTime().ToString('o')
        formId = 'SYNTHETIC-NTOS-EXPORT-ONLY'
        source = 'synthetic metadata validation'
        submissionPerformed = $false
        tokenStored = $false
        webhookQuestionKeysVerified = $false
        questions = @([ordered]@{
            ntosCanonicalCandidates = @('email')
            label = 'Synthetic email'
            fieldType = 'INPUT_EMAIL'
            formBlockId = 'synthetic-block-id'
            groupUuid = $null
            formQuestionId = 'synthetic-question-id'
            webhookQuestionKey = $null
            webhookQuestionKeyStatus = 'NOT_RETURNED_BY_FORM_METADATA'
        })
        notes = @('Synthetic export validation only; no Tally request was made.')
    }

    $syntheticPath = Write-SanitizedMappingFile -Mapping $syntheticMapping -Path $OutputPath
    $roundTrip = Get-Content -LiteralPath $syntheticPath -Raw | ConvertFrom-Json
    if ($roundTrip.formId -ne 'SYNTHETIC-NTOS-EXPORT-ONLY') {
        throw 'Synthetic mapping round-trip validation failed.'
    }

    Remove-Item -LiteralPath $syntheticPath -Force
    Write-Output ('PASS: synthetic JSON export and round-trip validation completed at {0}' -f $syntheticPath)
    exit 0
}

if (-not [string]::IsNullOrWhiteSpace($FindFormTitle)) {
    $tokenText = (Get-PrivateTokenText).Trim()
    if ([string]::IsNullOrWhiteSpace($tokenText)) {
        throw 'A non-empty Tally API token is required; no request was sent.'
    }

    try {
        $listUri = 'https://api.tally.so/forms?page=1&limit=100'
        try {
            $listResponse = Invoke-RestMethod -Uri $listUri -Method Get -Headers @{
                Authorization = 'Bearer {0}' -f $tokenText
                Accept = 'application/json'
                'tally-version' = $TallyApiVersion
            } -ErrorAction Stop
        } catch {
            $statusCode = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode.value__ } else { 'unavailable' }
            throw ('Tally forms list request failed (HTTP {0}). No response body was stored.' -f $statusCode)
        }

        $forms = @()
        if ($listResponse.PSObject.Properties['forms']) {
            $forms = @($listResponse.forms)
        } elseif ($listResponse.PSObject.Properties['data'] -and $null -ne $listResponse.data) {
            if ($listResponse.data -is [Array]) {
                $forms = @($listResponse.data)
            } elseif ($listResponse.data.PSObject.Properties['forms']) {
                $forms = @($listResponse.data.forms)
            }
        }

        $targetTitle = $FindFormTitle.Trim()
        $matches = @($forms | Where-Object {
            $candidateTitle = Get-FirstPropertyValue -Object $_ -Names @('name', 'title', 'formName')
            [string]$candidateTitle -eq $targetTitle
        })
        if ($matches.Count -ne 1) {
            $available = @($forms | ForEach-Object {
                [ordered]@{
                    id = Get-FirstPropertyValue -Object $_ -Names @('id', 'formId')
                    title = Get-FirstPropertyValue -Object $_ -Names @('name', 'title', 'formName')
                }
            })
            throw ('Expected exactly one form titled "{0}"; found {1}. Sanitized candidates: {2}' -f $targetTitle, $matches.Count, (($available | ConvertTo-Json -Compress -Depth 5)))
        }

        $matchedFormId = [string](Get-FirstPropertyValue -Object $matches[0] -Names @('id', 'formId'))
        if ([string]::IsNullOrWhiteSpace($matchedFormId)) {
            throw 'The matching form did not return a form ID; no mapping file was written.'
        }

        $formUri = 'https://api.tally.so/forms/{0}' -f [Uri]::EscapeDataString($matchedFormId)
        try {
            $response = Invoke-RestMethod -Uri $formUri -Method Get -Headers @{
                Authorization = 'Bearer {0}' -f $tokenText
                Accept = 'application/json'
                'tally-version' = $TallyApiVersion
            } -ErrorAction Stop
        } catch {
            $statusCode = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode.value__ } else { 'unavailable' }
            throw ('Tally matched-form metadata request failed (HTTP {0}). No response body was stored.' -f $statusCode)
        }
    } finally {
        if ($tokenText) {
            $tokenText = $null
        }
    }

    $blocks = @()
    if ($response.PSObject.Properties['blocks']) {
        $blocks = @($response.blocks)
    } elseif ($response.PSObject.Properties['data'] -and $null -ne $response.data -and $response.data.PSObject.Properties['blocks']) {
        $blocks = @($response.data.blocks)
    }
    if ($blocks.Count -eq 0) {
        throw 'Matched form metadata returned no form blocks; no mapping file was written.'
    }

    $mapping = [ordered]@{
        schemaVersion = 1
        retrievedAt = (Get-Date).ToUniversalTime().ToString('o')
        formId = $matchedFormId
        formTitle = $targetTitle
        source = 'Tally API GET /forms and GET /forms/{formId}'
        submissionPerformed = $false
        tokenStored = $false
        webhookQuestionKeysVerified = $false
        questions = @(Get-QuestionMetadata -Blocks $blocks)
        notes = @(
            'The form ID was matched by exact title using the read-only forms list.',
            'formBlockId and formQuestionId are not treated as webhook question keys.',
            'Selectable option IDs and labels are retained only as sanitized metadata.',
            'Verify webhookQuestionKey values only from a signed webhook payload or Tally delivery event.'
        )
    }

    $resolvedOutputPath = Write-SanitizedMappingFile -Mapping $mapping -Path $OutputPath
    Write-Output 'Tally forms list and matched-form metadata requests: PASS'
    Write-Output ('Matched form ID: {0}' -f $matchedFormId)
    Write-Output ('Sanitized question metadata entries extracted: {0}' -f @($mapping.questions).Count)
    Write-Output ('Saved sanitized Tally mapping metadata: {0}' -f $resolvedOutputPath)
    Write-Output 'Webhook question keys remain unverified and were not inferred from form metadata.'
    exit 0
}

$tokenText = (Get-PrivateTokenText).Trim()
if ([string]::IsNullOrWhiteSpace($tokenText)) {
    throw 'A non-empty Tally API token is required; no request was sent.'
}
$apiUri = 'https://api.tally.so/forms/{0}' -f [Uri]::EscapeDataString($FormId)
$response = $null

try {
    try {
        $response = Invoke-RestMethod -Uri $apiUri -Method Get -Headers @{
            Authorization = 'Bearer {0}' -f $tokenText
            Accept = 'application/json'
            'tally-version' = $TallyApiVersion
        } -ErrorAction Stop
    } catch {
        $statusCode = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode.value__ } else { 'unavailable' }
        throw ('Tally form metadata request failed (HTTP {0}). No response body was stored.' -f $statusCode)
    }
} finally {
    if ($tokenText) {
        $tokenText = $null
    }
}

$blocks = @()
if ($response.PSObject.Properties['blocks']) {
    $blocks = @($response.blocks)
} elseif ($response.PSObject.Properties['data'] -and $null -ne $response.data -and $response.data.PSObject.Properties['blocks']) {
    $blocks = @($response.data.blocks)
}

Write-Output ('Tally API metadata request: PASS (HTTP success; response received).')
if ($blocks.Count -eq 0) {
    throw 'Metadata export: BLOCKED (Tally returned no form blocks; no mapping file was written).'
}

$mapping = [ordered]@{
    schemaVersion = 1
    retrievedAt = (Get-Date).ToUniversalTime().ToString('o')
    formId = $FormId
    source = 'Tally API GET /forms/{formId}'
    submissionPerformed = $false
    tokenStored = $false
    webhookQuestionKeysVerified = $false
    questions = @(Get-QuestionMetadata -Blocks $blocks)
    notes = @(
        'formBlockId and formQuestionId come from form metadata and are not treated as webhook question keys.',
        'webhookQuestionKey remains unverified unless explicitly returned by Tally metadata.',
        'Verify webhookQuestionKey values against a controlled signed webhook payload before populating NTOS questionKeys.'
    )
}

$resolvedOutputPath = Write-SanitizedMappingFile -Mapping $mapping -Path $OutputPath

Write-Host 'Metadata export: PASS' -ForegroundColor Green
Write-Host ('Saved sanitized Tally mapping metadata: {0}' -f $resolvedOutputPath) -ForegroundColor Green
Write-Host ('Question metadata entries extracted: {0}' -f @($mapping.questions).Count) -ForegroundColor Green
Write-Host 'Webhook question keys remain unverified and were not inferred from form block IDs.' -ForegroundColor Yellow
