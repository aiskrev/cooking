#!/usr/bin/env bash
# F16 при записани проби: сглобява малкия набор с ТЕСТОВ _origin.json (измислени проби, само в отделен том) и проверява страницата в браузър.
# bash tools/c20/f16-states.sh [chromium|firefox|webkit|all]    Томът c20-dist-<папка>-f16 се трие накрая; обикновеният build не се пипа.
set -euo pipefail; . "$(dirname "$0")/env.sh"; VOL="c20-dist-$C20_TAG-f16"; trap 'docker volume rm -f "$VOL" >/dev/null 2>&1 || true' EXIT
MARK="$(code_mark)"
docker run --rm -u 0 -e SET=mini -e NODE_OPTIONS=--max-old-space-size=5000 --cpus "${CPUS:-4}" -v "$C20_ROOT:/m:ro" -v c20-content:/c:ro -v "$VOL:/out" \
  --mount type=volume,src=cooking-mobile-astro,dst=/app/node_modules/.astro/assets,volume-subpath=assets "$C20_IMG" bash -c '
  bash /m/tools/c20/prep.sh && cd /w && node --disable-warning=ExperimentalWarning tools/c20/f16-fixture.mjs && (npm run build > /tmp/b.log 2>&1 || { tail -40 /tmp/b.log; exit 1; }) && rm -rf /out/dist && cp -r dist /out/dist && echo '"$MARK"' > /out/mark'
sed "s/c20-dist-\$C20_TAG/$VOL/g" "$(dirname "$0")/e2e.sh" > "$(dirname "$0")/.f16-e2e.sh"; trap 'docker volume rm -f "$VOL" >/dev/null 2>&1 || true; rm -f "$(dirname "$0")/.f16-e2e.sh"' EXIT
bash "$(dirname "$0")/.f16-e2e.sh" tools/c20/e2e/f16-states.mjs "${1:-chromium}"
