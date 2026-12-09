#!/usr/bin/env bash
# Пуска инструментите за защита на снимките в контейнер (на хоста няма Node). Образ: recipes-cms:latest (Node 22 + sharp + yaml).
# Употреба: bash tools/image-protection/run.sh <inventory|node> [аргументи…]
set -eu
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1
IMG="${CMS_TEST_IMAGE:-recipes-cms:latest}"
cmd="$1"; shift || true
case "$cmd" in
  inventory)
    mkdir -p reports/image-protection
    git ls-files src/content/recipes | grep '/photos/' > reports/image-protection/.tracked.txt || true
    docker run --rm -v "$PWD/tools:/app/tools:ro" -v "$PWD/src/content/recipes:/app/src/content/recipes:ro" \
      -v "$PWD/reports/image-protection:/app/reports/image-protection" -w /app "$IMG" \
      node tools/image-protection/inventory.mjs --content src/content/recipes --out reports/image-protection --tracked reports/image-protection/.tracked.txt "$@"
    rm -f reports/image-protection/.tracked.txt ;;
  node)
    docker run --rm -v "$PWD:/work" -w /work "$IMG" sh -c 'ln -sfn /app/node_modules /work/node_modules 2>/dev/null; node "$@"' sh "$@" ;;
esac
