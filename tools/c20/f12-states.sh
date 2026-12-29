#!/usr/bin/env bash
# F12: сглобява малкия набор с ТЕСТОВ _regions.json (измислени потвърждения, само в отделен том) и проверява картата в браузър.
# bash tools/c20/f12-states.sh [chromium|firefox|webkit|all] [f12-bulgaria|t06-maps]    Томът c20-dist-<папка>-f12-<браузър> се трие накрая; обикновеният build не се пипа.
set -euo pipefail; . "$(dirname "$0")/env.sh"; WHICH="${1:-chromium}"; NAME="${2:-f12-bulgaria}"; SUF="-$NAME-${WHICH%% *}"; VOL="c20-dist-$C20_TAG$SUF"
trap 'docker volume rm -f "$VOL" >/dev/null 2>&1 || true' EXIT
docker run --rm -u 0 -e SET=mini -e NODE_OPTIONS=--max-old-space-size=5000 --cpus "${CPUS:-4}" -v "$C20_ROOT:/m:ro" -v c20-content:/c:ro -v "$VOL:/out" \
  --mount type=volume,src=cooking-mobile-astro,dst=/app/node_modules/.astro/assets,volume-subpath=assets "$C20_IMG" bash -c '
  bash /m/tools/c20/prep.sh && cd /w && node tools/c20/f12-fixture.mjs && (npm run build > /tmp/b.log 2>&1 || { tail -40 /tmp/b.log; exit 1; }) && rm -rf /out/dist && cp -r dist /out/dist && echo '"$(code_mark)"' > /out/mark'
C20_SUFFIX="$SUF" bash "$(dirname "$0")/e2e.sh" "tools/c20/e2e/$NAME.mjs" "$WHICH"
