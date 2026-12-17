<#
.SYNOPSIS
  Еднократна настройка на лаптопа за шифрованите копия на рецептите (docs/admin/10-BACKUP-RESTORE.md).
.DESCRIPTION
  * Ползва вече създадения GPG ключ „ACS off-site backup“ от копията на ai-commercestudio.com (~/.acs-backup/gnupg).
  * Създава SSH ключ ~/.ssh/recipes_backup_pull, който сървърът приема само за recipes-backup-pull.
  * Слага recipes-backup-fetch.sh в ~/.acs-backup и задачата „Recipes off-site backup“ (всеки ден в 09:45 и след вход).
  Може да се пуска повторно: съществуващите ключове се запазват.
#>
$ErrorActionPreference = "Stop"
$bash = "C:\Program Files\Git\bin\bash.exe"
$dir = Join-Path $env:USERPROFILE ".acs-backup"
if (-not (Test-Path (Join-Path $dir "offsite.pub.asc"))) { throw "First run install-offsite-backup.ps1 from the aicommercestudio repository: the GPG key is missing." }
foreach ($f in "recipes-backup-fetch.sh", "recipes-backup-open.sh") { Copy-Item (Join-Path $PSScriptRoot $f) (Join-Path $dir $f) -Force }
$key = Join-Path $env:USERPROFILE ".ssh\recipes_backup_pull"
if (-not (Test-Path $key)) {
  & $bash -lc 'ssh-keygen -q -t ed25519 -N "" -C recipes-offsite-pull -f "$HOME/.ssh/recipes_backup_pull"'
  if ($LASTEXITCODE -ne 0) { throw "key set-up failed" }
}
$action = New-ScheduledTaskAction -Execute $bash -Argument '-lc "$HOME/.acs-backup/recipes-backup-fetch.sh"'
$daily = New-ScheduledTaskTrigger -Daily -At 09:45
$logon = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
$logon.Delay = "PT15M"
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 3) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName "Recipes off-site backup" -Action $action -Trigger @($daily, $logon) -Settings $settings `
  -Description "Copies the encrypted recipe-site backups from the server into OneDrive\ACS-backups\recipes." -Force | Out-Null
Write-Host "Done. The server needs: $key.pub"
