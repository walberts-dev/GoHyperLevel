[CmdletBinding()]
param(
    [string]$FormId = 'RGQv44',
    [string]$WebhookUrl = 'https://aios.neoworx.ai/webhook/ntos-recruitment-v1',
    [string]$OutputPath = '',
    [string]$TallyApiVersion = '2026-06-23'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$scriptRoot = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($scriptRoot)) {
    $scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
}
if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $OutputPath = Join-Path -Path $scriptRoot -ChildPath '..\..\docs\releases\evidence\2026-12-08-local\ntos-tally-webhook-delivery.json'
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
        if ($property -and $null -ne $property.Value) {
            return $property.Value
        }
    }

    return $null
}

function Get-Collection {
    param([object]$Response)

    if ($Response -is [System.Array]) {
        return @($Response)
    }

    $collection = Get-FirstPropertyValue -Object $Response -Names @('data', 'webhooks', 'events', 'items')
    if ($null -ne $collection) {
        return @($collection)
    }

    return @($Response)
}

function Invoke-TallyJson {
    param(
        [string]$Uri,
        [string]$Token
    )

    try {
        return Invoke-RestMethod -Uri $Uri -Method Get -Headers @{
            Authorization = 'Bearer {0}' -f $Token
            Accept = 'application/json'
            'tally-version' = $TallyApiVersion
        } -ErrorAction Stop
    } catch {
        $statusCode = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode.value__ } else { 'unavailable' }
        throw ('Tally metadata request failed (HTTP {0}). Response content was not stored.' -f $statusCode)
    }
}

function Convert-ToSafeWebhook {
    param([object]$Webhook)

    $eventTypes = Get-FirstPropertyValue -Object $Webhook -Names @('eventTypes', 'events')
    return [ordered]@{
        id = [string](Get-FirstPropertyValue -Object $Webhook -Names @('id', 'webhookId'))
        formId = [string](Get-FirstPropertyValue -Object $Webhook -Names @('formId'))
        url = [string](Get-FirstPropertyValue -Object $Webhook -Names @('url', 'webhookUrl'))
        enabled = [bool](Get-FirstPropertyValue -Object $Webhook -Names @('enabled', 'active'))
        eventTypes = @($eventTypes | ForEach-Object { [string]$_ })
        createdAt = Get-FirstPropertyValue -Object $Webhook -Names @('createdAt', 'created_at')
        updatedAt = Get-FirstPropertyValue -Object $Webhook -Names @('updatedAt', 'updated_at')
    }
}

function Convert-ToSafeEvent {
    param([object]$Event)

    $statusCode = Get-FirstPropertyValue -Object $Event -Names @('statusCode', 'status_code')
    $deliveryStatus = [string](Get-FirstPropertyValue -Object $Event -Names @('deliveryStatus', 'status', 'delivery_status'))
    $numericStatusCode = $null
    if ($null -ne $statusCode -and [string]$statusCode -match '^\d+$') {
        $numericStatusCode = [int]$statusCode
    }
    $isSuccessfulStatus = ($deliveryStatus -match '^(success|succeeded|delivered|completed)$') -or ($null -ne $numericStatusCode -and $numericStatusCode -ge 200 -and $numericStatusCode -lt 300)
    return [ordered]@{
        id = [string](Get-FirstPropertyValue -Object $Event -Names @('id', 'eventId'))
        webhookId = [string](Get-FirstPropertyValue -Object $Event -Names @('webhookId'))
        eventType = [string](Get-FirstPropertyValue -Object $Event -Names @('eventType', 'type'))
        deliveryStatus = $deliveryStatus
        statusCode = $numericStatusCode
        retryCount = Get-FirstPropertyValue -Object $Event -Names @('retry', 'retryCount', 'retry_count')
        createdAt = Get-FirstPropertyValue -Object $Event -Names @('createdAt', 'created_at')
        updatedAt = Get-FirstPropertyValue -Object $Event -Names @('updatedAt', 'updated_at')
        failed = (-not $isSuccessfulStatus)
    }
}

$resolvedOutputPath = Resolve-OutputFilePath -Path $OutputPath
$tokenText = (Get-PrivateTokenText).Trim()
if ([string]::IsNullOrWhiteSpace($tokenText)) {
    throw 'A non-empty Tally API token is required; no request was sent.'
}

try {
    $webhookUri = 'https://api.tally.so/webhooks?formId={0}' -f [Uri]::EscapeDataString($FormId)
    $webhookResponse = Invoke-TallyJson -Uri $webhookUri -Token $tokenText
    $webhooks = @(Get-Collection -Response $webhookResponse)
    $safeWebhooks = @($webhooks | ForEach-Object { Convert-ToSafeWebhook -Webhook $_ })
    $matches = @($safeWebhooks | Where-Object { $_.formId -eq $FormId -and $_.url -eq $WebhookUrl })

    $selected = $matches | Where-Object { $_.enabled } | Sort-Object updatedAt -Descending | Select-Object -First 1
    if ($null -eq $selected) {
        $selected = $matches | Sort-Object updatedAt -Descending | Select-Object -First 1
    }

    $safeEvents = @()
    if ($null -ne $selected -and -not [string]::IsNullOrWhiteSpace($selected.id)) {
        $eventsUri = 'https://api.tally.so/webhooks/{0}/events' -f [Uri]::EscapeDataString($selected.id)
        $eventsResponse = Invoke-TallyJson -Uri $eventsUri -Token $tokenText
        $events = @(Get-Collection -Response $eventsResponse)
        $safeEvents = @($events | ForEach-Object { Convert-ToSafeEvent -Event $_ })
    }

    $failedEvents = @($safeEvents | Where-Object { $_.failed } | Sort-Object createdAt -Descending)
    $evidence = [ordered]@{
        generatedAt = (Get-Date).ToUniversalTime().ToString('o')
        formId = $FormId
        targetWebhookUrl = $WebhookUrl
        matchedWebhookCount = $matches.Count
        selectedWebhook = $selected
        matchedWebhooks = $matches
        failedDeliveryCount = $failedEvents.Count
        failedDeliveries = $failedEvents
        inspectedDeliveryCount = $safeEvents.Count
        security = [ordered]@{
            tokenStored = $false
            signingSecretStored = $false
            payloadStored = $false
            answersStored = $false
            readOnly = $true
        }
    }

    $outputDirectory = Split-Path -Parent $resolvedOutputPath
    New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
    $evidence | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $resolvedOutputPath -Encoding UTF8
    Write-Output ('PASS: sanitized webhook metadata and delivery evidence written to {0}' -f $resolvedOutputPath)
    Write-Output ('Matched webhooks: {0}; failed deliveries: {1}' -f $matches.Count, $failedEvents.Count)
} finally {
    $tokenText = $null
}
