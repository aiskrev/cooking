# В контейнера: /m – кодът (само четене), /c – пълното съдържание с най-новите публикувани текстове (само четене) → /w. SET=mini оставя малък набор рецепти.
set -e
mkdir -p /w/src/content && cd /w
for x in /m/src/*; do case "$x" in */content|*/assets) ;; *) cp -r "$x" src/;; esac; done
if [ "${SET:-full}" = mini ]; then ln -sfn /app/package.json /tmp/package.json; (cd /app && node /m/tools/c20/content-set.mjs /c/recipes /w/src/content/recipes); else
  cp -r /c/recipes src/content/recipes
fi
[ -d /c/assets ] && cp -r /c/assets src/assets
for x in scripts release public tests tools cms infra deploy docs package.json astro.config.mjs tsconfig.json docker-compose.prod.yml; do [ -e /m/$x ] && cp -r /m/$x . || true; done
mkdir -p apps/mobile && (cd /m/apps/mobile && cp -r app src tests e2e scripts app.config.ts package.json /w/apps/mobile/) # тестовете сверяват сайта с логиката на приложението, а регистърът – дали файловете му ги има
ln -sfn /app/node_modules node_modules
