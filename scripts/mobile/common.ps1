# Общи настройки за скриптовете на мобилното приложение (PowerShell 7).
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new()
$Root = (Resolve-Path "$PSScriptRoot/../..").Path -replace '\\', '/'
$App = "$Root/apps/mobile"
$Tools = if ($env:COOKING_ANDROID_IMAGE) { $env:COOKING_ANDROID_IMAGE } else { 'cooking-mobile-android:latest' }
$E2E = 'cooking-mobile-e2e:latest'
$Emu = 'cooking-mobile-emu'
$PackageId = 'com.aicommercestudio.recipes'
function Invoke-Docker { docker @args; if ($LASTEXITCODE) { throw "docker $($args[0]) завърши с код $LASTEXITCODE" } }
function Test-Image([string]$Name) { docker image inspect $Name *> $null; $LASTEXITCODE -eq 0 }
