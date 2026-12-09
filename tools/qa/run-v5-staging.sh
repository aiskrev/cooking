#!/usr/bin/env bash
# Изолирано „стейджинг“ публикуване + резервно копие и възстановяване. Нищо от производството не се ползва:
# одитните рецепти се монтират като src/content/recipes само в този временен контейнер; версията на сайта се сглобява
# във временна папка. Паролата се генерира и не се отпечатва.   bash tools/qa/run-v5-staging.sh [изходна папка]
set -uo pipefail
cd "$(dirname "$0")/../.."
ROOT=$(pwd); W=$(cygpath -w "$ROOT" 2>/dev/null || echo "$ROOT")
DEST=${1:-qa-output/admin-v5-audit/staging}
IMG=${CMS_TEST_IMAGE:-recipes-cms:prod}
QA=${QA_IMAGE:-recipes-qa:latest}
NET=acs-v5-staging-$$
mkdir -p "$ROOT/$DEST"; OUTD="$ROOT/$DEST"; OW=$(cygpath -w "$OUTD" 2>/dev/null || echo "$OUTD")
export E2E_ADMIN_EMAIL="owner@example.test"
export E2E_ADMIN_PASSWORD="$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)Aa1!"
export MSYS_NO_PATHCONV=1
cleanup() { docker rm -f "$NET-cms" "$NET-web" >/dev/null 2>&1 || true; docker network rm "$NET" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker network create "$NET" >/dev/null
TMP=$(mktemp -d); TW=$(cygpath -w "$TMP" 2>/dev/null || echo "$TMP"); mkdir -p "$TMP/content" "$TMP/data"
fail=0
# 1) тестови данни (скриптът отказва папка src/content/recipes – затова се генерират в /content)
docker run --rm -v "$W/cms:/app/cms" -v "$W/tools:/app/tools" -v "$W/scripts:/app/scripts" -v "$TW/content:/content" -v "$TW/data:/data" \
  -e CONTENT_DIR=/content -e DATA_DIR=/data -e CMS_ADMIN_EMAIL="$E2E_ADMIN_EMAIL" -e CMS_ADMIN_PASSWORD="$E2E_ADMIN_PASSWORD" "$IMG" node tools/qa/seed-audit-fixtures.mjs || exit 1
# 2) CMS, в който сайтът се сглобява от тези рецепти (src от работното копие, рецептите – само одитните)
VOLS=(-v "$W/cms:/app/cms" -v "$W/tools:/app/tools" -v "$W/scripts:/app/scripts" -v "$W/src:/app/src" -v "$TW/content:/app/src/content/recipes" -v "$TW/data:/data")
ENVS=(-e CONTENT_DIR=/app/src/content/recipes -e DATA_DIR=/data -e RELEASES_DIR=/data/releases -e MAIL_TRANSPORT=disabled -e SITE_URL=http://cms:3000)
start() { docker rm -f "$NET-cms" >/dev/null 2>&1; docker run -d --name "$NET-cms" --network "$NET" --network-alias cms "${VOLS[@]}" "${ENVS[@]}" "$IMG" >/dev/null;
  for i in $(seq 1 60); do docker run --rm --network "$NET" "$QA" node -e "fetch('http://cms:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" && return 0; sleep 1; done; return 1; }
QARUN() { docker run --rm --network "$NET" -v "$W/tools/qa:/qa/t" -v "$OW:/out" -e BASE=http://cms:3000 -e E2E_ADMIN_EMAIL -e E2E_ADMIN_PASSWORD -e OUT=/out "$QA" env PHASE="$1" node /qa/t/staging-v5.mjs; }
OWNER() { docker run --rm --network "$NET" --shm-size=1g -v "$W/tools/qa:/qa/t" -v "$OW:/out" -e BASE=http://cms:3000 -e WEB=http://web:8080 -e E2E_ADMIN_EMAIL -e E2E_ADMIN_PASSWORD -e OUT=/out "$QA" env PHASE="$1" node /qa/t/owner-scenario-v5.mjs 2>&1 | tee "$OUTD/owner-$1.log"; return "${PIPESTATUS[0]}"; }
start || { echo "CMS не стартира"; exit 1; }
# сглобената версия се сервира от отделен статичен сървър (само за четене), за да се отвори в браузъра като публична страница
docker run -d --name "$NET-web" --network "$NET" --network-alias web -v "$TW/data:/data:ro" -v "$W/tools/qa:/qa/t:ro" "$QA" node /qa/t/static-serve.mjs /data/releases/current 8080 >/dev/null
echo "=== §43 Сценарий на собственика, стъпки 1–33 (интерфейс) ==="
OWNER owner1 || fail=1
echo "=== Рестарт на изолирания CMS (стъпка 34) ==="
docker restart "$NET-cms" >/dev/null; for i in $(seq 1 60); do docker run --rm --network "$NET" "$QA" node -e "fetch('http://cms:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" && break; sleep 1; done
echo "=== Стъпки 35–42: трайност, публикуване в стейджинг, публични страници, журнал ==="
OWNER owner2 || fail=1
echo "=== Стъпки 43–44: контролни суми на оригиналите и препратки ==="
docker exec "$NET-cms" node tools/qa/audit-integrity.mjs /data/integrity-staging.json >"$OUTD/owner-integrity.txt" 2>&1 || fail=1
cp "$TMP/data/integrity-staging.json" "$OUTD/owner-integrity.json" 2>/dev/null || true
docker exec "$NET-cms" node scripts/validate-recipes.mjs /app/src/content/recipes >"$OUTD/owner-validate.txt" 2>&1 || fail=1
tail -2 "$OUTD/owner-integrity.txt"
docker cp "$NET-cms:/data/logs" "$OUTD/logs" >/dev/null 2>&1 || cp -r "$TMP/data/logs" "$OUTD/logs" 2>/dev/null || true
# 3) сглобената страница: редът на снимките (по описанието – имената на файловете се сменят при сглобяването)
docker exec -i "$NET-cms" node - <<'EOF' > "$OUTD/staging-built.json" || fail=1
const fs = require('node:fs'), path = require('node:path');
const root = fs.realpathSync('/data/releases/current');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name === 'index.html' ? [path.join(d, e.name)] : []);
const pages = walk(root).filter((f) => fs.readFileSync(f, 'utf8').includes('кадър IMG'));
const out = {};
for (const f of pages) {
  const h = fs.readFileSync(f, 'utf8');
  const alts = [...h.matchAll(/<img[^>]*alt="([^"]*кадър IMG\d\d[^"]*)"/g)].map((m) => m[1]);
  out[path.relative(root, f)] = alts.filter((a, i) => alts.indexOf(a) === i);
}
console.log(JSON.stringify({ root, pages: Object.keys(out).length, order: out }, null, 1));
EOF
# 4) резервно копие → промяна → спиране → възстановяване → проверка
echo "=== Резервно копие и възстановяване ==="
BK=$(docker exec "$NET-cms" node cms/cli.mjs backup --with-content --with-originals 2>/dev/null | grep -o '/data/[^ ]*backups/[0-9]*' | head -1)
echo "копие: ${BK:-НЯМА}" | tee "$OUTD/backup.txt"
docker exec "$NET-cms" node cms/cli.mjs verify-backup "$BK" >>"$OUTD/backup.txt" 2>&1 || fail=1
QARUN mutate || fail=1
docker stop "$NET-cms" >/dev/null
docker run --rm "${VOLS[@]}" "${ENVS[@]}" "$IMG" node cms/cli.mjs restore "$BK" --force --with-content >>"$OUTD/backup.txt" 2>&1 || fail=1
docker start "$NET-cms" >/dev/null; for i in $(seq 1 60); do docker run --rm --network "$NET" "$QA" node -e "fetch('http://cms:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" && break; sleep 1; done
QARUN verify || fail=1
docker exec "$NET-cms" node scripts/validate-recipes.mjs /app/src/content/recipes >"$OUTD/validate-after-restore.txt" 2>&1 || fail=1
grep -v "Experimental\|trace-warn" "$OUTD/validate-after-restore.txt" | tail -2
rm -rf "$TMP" 2>/dev/null || true
exit $fail
