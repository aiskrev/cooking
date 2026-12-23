#!/usr/bin/env bash
# §37 Gate 9: едно пълно изпълнение на всички проверки на администрацията върху чисти изолирани среди (шест паралелни ленти,
# всеки сценарий започва от нови томове). Полетата (zd-fields-e2e) се изпълняват поотделно за всяка роля: собственик, администратор,
# редактор, редактор с право за публикуване, преводач, модератор, наблюдател (по една чиста среда за всяка). Употреба: bash tools/qa/run-zd-all.sh <номер на изпълнението>
set -uo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 CMS_TEST_IMAGE="${CMS_TEST_IMAGE:-recipes-cms:v6qa}"
N="${1:-1}"; D="qa-output/zd-clean/run$N"; rm -rf "$D"; mkdir -p "$D"; W=$(cygpath -m "$(pwd)" 2>/dev/null || pwd)
step() { # лента, име, команда…
  local lane=$1 name=$2; shift 2; local t=$(date +%s)
  "$@" > "$D/$name.log" 2>&1; local rc=$?
  local res=$(grep -hE "проверки са успешни|^# (pass|fail) " "$D/$name.log" | tr '\n' ' ')
  printf '%s\t%s\t%s\t%ss\t%s\n' "$name" "$([ $rc -eq 0 ] && echo PASS || echo FAIL)" "$lane" "$(( $(date +%s) - t ))" "$res" >> "$D/summary.tsv"
}
lane1() { export QA_OUT=$D/l1 QA_PREFIX=acs-qa2 QA_PORT=3110 QA_SITE_PORT=3111; mkdir -p $QA_OUT
  step 1 resilience bash tools/qa/run-zd-e2e.sh zd-resilience-e2e.mjs
  step 1 forms bash tools/qa/run-zd-e2e.sh zd-forms-e2e.mjs
  step 1 ops bash tools/qa/run-zd-e2e.sh zd-ops-e2e.mjs
  step 1 fields env ROLE=owner bash tools/qa/run-zd-e2e.sh zd-fields-e2e.mjs
  bash tools/qa/v6-env.sh down >/dev/null 2>&1; }
lane2() { export QA_OUT=$D/l2 QA_PREFIX=acs-qa5 QA_PORT=3140 QA_SITE_PORT=3141; mkdir -p $QA_OUT
  step 2 scenario-a bash tools/qa/run-zd-e2e.sh zd-scenario-a-e2e.mjs
  step 2 gallery-extra bash tools/qa/run-zd-e2e.sh zd-gallery-extra-e2e.mjs
  step 2 destructive bash tools/qa/run-zd-e2e.sh zd-destructive-e2e.mjs
  step 2 fields-viewer env ROLE=viewer bash tools/qa/run-zd-e2e.sh zd-fields-e2e.mjs
  bash tools/qa/v6-env.sh down >/dev/null 2>&1; }
lane3() { export QA_OUT=$D/l3 QA_PREFIX=acs-qa6 QA_PORT=3150 QA_SITE_PORT=3151; mkdir -p $QA_OUT
  step 3 unit docker run --rm --user root -v "$W/cms:/app/cms:ro" -v "$W/scripts:/app/scripts:ro" -v "$W/src:/app/src:ro" -v "$W/tools:/app/tools:ro" -w /app "$CMS_TEST_IMAGE" sh -c "node --disable-warning=ExperimentalWarning --test cms/test/*.test.mjs"
  step 3 v6-bulk bash tools/qa/run-zd-e2e.sh v6-bulk-e2e.mjs
  step 3 scenario-ef-restart env RESTART_PHASE=zd-scenario-ef-e2e.mjs bash tools/qa/run-zd-e2e.sh zd-scenario-ef-e2e.mjs
  step 3 gallery-v5 bash tools/qa/run-v5-gallery.sh 1
  step 3 fields-editor env ROLE=editor bash tools/qa/run-zd-e2e.sh zd-fields-e2e.mjs
  step 3 fields-moderator env ROLE=moderator bash tools/qa/run-zd-e2e.sh zd-fields-e2e.mjs
  bash tools/qa/v6-env.sh down >/dev/null 2>&1; }
lane4() { export QA_OUT=$D/l4 QA_PREFIX=acs-qa7 QA_PORT=3160 QA_SITE_PORT=3161; mkdir -p $QA_OUT
  step 4 v6-editor-lifecycle bash tools/qa/run-zd-e2e.sh "v6-editor-e2e.mjs v6-lifecycle-e2e.mjs"
  step 4 gaps-4 env PART=4 bash tools/qa/run-zd-e2e.sh zd-gaps-e2e.mjs
  step 4 gaps-5 env PART=5 bash tools/qa/run-zd-e2e.sh zd-gaps-e2e.mjs
  step 4 a11y-mobile bash tools/qa/run-zd-e2e.sh v6-a11y-mobile.mjs
  bash tools/qa/v6-env.sh down >/dev/null 2>&1; }
lane5() { export QA_OUT=$D/l5 QA_PREFIX=acs-qa8 QA_PORT=3170 QA_SITE_PORT=3171; mkdir -p $QA_OUT
  step 5 defects env QA_LONG_LIST=1 bash tools/qa/run-zd-e2e.sh zd-defects-e2e.mjs
  step 5 gaps-1 env PART=1 bash tools/qa/run-zd-e2e.sh zd-gaps-e2e.mjs
  step 5 gaps-2 env PART=2 bash tools/qa/run-zd-e2e.sh zd-gaps-e2e.mjs
  step 5 gaps-3 env PART=3 bash tools/qa/run-zd-e2e.sh zd-gaps-e2e.mjs
  step 5 links-owner env ROLE=owner bash tools/qa/run-zd-e2e.sh zd-links-e2e.mjs
  step 5 links-admin env ROLE=admin bash tools/qa/run-zd-e2e.sh zd-links-e2e.mjs
  step 5 links-editor env ROLE=editor bash tools/qa/run-zd-e2e.sh zd-links-e2e.mjs
  step 5 links-editorpub env ROLE=editorpub bash tools/qa/run-zd-e2e.sh zd-links-e2e.mjs
  bash tools/qa/v6-env.sh down >/dev/null 2>&1; }
lane6() { export QA_OUT=$D/l6 QA_PREFIX=acs-qa9 QA_PORT=3180 QA_SITE_PORT=3181; mkdir -p $QA_OUT
  step 6 fields-admin env ROLE=admin bash tools/qa/run-zd-e2e.sh zd-fields-e2e.mjs
  step 6 fields-editorpub env ROLE=editorpub bash tools/qa/run-zd-e2e.sh zd-fields-e2e.mjs
  step 6 fields-translator env ROLE=translator bash tools/qa/run-zd-e2e.sh zd-fields-e2e.mjs
  step 6 a11y-rest env GROUP=2 bash tools/qa/run-zd-e2e.sh v6-a11y-mobile.mjs
  step 6 links-translator env ROLE=translator bash tools/qa/run-zd-e2e.sh zd-links-e2e.mjs
  step 6 links-moderator env ROLE=moderator bash tools/qa/run-zd-e2e.sh zd-links-e2e.mjs
  step 6 links-viewer env ROLE=viewer bash tools/qa/run-zd-e2e.sh zd-links-e2e.mjs
  bash tools/qa/v6-env.sh down >/dev/null 2>&1; }
git rev-parse HEAD > "$D/sha.txt"; git status --short >> "$D/sha.txt"; date -u +%FT%TZ > "$D/started.txt"
# шест ленти наведнъж само на машина с достатъчно процесори; иначе (напр. GitHub, 4 ядра) – на две вълни по три
if [ "$(nproc 2>/dev/null || echo 4)" -ge 10 ]; then lane1 & lane2 & lane3 & lane4 & lane5 & lane6 & wait
else lane1 & lane2 & lane3 & wait; lane4 & lane5 & lane6 & wait; fi
date -u +%FT%TZ > "$D/finished.txt"
# галерията v5 записва доказателства в docs/ – преместват се при изпълнението, за да не цапат дървото
mkdir -p "$D/v5"; mv docs/admin/v5/evidence/v5-run1-*.png "$D/v5/" 2>/dev/null; cp docs/admin/v5/evidence/v5-gallery-run1.json docs/admin/v5/evidence/validate-run1.txt "$D/v5/" 2>/dev/null
git checkout -q -- docs/admin/v5/evidence
sort "$D/summary.tsv" -o "$D/summary.tsv"; cat "$D/summary.tsv"
grep -q "	FAIL	" "$D/summary.tsv" && { echo "ИЗПЪЛНЕНИЕ $N: ИМА НЕУСПЕХИ"; exit 1; }
[ "$(wc -l < "$D/summary.tsv")" -eq 33 ] || { echo "ИЗПЪЛНЕНИЕ $N: липсват стъпки"; exit 1; }
echo "ИЗПЪЛНЕНИЕ $N: ЧИСТО (33/33)"
