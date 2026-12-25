<# Обновява каталога в приложението от рецептите в проекта: експорт → проверка → вграждане.
   -Recipes: папка с рецептите (по подразбиране src/content/recipes). Инструментите на сайта се сглобяват сами в образ recipes-cms:mobile.
   -Overlay: папка с по-новите живи версии на отделни рецепти и файлове; те заменят същите от -Recipes.
   Накрая каталогът се сравнява с живия сайт: ако рецептите са остарели, вграждането спира. #>
param([string]$Recipes, [string]$Overlay, [string]$SiteImage = 'recipes-cms:mobile', [string]$Site = 'https://recipes.ai-commercestudio.com', [string]$Sample = 'banitsa-sas-sirene,tikvenik')
. "$PSScriptRoot/common.ps1"
if (-not $Recipes) { $Recipes = "$Root/src/content/recipes" }; $Recipes = (Resolve-Path $Recipes).Path
if ((Get-ChildItem "$Recipes/*/photos" -Directory | Measure-Object).Count -lt 100) { throw "В $Recipes липсват папките photos (непълно копие). Подай пълно копие с -Recipes." }
$extra = @(); if (-not (Test-Path "$Root/src/assets")) { $extra += '-v', "$((Resolve-Path "$Recipes/../../assets").Path):/assets:ro" }
if ($Overlay) { $extra += @('-v', "$((Resolve-Path $Overlay).Path):/live:ro") }
if (-not (Test-Image $SiteImage)) { Invoke-Docker build --target cms -t $SiteImage $Root }
New-Item -ItemType Directory -Force "$Root/.mobile-export" | Out-Null
$sh = 'rm -rf src scripts; cp -r /s src; cp -r /sc scripts; [ -d /assets ] && cp -r /assets src/assets; rm -rf src/content/recipes; mkdir -p src/content; cp -r /r src/content/recipes; if [ -d /live ]; then for x in /live/*; do rm -rf "src/content/recipes/$(basename "$x")"; cp -r "$x" src/content/recipes/; done; fi; find src/pages -mindepth 1 -maxdepth 1 ! -name mobile ! -name index.astro -exec rm -rf {} +; node scripts/mobile/export-catalog.mjs /tmp/x && node scripts/mobile/check-export.mjs /tmp/x src/content/recipes && rm -rf /out/* && cp -r /tmp/x/* /out/'
Invoke-Docker run --rm --user 0 -v "$Root/src:/s:ro" -v "$Root/scripts:/sc:ro" -v "${Recipes}:/r:ro" -v "$Root/.mobile-export:/out" @extra -w /app -e "SITE_URL=$Site" -e INDEXABLE=1 --entrypoint bash $SiteImage -c $sh
Invoke-Docker run --rm -v "${App}:/a" -v "$Root/.mobile-export:/e:ro" -w /a --entrypoint node $Tools scripts/bundle-catalog.mjs /e $Site $Sample
