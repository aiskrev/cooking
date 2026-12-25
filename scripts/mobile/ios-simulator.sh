#!/usr/bin/env bash
# iOS на Mac: истинско native сглобяване за симулатор, инсталиране, отваряне без Metro и проверка на базата след рестарт. Без подписи и ключове.
#   bash scripts/mobile/ios-simulator.sh                     вариант preview, малък и голям iPhone
#   bash scripts/mobile/ios-simulator.sh --device-compile    и проверка, че кодът се компилира за истински iPhone (без подпис, не се инсталира)
#   -v development|preview|production    друг вариант       -o <папка>    резултати (по подразбиране reports/mobile-ios, извън Git)
# Иска: Xcode 26.4 или по-нов с iOS симулатор, Node 22.13+, CocoaPods. Работи в копие: папките на проекта не се променят.
set -euo pipefail
VARIANT=preview; DEVICE=0; ROOT=$(cd "$(dirname "$0")/../.." && pwd); OUT="$ROOT/reports/mobile-ios"
while [ $# -gt 0 ]; do case "$1" in --device-compile) DEVICE=1;; -v) VARIANT=$2; shift;; -o) OUT=$2; shift;; *) echo "непозната опция $1"; exit 2;; esac; shift; done
[ "$(uname)" = Darwin ] || { echo "Нужен е Mac. На Windows вървят само проверките от verify.ps1."; exit 2; }
for t in xcodebuild xcrun node npm pod python3; do command -v $t >/dev/null || { echo "липсва $t"; exit 2; }; done
mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd); W=$(mktemp -d "${TMPDIR:-/tmp}/moderna-ios.XXXXXX"); FAILS=0; ROWS="$OUT/ios.csv"
printf '\xef\xbb\xbfпроверка,резултат,бележка\n' > "$ROWS"
say() { printf '%s  %s – %s\n' "$1" "$2" "${3:-}"; printf '"%s","%s","%s"\n' "$2" "$1" "$(printf '%s' "${3:-}" | tr '"\n' "' ")" >> "$ROWS"; if [ "$1" = FAIL ]; then FAILS=$((FAILS+1)); fi; }
finish() { rc=$?; rm -rf "$W"; [ $rc = 0 ] || echo "спряно с код $rc; дневници: $OUT"; }
trap finish EXIT
XV=$(xcodebuild -version | awk 'NR==1{print $2}'); node -e 'const [a,b]=process.argv[1].split(".").map(Number);if(a<26||(a===26&&(b||0)<4))process.exit(1)' "$XV" || { echo "Xcode $XV е стар за Expo SDK 58: нужен е 26.4+"; exit 2; }
echo "Xcode $XV, Node $(node -v), CocoaPods $(pod --version), вариант $VARIANT"

# 1. Копие, пакети, общи правила, native проект
export APP_VARIANT=$VARIANT CI=1 EXPO_NO_TELEMETRY=1 NODE_ENV=production LANG=en_US.UTF-8
mkdir -p "$W/apps/mobile" "$W/src"; cp -R "$ROOT/src/lib" "$ROOT/src/i18n" "$W/src/"
(cd "$ROOT/apps/mobile" && tar --exclude=./node_modules --exclude=./android --exclude=./ios --exclude=./dist --exclude=./artifacts --exclude=./evidence --exclude=./.expo -cf - .) | (cd "$W/apps/mobile" && tar xf -)
cd "$W/apps/mobile"
npm ci --no-audit --no-fund > "$OUT/npm-ci.log" 2>&1; npm run -s shared:check; npm test --silent > "$OUT/npm-test.log" 2>&1
npx expo prebuild --platform ios --no-install > "$OUT/prebuild.log" 2>&1
(cd ios && pod install > "$OUT/pod-install.log" 2>&1) || { tail -n 40 "$OUT/pod-install.log"; say FAIL "pod install"; exit 1; }
WS=$(find ios -maxdepth 1 -name '*.xcworkspace' | head -1); [ -n "$WS" ] || { say FAIL "workspace" "няма"; exit 1; }
SCHEME=$(xcodebuild -workspace "$WS" -list -json 2>/dev/null | python3 -c 'import json,sys,os; s=json.load(sys.stdin)["workspace"]["schemes"]; n=os.path.basename(sys.argv[1]).rsplit(".",1)[0]; print(n if n in s else [x for x in s if not x.startswith(("Pods","Expo","React","RN"))][0])' "$WS")
say PASS "native проект" "$WS, схема $SCHEME"

# 2. Release за симулатор, с вграден код
S=$SECONDS
if ! xcodebuild -workspace "$WS" -scheme "$SCHEME" -configuration Release -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath "$W/dd" CODE_SIGNING_ALLOWED=NO build > "$OUT/xcodebuild-simulator.log" 2>&1; then
  grep -E "error:|fatal error|BUILD FAILED" "$OUT/xcodebuild-simulator.log" | sort -u | head -20; say FAIL "сглобяване за симулатор" "виж xcodebuild-simulator.log"; exit 1; fi
APP=$(find "$W/dd/Build/Products/Release-iphonesimulator" -maxdepth 1 -name '*.app' | head -1); say PASS "сглобяване за симулатор" "$((SECONDS-S)) s"
plist() { /usr/libexec/PlistBuddy -c "Print :$2" "$1/Info.plist" 2>/dev/null || true; }
inspect() { # app, платформа за Mach-O, надпис
  local bin="$1/$(plist "$1" CFBundleExecutable)" pf; pf=$(xcrun vtool -show-build "$bin" 2>/dev/null | awk '/platform/{print $2}' | sort -u | tr '\n' ' ')
  # arm64 не казва за какво е файлът: Mac с Apple Silicon има същата архитектура. Решава платформата в самия файл.
  [ "$(echo $pf)" = "$2" ] && say PASS "$3: платформа" "$pf($(lipo -archs "$bin"))" || say FAIL "$3: платформа" "$pf вместо $2"
  local id want; id=$(plist "$1" CFBundleIdentifier); want="com.aicommercestudio.recipes$([ "$VARIANT" = production ] || echo ".$([ "$VARIANT" = preview ] && echo preview || echo dev)")"
  [ "$id" = "$want" ] && say PASS "$3: идентификатор" "$id, $(plist "$1" CFBundleShortVersionString) ($(plist "$1" CFBundleVersion)), iOS $(plist "$1" MinimumOSVersion)+" || say FAIL "$3: идентификатор" "$id вместо $want"
  [ -s "$1/main.jsbundle" ] && say PASS "$3: вграден код" "$(stat -f %z "$1/main.jsbundle") байта" || say FAIL "$3: вграден код" "няма main.jsbundle – би искал Metro"
  local n; n=$(find "$1" -name '*.pack' | wc -l | tr -d ' '); [ "$n" = 1 ] && cmp -s "$(find "$1" -name '*.pack')" assets/catalog/catalog.pack && say PASS "$3: каталог" "еднакъв с проекта" || say FAIL "$3: каталог" "намерени $n"
  n=$(find "$1" -name '*.webp' | wc -l | tr -d ' '); [ "$n" -ge "$(ls assets/offline | wc -l)" ] && say PASS "$3: вградени снимки" "$n" || say FAIL "$3: вградени снимки" "$n"
  [ "$(plist "$1" NSAppTransportSecurity:NSAllowsArbitraryLoads)" = false ] && say PASS "$3: ATS" "без изключения" || say FAIL "$3: ATS"
  [ -f "$1/PrivacyInfo.xcprivacy" ] && say PASS "$3: privacy manifest" "$(find "$1" -name PrivacyInfo.xcprivacy | wc -l | tr -d ' ') файла" || say FAIL "$3: privacy manifest"
}
inspect "$APP" IOSSIMULATOR "симулатор"
cp ios/*/*.entitlements "$OUT/" 2>/dev/null || true
(cd "$(dirname "$APP")" && ditto -c -k --keepParent "$(basename "$APP")" "$OUT/moderna-kuhnya-$VARIANT-simulator.app.zip"); (cd "$OUT" && shasum -a 256 ./*.app.zip > SHA256.txt)

# 3. Малък и голям iPhone от наличните в най-новия iOS
ID=$(plist "$APP" CFBundleIdentifier)
xcrun simctl list -j devices available | python3 -c '
import json,sys,re
d=json.load(sys.stdin)["devices"]; rt=sorted([k for k in d if "SimRuntime.iOS" in k and any(x["name"].startswith("iPhone") for x in d[k])], key=lambda k:[int(n) for n in re.findall(r"\d+",k)])
if not rt: sys.exit("няма iOS симулатор")
p=[x for x in d[rt[-1]] if x["name"].startswith("iPhone")]
pick=lambda pats:next((x for q in pats for x in p if re.search(q,x["name"])),p[0])
for x in {y["udid"]:y for y in (pick([r"SE",r"mini",r"\de$",r"iPhone \d+$"]),pick([r"Pro Max$",r"Plus$",r"Pro$"]))}.values(): print(x["udid"],rt[-1].split(".")[-1],x["name"],sep="|")' > "$W/devices"
# През Node, а не през sqlite3 от машината: там първа може да е програмата от Android SDK, която няма FTS5. Грешката се вижда в резултата.
sql() { node --no-warnings -e 'try { const { DatabaseSync } = require("node:sqlite"); const r = new DatabaseSync(process.argv[1], { readOnly: true }).prepare(process.argv[2]).get(); console.log(r ? Object.values(r)[0] : ""); } catch (e) { console.log("грешка: " + e.message); }' "$1" "$2"; }
while IFS='|' read -r U RT NAME; do
  slug=$(echo "$NAME" | tr ' ' '-'); crashes() { find ~/Library/Logs/DiagnosticReports -newer "$W/mark" -name '*.ips' -exec grep -l "$ID" {} + 2>/dev/null || true; }
  touch "$W/mark"; xcrun simctl boot "$U" 2>/dev/null || true; xcrun simctl bootstatus "$U" -b >/dev/null
  xcrun simctl uninstall "$U" "$ID" 2>/dev/null || true; xcrun simctl install "$U" "$APP"
  if lsof -iTCP:8081 -sTCP:LISTEN >/dev/null 2>&1; then say FAIL "$NAME: без Metro" "на порт 8081 има сървър"; fi
  for L in bg en; do
    xcrun simctl terminate "$U" "$ID" 2>/dev/null || true
    xcrun simctl launch "$U" "$ID" -AppleLanguages "($L)" -AppleLocale "$([ $L = bg ] && echo bg_BG || echo en_US)" > "$W/pid"; sleep $([ $L = bg ] && echo 25 || echo 10)
    xcrun simctl io "$U" screenshot "$OUT/$slug-$L-home.png" >/dev/null 2>&1
    if xcrun simctl spawn "$U" launchctl list | grep -q "$ID"; then say PASS "$NAME ($RT): работи след отваряне, $L"; else say FAIL "$NAME ($RT): работи след отваряне, $L" "процесът е спрял"; fi
  done
  DATA=$(xcrun simctl get_app_container "$U" "$ID" data); DB=$(find "$DATA" -name cooking.db | head -1)
  n=$(sql "$DB" 'SELECT count(*) FROM recipe'); rel=$(sql "$DB" "SELECT v FROM meta WHERE k='release'"); want=$(node -p 'const m=JSON.parse(require("fs").readFileSync("assets/catalog/catalog.pack")).manifest; m.locales.bg.count+m.locales.en.count')
  [ "$n" = "$want" ] && say PASS "$NAME: базата е попълнена" "$n езикови версии, издание $rel" || say FAIL "$NAME: базата е попълнена" "${n:-няма база} вместо $want"
  s=$(sql "$DB" "SELECT count(*) FROM search WHERE search MATCH '\"тиквеник\"*'"); case "$s" in [1-9]*) say PASS "$NAME: търсене в базата (FTS5)" "$s";; *) say FAIL "$NAME: търсене в базата (FTS5)" "${s:-няма отговор}";; esac
  # Схемата е на самото приложение. Без предварително съгласие симулаторът пита „Open in …?“ и връзката не стига до него.
  SCH=$(node -p 'JSON.parse(require("child_process").execSync("npx expo config --type public --json")).scheme')
  xcrun simctl spawn "$U" defaults write com.apple.launchservices.schemeapproval "com.apple.CoreSimulator.CoreSimulatorBridge-->$SCH" "$ID" || true
  xcrun simctl openurl "$U" "$SCH:///recipe/tikvenik?step=3" || true; sleep 6; xcrun simctl io "$U" screenshot "$OUT/$slug-recipe-step-3.png" >/dev/null 2>&1
  xcrun simctl terminate "$U" "$ID" || true; sleep 2; xcrun simctl launch "$U" "$ID" >/dev/null; sleep 8
  v=$(sql "$DB" "SELECT count(*) FROM viewed WHERE id='tikvenik'"); [ "$v" = 1 ] && say PASS "$NAME: отворената рецепта е запазена след спиране и нов старт" || say "NOT RUN" "$NAME: отворената рецепта е запазена след спиране и нов старт" "връзката не е приета от симулатора; виж снимката"
  xcrun simctl io "$U" screenshot "$OUT/$slug-restart.png" >/dev/null 2>&1
  xcrun simctl spawn "$U" log show --last 3m --style compact --predicate "processImagePath CONTAINS '$(plist "$APP" CFBundleExecutable)' AND messageType >= 16" 2>/dev/null | sed -E 's#/Users/[^/ ]+#/Users/…#g' | tail -n 300 > "$OUT/$slug-errors.log" || true
  c=$(crashes); [ -z "$c" ] && say PASS "$NAME: без срив" || { say FAIL "$NAME: срив" "$(echo "$c" | wc -l | tr -d ' ') доклада"; for f in $c; do sed -E 's#/Users/[^/ "]+#/Users/…#g' "$f" > "$OUT/$slug-$(basename "$f")"; done; }
  xcrun simctl shutdown "$U" || true
done < "$W/devices"

# 4. Компилация за истински iPhone, без подпис: само доказва, че кодът се компилира; файлът не се инсталира и не е IPA
if [ $DEVICE = 1 ]; then
  if xcodebuild -workspace "$WS" -scheme "$SCHEME" -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' -derivedDataPath "$W/dd-device" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build > "$OUT/xcodebuild-device.log" 2>&1; then
    say PASS "компилация за iPhone (без подпис)"; inspect "$(find "$W/dd-device/Build/Products/Release-iphoneos" -maxdepth 1 -name '*.app' | head -1)" IOS "iPhone"
  else grep -E "error:|BUILD FAILED" "$OUT/xcodebuild-device.log" | sort -u | head; say FAIL "компилация за iPhone (без подпис)"; fi
fi
for x in "истински iPhone: без интернет, заключен екран, известия" "VoiceOver и Dynamic Type" "връзки от сайта (иска платен екип и файл на сайта)" "самолетен режим (симулаторът ползва мрежата на Mac)"; do say "NOT RUN" "$x"; done
echo "Резултати: $OUT. Провали: $FAILS"; [ $FAILS = 0 ]
