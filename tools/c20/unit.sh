#!/usr/bin/env bash
# Тестове на чистата логика: bash tools/c20/unit.sh [tests/файл.test.mjs …]; без аргументи – всички в tests/ с пълното съдържание
set -euo pipefail; . "$(dirname "$0")/env.sh"; cd "$(dirname "$0")/../.."
if [ $# -gt 0 ]; then docker run --rm -u 0 -v "$C20_ROOT:/m:ro" -v c20-content:/c:ro -w /m "$C20_IMG" sh -c 'ln -s /app/node_modules /node_modules; exec node --disable-warning=ExperimentalWarning --test "$@"' _ "$@"
else docker run --rm -u 0 -v "$C20_ROOT:/m:ro" -v c20-content:/c:ro "$C20_IMG" bash -c 'bash /m/tools/c20/prep.sh && cd /w && node --disable-warning=ExperimentalWarning --test tests/*.test.mjs'; fi
