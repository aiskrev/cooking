#requires -Version 7
<# Metro за варианта за разработка на включения емулатор. Ползва кода от последното сглобяване: след промяна – отново build-android.ps1 -Variant development -Mode debug.
   ./scripts/mobile/metro.ps1        пуска Metro, инсталира и отваря приложението
   ./scripts/mobile/metro.ps1 -Stop  спира го #>
param([switch]$Stop)
. "$PSScriptRoot/common.ps1"
docker rm -f cooking-mobile-metro *> $null
if ($Stop) { 'Metro е спрян.'; return }
$apk = Get-ChildItem "$App/artifacts/*development-debug.apk" | Sort-Object LastWriteTime | Select-Object -Last 1
if (-not $apk) { throw 'Първо: ./scripts/mobile/build-android.ps1 -Variant development -Mode debug' }
# Адресът 10.0.2.2 е нужен: с --localhost Metro отказва заявките на емулатора
Invoke-Docker run -d --name cooking-mobile-metro --network "container:$Emu" -v cooking-mobile-work:/work -w /work/app -e APP_VARIANT=development -e EXPO_NO_TELEMETRY=1 -e CI=1 -e REACT_NATIVE_PACKAGER_HOSTNAME=10.0.2.2 --entrypoint npx $Tools expo start --port 8081 --lan | Out-Null
Invoke-Docker exec $Emu sh -c 'for i in $(seq 1 60); do curl -sf -o /dev/null http://127.0.0.1:8081/status && exit 0; sleep 2; done; exit 1'
Invoke-Docker exec $Emu adb install -r "/src/artifacts/$($apk.Name)"
Invoke-Docker exec $Emu adb shell am start -n "$PackageId.dev/$PackageId.dev.MainActivity"
'Първото отваряне отнема около минута. Дневник: docker logs -f cooking-mobile-metro'
