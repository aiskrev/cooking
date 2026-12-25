#!/usr/bin/env bash
# Истински екрани за Google Play от емулатора: 1080×1920, чиста лента на състоянието, BG и EN.
# В контейнера с емулатора, с инсталиран preview APK и интернет:  bash docker/store-shots.sh
set -uo pipefail
export LANG=C.UTF-8 LC_ALL=C.UTF-8; cd /src; OUT=${OUT:-/src/evidence/store}
demo() { adb shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }
adb shell settings put global sysui_demo_allowed 1; adb shell wm size 1080x1920; adb shell wm density 400; sleep 3
# Езикът на самия телефон, за да е и часовникът горе на него. Иска емулатор с root.
language() {
  adb root >/dev/null; sleep 3; adb wait-for-device
  [ "$(adb shell settings get system system_locales | tr -d '\r')" = "$1" ] || { adb shell "settings put system system_locales $1; setprop persist.sys.locale $1; sleep 2; setprop sys.boot_completed 0; stop; start"; until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 2; done; sleep 40; adb shell wm dismiss-keyguard; }
}
bar() { demo enter; demo clock -e hhmm 1230; demo battery -e level 100 -e plugged false; demo network -e wifi show -e level 4 -e fully true; demo notifications -e visible false; }
trap 'demo exit; language bg-BG; adb unroot >/dev/null; sleep 3; adb wait-for-device; adb shell wm size reset; adb shell wm density reset' EXIT
rm -rf /tmp/s "$OUT"; mkdir -p "$OUT"
for x in "bg Български Офлайн" "en English Offline"; do
  set -- $x; case "${ONLY:-$1}" in $1) ;; *) continue;; esac # ONLY=en – само единият език
  language "$([ $1 = bg ] && echo bg-BG || echo en-US)"; bar; sleep 5; bar; sleep 3; bar # след рестарт на екрана първите команди се губят
  maestro test --test-output-dir /tmp/s -e L=$1 -e LANGUAGE="$2" -e OFFLINE="$3" -e PRODUCT="${PRODUCT:-mushrooms}" e2e/helpers/store-shots.yaml 2>&1 | grep -E "FAILED|Element not found|Assertion is false" 
done
find /tmp/s -name 'store-*.png' -path '*evidence*' -exec cp {} "$OUT"/ \;
ls "$OUT"
