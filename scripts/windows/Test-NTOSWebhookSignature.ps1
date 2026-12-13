[CmdletBinding()]
param(
    [string]$WebhookUrl = 'https://aios.neoworx.ai/webhook-test/ntos-recruitment-v1',
    [int]$TimeoutSec = 30
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Get-SecretText {
    $secureSecret = Read-Host 'Enter the Tally signing secret' -AsSecureString
    $secretPointer = [IntPtr]::Zero

    try {
        $secretPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureSecret)
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($secretPointer)
    } finally {
        if ($secretPointer -ne [IntPtr]::Zero) {
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($secretPointer)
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

function Invoke-SyntheticRequest {
    param(
        [string]$Name,
        [byte[]]$BodyBytes,
        [string]$Signature,
        [int]$ExpectedStatus
    )

    Write-Host "Start a full n8n workflow test for '$Name' by clicking Execute workflow (not Execute node or node-only Listen for test event), then press Enter." -ForegroundColor Yellow
    [void](Read-Host)

    $headers = @{}
    if ($null -ne $Signature) {
        $headers['tally-signature'] = $Signature
    }

    $status = $null
    $transportError = $null

    try {
        $response = Invoke-WebRequest -Uri $WebhookUrl -Method Post -Headers $headers -Body $BodyBytes -ContentType 'application/json' -TimeoutSec $TimeoutSec -UseBasicParsing
        $status = [int]$response.StatusCode
    } catch {
        if ($_.Exception.Response) {
            $status = [int]$_.Exception.Response.StatusCode.value__
        } else {
            $transportError = $_.Exception.Message
        }
    }

    $passed = $status -eq $ExpectedStatus
    $observed = if ($null -ne $status) { [string]$status } else { 'transport error' }
    $result = if ($passed) { 'PASS' } else { 'FAIL' }
    Write-Host ('{0}: expected HTTP {1}; observed {2}' -f $result, $ExpectedStatus, $observed) -ForegroundColor $(if ($passed) { 'Green' } else { 'Red' })

    if ($transportError) {
        Write-Host ('Transport error: ' + $transportError) -ForegroundColor Red
    }

    return [pscustomobject]@{
        Test = $Name
        ExpectedStatus = $ExpectedStatus
        ObservedStatus = $status
        Result = $result
    }
}

$secretText = Get-SecretText
$submissionId = 'NTOS-SYNTHETIC-' + [Guid]::NewGuid().ToString('N')
$payload = [ordered]@{
    eventType = 'FORM_RESPONSE'
    createdAt = (Get-Date).ToUniversalTime().ToString('o')
    data = [ordered]@{
        formId = 'RGQv44'
        submissionId = $submissionId
        createdAt = (Get-Date).ToUniversalTime().ToString('o')
        fields = @(
            [ordered]@{ key = 'synthetic-name'; label = 'Full Name'; type = 'INPUT_TEXT'; value = 'Synthetic NTOS Applicant' }
            [ordered]@{ key = 'synthetic-email'; label = 'Email Address'; type = 'INPUT_EMAIL'; value = 'ntos-synthetic@example.invalid' }
            [ordered]@{ key = 'synthetic-role'; label = 'Areas of Interest'; type = 'INPUT_TEXT'; value = 'Synthetic testing only' }
        )
    }
}
$payloadJson = $payload | ConvertTo-Json -Depth 10 -Compress
$bodyBytes = [Text.Encoding]::UTF8.GetBytes($payloadJson)
$validSignature = Get-HmacBase64 -BodyBytes $bodyBytes -SecretText $secretText
$alteredSignature = if ($validSignature.Substring(0, 1) -eq 'A') { 'B' + $validSignature.Substring(1) } else { 'A' + $validSignature.Substring(1) }

try {
    Write-Host "Testing $WebhookUrl with one synthetic .invalid submission." -ForegroundColor Cyan
    Write-Host 'The script never prints the signing secret, generated signatures, response bodies or payload.' -ForegroundColor DarkGray

    $results = @()
    $results += Invoke-SyntheticRequest -Name 'valid signature' -BodyBytes $bodyBytes -Signature $validSignature -ExpectedStatus 200
    $results += Invoke-SyntheticRequest -Name 'missing signature' -BodyBytes $bodyBytes -Signature $null -ExpectedStatus 401
    $results += Invoke-SyntheticRequest -Name 'altered signature' -BodyBytes $bodyBytes -Signature $alteredSignature -ExpectedStatus 401

    Write-Host ''
    $results | Format-Table -AutoSize

    if (@($results | Where-Object Result -ne 'PASS').Count -gt 0) {
        exit 1
    }

    Write-Host 'PASS: all webhook signature cases matched the expected HTTP statuses.' -ForegroundColor Green
    Write-Host 'Expected data safety: liveWritesEnabled=false means zero Baserow writes.' -ForegroundColor Green
} finally {
    if ($secretText) {
        $secretText = $null
    }
    if ($validSignature) {
        $validSignature = $null
    }
    if ($alteredSignature) {
        $alteredSignature = $null
    }
    if ($bodyBytes) {
        [Array]::Clear($bodyBytes, 0, $bodyBytes.Length)
    }
}
