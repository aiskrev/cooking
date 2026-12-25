<# Android емулатор в Docker: start | stop | install | shot | status #>
param([Parameter(Mandatory)][ValidateSet('start', 'stop', 'install', 'shot', 'status')][string]$Action, [string]$Apk)
. "$PSScriptRoot/common.ps1"
switch ($Action) {
  'start' {
    if (-not (Test-Image $E2E)) { throw 'Първо: ./scripts/mobile/setup.ps1 -WithEmulator' }
    # Хардуерната виртуализация се включва само в машината на Docker Desktop и до следващото ѝ рестартиране.
    docker run --rm --privileged --pid=host --entrypoint sh node:22-alpine -c 'test -e /dev/kvm || nsenter -t 1 -m -- modprobe kvm_intel || nsenter -t 1 -m -- modprobe kvm_amd'
    docker rm -f $Emu *> $null
    Invoke-Docker run -d --init --privileged --name $Emu --cpus 5 --memory 10g --entrypoint sleep -v cooking-mobile-avd:/avd -v "${App}:/src" $E2E infinity
    Invoke-Docker exec $Emu bash /src/docker/emulator-start.sh
  }
  'stop' { docker rm -f $Emu }
  'install' { if (-not $Apk) { $Apk = (Get-ChildItem "$App/artifacts/*preview-release.apk" | Sort-Object LastWriteTime | Select-Object -Last 1).Name }; Invoke-Docker exec $Emu adb install -r "/src/artifacts/$(Split-Path $Apk -Leaf)" }
  'shot' { New-Item -ItemType Directory -Force "$App/evidence" | Out-Null; $n = Get-Date -Format 'yyyyMMdd-HHmmss'; Invoke-Docker exec $Emu bash -c "adb exec-out screencap -p > /src/evidence/$n.png"; "$App/evidence/$n.png" }
  'status' { docker exec $Emu adb devices }
}
