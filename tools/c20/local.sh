#!/usr/bin/env bash
# Локален адрес за преглед: пълният сглобен сайт и администрацията с временни данни на http://localhost:8095 (само от този компютър).
# bash tools/c20/local.sh [start|stop]. Преди това: C20_SUFFIX=-full CPUS=5 bash tools/c20/build.sh full
set -euo pipefail; . "$(dirname "$0")/env.sh"; CMS=c20-local-cms; WEB=c20-local-web; VOL="c20-dist-$(basename "$C20_ROOT")-full"; PORT="${PORT:-8095}"
docker rm -f "$WEB" "$CMS" >/dev/null 2>&1 || true; [ "${1:-start}" = stop ] && { echo "Спрян."; exit 0; }
docker run --rm -v "$VOL:/d:ro" "$C20_IMG" test -d /d/dist || { echo "Няма пълно сглобяване в $VOL"; exit 4; }
export E2E_PW="Proba-$(head -c 18 /dev/urandom | base64 | tr -d '/+=')-7"
docker run -d --name "$CMS" -u 0 -p "127.0.0.1:$PORT:8080" -e E2E_PW -e DATA_DIR=/t/data -e CONTENT_DIR=/t/content -e RELEASES_DIR=/t/releases -e PORT=3000 -e "SITE_URL=http://localhost:$PORT" \
  -v "$C20_ROOT/cms:/app/cms:ro" -v "$C20_ROOT/scripts:/app/scripts:ro" -v "$C20_ROOT/src/lib:/app/src/lib:ro" -v "$C20_ROOT/src/i18n:/app/src/i18n:ro" -v "$C20_ROOT/tools/c20/f17-seed.mjs:/seed.mjs:ro" -v "$VOL:/d:ro" "$C20_IMG" bash -ec '
  mkdir -p /t/data /t/releases && cp -r /d/src/content/recipes /t/content && node --disable-warning=ExperimentalWarning /seed.mjs && exec node --disable-warning=ExperimentalWarning cms/server.mjs' >/dev/null
for i in $(seq 90); do docker logs "$CMS" 2>&1 | grep -q 'слуша на порт' && break; sleep 1; done
docker run -d --name "$WEB" --network "container:$CMS" -v "$C20_ROOT/tools:/t:ro" -v "$VOL:/d:ro" "$C20_IMG" bash -c 'node /t/c20/serve.mjs /d/dist 8081 & exec node /t/c20/local-proxy.mjs' >/dev/null
echo "Сайт: http://localhost:$PORT/bg/   Администрация: http://localhost:$PORT/admin"
echo "Пробен потребител: purvi@example.invalid  парола: $E2E_PW"
echo "Собственик на администрацията (паролата я пишете Вие): docker exec -it $CMS node --disable-warning=ExperimentalWarning cms/cli.mjs create-owner --email=owner@example.invalid"
echo "Спиране: bash tools/c20/local.sh stop"
