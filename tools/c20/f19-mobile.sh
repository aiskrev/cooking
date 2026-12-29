#!/usr/bin/env bash
# F19 и T07 (сайт ↔ приложение): истинската администрация и сглобеният сайт в мрежата на емулатора, браузър и приложение с един профил.
# Употреба: bash tools/c20/f19-mobile.sh. Преди това: build.sh mini; APK с -ContentBase http://10.0.2.2:8099 (scripts/mobile/build-android.ps1);
# включен емулатор (scripts/mobile/emulator.ps1 start и install). Каталогът е apps/mobile/.mobile-export или MOBILE_EXPORT. Данните са временни.
set -euo pipefail; . "$(dirname "$0")/env.sh"; EMU="${EMU:-cooking-mobile-emu}"; NAME=t07-app
RUN="${C20_RUN:-$(date -u +%Y%m%dT%H%M%SZ)}"; OUT="$C20_ROOT/reports/cooking-20/$RUN/$NAME"; mkdir -p "$OUT"; CMS="c20-cms-$C20_TAG-$NAME"; WEB="c20-web-$C20_TAG-$NAME"; rc=0
EXPORT="${MOBILE_EXPORT:-$C20_ROOT/.mobile-export}"; [ -f "$EXPORT/manifest.json" ] || { echo "Няма каталог: $EXPORT"; exit 4; }
GOT="$(docker run --rm -v "c20-dist-$C20_TAG:/d:ro" "$C20_IMG" cat /d/mark 2>/dev/null || true)"; [ "$GOT" = "$(code_mark)" ] || { echo "Сглобеният сайт е от друг код. Първо: bash tools/c20/build.sh mini"; exit 4; }
docker exec "$EMU" adb shell pm path com.aicommercestudio.recipes.preview >/dev/null || { echo "Приложението не е инсталирано в $EMU"; exit 4; }
docker image inspect c20-e2e >/dev/null 2>&1 || docker build -q -t c20-e2e "$C20_ROOT/tools/c20" >/dev/null
fixture() { docker exec "$EMU" sh -c 'kill "$(cat /tmp/fixture.pid)"' >/dev/null 2>&1 || true; }
trap 'docker logs "$WEB" > "$OUT/web.log" 2>&1 || true; docker rm -f "$CMS" "$WEB" >/dev/null 2>&1 || true; fixture' EXIT
# само букви и цифри: паролата се пише и от Maestro
export E2E_PW="Proba-$(head -c 18 /dev/urandom | base64 | tr -d '/+=')-7"; docker rm -f "$CMS" "$WEB" >/dev/null 2>&1 || true; fixture
docker run -d --name "$CMS" -u 0 --network "container:$EMU" -e E2E_PW -e DATA_DIR=/t/data -e CONTENT_DIR=/t/content -e RELEASES_DIR=/t/releases -e PORT=3000 -e SITE_URL=http://localhost:8080 \
  -v "$C20_ROOT/cms:/app/cms:ro" -v "$C20_ROOT/scripts:/app/scripts:ro" -v "$C20_ROOT/src/lib:/app/src/lib:ro" -v "$C20_ROOT/src/i18n:/app/src/i18n:ro" -v "$C20_ROOT/tools/c20/f17-seed.mjs:/seed.mjs:ro" -v "c20-dist-$C20_TAG:/d:ro" "$C20_IMG" bash -ec '
  mkdir -p /t/data /t/releases && cp -r /d/src/content/recipes /t/content && node --disable-warning=ExperimentalWarning /seed.mjs && exec node --disable-warning=ExperimentalWarning cms/server.mjs' >/dev/null
for i in $(seq 60); do docker logs "$CMS" 2>&1 | grep -q 'слуша на порт' && break; sleep 1; done
docker exec "$EMU" sh -c 'rm -rf /tmp/export && mkdir -p /tmp/export'; docker cp "$EXPORT/." "$EMU:/tmp/export" >/dev/null
docker exec -d -e API=http://127.0.0.1:3000 "$EMU" sh -c 'echo $$ > /tmp/fixture.pid; exec node /src/e2e/fixture-server.mjs /tmp/export 8099 > /tmp/fixture.log 2>&1'
docker run -d --name "$WEB" --ipc=host --network "container:$EMU" -e E2E_PW -e BASE=http://localhost:8080 -e BROWSER=chromium -e OUT=/out -v "$C20_ROOT/tools:/t:ro" -v "c20-dist-$C20_TAG:/d:ro" -v "$OUT:/out" c20-e2e bash -c '
  cp -r /t/c20/e2e /e/s; node /t/c20/serve.mjs /d/dist 8081 & node /t/c20/f17-proxy.mjs & sleep 1.5; cd /e/s && exec node t07-app.mjs' >/dev/null
for i in $(seq 60); do docker logs "$WEB" 2>&1 | grep -q 'браузърът чака' && break; sleep 1; done
docker exec "$EMU" sh -c 'rm -rf /tmp/maestro; adb logcat -c; adb shell settings put secure wifi_apm_state 0; adb shell settings put secure apm_enhancement_enabled 0'
for f in ${FLOWS:-20-sync-1-guest 20-sync-2-merge 20-sync-3-offline 20-sync-4-accounts}; do
  if docker exec -e LANG=C.UTF-8 -e LC_ALL=C.UTF-8 -w /src "$EMU" maestro test --test-output-dir "/tmp/maestro/$f" -e "PW=$E2E_PW" "e2e/$f.yaml" > "$OUT/$f.log" 2>&1; then echo "ок – приложение: $f"; else echo "ПРОВАЛ – приложение: $f"; grep -v "^\sat \|^Caused by\|more$" "$OUT/$f.log" | tail -30; docker exec "$EMU" adb exec-out screencap -p > "$OUT/$f-fail.png" || true; rc=1; break; fi
done
docker exec "$EMU" sh -c 'mkdir -p /tmp/shots; find /tmp/maestro -name "*.png" -path "*evidence*" -exec cp {} /tmp/shots/ \;'; docker cp "$EMU:/tmp/shots/." "$OUT" >/dev/null 2>&1 || true
# кодът за вход, паролата и съдържанието не бива да са в дневника на телефона или в базата на приложението
docker exec "$EMU" sh -c 'adb logcat -d' > /tmp/c20-logcat.$$ 2>/dev/null || true
if grep -qE "mkd_[A-Za-z0-9_-]{10}" /tmp/c20-logcat.$$ || grep -qF "$E2E_PW" /tmp/c20-logcat.$$; then echo "ПРОВАЛ – код или парола в дневника на телефона"; rc=1; else echo "ок – в дневника на телефона няма код и парола"; fi; rm -f /tmp/c20-logcat.$$
docker exec -e E2E_PW "$EMU" sh /src/e2e/helpers/no-secrets.sh || rc=1
if [ $rc = 0 ]; then docker wait "$WEB" >/dev/null & wait_pid=$!; docker exec "$EMU" node -e "fetch('http://localhost:8077/end').catch(()=>{})" || true; wait $wait_pid || true; [ "$(docker inspect -f '{{.State.ExitCode}}' "$WEB")" = 0 ] || rc=1; fi
docker logs "$WEB" 2>&1 | grep -v 'браузърът чака' || true
echo "Доказателства: $OUT"; exit $rc
