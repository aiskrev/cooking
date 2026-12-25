#!/usr/bin/env bash
# Браузърен сценарий срещу сглобения сайт: bash tools/c20/e2e.sh tools/c20/e2e/<сценарий>.mjs [chromium|firefox|webkit|all]
# Сценарият получава BASE (адреса), BROWSER и OUT (папка за снимки и записи: reports/cooking-20/<run>/<сценарий>, извън Git).
set -euo pipefail; . "$(dirname "$0")/env.sh"; SPEC="$1"; WHICH="${2:-chromium}"; [ "$WHICH" = all ] && WHICH="chromium firefox webkit"
RUN="${C20_RUN:-$(date -u +%Y%m%dT%H%M%SZ)}"; NAME="$(basename "$SPEC" .mjs)"; mkdir -p "$(dirname "$0")/../../reports/cooking-20/$RUN/$NAME"
docker image inspect c20-e2e >/dev/null 2>&1 || docker build -q -t c20-e2e "$(dirname "$0")" >/dev/null
if [ -z "${C20_ANY_BUILD:-}" ]; then GOT="$(docker run --rm -v "c20-dist-$C20_TAG:/d:ro" "$C20_IMG" cat /d/mark 2>/dev/null || true)"; [ "$GOT" = "$(code_mark)" ] || { echo "Сглобеният сайт е от друг код. Първо: bash tools/c20/build.sh mini"; exit 4; }; fi
docker run --rm --ipc=host -v "$C20_ROOT/tools:/t:ro" -v "c20-dist-$C20_TAG:/d:ro" -v "$C20_ROOT/reports/cooking-20/$RUN/$NAME:/out" "${E2E_ARGS[@]:-"-eX=1"}" c20-e2e bash -c '
  cp -r /t/c20/e2e /e/s && node /t/c20/serve.mjs /d/dist 8080 & sleep 1.5; cd /e/s; rc=0
  for b in '"$WHICH"'; do echo "== '"$NAME"' / $b"; BASE="${BASE:-http://localhost:8080}" BROWSER=$b OUT=/out node "'"$NAME"'.mjs" || rc=1; done; exit $rc'
