# KeePassXC vault backup

## Installed design

- Authoritative source: `C:\SECURE_VAULT\Walberts_Master_Vault.kdbx`
- Script: `scripts/windows/Backup-KeePassXCVault.ps1`
- Task registration script: `scripts/windows/Register-KeePassXCVaultBackupTask.ps1`
- Scheduled tasks: `Walberts-KeePassXC-Vault-Backup` (five-minute retry) and `Walberts-KeePassXC-Vault-Backup-Logon` (login retry)
- MEGA destination: `C:\MEGA-DRIVE\BUSINESS\WALBERTS VENTURES HQ\03_SHARED_SYSTEMS\SECURITY\VAULT`
- Toshiba destination: `SECURE_RECOVERY\VAULT` on the volume labelled `TOSHIBA EXT` and identified by volume ID `\\?\Volume{8f5091fd-0000-0000-0000-100000000000}\`.
- Status log: `%LOCALAPPDATA%\Walberts\KeePassXC\Walberts_Master_Vault.backup-status.log`

The task runs at interactive logon and every five minutes. A named global mutex prevents overlapping runs. Each destination has a canonical `Walberts_Master_Vault.kdbx` and a `versions` directory retaining ten previous verified copies. The script computes SHA256, skips unchanged destinations, verifies the temporary copy and final installed copy, and only then retires the previous canonical backup. It never deletes or overwrites the source and never propagates source deletion.

Unavailable destinations are logged and skipped. The next logon or five-minute invocation retries them automatically. The Toshiba path is derived from the stable volume identity, not from `D:` alone.

The script never decrypts, opens, parses or inspects KeePassXC contents.

## Recovery

1. Confirm the source exists and is the authoritative file: `C:\SECURE_VAULT\Walberts_Master_Vault.kdbx`.
2. Inspect the status log for `PASS_COPIED`, `SKIP_UNCHANGED`, `SKIP_RETRY` and `SKIP_OVERLAP` entries. The log contains no vault contents or credentials.
3. For a recovery copy, choose the newest verified file under either destination's `versions` directory, or the canonical file when its SHA256 matches the recorded source hash from the relevant run.
4. Copy the selected file to a new recovery filename. Do not replace the authoritative source automatically.
5. Open the recovery copy manually in KeePassXC only after confirming the path and hash. Keep the source vault untouched.

To reinstall or repair the task from an elevated PowerShell session:

```powershell
& 'C:\Users\Walberts\Documents\ChatGPT\AIOS - AI Automation OS\GoHyperLevel\scripts\windows\Register-KeePassXCVaultBackupTask.ps1'
```

Task registration requires an elevated Administrator PowerShell window because Windows denies standard-user task registration. The task itself runs later as the current interactive user with least privilege; the backup script does not require Administrator rights.

To run one controlled backup manually:

```powershell
& 'C:\Users\Walberts\Documents\ChatGPT\AIOS - AI Automation OS\GoHyperLevel\scripts\windows\Backup-KeePassXCVault.ps1'
```

To test disconnected-Toshiba handling without touching the vault or destinations:

```powershell
& 'C:\Users\Walberts\Documents\ChatGPT\AIOS - AI Automation OS\GoHyperLevel\scripts\windows\Backup-KeePassXCVault.ps1' -SimulateToshibaUnavailable
```

The historical `NeoWorx_Admin` vault, VPS, unrelated files and other destinations are outside the script scope.

## Current verification

- Source, MEGA canonical backup and Toshiba canonical backup currently match at SHA256 `FFCC3BAD35E7FCFCC4AEFFE7321DC74BA2D31D59542C2D87226CD5076E02800D`.
- Repeated runs returned exit code `0` and logged `SKIP_UNCHANGED` for both available destinations.
- The simulated disconnected-Toshiba run returned exit code `0`, left MEGA unchanged and logged `SKIP_RETRY` for Toshiba.
- The script and installer parse successfully; no vault content was opened or inspected.
- Task registration is pending one elevated Administrator PowerShell action because the current Windows token is standard-user and Windows returned `Access denied` for Task Scheduler registration. The exact command above is the only remaining installation action.
