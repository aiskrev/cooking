#!/usr/bin/env bash
# Екранен четец TalkBack на главните екрани. В контейнера с емулатора:  bash docker/talkback-check.sh [екран…]
# 1) всеки елемент за докосване има име за четеца; 2) плъзгане надясно мести фокуса – по една снимка на стъпка.
# Жестовете идват от конзолата на емулатора: „adb shell input“ заобикаля четеца.
set -uo pipefail; export LC_ALL=C.UTF-8
P="${PKG:-com.aicommercestudio.recipes.preview}"; S=modernkitchenpreview; TB=com.google.android.marvin.talkback; OUT=/src/evidence; N="${N:-7}"
[ $# -eq 0 ] && set -- / /recipe/tikvenik /cook/tikvenik /list /settings
go() { adb shell "am start -W -a android.intent.action.VIEW -d '$S://$1' $P" >/dev/null; sleep 5; }
names() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > /tmp/u.xml; node -e '
  const x=require("fs").readFileSync("/tmp/u.xml","utf8"),st=[];let all=0;const bad=[];
  for(const m of x.matchAll(/<node ([^>]*?)(\/?)>|<\/node>/g)){ if(m[0]==="</node>"){const n=st.pop();done(n);continue}
    const a=Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((k)=>[k[1],k[2]]));const n={a,t:!!(a.text||a["content-desc"]||a.hint)};if(m[2])done(n);else st.push(n)}
  function done(n){const up=st[st.length-1];if(n.a.clickable==="true"&&n.a.package===process.argv[1]){all++;if(!n.t)bad.push(n.a["resource-id"]||n.a.bounds)}if(up&&n.t&&n.a.clickable!=="true")up.t=true}
  console.log(`елементи за докосване: ${all}, без име: ${bad.length} ${bad.join(" ")}`)' "$P"; }
swipe() { { sleep 0.2; echo "auth $(cat ~/.emulator_console_auth_token)"; sleep 0.1; for x in 250 400 550 700 850; do echo "event mouse $x 1200 0 1"; sleep 0.02; done; echo "event mouse 850 1200 0 0"; sleep 0.1; echo quit; sleep 0.2; } > /dev/tcp/127.0.0.1/5554; }
for x in "$@"; do go "$x"; echo "$x: $(names)"; done
trap 'adb shell settings delete secure enabled_accessibility_services >/dev/null; adb shell settings put secure accessibility_enabled 0' EXIT
adb shell pm grant $TB android.permission.POST_NOTIFICATIONS 2>/dev/null
adb shell settings put secure enabled_accessibility_services $TB/$TB.TalkBackService; adb shell settings put secure accessibility_enabled 1; sleep 6
for x in "$@"; do adb shell am force-stop "$P"; go "$x"; n=$(echo "$x" | tr -d /); for i in $(seq "$N"); do swipe; sleep 1.2; adb exec-out screencap -p > "$OUT/tb-${n:-home}-$i.png"; done; done
echo готово
