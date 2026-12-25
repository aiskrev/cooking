#!/usr/bin/env bash
# Повредена база при отваряне: вижда се обяснение и нов опит, а личните данни остават. В контейнера с емулатора (иска adb root):
#   PKG=com.aicommercestudio.recipes.preview bash docker/startup-check.sh
# Файлът на базата се слага настрана, на негово място – нечетим; после се връща истинският и се натиска „Опитай пак“.
set -uo pipefail; export LC_ALL=C.UTF-8
P="${PKG:-com.aicommercestudio.recipes.preview}"; S="${SCHEME:-modernkitchenpreview}"; OUT=/src/evidence; D=/data/data/$P/files/SQLite; N="${NAME:-startup}"
dump() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml | tr '>' '\n'; }
# grep -c, не -q: при pipefail ранният край на grep прекъсва dump и намереното излиза като ненамерено
has() { for _ in $(seq "${2:-12}"); do [ "$(dump | grep -c "$1")" -gt 0 ] && return 0; sleep 1; done; return 1; }
tap() { local B; has "$1" "${2:-12}" || return 1; B=$(dump | grep -m1 "$1" | grep -o 'bounds="[^"]*"' | grep -o '[0-9]*' | tr '\n' ' '); set -- $B; adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 1; }
go() { adb shell "am start -W -a android.intent.action.VIEW -d '$1' $P" >/dev/null; sleep "${2:-4}"; }
rc=0; result() { echo "$1: $2"; [ "$1" = PASS ] || rc=1; }
adb root >/dev/null; sleep 2; adb wait-for-device
adb shell pm clear "$P" >/dev/null; go "$S:///recipe/tikvenik" 6; has 'resource-id="recipe"' 25; tap 'resource-id="favorite"'; has 'Махни от любими\|Remove from fav' 6 || echo "внимание: любимата не е отбелязана"
adb shell am force-stop "$P"; sleep 1
own=$(adb shell stat -c %u "$D/cooking.db" | tr -d '\r'); before=$(adb shell "sha256sum $D/cooking.db" | cut -c1-16)
adb shell "cd $D && for f in cooking.db cooking.db-wal cooking.db-shm; do [ -f \$f ] && mv \$f keep-\$f; done; head -c 65536 /dev/urandom > cooking.db; chown $own:$own cooking.db; restorecon cooking.db"
adb logcat -c; go "$S:///" 9; adb exec-out screencap -p > "$OUT/$N-1-broken.png"
if has 'resource-id="start.error"' 8; then result PASS "повредена база: има обяснение и бутон"; else result FAIL "повредена база: $([ -n "$(adb shell pidof "$P")" ] && echo 'няма обяснение' || echo 'приложението е спряло'); $(adb logcat -d -s AndroidRuntime:E ReactNativeJS:E | grep -m1 -oE 'Error[^\r]{0,120}')"; fi
adb shell "cd $D && rm cooking.db; rm -f cooking.db-wal cooking.db-shm cooking.db-journal; for f in cooking.db cooking.db-wal cooking.db-shm; do [ -f keep-\$f ] && mv keep-\$f \$f; done"
if tap 'resource-id="start-retry"' 3; then has 'resource-id="home"' 20 && result PASS "нов опит: приложението се отваря без рестарт" || result FAIL "нов опит"; else adb shell am force-stop "$P"; go "$S:///" 8; has 'resource-id="home"' 15 && echo "след ръчно спиране се отваря"; fi
adb exec-out screencap -p > "$OUT/$N-2-retry.png"
go "$S:///recipe/tikvenik" 4; has 'Махни от любими\|Remove from fav' 8 && result PASS "любимата е запазена" || result FAIL "любимата липсва"
adb unroot >/dev/null; sleep 2; adb wait-for-device; exit $rc
