#!/usr/bin/env bash
# Пробно публикуване с малък набор рецепти – със същите стъпки и проверки като „Публикувай“ в администрацията.
# Употреба: CMS_TEST_IMAGE=recipes-cms:ci bash tools/ci/mini-publish.sh   (образът трябва да е сглобен от същия код)
set -euo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1
IMG="${CMS_TEST_IMAGE:-recipes-cms:latest}"; W=$(cygpath -m "$PWD" 2>/dev/null || pwd)
docker run --rm -u 0 -v "$W/tools/ci:/app/tools/ci:ro" -v "$W/src/content/recipes:/all:ro" -w /app "$IMG" bash -euo pipefail -c '
  node tools/ci/mini-content.mjs /all src/content/recipes
  run() { node --disable-warning=ExperimentalWarning cms/cli.mjs "$@"; }
  run build || { tail -n 60 /data/logs/build-*.log; exit 1; }
  run status --check
  cd /releases/current
  for f in bg/index.html en/index.html hero-recipes.json sitemap-index.xml pagefind/pagefind.js; do [ -s "$f" ] || { echo "липсва $f"; exit 1; }; done
  # „Гарнитури“ е само на български: плочка има там и няма в английската страница
  grep -q "data-type=\"garnituri\"" bg/index.html && ! grep -q "data-type=\"garnituri\"" en/index.html || { echo "плочката за непреведената категория не е както трябва"; exit 1; }
  # каталогът за мобилното приложение: верни отпечатъци, същите рецепти и нито един липсващ файл със снимка
  (cd /app && node scripts/mobile/check-export.mjs /releases/current/mobile/v1 src/content/recipes --dist /releases/current)
  # обход на сглобения сайт: връзки, адреси, hreflang, карта, лични страници (docs/QUALITY-CENTER.md)
  (cd /app && node --disable-warning=ExperimentalWarning scripts/quality/cli.mjs run --dist /releases/current --modules seo,performance --baseline scripts/quality/baseline.json --fail-on new-error --limit 10)
  echo "Пробното публикуване е успешно."'
