[CmdletBinding()]
param(
    [string]$BackupScriptPath
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$taskName = 'Walberts-KeePassXC-Vault-Backup'
$BackupScriptPath = if ([string]::IsNullOrWhiteSpace($BackupScriptPath)) { Join-Path -Path $PSScriptRoot -ChildPath 'Backup-KeePassXCVault.ps1' } else { $BackupScriptPath }
$BackupScriptPath = [IO.Path]::GetFullPath($BackupScriptPath)
$currentIdentity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$xmlEscape = [System.Security.SecurityElement]
$xmlUser = $xmlEscape::Escape($currentIdentity)
$xmlScript = $xmlEscape::Escape($BackupScriptPath)
$xmlDirectory = $xmlEscape::Escape((Split-Path -Parent $BackupScriptPath))
$startBoundary = (Get-Date).ToString('s')

$taskXml = @"
<?xml version="1.0" encoding="UTF-16"?>
<Task xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task" version="1.4">
  <RegistrationInfo>
    <Description>SHA256-verified, non-destructive KeePassXC vault backups to the authorized MEGA and Toshiba destinations.</Description>
  </RegistrationInfo>
  <Triggers>
    <CalendarTrigger>
      <StartBoundary>$startBoundary</StartBoundary>
      <Enabled>true</Enabled>
      <ScheduleByDay><DaysInterval>1</DaysInterval></ScheduleByDay>
      <Repetition><Interval>PT5M</Interval><StopAtDurationEnd>false</StopAtDurationEnd></Repetition>
    </CalendarTrigger>
    <LogonTrigger>
      <Enabled>true</Enabled>
      <UserId>$xmlUser</UserId>
    </LogonTrigger>
  </Triggers>
  <Principals>
    <Principal id="Author">
      <UserId>$xmlUser</UserId>
      <LogonType>InteractiveToken</LogonType>
      <RunLevel>LeastPrivilege</RunLevel>
    </Principal>
  </Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <StartWhenAvailable>true</StartWhenAvailable>
    <ExecutionTimeLimit>PT15M</ExecutionTimeLimit>
    <AllowHardTerminate>true</AllowHardTerminate>
  </Settings>
  <Actions Context="Author">
    <Exec>
      <Command>powershell.exe</Command>
      <Arguments>-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File &quot;$xmlScript&quot;</Arguments>
      <WorkingDirectory>$xmlDirectory</WorkingDirectory>
    </Exec>
  </Actions>
</Task>
"@

Register-ScheduledTask -TaskName $taskName -Xml $taskXml -Force | Out-Null

Get-ScheduledTask -TaskName $taskName | Select-Object TaskName, State, TaskPath
