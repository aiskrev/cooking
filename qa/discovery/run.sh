#!/bin/sh
# Запуск на тестовете в образа recipes-qa (там са Chromium, Playwright и axe-core):  sh qa/discovery/run.sh e2e.mjs [ONLY=...]
# Примери:  BASE=http://localhost:4321 sh qa/discovery/run.sh e2e.mjs
script="$1"; shift
docker run --rm -e BASE="${BASE:-http://localhost:4321}" -e ONLY="${ONLY:-}" -e WIDTHS="${WIDTHS:-}" -e TAG -e STATES -e URLS -e RUNS -e FORM -e WIDTH -e LOC -e RAW -v "$(pwd)/qa/discovery:/t" -v "$(pwd)/qa-output/discovery:/out" recipes-qa sh -c "cp /t/$script /qa/$script && cd /qa && node $script"
