#!/usr/bin/env bash
# Повтаря сценария за жизнения цикъл N пъти срещу изолираната среда (tools/qa/v6-env.sh up). Паролата се чете от .qa-password и не се записва никъде другаде.
#   bash tools/qa/run-v6-lifecycle.sh [повторения=1] [рецепта=qa-recipe-b]
set -uo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1
RUNS=${1:-1}; SLUG=${2:-qa-recipe-b}; DEST=qa-output/admin-v6-audit/lifecycle
mkdir -p "$DEST"; W=$(cygpath -m "$(pwd)")
PW=$(cat qa-output/admin-v6-audit/.qa-password)
fail=0
for r in $(seq 1 "$RUNS"); do
  echo "=== Жизнен цикъл, повторение $r от $RUNS ($SLUG) ==="
  docker run --rm --shm-size=1g -v "$W/tools/qa:/qa/t" -v "$W/$DEST:/out" \
    -e BASE=http://host.docker.internal:3100 -e SITE=http://host.docker.internal:3101 -e RUN="$r" -e SLUG="$SLUG" -e OUT=/out \
    -e E2E_ADMIN_EMAIL=qa-owner@example.invalid -e E2E_ADMIN_PASSWORD="$PW" \
    "${QA_IMAGE:-recipes-qa:latest}" node /qa/t/${E2E_SCRIPT:-v6-lifecycle-e2e.mjs} 2>&1 | tee "$DEST/lifecycle-run$r.log" || fail=1
done
exit $fail
