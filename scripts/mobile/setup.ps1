<# Подготовка на инструментите в Docker (само първия път, около 14 GB). Без инсталиране на Node, Java или Android Studio в Windows.
   -AcceptAndroidLicense означава, че ти приемаш лиценза на Android SDK: https://developer.android.com/studio/terms #>
param([switch]$AcceptAndroidLicense, [switch]$WithEmulator)
. "$PSScriptRoot/common.ps1"
docker version --format '{{.Server.Version}}' *> $null; if ($LASTEXITCODE) { throw 'Docker Desktop не работи. Стартирай го и пусни скрипта отново.' }
if (-not (Test-Image $Tools)) {
  if (-not $AcceptAndroidLicense) { throw 'Прочети лиценза на Android SDK и пусни отново с -AcceptAndroidLicense.' }
  Get-Content "$App/docker/android.Dockerfile" -Raw | docker build -t $Tools --build-arg ACCEPT_ANDROID_LICENSE=yes -; if ($LASTEXITCODE) { throw 'Образът с инструментите не се сглоби.' }
}
if ($WithEmulator -and -not (Test-Image $E2E)) {
  Get-Content "$App/docker/emulator.Dockerfile" -Raw | docker build -t cooking-mobile-emulator:latest --build-arg BASE=$Tools -; if ($LASTEXITCODE) { throw 'Емулаторът не се сглоби.' }
  Get-Content "$App/docker/maestro.Dockerfile" -Raw | docker build -t $E2E -; if ($LASTEXITCODE) { throw 'Maestro не се сглоби.' }
}
"Готово: $Tools$(if (Test-Image $E2E) { ", $E2E" })"
