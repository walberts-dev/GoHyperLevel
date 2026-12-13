[CmdletBinding()]
param(
    [switch]$SimulateToshibaUnavailable
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$SourcePath = 'C:\SECURE_VAULT\Walberts_Master_Vault.kdbx'
$MegaDestinationRoot = 'C:\MEGA-DRIVE\BUSINESS\WALBERTS VENTURES HQ\03_SHARED_SYSTEMS\SECURITY\VAULT'
$ToshibaVolumeUniqueId = '\\?\Volume{8f5091fd-0000-0000-0000-100000000000}\'
$ToshibaVolumeLabel = 'TOSHIBA EXT'
$ToshibaRelativeDestination = 'SECURE_RECOVERY\VAULT'
$LogDirectory = Join-Path $env:LOCALAPPDATA 'Walberts\KeePassXC'
$LogPath = Join-Path $LogDirectory 'Walberts_Master_Vault.backup-status.log'
$CanonicalName = Split-Path -Leaf $SourcePath
$RetentionCount = 10
$MutexName = 'Global\Walberts-KeePassXC-Vault-Backup'

function Write-BackupStatus {
    param(
        [string]$Destination,
        [string]$Status,
        [string]$Message,
        [string]$SourceHash = ''
    )

    try {
        $timestamp = (Get-Date).ToUniversalTime().ToString('o')
        $line = '{0}`t{1}`t{2}`t{3}`t{4}' -f $timestamp, $Destination, $Status, $SourceHash, $Message
        Add-Content -LiteralPath $LogPath -Value $line -Encoding UTF8
    } catch {
        # A logging failure must not expose vault contents or prevent the other destination from running.
    }
}

function Get-ToshibaDestination {
    if ($SimulateToshibaUnavailable) {
        return $null
    }

    for ($driveCode = [int][char]'A'; $driveCode -le [int][char]'Z'; $driveCode++) {
        $driveLetter = [char]$driveCode
        $mountPoint = '{0}:\' -f $driveLetter
        $volumeLines = @(& mountvol $mountPoint /L 2>$null)
        $mountedVolume = if ($volumeLines.Count -gt 0) { [string]$volumeLines[0].Trim() } else { '' }
        if ($mountedVolume -ne $ToshibaVolumeUniqueId) {
            continue
        }

        try {
            $driveInfo = New-Object System.IO.DriveInfo($mountPoint)
            if ($driveInfo.IsReady -and $driveInfo.VolumeLabel -eq $ToshibaVolumeLabel) {
                return ('{0}{1}' -f $mountPoint, $ToshibaRelativeDestination)
            }
        } catch {
            return $null
        }
    }

    return $null
}

function Remove-TemporaryFile {
    param([string]$Path)

    if ($Path -and (Test-Path -LiteralPath $Path -PathType Leaf)) {
        Remove-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
    }
}

function Trim-VerifiedVersions {
    param([string]$VersionsPath)

    $versions = @(Get-ChildItem -LiteralPath $VersionsPath -Filter 'Walberts_Master_Vault.*.kdbx' -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTimeUtc -Descending)
    if ($versions.Count -le $RetentionCount) {
        return
    }

    foreach ($oldVersion in $versions | Select-Object -Skip $RetentionCount) {
        Remove-Item -LiteralPath $oldVersion.FullName -Force
    }
}

function Backup-ToDestination {
    param(
        [string]$DestinationName,
        [string]$DestinationRoot,
        [string]$SourceHash
    )

    $temporaryPath = $null
    $previousVersionPath = $null

    try {
        if (-not (Test-Path -LiteralPath $DestinationRoot -PathType Container)) {
            New-Item -ItemType Directory -Path $DestinationRoot -Force | Out-Null
        }

        $versionsPath = Join-Path $DestinationRoot 'versions'
        if (-not (Test-Path -LiteralPath $versionsPath -PathType Container)) {
            New-Item -ItemType Directory -Path $versionsPath -Force | Out-Null
        }

        $canonicalPath = Join-Path $DestinationRoot $CanonicalName
        $existingHash = $null
        if (Test-Path -LiteralPath $canonicalPath -PathType Leaf) {
            $existingHash = (Get-FileHash -LiteralPath $canonicalPath -Algorithm SHA256).Hash.ToUpperInvariant()
        }

        if ($existingHash -eq $SourceHash) {
            Trim-VerifiedVersions -VersionsPath $versionsPath
            Write-BackupStatus -Destination $DestinationName -Status 'SKIP_UNCHANGED' -Message 'Verified destination already matches source.' -SourceHash $SourceHash
            return
        }

        $temporaryPath = Join-Path $DestinationRoot ('.{0}.{1}.tmp' -f $CanonicalName, ([Guid]::NewGuid().ToString('N')))
        Copy-Item -LiteralPath $SourcePath -Destination $temporaryPath -Force
        $temporaryHash = (Get-FileHash -LiteralPath $temporaryPath -Algorithm SHA256).Hash.ToUpperInvariant()
        if ($temporaryHash -ne $SourceHash) {
            throw 'Temporary copy failed SHA256 verification.'
        }

        if ($existingHash) {
            $versionName = '{0}.{1}.kdbx' -f [IO.Path]::GetFileNameWithoutExtension($CanonicalName), (Get-Date).ToUniversalTime().ToString('yyyyMMdd-HHmmssfff')
            $previousVersionPath = Join-Path $versionsPath $versionName
            Move-Item -LiteralPath $canonicalPath -Destination $previousVersionPath
            $previousVersionHash = (Get-FileHash -LiteralPath $previousVersionPath -Algorithm SHA256).Hash.ToUpperInvariant()
            if ($previousVersionHash -ne $existingHash) {
                Move-Item -LiteralPath $previousVersionPath -Destination $canonicalPath -Force
                $previousVersionPath = $null
                throw 'Previous backup failed SHA256 verification and was restored.'
            }
        }

        Move-Item -LiteralPath $temporaryPath -Destination $canonicalPath -Force
        $temporaryPath = $null
        $finalHash = (Get-FileHash -LiteralPath $canonicalPath -Algorithm SHA256).Hash.ToUpperInvariant()
        if ($finalHash -ne $SourceHash) {
            Remove-Item -LiteralPath $canonicalPath -Force -ErrorAction SilentlyContinue
            if ($previousVersionPath -and (Test-Path -LiteralPath $previousVersionPath -PathType Leaf)) {
                Move-Item -LiteralPath $previousVersionPath -Destination $canonicalPath -Force
            }
            throw 'Final backup failed SHA256 verification; previous backup was restored.'
        }

        Trim-VerifiedVersions -VersionsPath $versionsPath
        Write-BackupStatus -Destination $DestinationName -Status 'PASS_COPIED' -Message 'Verified copy installed; previous verified version retained.' -SourceHash $SourceHash
    } catch {
        Remove-TemporaryFile -Path $temporaryPath
        Write-BackupStatus -Destination $DestinationName -Status 'SKIP_RETRY' -Message ('Destination unavailable or copy failed: ' + $_.Exception.Message) -SourceHash $SourceHash
    }
}

$mutex = New-Object System.Threading.Mutex($false, $MutexName)
$mutexAcquired = $false

try {
    New-Item -ItemType Directory -Path $LogDirectory -Force | Out-Null

    try {
        $mutexAcquired = $mutex.WaitOne(0)
    } catch [System.Threading.AbandonedMutexException] {
        $mutexAcquired = $true
    }

    if (-not $mutexAcquired) {
        Write-BackupStatus -Destination 'ALL' -Status 'SKIP_OVERLAP' -Message 'Another backup invocation is already running.'
        exit 0
    }

    if (-not (Test-Path -LiteralPath $SourcePath -PathType Leaf)) {
        Write-BackupStatus -Destination 'ALL' -Status 'FAIL_SOURCE' -Message 'Authoritative source vault is unavailable.'
        exit 1
    }

    $sourceHash = (Get-FileHash -LiteralPath $SourcePath -Algorithm SHA256).Hash.ToUpperInvariant()
    Backup-ToDestination -DestinationName 'MEGA' -DestinationRoot $MegaDestinationRoot -SourceHash $sourceHash

    $toshibaDestination = Get-ToshibaDestination
    if ($toshibaDestination) {
        Backup-ToDestination -DestinationName 'TOSHIBA' -DestinationRoot $toshibaDestination -SourceHash $sourceHash
    } else {
        Write-BackupStatus -Destination 'TOSHIBA' -Status 'SKIP_RETRY' -Message 'Expected Toshiba volume is unavailable; the next scheduled run will retry.' -SourceHash $sourceHash
    }
} catch {
    Write-BackupStatus -Destination 'ALL' -Status 'FAIL_RUN' -Message ('Backup run failed before destination completion: ' + $_.Exception.Message)
    exit 1
} finally {
    if ($mutexAcquired) {
        $mutex.ReleaseMutex()
    }
    $mutex.Dispose()
}
