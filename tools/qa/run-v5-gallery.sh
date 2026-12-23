#!/usr/bin/env bash
# Браузърен приемен тест на галерията (v5) в ИЗОЛИРАНА среда: празна папка за рецептите, временна база, две тестови рецепти.
# Всяко повторение започва от чисти данни. Не докосва src/content/recipes, производствената база или сървъра.
# Данните за вход се генерират тук и не се отпечатват.   bash tools/qa/run-v5-gallery.sh [брой повторения=3]
set -euo pipefail
cd "$(dirname "$0")/../.."
ROOT=$(pwd); W=$(cygpath -w "$ROOT" 2>/dev/null || echo "$ROOT")
RUNS=${1:-3}
IMG=${CMS_TEST_IMAGE:-recipes-cms:prod}
QA=${QA_IMAGE:-recipes-qa:latest}
NET=acs-v5-gallery-$$
OUTD=$(mktemp -d); OW=$(cygpath -w "$OUTD" 2>/dev/null || echo "$OUTD")
export E2E_ADMIN_EMAIL="owner@example.test"
export E2E_ADMIN_PASSWORD="$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)Aa1!"
export MSYS_NO_PATHCONV=1
cleanup() { docker rm -f "$NET-cms" >/dev/null 2>&1 || true; docker network rm "$NET" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker network create "$NET" >/dev/null
fail=0
for r in $(seq 1 "$RUNS"); do
  echo "=== Повторение $r от $RUNS (чисти тестови данни) ==="
  TMP=$(mktemp -d); TW=$(cygpath -w "$TMP" 2>/dev/null || echo "$TMP"); mkdir -p "$TMP/content" "$TMP/data"   # на Linux папката е на пускащия, затова CMS контейнерът тук е root, както в другите сценарии
  VOLS=(-v "$W/cms:/app/cms" -v "$W/tools:/app/tools" -v "$W/scripts:/app/scripts" -v "$TW/content:/content" -v "$TW/data:/data")
  ENVS=(--user root -e CONTENT_DIR=/content -e DATA_DIR=/data -e MAIL_TRANSPORT=disabled -e SITE_URL=http://cms:3000)
  SEED=(-e CMS_ADMIN_EMAIL="$E2E_ADMIN_EMAIL" -e CMS_ADMIN_PASSWORD="$E2E_ADMIN_PASSWORD")
  docker run --rm "${VOLS[@]}" "${ENVS[@]}" "${SEED[@]}" "$IMG" node tools/qa/seed-admin-fixture.mjs
  docker run --rm "${VOLS[@]}" "${ENVS[@]}" "${SEED[@]}" -e SEED_SLUG=test-vtora-retsepta -e SEED_TITLE='Втора тестова рецепта' -e SEED_HUE=18 -e SEED_PHOTOS=3 "$IMG" node tools/qa/seed-admin-fixture.mjs
  docker rm -f "$NET-cms" >/dev/null 2>&1 || true
  docker run -d --name "$NET-cms" --network "$NET" --network-alias cms "${VOLS[@]}" "${ENVS[@]}" "$IMG" >/dev/null
  for i in $(seq 1 40); do
    docker run --rm --network "$NET" "$QA" node -e "fetch('http://cms:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" && break
    sleep 1
  done
  docker run --rm --network "$NET" -v "$W/tools/qa:/qa/t" -v "$OW:/out" -e BASE=http://cms:3000 -e RUN="$r" \
    -e E2E_ADMIN_EMAIL -e E2E_ADMIN_PASSWORD -e OUT=/out "$QA" node /qa/t/e2e-v5-gallery.mjs || fail=1
  # целостта след всички действия: Markdown, английската версия, регистърът на произхода и файловете съвпадат
  if ! docker exec "$NET-cms" node scripts/validate-recipes.mjs /content >"$OUTD/validate-run$r.txt" 2>&1; then fail=1; echo "НЕУСПЕХ: проверката на рецептите"; fi
  grep -v "Experimental\|trace-warn" "$OUTD/validate-run$r.txt" | tail -4 || true
  docker logs "$NET-cms" 2>&1 | grep -iE 'error|exception' | tail -10 || true
  rm -rf "$TMP" 2>/dev/null || true
done
mkdir -p "$ROOT/docs/admin/v5/evidence"
cp "$OUTD"/v5-run"$RUNS"-*.png "$OUTD"/*.json "$OUTD"/*.txt "$ROOT/docs/admin/v5/evidence/" 2>/dev/null || true   # снимки на екрана – само от последното повторение
exit $fail
