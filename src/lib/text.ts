// Транслитерация (Streamlined System) за адреси: „Основни ястия“ -> „osnovni-yastiya“; латинските думи остават.
// Езиково-зависимото форматиране (минути, дати, количества, множествено число) е в src/i18n/index.ts.
const map: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k',
  л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h',
  ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sht', ъ: 'a', ь: 'y', ю: 'yu', я: 'ya',
};

export function slugify(input: string): string {
  const out = [...input.toLowerCase()].map((c) => map[c] ?? c).join('');
  return out
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** ISO 8601 продължителност за schema.org: 105 -> PT1H45M */
export function isoDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return 'PT' + (h ? `${h}H` : '') + (m || !h ? `${m}M` : '');
}

/**
 * JSON за вграждане в <script> с set:html. „<“ става \u003c: иначе „</script>“ в текст на рецепта затваря елемента
 * и останалото се чете като HTML. За JSON.parse и за търсачките стойността е същата.
 */
export function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
