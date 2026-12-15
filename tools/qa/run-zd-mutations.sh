#!/usr/bin/env bash
# §28: мутационна проверка. Всяка мутация се прилага върху ВРЕМЕННО копие на cms/ (qa-output/zd-mut/cms) – изходният код не се пипа.
# Очаква се съответният тест да падне („убита“ мутация). Употреба: bash tools/qa/run-zd-mutations.sh [unit|e2e|all] [id…]
set -uo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 CMS_TEST_IMAGE="${CMS_TEST_IMAGE:-recipes-cms:v6qa}"
KIND="${1:-all}"; shift || true; ONLY="$*"
W=$(cygpath -m "$(pwd)"); MUT=qa-output/zd-mut; mkdir -p "$MUT"; REPORT="$MUT/report-$KIND.tsv"; : > "$REPORT"
export QA_OUT="${QA_OUT:-$MUT/out}" QA_PREFIX="${QA_PREFIX:-acs-qa6}" QA_PORT="${QA_PORT:-3150}" QA_SITE_PORT="${QA_SITE_PORT:-3151}"; mkdir -p "$QA_OUT"
for id in $(py -X utf8 -c "import json;print(' '.join(m['id'] for m in json.load(open('tools/qa/zd-mutations.json',encoding='utf8'))))"); do
  [ -n "$ONLY" ] && [[ " $ONLY " != *" $id "* ]] && continue
  test=$(py -X utf8 -c "import json,sys;print(next(m['test'] for m in json.load(open('tools/qa/zd-mutations.json',encoding='utf8')) if m['id']==sys.argv[1]))" "$id")
  case "$KIND" in unit) [[ $test == unit:* ]] || continue ;; e2e) [[ $test == e2e:* ]] || continue ;; esac
  rm -rf "$MUT/cms"; cp -r cms "$MUT/cms"
  if ! py -X utf8 - "$id" "$MUT/cms" <<'PY'
import json,sys,io
m=next(x for x in json.load(open('tools/qa/zd-mutations.json',encoding='utf8')) if x['id']==sys.argv[1])
p=sys.argv[2]+'/'+m['file']; s=io.open(p,encoding='utf8',newline='').read()
find=m['find'].replace('\n','\r\n') if '\r\n' in s else m['find']; rep=m['replace'].replace('\n','\r\n') if '\r\n' in s else m['replace']
if s.count(find)!=1: print('НЕ Е ПРИЛОЖЕНА: текстът се среща',s.count(find),'пъти'); sys.exit(1)
io.open(p,'w',encoding='utf8',newline='').write(s.replace(find,rep))
PY
  then printf '%s\tINVALID\t%s\n' "$id" "$test" >> "$REPORT"; continue; fi
  start=$(date +%s)
  if [[ $test == unit:* ]]; then
    files=$(echo "${test#unit:}" | sed 's|\([^ ]*\)|cms/test/\1|g')
    docker run --rm --user root -v "$W/$MUT/cms:/app/cms:ro" -v "$W/scripts:/app/scripts:ro" -v "$W/src:/app/src:ro" -v "$W/tools:/app/tools:ro" -w /app "$CMS_TEST_IMAGE" \
      node --disable-warning=ExperimentalWarning --test $files > "$MUT/$id.log" 2>&1; rc=$?
  else
    CMS_DIR="$W/$MUT/cms" bash tools/qa/run-zd-e2e.sh "${test#e2e:}" > "$MUT/$id.log" 2>&1; rc=$?
  fi
  res=$([ $rc -ne 0 ] && echo KILLED || echo SURVIVED)
  fails=$(grep -cE "^not ok|НЕУСПЕХ" "$MUT/$id.log")
  printf '%s\t%s\t%s\t%ss\tпаднали проверки: %s\n' "$id" "$res" "$test" "$(( $(date +%s) - start ))" "$fails" | tee -a "$REPORT"
done
rm -rf "$MUT/cms"
bash tools/qa/v6-env.sh down >/dev/null 2>&1
echo "МУТАЦИИТЕ ПРИКЛЮЧИХА ($KIND)"
