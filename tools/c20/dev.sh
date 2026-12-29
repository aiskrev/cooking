#!/usr/bin/env bash
# Сървър за разработка с истинско съдържание: bash tools/c20/dev.sh <порт> [mini|full]; промените в src/ се виждат след 2–3 s. Спиране: docker stop c20-dev-<порт>
set -euo pipefail; . "$(dirname "$0")/env.sh"; PORT="$1"
docker run -d --rm --name "c20-dev-$PORT" -u 0 -e SET="${2:-mini}" --cpus 3 -p "127.0.0.1:$PORT:4321" -v "$C20_ROOT:/m:ro" -v c20-content:/c:ro \
  --mount type=volume,src=cooking-mobile-astro,dst=/app/node_modules/.astro/assets,volume-subpath=assets "$C20_IMG" bash -c '
  bash /m/tools/c20/prep.sh && cd /w && (while sleep 2; do for x in /m/src/*; do case "$x" in */content|*/assets) ;; *) cp -ru "$x" src/;; esac; done; done) & sleep 1; while [ ! -L /w/node_modules ]; do sleep 1; done; cd /w && npx astro dev --host 0.0.0.0 --port 4321' >/dev/null
for i in $(seq 1 90); do [ "$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/bg/spisak/" || true)" = 200 ] && { echo "готов: http://localhost:$PORT/bg/"; exit 0; }; sleep 2; done; docker logs --tail 30 "c20-dev-$PORT"; exit 1
