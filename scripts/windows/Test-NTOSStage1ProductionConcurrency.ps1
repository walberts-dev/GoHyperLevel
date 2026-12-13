[CmdletBinding()]
param(
    [string]$WebhookUrl = 'https://aios.neoworx.ai/webhook/ntos-express-interest-v1',
    [int]$TimeoutSec = 30
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Net.Http

function Get-SecretText {
    $secureSecret = Read-Host 'Enter the current Tally signing secret' -AsSecureString
    $pointer = [IntPtr]::Zero
    try {
        $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureSecret)
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    } finally {
        if ($pointer -ne [IntPtr]::Zero) {
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        }
        $secureSecret.Dispose()
    }
}

function Get-HmacBase64 {
    param(
        [byte[]]$BodyBytes,
        [string]$SecretText
    )

    $secretBytes = [Text.Encoding]::UTF8.GetBytes($SecretText)
    $hmac = [Security.Cryptography.HMACSHA256]::new($secretBytes)
    try {
        return [Convert]::ToBase64String($hmac.ComputeHash($BodyBytes))
    } finally {
        $hmac.Dispose()
        [Array]::Clear($secretBytes, 0, $secretBytes.Length)
    }
}

$secretText = Get-SecretText
$bodyBytes = $null
$signature = $null
$client = $null
$requests = @()
$tasks = @()

try {
    $suffix = [Guid]::NewGuid().ToString('N').Substring(0, 12)
    $submissionId = 'NTOS-CONCURRENCY-LIVE-' + $suffix
    $email = 'ntos.concurrency.' + $suffix + '@example.invalid'
    $now = (Get-Date).ToUniversalTime().ToString('o')
    $fields = @(
        [ordered]@{ key = 'question_gYKae1'; label = 'Full name'; type = 'INPUT_TEXT'; value = 'NTOS Concurrency Synthetic' }
        [ordered]@{ key = 'question_yjVMNp'; label = 'Email address'; type = 'INPUT_EMAIL'; value = $email }
        [ordered]@{ key = 'question_X1ZLrd'; label = 'WhatsApp / mobile number'; type = 'INPUT_PHONE_NUMBER'; value = $null }
        [ordered]@{ key = 'question_8A7qzY'; label = 'Where are you currently based?'; type = 'INPUT_TEXT'; value = 'Brackenfell (synthetic)' }
        [ordered]@{ key = 'question_01Nd70'; label = 'Which working arrangement can you realistically commit to?'; type = 'MULTIPLE_CHOICE'; value = @('arrange-daily'); options = @([ordered]@{ id = 'arrange-daily'; text = 'Daily in-person collaboration in Brackenfell.' }) }
        [ordered]@{ key = 'question_z2PjN8'; label = 'Which opportunities interest you most?'; type = 'CHECKBOXES'; value = @('opp-founder'); options = @([ordered]@{ id = 'opp-founder'; text = 'Technical Co-Founder / Equity Partner' }) }
        [ordered]@{ key = 'question_58Wb4P'; label = 'What are your strongest areas of expertise?'; type = 'CHECKBOXES'; value = @('skill-ai'); options = @([ordered]@{ id = 'skill-ai'; text = 'AI agents and agentic systems' }) }
        [ordered]@{ key = 'question_dKBENy'; label = 'LinkedIn profile URL'; type = 'INPUT_LINK'; value = 'https://example.invalid/synthetic-linkedin' }
        [ordered]@{ key = 'question_YpNPR6'; label = 'GitHub, portfolio or project URL'; type = 'INPUT_LINK'; value = 'https://example.invalid/synthetic-portfolio' }
        [ordered]@{ key = 'question_DAgBKj'; label = 'Additional supporting material (optional)'; type = 'INPUT_LINK'; value = $null }
        [ordered]@{ key = 'question_lKJBqp'; label = 'Which collaboration model would you consider?'; type = 'CHECKBOXES'; value = @('model-founder'); options = @([ordered]@{ id = 'model-founder'; text = 'Founding partnership / sweat equity' }) }
        [ordered]@{ key = 'question_RvExdp'; label = 'When would you be available to start exploring an opportunity?'; type = 'MULTIPLE_CHOICE'; value = @('available-now'); options = @([ordered]@{ id = 'available-now'; text = 'Immediately' }) }
        [ordered]@{ key = 'question_oKXEDX'; label = 'What excites you about building AI solutions, and what value could you bring to our NeoWorx AI founding team or partner network?'; type = 'TEXTAREA'; value = 'SYNTHETIC CONCURRENCY ACCEPTANCE ONLY.' }
        [ordered]@{ key = 'question_GX86K2'; label = 'Consent to contact'; type = 'CHECKBOXES'; value = @('consent-yes'); options = @([ordered]@{ id = 'consent-yes'; text = 'Synthetic consent fixture only.' }) }
    )
    $payload = [ordered]@{
        eventType = 'FORM_RESPONSE'
        createdAt = $now
        data = [ordered]@{
            formId = 'rDloJL'
            submissionId = $submissionId
            createdAt = $now
            fields = $fields
        }
    }
    $payloadJson = $payload | ConvertTo-Json -Depth 20 -Compress
    $bodyBytes = [Text.Encoding]::UTF8.GetBytes($payloadJson)
    $signature = Get-HmacBase64 -BodyBytes $bodyBytes -SecretText $secretText
    $client = [Net.Http.HttpClient]::new()
    $client.Timeout = [TimeSpan]::FromSeconds($TimeoutSec)

    1..2 | ForEach-Object {
        $request = [Net.Http.HttpRequestMessage]::new([Net.Http.HttpMethod]::Post, $WebhookUrl)
        $request.Content = [Net.Http.StringContent]::new($payloadJson, [Text.Encoding]::UTF8, 'application/json')
        [void]$request.Headers.TryAddWithoutValidation('Tally-Signature', $signature)
        $requests += $request
        $tasks += $client.SendAsync($request)
    }

    [Threading.Tasks.Task]::WaitAll([Threading.Tasks.Task[]]$tasks)
    $statuses = $tasks | ForEach-Object { [int]$_.Result.StatusCode }
    Write-Host ('Synthetic submission: {0}' -f $submissionId)
    Write-Host ('Concurrent HTTP statuses: {0}' -f ($statuses -join ', '))
    if (@($statuses | Where-Object { $_ -ne 200 }).Count -gt 0) {
        throw 'Expected HTTP 200 from both signed requests.'
    }
    Write-Host 'PASS: both signed synthetic requests were accepted. Inspect n8n executions for one persistence and one replay result.' -ForegroundColor Green
} finally {
    foreach ($request in $requests) {
        if ($request) { $request.Dispose() }
    }
    if ($client) { $client.Dispose() }
    if ($bodyBytes) { [Array]::Clear($bodyBytes, 0, $bodyBytes.Length) }
    $signature = $null
    $secretText = $null
}
