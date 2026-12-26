# Обща среда за проверките на „20 функции“. На хоста няма Node: всичко върви в контейнери, кодът се копира вътре и работната папка не се пипа.
# Съдържанието (пълните рецепти, снимки и последните публикувани текстове) е в том c20-content и се ползва само за четене.
export MSYS_NO_PATHCONV=1
C20_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && { pwd -W 2>/dev/null || pwd; })"
C20_IMG="${C20_IMG:-recipes-cms:lenta-kuhni}"
C20_TAG="$(basename "$C20_ROOT")${C20_SUFFIX:-}" # C20_SUFFIX: отделно сглобяване със сменен превключвател, напр. „-ebag“
# Отпечатък на кода, от който се сглобява сайтът: тестовете в браузър отказват стар build
code_mark() { (cd "$C20_ROOT" && git ls-files -co --exclude-standard src public scripts astro.config.mjs package.json | grep -v '^scripts/roadmap/\|^scripts/quality/\|^src/content/recipes/' | sort | tr '\n' '\0' | xargs -0 cat -- 2>/dev/null | tr -d '\r' | sha1sum | cut -c1-16); }
