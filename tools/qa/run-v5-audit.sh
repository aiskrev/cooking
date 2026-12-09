#!/usr/bin/env bash
# Строг одит на администрацията v5 в ИЗОЛИРАНА среда: празна папка за рецепти, временна база, одитни рецепти и потребители за всички роли.
# Всяко повторение започва от чисти данни; не докосва src/content/recipes, производствената база или сървъра. Паролата се генерира и не се отпечатва.
#   bash tools/qa/run-v5-audit.sh [брой повторения=1] [изходна папка=qa-output/admin-v5-audit/initial]
set -uo pipefail
cd "$(dirname "$0")/../.."
ROOT=$(pwd); W=$(cygpath -w "$ROOT" 2>/dev/null || echo "$ROOT")
RUNS=${1:-1}
DEST=${2:-qa-output/admin-v5-audit/initial}
IMG=${CMS_TEST_IMAGE:-recipes-cms:prod}
QA=${QA_IMAGE:-recipes-qa:latest}
NET=acs-v5-audit-$$
mkdir -p "$ROOT/$DEST"; OUTD="$ROOT/$DEST"; OW=$(cygpath -w "$OUTD" 2>/dev/null || echo "$OUTD")
export E2E_ADMIN_EMAIL="owner@example.test"
export E2E_ADMIN_PASSWORD="$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)Aa1!"
export MSYS_NO_PATHCONV=1
cleanup() { docker rm -f "$NET-cms" >/dev/null 2>&1 || true; docker network rm "$NET" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker network create "$NET" >/dev/null
fail=0
waitup() { for i in $(seq 1 40); do docker run --rm --network "$NET" "$QA" node -e "fetch('http://cms:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" && return 0; sleep 1; done; return 1; }
for r in $(seq 1 "$RUNS"); do
  echo "=== Одит, повторение $r от $RUNS (чисти тестови данни) ==="
  TMP=$(mktemp -d); TW=$(cygpath -w "$TMP" 2>/dev/null || echo "$TMP"); mkdir -p "$TMP/content" "$TMP/data"
  VOLS=(-v "$W/cms:/app/cms" -v "$W/tools:/app/tools" -v "$W/scripts:/app/scripts" -v "$TW/content:/content" -v "$TW/data:/data")
  ENVS=(-e CONTENT_DIR=/content -e DATA_DIR=/data -e MAIL_TRANSPORT=disabled -e SITE_URL=http://cms:3000)
  docker run --rm "${VOLS[@]}" "${ENVS[@]}" -e CMS_ADMIN_EMAIL="$E2E_ADMIN_EMAIL" -e CMS_ADMIN_PASSWORD="$E2E_ADMIN_PASSWORD" "$IMG" node tools/qa/seed-audit-fixtures.mjs || { fail=1; continue; }
  cp "$TMP/data/audit-seed.json" "$OUTD/audit-seed.json"
  docker rm -f "$NET-cms" >/dev/null 2>&1 || true
  docker run -d --name "$NET-cms" --network "$NET" --network-alias cms "${VOLS[@]}" "${ENVS[@]}" "$IMG" >/dev/null
  waitup || { echo "CMS не стартира"; fail=1; continue; }
  QARUN=(docker run --rm --network "$NET" --shm-size=1g -v "$W/tools/qa:/qa/t" -v "$OW:/out" -e BASE=http://cms:3000 -e RUN="$r" -e ONLY="${ONLY:-}" -e E2E_ADMIN_EMAIL -e E2E_ADMIN_PASSWORD -e OUT=/out "$QA")
  "${QARUN[@]}" env PHASE=main node /qa/t/audit-v5.mjs 2>&1 | tee "$OUTD/audit-main-run$r.log" || true
  echo "--- рестарт на CMS ---"
  docker restart "$NET-cms" >/dev/null; waitup || fail=1
  "${QARUN[@]}" env PHASE=post node /qa/t/audit-v5.mjs 2>&1 | tee "$OUTD/audit-post-run$r.log" || true
  docker exec "$NET-cms" node tools/qa/audit-integrity.mjs /data/integrity.json >"$OUTD/integrity-run$r.txt" 2>&1 || fail=1
  cp "$TMP/data/integrity.json" "$OUTD/integrity-run$r.json" 2>/dev/null || true
  docker exec "$NET-cms" node scripts/validate-recipes.mjs /content >"$OUTD/validate-run$r.txt" 2>&1 || { fail=1; echo "НЕУСПЕХ: проверката на рецептите"; }
  tail -3 "$OUTD/integrity-run$r.txt"; grep -v "Experimental\|trace-warn" "$OUTD/validate-run$r.txt" | tail -3 || true
  docker logs "$NET-cms" >"$OUTD/cms-log-run$r.txt" 2>&1 || true
  grep -q '"FAIL"' "$OUTD/audit-main-run$r.json" "$OUTD/audit-post-run$r.json" 2>/dev/null && fail=1
  rm -rf "$TMP" 2>/dev/null || true
done
exit $fail
