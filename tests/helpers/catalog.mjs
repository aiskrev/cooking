// Истинските рецепти за тестовете на търсенето и „Изненадай ме“ – без Astro. Фасетите идват от самия src/lib/discovery.ts (Astro частите му се подменят с празни),
// останалите полета – от същите чисти функции, с които се сглобяват kitchen.json и search.json.
import { registerHooks } from 'node:module';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const STUB = { 'astro:assets': 'export const getImage=null;', './images': 'export const wmProps=null;', './recipes': 'export const getRecipes=null,getCoverPhoto=null,getCategories=null,getTags=null;' };
registerHooks({
  resolve(spec, ctx, next) {
    if (ctx.parentURL?.endsWith('/src/lib/discovery.ts') && spec in STUB) return { url: `data:text/javascript,${encodeURIComponent(STUB[spec])}`, shortCircuit: true };
    if (/^\.{1,2}\//.test(spec) && ctx.parentURL?.startsWith('file:') && !/\.(ts|mjs|js|json)$/.test(spec)) {
      const base = fileURLToPath(new URL(spec, ctx.parentURL)); for (const f of [`${base}.ts`, path.join(base, 'index.ts')]) if (existsSync(f)) return next(pathToFileURL(f).href, ctx);
    }
    return next(spec, ctx);
  },
  load(url, ctx, next) {
    if (url.startsWith('file:') && url.endsWith('.json') && url.includes('/src/')) return { format: 'module', shortCircuit: true, source: `export default ${readFileSync(new URL(url), 'utf8')}` };
    return next(url, ctx);
  },
});
const need = createRequire(existsSync(path.join(ROOT, 'node_modules/yaml')) ? path.join(ROOT, 'package.json') : '/app/package.json');
const { parse: yaml } = need('yaml');
const { recipeFacets, FACET_ORDER } = await import('../../src/lib/discovery.ts');
const { termLabel } = await import('../../src/i18n/index.ts');
const { slugify } = await import('../../src/lib/text.ts');
const { ingredientNames, possibleAllergens } = await import('../../src/lib/allergens.mjs');
const { buildIndex } = await import('../../src/lib/search/index-core.ts');
const map = JSON.parse(readFileSync(path.join(ROOT, 'src/lib/discovery-map.json'), 'utf8'));

const dir = ['/c/recipes', path.join(ROOT, 'src/content/recipes')].find((d) => existsSync(d) && readdirSync(d).length > 100);
export const full = !!dir;
const read = (f) => yaml(/^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(f, 'utf8'))[1]);
const date = (d) => (d instanceof Date ? d.toISOString() : String(d)).slice(0, 10);
export const recipes = !dir ? [] : readdirSync(dir).filter((id) => existsSync(path.join(dir, id, 'index.md'))).flatMap((id) => {
  const bg = read(path.join(dir, id, 'index.md')), f = path.join(dir, id, 'index.en.md'), en = existsSync(f) ? read(f) : undefined;
  const list = { tags: [], method: [], ...bg };
  return bg.publication && bg.publication !== 'published' ? [] : [{ id, bg: { ...list, prepTime: bg.prepTime ?? 0, cookTime: bg.cookTime ?? 0, restTime: bg.restTime ?? 0 }, en }];
});

/** Като /{език}/kitchen.json (без снимките и редовете) и /{език}/search.json */
export function catalog(locale) {
  const list = recipes.filter((r) => locale === 'bg' || r.en?.translation?.status === 'published');
  const label = (g, x) => termLabel(locale, g, x) ?? x, lines = (r) => [ingredientNames(r.bg.ingredients), r.en ? ingredientNames(r.en.ingredients) : []];
  const kitchen = list.map((r) => {
    const [b, e] = lines(r), f = recipeFacets({ id: r.id, bg: r.bg });
    for (const k of FACET_ORDER) f[k] ??= [];
    return { i: r.id, u: `/${locale}/x/${r.id}/`, n: (locale === 'bg' ? r.bg : r.en).title, c: label('category', r.bg.category), s: r.bg.servings, m: r.bg.prepTime + r.bg.cookTime + r.bg.restTime, d: date(r.bg.date), f, x: possibleAllergens(r.bg.allergens, b, e) };
  });
  const cuisines = [...new Set(kitchen.flatMap((r) => r.f.cuisine))].map((id) => { const bg = NAMES[id]?.[0] ?? id, en = NAMES[id]?.[1] ?? id; return { id, bg, en }; });
  const index = buildIndex(locale, list.map((r) => {
    const [bg, en] = lines(r), d = locale === 'bg' ? r.bg : r.en;
    return { id: r.id, bg, en, names: locale === 'bg' ? bg : en, title: [r.bg.title, r.en?.title ?? ''], tags: r.bg.tags.map((t) => ({ bg: t, en: termLabel('en', 'tag', t) ?? '', name: label('tag', t) })), methods: r.bg.method.map((m) => ({ key: slugify(m), name: label('method', m) })), category: d.category, cuisine: d.cuisine, difficulty: d.difficulty };
  }), cuisines);
  return { kitchen, index, raw: new Map(list.map((r) => [r.id, { ...r, lines: lines(r) }])) };
}
const { t } = await import('../../src/i18n/index.ts');
const NAMES = Object.fromEntries([...Object.keys(map.cuisines ?? {}), 'bulgarian'].map((id) => { try { return [id, [t('bg', `disc.cui.${id}`), t('en', `disc.cui.${id}`)]]; } catch { return [id, [id, id]]; } }));
