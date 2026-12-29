#!/usr/bin/env bash
# Сглобява сайта в том c20-dist-<папка>. Употреба: bash tools/c20/build.sh [mini|full]   (mini ≈ 1–2 мин, full ≈ 8 мин и до 5 GB памет – по едно наведнъж)
set -euo pipefail; . "$(dirname "$0")/env.sh"; SET="${1:-mini}"; MARK="$(code_mark)"
docker run --rm -u 0 -e SET="$SET" -e MARK="$MARK" -e ENABLE_EBAG_SYNC="${ENABLE_EBAG_SYNC:-}" -e ENABLE_ASSIST="${ENABLE_ASSIST:-}" -e INDEXABLE="${INDEXABLE:-}" ${SITE_URL:+-e "SITE_URL=$SITE_URL"} -e NODE_OPTIONS=--max-old-space-size=5000 --cpus "${CPUS:-6}" -v "$C20_ROOT:/m:ro" -v c20-content:/c:ro -v "c20-dist-$C20_TAG:/out" \
  --mount type=volume,src=cooking-mobile-astro,dst=/app/node_modules/.astro/assets,volume-subpath=assets "$C20_IMG" bash -c '
  bash /m/tools/c20/prep.sh && cd /w && s=$SECONDS && if npm run build > /tmp/b.log 2>&1; then rm -rf /out/dist /out/src && cp -r dist /out/dist && mkdir -p /out/src/content && cp -r src/content/recipes /out/src/content/ && cp /tmp/b.log /out/build.log; echo $MARK > /out/mark; echo "сглобяване ('"$SET"'): $((SECONDS-s)) s, $(find dist -name "*.html" | wc -l) страници"; else tail -40 /tmp/b.log; exit 1; fi'
