#!/usr/bin/env bash
# bash tools/c20/perf.sh <изход> [том или папка с dist] [преди]   напр.: perf.sh posle; perf.sh predi c20-dist-osnova; perf.sh posle "" predi
# Записва reports/quality/perf-<изход>.json (извън Git); с <преди> показва и разликата. По подразбиране – томът на тази работна папка.
set -euo pipefail; . "$(dirname "$0")/env.sh"; NAME="$1"; SRC="${2:-c20-dist-$C20_TAG}"; B="${3:-}"; mkdir -p "$C20_ROOT/reports/quality"
docker image inspect c20-e2e >/dev/null 2>&1 || docker build -q -t c20-e2e "$(dirname "$0")" >/dev/null
docker run --rm --ipc=host -v "$C20_ROOT/tools/c20:/t:ro" -v "$SRC:/d:ro" -v "$C20_ROOT/reports/quality:/out" c20-e2e bash -c 'mkdir -p /e/p && cp /t/perf.mjs /t/serve.mjs /e/p/ && cd /e/p && D=/d/dist; [ -d $D ] || D=/d; node perf.mjs $D --json "/out/perf-$1.json" ${2:+--before "/out/perf-$2.json"}' _ "$NAME" "$B"
