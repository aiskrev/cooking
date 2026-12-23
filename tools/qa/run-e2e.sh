#!/usr/bin/env bash
# Пълни проверки от край до край (оценки, коментари, снимки, публикуване, рестарт, резервно копие) върху ИЗОЛИРАН набор:
# собствен проект на Compose, собствени томове, собствен порт и временно копие на няколко рецепти. Администраторът е тестов, с произволна парола,
# която не се отпечатва. Локалната инсталация (проект „recipes“, порт 8080) и нейните рецепти не се пипат.
#   bash tools/qa/run-e2e.sh           # E2E_PROJECT, E2E_PORT, E2E_CMS_IMAGE, E2E_QA_IMAGE, E2E_KEEP=1 (оставя набора)
set -u
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1
export E2E_PROJECT="${E2E_PROJECT:-recipes-e2e}" E2E_PORT="${E2E_PORT:-8095}" E2E_CMS_IMAGE="${E2E_CMS_IMAGE:-recipes-cms:latest}" E2E_QA_IMAGE="${E2E_QA_IMAGE:-recipes-qa:latest}"
case "$E2E_PROJECT" in recipes-e2e*) ;; *) echo "отказ: проектът трябва да започва с „recipes-e2e“ (получено: $E2E_PROJECT)"; exit 2 ;; esac
[ "$E2E_PORT" != 8080 ] || { echo "отказ: порт 8080 е на локалната инсталация"; exit 2; }
W=$(cygpath -m "$(pwd)" 2>/dev/null || pwd)
export E2E_OUT="$W/qa-output/$E2E_PROJECT" E2E_CONTENT="$W/qa-output/$E2E_PROJECT/content"
export E2E_ADMIN_EMAIL=e2e-owner@example.invalid E2E_ADMIN_PASSWORD="E2e-$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 18)!9a"
DC="docker compose -p $E2E_PROJECT -f docker-compose.yml -f tools/qa/compose.e2e.yml"
CLI="$DC exec -T cms node --disable-warning=ExperimentalWarning cms/cli.mjs"
QA="$DC --profile qa run --rm -T --no-deps -e OUT=/out qa-local node"
FAIL=0
step() { echo; echo "════ $* ════"; }
check() { if "$@"; then echo "  ✔ $*"; else echo "  ✘ НЕУСПЕХ: $*"; FAIL=$((FAIL + 1)); fi; }
wait_healthy() { for i in $(seq 1 40); do [ "$(docker inspect -f '{{.State.Health.Status}}' "$($DC ps -q cms)" 2>/dev/null)" = "healthy" ] && return 0; sleep 2; done; return 1; }
status() { $CLI status 2>/dev/null | head -1; }

step "0. Подготовка"
cleanup() { [ -n "${E2E_KEEP:-}" ] || $DC --profile qa down -v >/dev/null 2>&1; }
trap cleanup EXIT
$DC --profile qa down -v >/dev/null 2>&1
rm -rf "$E2E_OUT"; mkdir -p "$E2E_CONTENT"
printf %s "$E2E_ADMIN_PASSWORD" > "$E2E_OUT/.qa-password" # само за тази среда (qa-output е извън Git); нужна е за повторение на една част при E2E_KEEP=1
# копие от Git (винаги със снимките, и при непълно работно дърво)
git archive HEAD $(git ls-tree --name-only HEAD src/content/recipes/ | grep '/_') $(printf 'src/content/recipes/%s ' ${E2E_RECIPES:-kartofena-yahniya}) | tar -x -C "$E2E_CONTENT" --strip-components=3
$DC up -d --no-build cms web >/dev/null 2>&1 && wait_healthy || { echo "наборът не тръгна"; $DC logs --tail 30 cms; exit 1; }
$DC exec -T -e CMS_ADMIN_PASSWORD="$E2E_ADMIN_PASSWORD" cms node --disable-warning=ExperimentalWarning cms/cli.mjs create-owner --email="$E2E_ADMIN_EMAIL" --name=E2E >/dev/null || { echo "собственикът не е създаден"; exit 1; }
$CLI build > "$E2E_OUT/first-build.log" 2>&1 || { echo "първото сглобяване падна"; tail -15 "$E2E_OUT/first-build.log"; exit 1; }
check $DC exec -T cms node scripts/validate-recipes.mjs /app/src/content/recipes
CURRENT_BEFORE=$($CLI status | sed -n 2p)

step "1. Част 1: достъп, вход, рецепта със снимки, публикуване, оценки, коментари"
$QA /qa/t/e2e-1.mjs || FAIL=$((FAIL + 1))
SLUG=$(grep -o '"slug":"[^"]*"' "$E2E_OUT/e2e/state.json" | head -1 | cut -d'"' -f4)
echo "тестова рецепта: ${SLUG:-?}"
BEFORE_RESTART=$(status)

step "2. Рестарт на услугата – данните трябва да останат"
$DC restart cms >/dev/null 2>&1 && wait_healthy
check test "$(status)" = "$BEFORE_RESTART"
echo "  преди: $BEFORE_RESTART"; echo "  след:  $(status)"

step "3. Резервно копие на базата"
BACKUP_OUT=$($CLI backup 2>&1); echo "  $BACKUP_OUT"
BACKUP_DIR=$(echo "$BACKUP_OUT" | grep -o '/data/backups/[0-9]*' | head -1)
COUNTS_WITH_DATA=$(status)

step "4. Част 2: трайност, редакция, ревизии, дублиране, сваляне от сайта, изтриване, заключване"
$QA /qa/t/e2e-2.mjs || FAIL=$((FAIL + 1))
$CLI unlock >/dev/null
[ -n "${SLUG:-}" ] && $CLI purge-community --slug="$SLUG" --force

step "5. Адаптивност, достъпност (axe), клавиатура"
$QA /qa/t/e2e-a11y.mjs || FAIL=$((FAIL + 1))

step "6. Безопасно връщане: невалидна рецепта не трябва да разваля сайта"
CUR_A=$($DC exec -T cms readlink /releases/current | tr -d '\r')
mkdir -p "$E2E_CONTENT"/zz-broken && printf -- '---\ntitle: [счупен\n  yaml: : :\n---\n' > "$E2E_CONTENT"/zz-broken/index.md
if $CLI build >"$E2E_OUT/broken.log" 2>&1; then echo "  ✘ НЕУСПЕХ: сглобяване с невалидна рецепта не бива да успява"; FAIL=$((FAIL + 1)); else echo "  ✔ сглобяването с невалидна рецепта е отказано: $(tail -1 "$E2E_OUT/broken.log" | cut -c1-120)"; fi
rm -rf "$E2E_CONTENT"/zz-broken
CUR_B=$($DC exec -T cms readlink /releases/current | tr -d '\r')
check test "$CUR_A" = "$CUR_B"
check test "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:$E2E_PORT/bg/)" = "200"
echo "  текуща версия преди/след: $CUR_A / $CUR_B"

step "7. Пресъздаване на контейнера – данните остават"
BEFORE_REBUILD=$(status)
$DC up -d --no-build --no-deps --force-recreate cms >/dev/null 2>&1 && wait_healthy
check test "$(status)" = "$BEFORE_REBUILD"

step "8. Възстановяване от резервно копие"
if [ -n "${BACKUP_DIR:-}" ]; then
  $DC stop cms >/dev/null 2>&1
  $DC run --rm -T --no-deps cms node --disable-warning=ExperimentalWarning cms/cli.mjs restore "$BACKUP_DIR" --force 2>&1 | tail -1
  $DC start cms >/dev/null 2>&1 && wait_healthy
  echo "  след възстановяване: $(status)"
  check test "$(status)" = "$COUNTS_WITH_DATA"
  [ -n "${SLUG:-}" ] && $CLI purge-community --slug="$SLUG" --force >/dev/null
fi

echo; echo "════ ОБОБЩЕНИЕ: ${FAIL} неуспешни групи проверки ════"
exit $FAIL
