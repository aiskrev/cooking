#!/usr/bin/env bash
# T08: две издания през истинското публикуване на администрацията (cms/cli.mjs build) в отделен том, без да пипа друго.
# bash tools/c20/t08-releases.sh [chromium|firefox|webkit|all]    Томът c20-t08-<папка> остава само с C20_KEEP=1.
set -euo pipefail; . "$(dirname "$0")/env.sh"; VOL="c20-t08-$(basename "$C20_ROOT")"; WHICH="${1:-chromium}"
[ -n "${C20_KEEP:-}" ] || trap 'docker volume rm -f "$VOL" >/dev/null 2>&1 || true' EXIT
if [ -z "${C20_REUSE:-}" ]; then
docker volume rm -f "$VOL" >/dev/null 2>&1 || true
docker run --rm -u 0 -e SET=mini -e APP_DIR=/w -e DATA_DIR=/t/data -e CONTENT_DIR=/w/src/content/recipes -e RELEASES_DIR=/t/releases -e NODE_OPTIONS=--max-old-space-size=5000 --cpus "${CPUS:-5}" \
  -v "$C20_ROOT:/m:ro" -v c20-content:/c:ro -v "$VOL:/t" --mount type=volume,src=cooking-mobile-astro,dst=/app/node_modules/.astro/assets,volume-subpath=assets "$C20_IMG" bash -euo pipefail -c '
  bash /m/tools/c20/prep.sh; cd /w; C=src/content/recipes; mkdir -p /t/data /t/releases
  cms() { node --disable-warning=ExperimentalWarning cms/cli.mjs "$@"; }
  build() { cms build > /tmp/b.log 2>&1 || { tail -5 /tmp/b.log; tail -40 $(ls -t /t/data/logs/build-*.log | head -1); return 1; }; }
  node tools/c20/t08-content.mjs --prepare $C
  build || exit 1; A=$(readlink /t/releases/current); echo "издание A: $A"; [ -n "${T08_LIST:-}" ] && ls $C
  node tools/c20/t08-content.mjs $C /t/x.json
  build || exit 1; B=$(readlink /t/releases/current); echo "издание B: $B"; [ "$A" != "$B" ]
  # счупена рецепта: публикуването се проваля и B остава включено, без следа от третото издание
  cp $C/kozunak/index.md /tmp/k.md; sed -i "s/^title:.*/title: [счупено/" $C/kozunak/index.md; before=$(ls /t/releases | sort | tr "\n" " ")
  if cms build > /tmp/b3.log 2>&1; then echo "FAIL  счупена рецепта се публикува"; exit 1; fi
  [ "$(readlink /t/releases/current)" = "$B" ] && [ "$(ls /t/releases | sort | tr "\n" " ")" = "$before" ] && echo "PASS  проваленото публикуване оставя издание B включено" || { echo "FAIL  след проваленото публикуване"; ls -la /t/releases; exit 1; }
  cp /tmp/k.md $C/kozunak/index.md
  node --disable-warning=ExperimentalWarning tools/c20/t08-check.mjs /t/releases/$A /t/releases/$B $C /t/x.json
  echo "$A" > /t/A; echo "$B" > /t/B'
fi
RUN="${C20_RUN:-$(date -u +%Y%m%dT%H%M%SZ)}"; mkdir -p "$C20_ROOT/reports/cooking-20/$RUN/t08-releases"; [ "$WHICH" = all ] && WHICH="chromium firefox webkit"
docker run --rm --ipc=host -v "$C20_ROOT/tools:/t:ro" -v "$VOL:/v:ro" -v "$C20_ROOT/reports/cooking-20/$RUN/t08-releases:/out" c20-e2e bash -c '
  cp -r /t/c20/e2e /e/s; cp /t/c20/serve.mjs /e/s/; cp /v/x.json /e/s/; cd /e/s; rc=0
  for b in '"$WHICH"'; do ln -sfn /v/releases/$(cat /v/A) /e/now; node serve.mjs /e/now 8080 & P=$!; sleep 1.5; echo "== t08-releases / $b"; NOW=/e/now NEXT=/v/releases/$(cat /v/B) BROWSER=$b OUT=/out node t08-releases.mjs || rc=1; kill $P; wait $P 2>/dev/null || true; done; exit $rc'
