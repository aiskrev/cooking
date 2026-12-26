#!/usr/bin/env bash
# Проверка на качеството със сглобения сайт от тома на тази папка: bash tools/c20/quality.sh [аргументи на scripts/quality/cli.mjs]
# С --full-content се ползват всички рецепти и снимки (том c20-content) без сглобен сайт. Файловете за --json/--csv/--cache: в /out (reports/quality, извън Git).
# --write-baseline записва scripts/quality/baseline.json в работната папка.
set -euo pipefail; . "$(dirname "$0")/env.sh"; mkdir -p "$C20_ROOT/reports/quality"
WHERE="--content /d/src/content/recipes --dist /d/dist"; [ "${1:-}" = --full-content ] && { shift; WHERE="--content /c/recipes --dist /nyama"; }
case "${1:-}" in list|live) WHERE="";; esac
docker run --rm -u 0 --cpus "${CPUS:-6}" -v "$C20_ROOT:/m:ro" -v "$C20_ROOT/reports/quality:/out" -v "$C20_ROOT/scripts/quality:/q" -v c20-content:/c:ro -v "c20-dist-$C20_TAG:/d:ro" "$C20_IMG" bash -c '
  mkdir -p /w && cd /w && cp -r /m/scripts /m/package.json .; mkdir -p src docs/roadmap apps/mobile; for x in /m/src/*; do case "$x" in */content|*/assets) ;; *) cp -r "$x" src/;; esac; done; cp -r /m/docs/roadmap/cooking-20 docs/roadmap/ && cp -r /m/apps/mobile/scripts /m/apps/mobile/src apps/mobile/; ln -s /app/node_modules node_modules; W="'"$WHERE"'"
  set -- "$@"; case " $* " in *" --write-baseline "*) set -- "$@" --baseline /q/baseline.json;; esac
  case "${1:-}" in list|live) exec node --disable-warning=ExperimentalWarning scripts/quality/cli.mjs "$@";; esac
  exec node --disable-warning=ExperimentalWarning scripts/quality/cli.mjs run $W "$@"' _ "$@"
