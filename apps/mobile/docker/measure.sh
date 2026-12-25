#!/usr/bin/env bash
# Измервания на готов APK (release, вариант preview с тестовия сървър). В контейнера с емулатора:
#   bash docker/measure.sh [first] [cold] [warm] [search] [network] [gallery] [packs]     без част – всички
# Всяко число е медиана от три пускания. Нужен е e2e/fixture-server.mjs на порт 8099: той брои байтовете,
# а вариантът с него пише „[мярка] …“ в дневника. Машината трябва да е без друго натоварване.
set -uo pipefail
P="${PKG:-com.aicommercestudio.recipes.preview}"; S=modernkitchenpreview; F=http://localhost:8099
A=$(adb shell cmd package resolve-activity --brief "$P" | tail -n 1 | tr -d '\r')
med() { printf '%s\n' "$@" | sort -n | sed -n 2p; }
go() { adb shell "am start -W -a android.intent.action.VIEW -d '$S://$1' $P" >/dev/null; sleep "${2:-4}"; }
stats() { curl -s $F/__stats | node -e 'let s="";process.stdin.on("data",(d)=>s+=d).on("end",()=>{const x=JSON.parse(s);console.log(`${x.requests} заявки, ${(x.bytes/1024).toFixed(0)} KB`)})'; }
log() { adb logcat -d -v epoch -s ReactNativeJS:I; }
ms() { log | grep -oE "мярка\] $1[^:]*: [0-9.]+" | grep -oE "[0-9.]+$" | tail -n 1; }
# от командата за пускане до изчертан екран със съдържание
start() { local t0 r=""; adb shell am force-stop "$P"; sleep 2; adb logcat -c; t0=$(adb shell date +%s%3N | tr -d '\r'); TT=$(adb shell am start -W -n "$A" | tr -d '\r' | awk '/TotalTime/{print $2}')
  for _ in $(seq 40); do r=$(log | grep "екранът е готов" | tail -n 1 | awk '{printf "%.0f\n", $1*1000}'); [ -n "$r" ] && break; sleep 0.5; done; READY=$(( ${r:-0} - t0 )); }
pss() { adb shell dumpsys meminfo "$P" | awk '/TOTAL PSS/{printf "%d\n", $3/1024; exit}'; }
tapid() { local B; B=$(adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml | tr '>' '\n' | grep -m1 "resource-id=\"$1\"" | grep -o 'bounds="[^"]*"' | grep -o '[0-9]*' | tr '\n' ' '); set -- $B; X=$((($1+$3)/2)); Y=$((($2+$4)/2)); adb shell input tap $X $Y; }

echo "устройство: $(adb shell getprop ro.product.model | tr -d '\r'), Android $(adb shell getprop ro.build.version.release | tr -d '\r'), $(adb shell getprop ro.product.cpu.abi | tr -d '\r'), $(adb shell nproc | tr -d '\r') ядра; $(adb shell dumpsys package "$P" | grep -m1 -o 'versionName=[^ ]*' | tr -d '\r'), release"
curl -s $F/__mode/base >/dev/null; [ "$(adb shell settings get global airplane_mode_on | tr -d '\r')" = 1 ] && adb shell cmd connectivity airplane-mode disable && sleep 5
[ $# -eq 0 ] && set -- first cold warm search network gallery packs
for part in "$@"; do case "$part" in
  first) a=(); b=(); for _ in 1 2 3; do adb shell pm clear "$P" >/dev/null; start; a+=("$READY"); b+=("$(ms 'вграденият каталог')"); done
    echo "първо пускане след инсталация, ms до готов екран: ${a[*]}; медиана $(med "${a[@]}"); от тях записът на каталога: ${b[*]}, медиана $(med "${b[@]}")";;
  cold) a=(); b=(); for _ in 1 2 3; do start; a+=("$READY"); b+=("$TT"); done
    echo "студен старт, ms до готов екран: ${a[*]}; медиана $(med "${a[@]}"); до първия кадър: ${b[*]}, медиана $(med "${b[@]}"); памет след старт $(pss) MB";;
  warm) a=(); for _ in 1 2 3; do adb shell input keyevent HOME; sleep 2; a+=("$(adb shell am start -W -n "$A" | tr -d '\r' | awk '/TotalTime/{print $2}')"); sleep 1; done
    echo "връщане от фонов режим, ms: ${a[*]}; медиана $(med "${a[@]}")";;
  search) for q in tikva krem "pile kartofi" zzqqxx; do a=(); for _ in 1 2 3; do adb shell am force-stop "$P"; adb logcat -c; go "/discover?focus=1" 5; adb shell input text "${q// /%s}"; sleep 2; a+=("$(ms "търсене „$q“")"); done; echo "търсене „$q“ в 547 рецепти, ms в базата: ${a[*]}; медиана $(med "${a[@]}")"; done;;
  network) curl -s $F/__stats >/dev/null; adb shell am force-stop "$P"; go / 8; echo "мрежа при пускане без промяна в каталога: $(stats)"
    curl -s $F/__mode/changed >/dev/null; go /settings 3; stats >/dev/null; tapid refresh; sleep 12; echo "мрежа при „Обнови сега“ с издание с 1 нова, 1 променена и 1 спряна рецепта: $(stats)"
    curl -s $F/__mode/base >/dev/null; go /settings 3; tapid refresh; sleep 12; echo "мрежа при „Обнови сега“ обратно към предишното издание: $(stats)"; go / 5; stats >/dev/null
    go /recipe/praznichen-zaek-s-gabi-i-chesan 7; echo "мрежа при отваряне на рецепта с 68 стъпки (само видимата част): $(stats)";;
  packs) adb root >/dev/null; sleep 2; adb wait-for-device; D=/data/data/$P/files/offline; adb shell pm clear "$P" >/dev/null; go / 12; adb shell rm -f "$D/*"; stats >/dev/null; k=0
    ids=$(ls /tmp/export/bg/recipes | sed 's/\..*//' | awk 'NR%54==27' | head -10) # равномерно през целия каталог
    for id in $ids; do (cd /src && LANG=C.UTF-8 LC_ALL=C.UTF-8 maestro test --test-output-dir /tmp/packs -e ID="$id" e2e/helpers/pack.yaml >/tmp/pack.log 2>&1) && k=$((k+1)) || echo "неуспешен пакет: $id"
      { [ $k = 1 ] || [ $k = 10 ]; } && echo "офлайн пакети: $k → $(adb shell "ls $D | wc -l" | tr -d '\r') файла, $(adb shell "cat $D/* | wc -c" | tr -d '\r') байта, на диска $(adb shell "du -sk $D" | cut -f1) KB"; done; echo "мрежа за $k пакета, с разглеждането на рецептите: $(stats)"; adb unroot >/dev/null; sleep 2; adb wait-for-device;;
  gallery) adb shell am force-stop "$P"; go /recipe/tikvenik 5; adb shell input swipe 500 1500 500 900 300; sleep 1; m0=$(pss); tapid gallery; GX=$X; GY=$Y; sleep 2; tapid gallery-next; NX=$X; NY=$Y; sleep 1; tapid gallery-close; CX=$X; CY=$Y; sleep 1; r=("$(pss)")
    for i in $(seq 2 30); do adb shell "input tap $GX $GY; sleep 0.9; input tap $NX $NY; sleep 0.5; input tap $CX $CY; sleep 0.7"; case $i in 10|20|30) r+=("$(pss)");; esac; done
    echo "памет (PSS, MB): рецепта $m0; след 1, 10, 20 и 30 отваряния на галерията: ${r[*]}"; adb exec-out screencap -p > /src/evidence/measure-gallery-end.png;;
esac; done
echo готово
