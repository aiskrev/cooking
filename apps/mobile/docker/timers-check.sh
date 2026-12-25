#!/usr/bin/env bash
# Поведение на таймера извън екрана. В контейнера с емулатора; всяка част е отделна и трае до 2 минути:
#   bash docker/timers-check.sh [background] [lock] [doze] [force] [denied] [exact-lock] [exact-doze] [windows] [clock] [zone] [sound] [tap] [return] [grant]
# Без част – всички подред.
set -uo pipefail
P="${PKG:-com.aicommercestudio.recipes.preview}"; S=modernkitchenpreview; OUT=/src/evidence
go() { adb shell "am start -W -a android.intent.action.VIEW -d '$S://$1' $P" >/dev/null; sleep "${2:-4}"; }
dump() { adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml | tr '>' '\n'; }
# брои, а не спира при първото: при pipefail ранният край на grep излиза като „не е намерено“
seen() { [ "$(dump | grep -c "$1")" -gt 0 ]; }
tap() { local B; for _ in 1 2 3 4 5 6 7 8; do B=$(dump | grep -m1 "resource-id=\"$1\"" | grep -o 'bounds="[^"]*"' | grep -o '[0-9]*' | tr '\n' ' '); [ -n "$B" ] && break; sleep 1; done
  [ -z "$B" ] && { echo "няма елемент $1"; return 1; }; set -- $B; adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 1; }
now() { adb shell date +%s%3N | tr -d '\r'; }
# най-новото известие на приложението
last() { adb shell dumpsys notification --noredact | awk -v p="pkg=$P " '/NotificationRecord\(/{on=index($0,p)>0} on' | grep -oE "when=[0-9]{13}" | cut -d= -f2 | sort -n | tail -n 1; }
startN() { go "/cook/tikvenik" 5; for _ in $(seq 10); do seen 'resource-id="cook\(-resume\)\?"' && break; sleep 1; done; seen 'resource-id="cook-resume"' && tap cook-resume; adb shell input swipe 500 1500 500 700; sleep 1; tap timer-custom && tap name-input && adb shell input text "$1" && sleep 1 && tap name-save; END=$(( $(now) + $1*60000 )); sleep 1; }
alarms() { adb shell dumpsys alarm | tr -d '\r' | grep -cE "^ *tag=.*walarm.*expo.modules.notifications"; } # само действащите, без историята
# звукови сигнали на телефона след даден момент (ms): сам звукът се чува от системния екран, затова се четат събитията на звуковата система
pings() { local y z; y=$(adb shell date +%Y | tr -d '\r'); z=$(adb shell date +%z | tr -d '\r'); adb shell dumpsys audio | tr -d '\r' | awk '/laybackActivityMonitor/{on=1} on' | grep "new player.*package:$P " | grep -oE "^[ ]*[0-9]{2}-[0-9]{2} [0-9:]{8}:[0-9]{3}" | while read -r d h; do t=$(date -d "$y-$d ${h%:*} $z" +%s 2>/dev/null); [ -n "$t" ] && [ $(( t*1000 + 999 )) -ge "$1" ] && echo $(( t - $1/1000 )); done | tr '\n' ' '; }
# чака известието до 60 s след края и мери закъснението
report() { local w=""; local until=$(( END + 60000 )); while [ "$(now)" -lt "$until" ]; do w=$(last); [ -n "$w" ] && [ "$w" -gt $(( END - 5000 )) ] && break; w=""; sleep 3; done
  if [ -n "$w" ]; then echo "$1: известие, закъснение $(( (w-END)/1000 )) s"; else echo "$1: няма известие до 60 s след края"; fi; }
fresh() { adb shell pm clear "$P" >/dev/null; adb shell appops set "$P" SCHEDULE_EXACT_ALARM default; [ "${1:-}" = denied ] || adb shell pm grant "$P" android.permission.POST_NOTIFICATIONS; go / 6; for _ in $(seq 20); do seen 'resource-id="home"' && break; sleep 2; done; }
exact() { fresh; adb shell appops set "$P" SCHEDULE_EXACT_ALARM allow; adb shell am force-stop "$P"; go / 6; }
wake() { adb shell input keyevent WAKEUP; sleep 1; [ -n "${1:-}" ] && adb exec-out screencap -p > "$OUT/$1.png"; adb shell wm dismiss-keyguard; sleep 1; }
doze() { adb shell input keyevent POWER; adb shell dumpsys battery unplug >/dev/null; adb shell dumpsys deviceidle force-idle | head -1; }
undoze() { adb shell dumpsys deviceidle unforce >/dev/null; adb shell dumpsys battery reset; wake; }

[ $# -eq 0 ] && set -- background lock doze force denied exact-lock exact-doze windows clock sound tap return grant
for part in "$@"; do case "$part" in
  background) fresh; startN 1; adb shell input keyevent HOME; report "фонов режим"; adb exec-out screencap -p > $OUT/timer-home.png;;
  lock) fresh; startN 1; adb shell input keyevent POWER; report "заключен екран"; wake timer-lock;;
  doze) fresh; startN 1; doze; report "Doze"; undoze;;
  force) fresh; startN 1; adb shell am force-stop "$P"; report "принудително спряно"; go /cook/tikvenik 6; adb exec-out screencap -p > $OUT/timer-after-stop.png; w=$(last); echo "след отваряне: известие ${w:-няма}";;
  denied) fresh denied; startN 1; tap timer-skip; END=$(( $(now) + 60000 )); adb exec-out screencap -p > $OUT/timer-denied.png; sleep 62; adb exec-out screencap -p > $OUT/timer-denied-done.png; w=$(last); echo "отказани известия: в системата ${w:-няма}; на екрана: $(dump | grep -c 'resource-id="timer-done"') изтекъл таймер";;
  exact-lock) exact; startN 1; adb shell input keyevent POWER; report "точни известия, заключен екран"; wake;;
  exact-doze) exact; startN 1; doze; report "точни известия, Doze"; undoze;;
  windows) fresh; for m in 5 20; do startN $m; done; adb shell dumpsys alarm | tr -d '\r' | awk '/Alarm\{/{w=0} /walarm.*expo.modules.notifications/{w=1} w&&/window=/{match($0,/window=[^ ]+/); print substr($0,RSTART,RLENGTH); w=0}' | sort -u | tr '\n' ' ' | sed 's/^/таймери 5 и 20 мин, прозорец на системата: /'; echo;;
  # докато таймерът тиктака, uiautomator не чете екрана: остатъкът се сверява по снимката
  zone) fresh; startN 5; old=$(adb shell getprop persist.sys.timezone | tr -d '\r'); adb shell cmd alarm set-timezone Asia/Tokyo; sleep 4; r=$(( (END-$(now))/1000 )); adb exec-out screencap -p > $OUT/timer-zone.png; echo "часова зона $old → $(adb shell getprop persist.sys.timezone | tr -d '\r'): по часовника остават $(printf %02d:%02d $((r/60)) $((r%60))), виж timer-zone.png"; adb shell cmd alarm set-timezone "$old";;
  clock) fresh; startN 5; adb shell input keyevent HOME; adb root >/dev/null; sleep 3; adb wait-for-device; adb shell settings put global auto_time 0; T=$(now); adb shell "date @$(( T/1000 + 600 ))" >/dev/null; sleep 20; w=$(last); echo "часовникът е преместен с 10 минути напред: известие ${w:+има}${w:-няма}" | sed 's/има[0-9]*/има/'; go /cook/tikvenik 5; adb exec-out screencap -p > $OUT/timer-clock.png; echo "на екрана: $(dump | grep -c 'resource-id="timer-done"') изтекъл таймер"
    adb shell "date @$(( T/1000 + 30 ))" >/dev/null; adb shell settings put global auto_time 1; adb unroot >/dev/null; sleep 2; adb wait-for-device;;
  sound) fresh; startN 1; while [ "$(now)" -lt $(( END + 9000 )) ]; do sleep 1; done; adb exec-out screencap -p > $OUT/timer-front.png; w=$(last); echo "на екрана: сигнали на секунда $(pings $(( END - 2000 ))) след края; изтекъл таймер: $(dump | grep -c 'resource-id="timer-done"'); известие отгоре: ${w:-няма}; още записани: $(alarms)";;
  # „Напред“ се докосва по място: докато тече таймер, четенето на екрана е бавно и краят би дошъл пред очите
  tap) fresh; startN 1; adb shell input tap 750 2230; sleep 1; adb shell input keyevent HOME; sleep 8; adb shell am kill "$P"; sleep 2; echo "процесът е спрян от системата: $(adb shell pidof "$P" >/dev/null && echo не || echo да)"; report "докосване на известие"; adb shell cmd statusbar expand-notifications; sleep 2; adb exec-out screencap -p > $OUT/timer-shade.png
    B=$(dump | grep -m1 'text="Времето изтече"' | grep -o 'bounds="[^"]*"' | grep -o '[0-9]*' | tr '\n' ' '); set -- $B; adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 5; for _ in $(seq 15); do seen 'resource-id="cook' && break; sleep 2; done; adb exec-out screencap -p > $OUT/timer-tapped.png; echo "отвори се: $(dump | grep -oE 'resource-id="(cook|cook-resume|home|recipe)"' | sort -u | tr '\n' ' ') $(dump | grep -oE 'text="Стъпка [0-9]+ от [0-9]+"' | head -1)";;
  return) fresh; startN 1; adb shell input keyevent HOME; while [ "$(now)" -lt $(( END + 6000 )) ]; do sleep 1; done; w=$(last); echo "6 s след края, преди да се върне: известие ${w:-още няма}"; T=$(now); go /cook/tikvenik?resume=1 2; adb exec-out screencap -p > $OUT/timer-return.png; sleep 6; echo "при връщане: сигнали $(pings "$T"); изтекъл таймер на екрана: $(dump | grep -c 'resource-id="timer-done"')"; sleep 45; w=$(last); echo "51 s след края: известие ${w:-няма (махнато е, без повторение)}";;
  grant) fresh denied; startN 5; tap timer-skip; a=$(alarms); adb shell pm grant "$P" android.permission.POST_NOTIFICATIONS; adb shell input keyevent HOME; sleep 2; go /cook/tikvenik?resume=1 4; echo "разрешение, дадено от настройките: записани известия преди $a, след връщане $(alarms)";;
esac; done
echo готово
