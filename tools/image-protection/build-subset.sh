#!/usr/bin/env bash
# Проба на сглобяване върху подмножество рецепти (бързо) в контейнер. Резултатът е в .buildout/<име> (същата файлова система като
# кода – Astro ползва rename(); виж коментара в cms/lib/publish.mjs). Употреба: bash tools/image-protection/build-subset.sh <папка-с-рецепти> <име>
set -eu
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1
SUB="$1"; NAME="${2:-out}"; mkdir -p ".buildout"
docker run --rm -m "${WM_MEM:-3g}" -e ASTRO_OUT_DIR=/work/.buildout/$NAME -e SITE_URL=https://recipes.ai-commercestudio.com -e ASTRO_TELEMETRY_DISABLED=1 ${WM_ENV:-} \
  -v "$PWD:/work" -v "$SUB:/work/src/content/recipes" -v wm-astro-cache:/app/node_modules/.astro -w /work "${CMS_TEST_IMAGE:-recipes-cms:latest}" \
  sh -c 'ln -sfn /app/node_modules node_modules; rm -rf /work/.buildout/'"$NAME"'; s=$(date +%s); npx astro build > /work/.buildout/'"$NAME"'.log 2>&1; tail -30 /work/.buildout/'"$NAME"'.log; echo BUILD_SECONDS=$(( $(date +%s)-s )); echo PEAK_MEM_BYTES=$(cat /sys/fs/cgroup/memory.peak 2>/dev/null)'
