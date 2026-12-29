#!/usr/bin/env bash
# F07 с ВКЛЮЧЕН адаптер: копие на сайта с ENABLE_ASSIST=1, истинската администрация и ЛОКАЛЕН фалшив доставчик в същия временен контейнер. Никаква заявка навън.
# Употреба: bash tools/c20/f07-ai.sh [chromium|firefox|webkit|all]. Преди това: C20_SUFFIX=-assist ENABLE_ASSIST=1 bash tools/c20/build.sh mini
set -euo pipefail; export C20_SUFFIX=-assist; . "$(dirname "$0")/env.sh"; WHICH="${1:-chromium}"; [ "$WHICH" = all ] && WHICH="chromium firefox webkit"
NAME=f07-ai; RUN="${C20_RUN:-$(date -u +%Y%m%dT%H%M%SZ)}"; OUT="$C20_ROOT/reports/cooking-20/$RUN/$NAME"; mkdir -p "$OUT"; CMS="c20-cms-$C20_TAG-$NAME-$$"; rc=0
GOT="$(docker run --rm -v "c20-dist-$C20_TAG:/d:ro" "$C20_IMG" cat /d/mark 2>/dev/null || true)"; [ "$GOT" = "$(code_mark)" ] || { echo "Сглобеният сайт е от друг код. Първо: C20_SUFFIX=-assist ENABLE_ASSIST=1 bash tools/c20/build.sh mini"; exit 4; }
docker image inspect c20-e2e >/dev/null 2>&1 || docker build -q -t c20-e2e "$C20_ROOT/tools/c20" >/dev/null
trap 'docker rm -f "$CMS" >/dev/null 2>&1 || true' EXIT
for b in $WHICH; do
  docker rm -f "$CMS" >/dev/null 2>&1 || true
  # ключът е измислен; --internal мрежа: контейнерът няма достъп навън
  docker network inspect c20-f07-internal >/dev/null 2>&1 || docker network create --internal c20-f07-internal >/dev/null
  docker run -d --name "$CMS" --network c20-f07-internal -u 0 -e DATA_DIR=/t/data -e CONTENT_DIR=/t/content -e RELEASES_DIR=/t/releases -e PORT=3000 -e SITE_URL=http://localhost:8080 \
    -e ENABLE_ASSIST=1 -e ASSIST_PROVIDER=claude -e ASSIST_API_KEY=proba-klyuch-samo-za-testa-0001 -e ASSIST_MONTHLY_USD=3 -e ASSIST_TIMEOUT_MS=2500 -e ASSIST_PER_VISITOR_HOUR=200 -e ASSIST_BASE_URL=http://127.0.0.1:3100 \
    -v "$C20_ROOT/cms:/app/cms:ro" -v "$C20_ROOT/scripts:/app/scripts:ro" -v "$C20_ROOT/src/lib:/app/src/lib:ro" -v "$C20_ROOT/src/i18n:/app/src/i18n:ro" -v "$C20_ROOT/tools/c20:/f07:ro" -v "c20-dist-$C20_TAG:/d:ro" "$C20_IMG" bash -ec '
    mkdir -p /t/data /t/releases && cp -r /d/src/content/recipes /t/content && node --disable-warning=ExperimentalWarning /f07/f07-versions.mjs && { node /f07/f07-fake.mjs & } && exec node --disable-warning=ExperimentalWarning cms/server.mjs' >/dev/null
  for i in $(seq 60); do docker logs "$CMS" 2>&1 | grep -q 'слуша на порт' && break; sleep 1; done
  echo "== $NAME / $b"; docker logs "$CMS" 2>&1 | grep -E 'версии|\[assist\]' || { docker logs "$CMS" 2>&1 | tail -8; rc=1; continue; }
  docker run --rm --ipc=host --network "container:$CMS" -e BASE=http://localhost:8080 -e BROWSER="$b" -e OUT=/out -v "$C20_ROOT/tools:/t:ro" -v "c20-dist-$C20_TAG:/d:ro" -v "$OUT:/out" c20-e2e bash -c '
    cp -r /t/c20/e2e /e/s; node /t/c20/serve.mjs /d/dist 8081 & node /t/c20/f17-proxy.mjs & sleep 1.5; cd /e/s && node f07-ai.mjs' || { rc=1; docker logs "$CMS" 2>&1 | tail -5; }
  if docker logs "$CMS" 2>&1 | grep -qE 'proba-klyuch|мекици'; then echo "FAIL ключ или въпрос в журнала"; rc=1; fi
done
docker rm -f "$CMS" >/dev/null 2>&1 || true; docker network rm c20-f07-internal >/dev/null 2>&1 || true
exit $rc
