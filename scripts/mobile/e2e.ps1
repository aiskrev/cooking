<# Тестове в самото приложение (Maestro) на включения емулатор. Снимките отиват в apps/mobile/evidence.
   Без аргумент – всички сценарии за самостоятелния APK; -Flow 02-first-flow – само един.
   -Fixture – сценариите с тестовия сървър (нова, спряна и повредена рецепта, офлайн пакети). Искат варианта:
     ./scripts/mobile/build-android.ps1 -Abi x86_64 -ContentBase http://10.0.2.2:8099
   Профилът и синхронизацията (20-sync-*) искат и истинската администрация: bash tools/c20/f19-mobile.sh #>
param([string]$Flow, [switch]$Fixture)
. "$PSScriptRoot/common.ps1"
if ($Fixture) {
  if (-not (Test-Path "$Root/.mobile-export/manifest.json")) { throw 'Първо: ./scripts/mobile/content.ps1' }
  docker exec $Emu curl -sf -o /dev/null http://localhost:8099/mobile/v1/manifest.json
  if ($LASTEXITCODE) {
    Invoke-Docker exec $Emu mkdir -p /tmp/export
    Invoke-Docker cp "$Root/.mobile-export/." "${Emu}:/tmp/export"
    Invoke-Docker exec -d $Emu sh -c 'node /src/e2e/fixture-server.mjs /tmp/export 8099 > /tmp/fixture.log 2>&1'
    Start-Sleep 5
  }
}
# [string[]]: иначе единственият сценарий се подава буква по буква
[string[]]$what = if ($Flow) { @("e2e/$Flow.yaml") } elseif ($Fixture) { @('--include-tags', 'fixture', 'e2e') } else { @('--exclude-tags', 'fixture,update,measure,account', 'e2e') }
# Самолетният режим наистина спира и Wi-Fi (виж docker/emulator-start.sh)
Invoke-Docker exec $Emu sh -c 'adb shell settings put secure wifi_apm_state 0; adb shell settings put secure apm_enhancement_enabled 0'
# LANG: без него Maestro не чете кирилицата в сценариите
Invoke-Docker exec -e LANG=C.UTF-8 -e LC_ALL=C.UTF-8 -w /src $Emu maestro test --test-output-dir /tmp/maestro @what
docker exec $Emu sh -c 'mkdir -p /src/evidence; find /tmp/maestro -name "*.png" -path "*evidence*" -exec cp {} /src/evidence/ \;'
