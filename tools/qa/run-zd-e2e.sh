#!/usr/bin/env bash
# Пуска един браузърен сценарий върху чиста изолирана среда (отделен набор контейнери). Употреба: bash tools/qa/run-zd-e2e.sh "<сценарий.mjs> [още.mjs]" [повторения]   (няколко сценария вървят един след друг върху същата среда)
set -uo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 CMS_TEST_IMAGE="${CMS_TEST_IMAGE:-recipes-cms:v6qa}" QA_OUT="${QA_OUT:-qa-output/zd2}" QA_PREFIX="${QA_PREFIX:-acs-qa2}" QA_PORT="${QA_PORT:-3110}" QA_SITE_PORT="${QA_SITE_PORT:-3111}"
W=$(cygpath -m "$(pwd)" 2>/dev/null || pwd); S="$1"; RUNS="${2:-1}"; fail=0
for r in $(seq 1 "$RUNS"); do
  bash tools/qa/v6-env.sh down >/dev/null 2>&1
  bash tools/qa/v6-env.sh seed >/dev/null 2>&1 || { echo "seed падна"; exit 1; }
  docker run --rm --user root -v "${CMS_DIR:-$W/cms}:/app/cms:ro" -v "$W/tools:/app/tools:ro" -v "$W/src/lib:/app/src/lib:ro" -v "$W/src/i18n:/app/src/i18n:ro" -v $QA_PREFIX-data:/data -v $QA_PREFIX-releases:/releases -v $QA_PREFIX-content:/app/src/content/recipes -v "$W/$QA_OUT:/qa-out" -e QA_LONG_LIST -e DATA_DIR=/data -e RELEASES_DIR=/releases -w /app "$CMS_TEST_IMAGE" node --disable-warning=ExperimentalWarning tools/qa/zd-seed.mjs /qa-out/.qa-password >/dev/null || { echo "zd-seed падна"; exit 1; }
  bash tools/qa/v6-env.sh up >/dev/null; sleep 4
  docker run --rm --shm-size=1g --add-host=host.docker.internal:host-gateway -v "$W/tools/qa:/qa/t" -v "$W/$QA_OUT:/out" -e BASE=http://host.docker.internal:$QA_PORT -e SITE=http://host.docker.internal:$QA_SITE_PORT -e PART -e GROUP -e ONLY -e RUN="$r" -e OUT=/out -e ROLE="${ROLE:-owner}" \
    -e E2E_ADMIN_EMAIL="qa-${ROLE:-owner}@example.invalid" -e E2E_ADMIN_PASSWORD="$(cat "$QA_OUT/.qa-password")" -e SLUG="${SLUG:-qa-recipe-b}" "${QA_IMAGE:-recipes-qa:latest}" sh -c "rc=0; for s in $S; do echo == \$s; node /qa/t/\$s || rc=1; done; exit \$rc" || fail=1
  if [ -n "${RESTART_PHASE:-}" ]; then   # пресъздаване на CMS контейнера върху същите томове, после фаза 2 на същия сценарий
    echo "== пресъздаване на контейнера"; old=$(docker inspect -f '{{.Id}}' $QA_PREFIX-cms); docker rm -f $QA_PREFIX-cms $QA_PREFIX-site >/dev/null; bash tools/qa/v6-env.sh up >/dev/null; sleep 4
    [ "$(docker inspect -f '{{.Id}}' $QA_PREFIX-cms)" != "$old" ] && echo "  нов контейнер" || fail=1
    docker run --rm --shm-size=1g --add-host=host.docker.internal:host-gateway -v "$W/tools/qa:/qa/t" -v "$W/$QA_OUT:/out" -e BASE=http://host.docker.internal:$QA_PORT -e SITE=http://host.docker.internal:$QA_SITE_PORT -e PART -e GROUP -e ONLY -e RUN="$r" -e PHASE=2 -e OUT=/out -e ROLE="${ROLE:-owner}" \
      -e E2E_ADMIN_EMAIL=qa-owner@example.invalid -e E2E_ADMIN_PASSWORD="$(cat "$QA_OUT/.qa-password")" "${QA_IMAGE:-recipes-qa:latest}" node /qa/t/$RESTART_PHASE || fail=1
  fi
done
exit $fail
