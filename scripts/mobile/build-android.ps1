<# Прави APK или AAB в Docker. Примери:
   ./scripts/mobile/build-android.ps1                                  самостоятелен тестов APK (работи без компютър)
   ./scripts/mobile/build-android.ps1 -Variant development -Mode debug  debug APK (иска Metro)
   ./scripts/mobile/build-android.ps1 -Variant production -Kind aab     издание за Google Play; иска качващ ключ извън проекта
   ./scripts/mobile/build-android.ps1 -Variant production -Unsigned    APK за сваляне от сайта; подписва го собственикът със sign-release.ps1 #>
param([ValidateSet('development', 'preview', 'production')][string]$Variant = 'preview', [ValidateSet('apk', 'aab')][string]$Kind = 'apk', [ValidateSet('debug', 'release')][string]$Mode = 'release',
  [string]$Abi = 'arm64-v8a,armeabi-v7a,x86_64', [string]$KeystorePath, [string]$KeystoreEnvFile, [string]$ContentBase, [switch]$Unsigned)
. "$PSScriptRoot/common.ps1"
if (-not (Test-Image $Tools)) { throw 'Първо: ./scripts/mobile/setup.ps1' }
New-Item -ItemType Directory -Force "$App/artifacts" | Out-Null
$a = @('run', '--rm', '--init', '--cpus', '6', '--memory', '12g', '-e', 'WORKERS=4', '-e', "ABI=$Abi", '-v', "${App}:/src:ro", '-v', "$App/artifacts:/out", '-v', 'cooking-mobile-work:/work', '-v', 'cooking-mobile-gradle:/gradle', '-v', 'cooking-mobile-npm:/root/.npm')
if ($ContentBase) { if ($Variant -eq 'production') { throw 'Изданието за магазина ползва само живия сайт.' }; $a += '-e', "CONTENT_BASE=$ContentBase", '-e', 'ALLOW_TEST_CONTENT=1' }
if ($Unsigned) {
  if ($Variant -ne 'production' -or $Kind -ne 'apk' -or $Mode -ne 'release') { throw '-Unsigned е само за production APK.' }
  $a += '-e', 'UNSIGNED=1'
} elseif ($Variant -eq 'production') {
  if (-not $KeystorePath -or -not $KeystoreEnvFile) { throw 'Нужни са -KeystorePath и -KeystoreEnvFile (файлове извън проекта; виж docs/mobile/START_WINDOWS_BG.md).' }
  $k = (Resolve-Path $KeystorePath).Path; if ($k.Replace('\', '/').StartsWith($Root)) { throw 'Ключът не бива да е в папката на проекта.' }
  $a += '-v', "${k}:/keys/upload.jks:ro", '-e', 'UPLOAD_KEYSTORE=/keys/upload.jks', '--env-file', (Resolve-Path $KeystoreEnvFile).Path
}
Invoke-Docker @a $Tools bash /src/docker/build-android.sh $Variant $Kind $Mode
