#requires -Version 7
# Какво би пътувало към EAS Build, без да се качва нищо. Спира, ако в списъка има файл извън apps/mobile или ключ.
. "$PSScriptRoot/common.ps1"
Set-Location $Root
$ignored = [System.Collections.Generic.HashSet[string]]::new([string[]]@(git ls-files -c -i -X .easignore))
$files = @(git ls-files -c | Where-Object { -not $ignored.Contains($_) }) + @(git ls-files -o -X .easignore)
$bad = @($files | Where-Object { $_ -notlike 'apps/mobile/*' -or $_ -match '\.(jks|keystore|p8|p12|mobileprovision|env)$|(^|/)\.env' })
$bytes = ($files | ForEach-Object { (Get-Item -LiteralPath $_ -Force).Length } | Measure-Object -Sum).Sum
$files | Group-Object { ($_ -split '/')[2] } | Sort-Object Count -Descending | Format-Table Count, Name -AutoSize
"Файлове: $($files.Count), $([math]::Round($bytes / 1MB, 1)) MB преди компресиране"
if ($bad.Count) { $bad | Select-Object -First 20; throw 'В архива има излишни файлове.' }
'Само apps/mobile, без ключове и без снимките на сайта.'
