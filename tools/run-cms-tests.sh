#!/usr/bin/env bash
# Пуска модулните и интеграционните тестове на администрацията в контейнер (на хоста няма Node).
# Използва образа recipes-cms:latest (Node 22 + зависимостите); кодът на cms/ и scripts/ се монтира от работната папка.
# Употреба: bash tools/run-cms-tests.sh [файл.test.mjs …]
set -eu
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1
IMG="${CMS_TEST_IMAGE:-recipes-cms:latest}"
FILES=("$@"); [ ${#FILES[@]} -eq 0 ] && FILES=(cms/test/*.test.mjs)
docker run --rm \
  -v "$PWD/cms:/app/cms:ro" -v "$PWD/scripts:/app/scripts:ro" -v "$PWD/src/content.config.ts:/app/src/content.config.ts:ro" -v "$PWD/src/lib:/app/src/lib:ro" -v "$PWD/src/content/recipes:/app/src/content/recipes:ro" \
  -w /app "$IMG" node --disable-warning=ExperimentalWarning --test --test-concurrency=1 "${FILES[@]}"
