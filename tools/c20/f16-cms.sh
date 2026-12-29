#!/usr/bin/env bash
# F16 в истинския редактор: пуска администрацията с измислена рецепта в отделен контейнер без отворен порт и я проверява с Chromium.
# bash tools/c20/f16-cms.sh   (образът за администрацията: CMS_TEST_IMAGE, по подразбиране recipes-cms:latest)
set -euo pipefail; . "$(dirname "$0")/env.sh"; NAME="c20-f16-cms-$C20_TAG"; OUT="$C20_ROOT/reports/cooking-20/${C20_RUN:-$(date -u +%Y%m%dT%H%M%SZ)}/f16-cms"; mkdir -p "$OUT"
trap 'docker rm -f "$NAME" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$NAME" -v "$C20_ROOT/cms:/app/cms:ro" -v "$C20_ROOT/scripts:/app/scripts:ro" -v "$C20_ROOT/src/content.config.ts:/app/src/content.config.ts:ro" -v "$C20_ROOT/src/lib:/app/src/lib:ro" -v "$C20_ROOT/src/i18n:/app/src/i18n:ro" -v "$C20_ROOT/tools/c20:/app/c20:ro" \
  -w /app "${CMS_TEST_IMAGE:-recipes-cms:latest}" node --disable-warning=ExperimentalWarning c20/f16-cms-server.mjs >/dev/null
for _ in $(seq 1 40); do docker logs "$NAME" 2>&1 | grep -q готово && break; sleep 0.5; done
docker logs "$NAME" 2>&1 | grep -q готово || { echo "Администрацията не тръгна:"; docker logs "$NAME" 2>&1 | tail -15; exit 1; }
docker run --rm --ipc=host --network "container:$NAME" -e BASE=http://localhost:8080 -e BROWSER=chromium -e OUT=/out -v "$C20_ROOT/tools:/t:ro" -v "$OUT:/out" c20-e2e bash -c 'cp -r /t/c20/e2e /e/s && cd /e/s && echo "== f16-cms / chromium" && node f16-cms.mjs' || { docker logs "$NAME" 2>&1 | tail -8; exit 1; }
