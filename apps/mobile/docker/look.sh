#!/usr/bin/env bash
# Снимки на главните екрани при различни системни настройки. Пуска се в контейнера с емулатора:
#   bash docker/look.sh <име> [пакет]      име: normal | dark | big | land | bigland | small (720×1280)
set -euo pipefail
NAME="$1"; PKG="${2:-com.aicommercestudio.recipes.preview}"; S=modernkitchenpreview; OUT=/src/evidence
[ "$PKG" = com.aicommercestudio.recipes ] && S=modernkitchen
night=no; font=1.0; rot=0
case "$NAME" in dark) night=yes;; big) font=2.0;; land) rot=1;; bigland) font=2.0; rot=1;; small) adb shell wm size 720x1280; adb shell wm density 320;; esac
adb shell cmd uimode night $night >/dev/null; adb shell settings put system font_scale $font
adb shell cmd window user-rotation lock $rot
trap 'adb shell cmd uimode night no >/dev/null; adb shell settings put system font_scale 1.0; adb shell cmd window user-rotation lock 0; adb shell wm size reset; adb shell wm density reset' EXIT
# системата първо се подрежда по новата настройка, а приложението зарежда каталога
sleep 5; adb shell am force-stop "$PKG"; adb shell "am start -W -a android.intent.action.VIEW -d '$S:///' $PKG" >/dev/null; sleep 15
for x in "home:/" "recipe:/recipe/tikvenik" "step:/recipe/tikvenik?step=3" "cook:/cook/tikvenik" "gallery:/gallery/tikvenik" "discover:/discover" "kitchen:/kitchen" "list:/list" "settings:/settings"; do
  adb shell "am start -W -a android.intent.action.VIEW -d '$S://${x#*:}' $PKG" >/dev/null
  sleep "${WAIT:-6}"; adb exec-out screencap -p > "$OUT/look-$NAME-${x%%:*}.png"
done
adb logcat -d -b crash | grep -A3 "$PKG" | tail -n 5 || true
echo "готово: $NAME"
