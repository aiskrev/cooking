<# Подписва приложението за Android с ключа на собственика. Пуска се само от него: паролата се въвежда в този прозорец,
   не се записва, не се показва и не минава през командния ред.
   Първия път (прави и ключа):   ./scripts/mobile/sign-release.ps1 -NewKey
   Всеки следващ път:            ./scripts/mobile/sign-release.ps1
   Ключът и паролата трябват за всяка следваща версия. Без тях новата версия не може да се инсталира върху старата.
   Пазете второ копие на папката с ключа на друго място, а паролата – в мениджър на пароли. #>
param([string]$File, [string]$KeyFolder = (Join-Path $HOME 'moderna-kuhnya-key'), [switch]$NewKey)
. "$PSScriptRoot/common.ps1"
if (-not (Test-Image $Tools)) { throw 'Първо: ./scripts/mobile/setup.ps1' }
if (-not $File) { $File = (Get-ChildItem "$App/artifacts/moderna-kuhnya-*-production-release-unsigned.apk" | Sort-Object LastWriteTime | Select-Object -Last 1).FullName }
if (-not $File -or -not (Test-Path $File)) { throw 'Няма неподписан файл. Първо: ./scripts/mobile/build-android.ps1 -Variant production -Unsigned' }
$File = (Resolve-Path $File).Path; if ($File -notlike '*-unsigned.apk') { throw 'Подписват се само файлове *-unsigned.apk.' }
$KeyFolder = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($KeyFolder)
if ($KeyFolder.Replace('\', '/').StartsWith($Root, [StringComparison]::OrdinalIgnoreCase)) { throw 'Ключът не бива да е в папката на проекта.' }
$key = Join-Path $KeyFolder 'moderna-kuhnya-app-key.p12'
if ($NewKey) {
  if (Test-Path $key) { throw "Вече има ключ: $key. Той никога не се заменя. Пуснете командата без -NewKey." }
  New-Item -ItemType Directory -Force $KeyFolder | Out-Null
  Write-Host 'Измислете парола за ключа (поне 6 знака). Докато пишете, на екрана не се появява нищо.' -ForegroundColor Yellow
  docker run --rm -it --network none -v "${KeyFolder}:/key" --entrypoint keytool $Tools -genkeypair -storetype PKCS12 -keystore /key/moderna-kuhnya-app-key.p12 -alias moderna -keyalg RSA -keysize 4096 -validity 10950 -dname 'CN=Moderna kuhnya'
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $key)) { throw 'Ключът не е създаден.' }
}
if (-not (Test-Path $key)) { throw "Няма ключ в $key. Първия път добавете -NewKey." }
$dir = Split-Path $File; $in = Split-Path $File -Leaf; $out = $in -replace '-unsigned\.apk$', '-signed.apk'
Write-Host 'Въведете паролата на ключа, за да се подпише файлът.' -ForegroundColor Yellow
docker run --rm -it --network none -v "${KeyFolder}:/key:ro" -v "${dir}:/a" --entrypoint bash $Tools -c 'S=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)/apksigner; "$S" sign --v4-signing-enabled false --ks /key/moderna-kuhnya-app-key.p12 --ks-key-alias moderna --out "/a/$1" "/a/$0" && "$S" verify --print-certs "/a/$1" | grep -E "certificate (DN|SHA-256)"' $in $out
if ($LASTEXITCODE -ne 0) { throw 'Файлът не е подписан.' }
$f = Get-Item (Join-Path $dir $out)
Write-Host "`nГотово: $($f.FullName)`nРазмер: $($f.Length)`nSHA-256: $((Get-FileHash $f -Algorithm SHA256).Hash.ToLower())" -ForegroundColor Green
