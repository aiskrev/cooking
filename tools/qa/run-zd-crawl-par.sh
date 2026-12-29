#!/usr/bin/env bash
# Обход на администрацията (паралелни изпълнения: различни QA_PREFIX/QA_PORT/QA_SITE_PORT/QA_OUT)
# Обход на администрацията за всяка роля, всяка върху чиста изолирана среда. Употреба: bash tools/qa/run-zd-crawl.sh [роли...]
set -uo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 CMS_TEST_IMAGE="${CMS_TEST_IMAGE:-recipes-cms:v6qa}" QA_OUT="${QA_OUT:-qa-output/zd}" QA_PREFIX="${QA_PREFIX:-acs-qa}" QA_PORT="${QA_PORT:-3100}" QA_SITE_PORT="${QA_SITE_PORT:-3101}"
W=$(cygpath -m "$(pwd)")
ROLES=("$@"); [ ${#ROLES[@]} -gt 0 ] || ROLES=(owner admin editor editorpub translator moderator viewer)
for role in "${ROLES[@]}"; do
  bash tools/qa/v6-env.sh down >/dev/null 2>&1
  bash tools/qa/v6-env.sh seed > "$QA_OUT/seed-$role.log" 2>&1 || { echo "seed падна"; tail -8 "$QA_OUT/seed-$role.log"; exit 1; }
  docker run --rm --user root -v "$W/cms:/app/cms:ro" -v "$W/tools:/app/tools:ro" -v "$W/src/lib:/app/src/lib:ro" -v "$W/src/i18n:/app/src/i18n:ro" -v $QA_PREFIX-data:/data -v $QA_PREFIX-releases:/releases -v $QA_PREFIX-content:/app/src/content/recipes -v "$W/$QA_OUT:/qa-out" -e DATA_DIR=/data -e RELEASES_DIR=/releases -w /app "$CMS_TEST_IMAGE" node --disable-warning=ExperimentalWarning tools/qa/zd-seed.mjs /qa-out/.qa-password >/dev/null || { echo "zd-seed падна"; exit 1; }
  bash tools/qa/v6-env.sh up >/dev/null; sleep 4
  docker run --rm --shm-size=1g -v "$W/tools/qa:/qa/t" -v "$W/$QA_OUT:/out" -e BASE=http://host.docker.internal:$QA_PORT -e E2E_ADMIN_PASSWORD="$(cat "$QA_OUT/.qa-password")" -e ROLE="$role" "${QA_IMAGE:-recipes-qa:latest}" node /qa/t/zd-crawl.mjs 2>&1 | tail -40
  docker logs $QA_PREFIX-cms 2>&1 | grep -iE "error|грешка|unhandled" | head -10 > "$QA_OUT/server-$role.log"
done
echo ОБХОДЪТ ПРИКЛЮЧИ
