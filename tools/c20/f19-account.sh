#!/usr/bin/env bash
# F19 и T07: сглобеният сайт и истинската администрация на един адрес, два измислени профила, две отделни браузърни среди. Временни данни.
# Употреба: bash tools/c20/f19-account.sh <f19-sync|t07-two-clients> [chromium|firefox|webkit|all]. Преди това: bash tools/c20/build.sh mini
set -euo pipefail; . "$(dirname "$0")/env.sh"; NAME="$1"; WHICH="${2:-chromium}"; [ "$WHICH" = all ] && WHICH="chromium firefox webkit"
RUN="${C20_RUN:-$(date -u +%Y%m%dT%H%M%SZ)}"; OUT="$C20_ROOT/reports/cooking-20/$RUN/$NAME"; mkdir -p "$OUT"; CMS="c20-cms-$C20_TAG-$NAME-${WHICH// /}-$$"; rc=0
GOT="$(docker run --rm -v "c20-dist-$C20_TAG:/d:ro" "$C20_IMG" cat /d/mark 2>/dev/null || true)"; [ "$GOT" = "$(code_mark)" ] || { echo "Сглобеният сайт е от друг код. Първо: bash tools/c20/build.sh mini"; exit 4; }
docker image inspect c20-e2e >/dev/null 2>&1 || docker build -q -t c20-e2e "$C20_ROOT/tools/c20" >/dev/null
trap 'docker rm -f "$CMS" >/dev/null 2>&1 || true' EXIT
for b in $WHICH; do
  export E2E_PW="Проба-$(head -c 18 /dev/urandom | base64 | tr -d '/+=')-7"; docker rm -f "$CMS" >/dev/null 2>&1 || true
  docker run -d --name "$CMS" -u 0 -e E2E_PW -e DATA_DIR=/t/data -e CONTENT_DIR=/t/content -e RELEASES_DIR=/t/releases -e PORT=3000 -e SITE_URL=http://localhost:8080 \
    -v "$C20_ROOT/cms:/app/cms:ro" -v "$C20_ROOT/scripts:/app/scripts:ro" -v "$C20_ROOT/src/lib:/app/src/lib:ro" -v "$C20_ROOT/src/i18n:/app/src/i18n:ro" -v "$C20_ROOT/tools/c20/f17-seed.mjs:/seed.mjs:ro" -v "c20-dist-$C20_TAG:/d:ro" "$C20_IMG" bash -ec '
    mkdir -p /t/data /t/releases && cp -r /d/src/content/recipes /t/content && node --disable-warning=ExperimentalWarning /seed.mjs && exec node --disable-warning=ExperimentalWarning cms/server.mjs' >/dev/null
  for i in $(seq 60); do docker logs "$CMS" 2>&1 | grep -q 'слуша на порт' && break; sleep 1; done
  echo "== $NAME / $b"
  docker run --rm --ipc=host --network "container:$CMS" -e E2E_PW -e BASE=http://localhost:8080 -e BROWSER="$b" -e OUT=/out -v "$C20_ROOT/tools:/t:ro" -v "c20-dist-$C20_TAG:/d:ro" -v "$OUT:/out" c20-e2e bash -c '
    cp -r /t/c20/e2e /e/s && node /t/c20/serve.mjs /d/dist 8081 & node /t/c20/f17-proxy.mjs & sleep 1.5; cd /e/s && node '"$NAME"'.mjs' || { rc=1; docker logs "$CMS" 2>&1 | tail -5; }
done
exit $rc
