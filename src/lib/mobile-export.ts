// Каталогът за мобилното приложение: /mobile/v1/… (docs/mobile/CONTENT_CONTRACT.md). Сглобява се заедно със сайта,
// от същите правила за публикуване (getRecipes) и със същите снимки със знак, които страниците вече ползват – без нови файлове със снимки.
// Полетата са изброени едно по едно: нищо от frontmatter не излиза автоматично.
import crypto from 'node:crypto';
import { getImage } from 'astro:assets';
import { englishIngredients, getCategories, getPhotos, getRecipes, getRelated, type Photo, type Recipe } from './recipes';
import { getDiscovery, FACET_ORDER, recipeFacets } from './discovery';
import { getFeaturedPool, homeSections } from './featured-pool';
import { getHeroBuild, recipeType, BUILD_NOW } from './hero-manifest';
import { getChristmasTiles } from './christmas-tiles';
import { capWidth, fitWidths, wmProps } from './images';
import { ingredientNames, possibleAllergens } from './allergens.mjs';
import { href, locales, t, termLabel, type Locale } from '../i18n';

export const MOBILE_SCHEMA = 1;
export const MOBILE_BASE = '/mobile/v1';

const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
export interface MobileFile { path: string; body: string; bytes: number; sha256: string }
const file = (name: string, value: unknown): MobileFile => {
  const body = JSON.stringify(value);
  const hash = sha256(body);
  return { path: `${MOBILE_BASE}/${name}.${hash.slice(0, 16)}.json`, body, bytes: Buffer.byteLength(body), sha256: hash };
};
const ref = (f: MobileFile) => ({ url: f.path, bytes: f.bytes, sha256: f.sha256 });

/** Същите параметри като увеличения изглед на сайта (lightboxData) → същите файлове. */
async function photoFiles(photo: Photo) {
  const widths = fitWidths([800, 1120, 1600], capWidth(photo, 'lightbox'));
  const img = await getImage({ src: photo.image, widths, format: 'webp', width: widths[widths.length - 1], ...wmProps(photo, 'lightbox') });
  const urls = img.srcSet.attribute.split(',').map((s: string) => s.trim().split(/\s+/)[0]);
  return { w: Number(img.attributes.width), h: Number(img.attributes.height), src: widths.map((w, i) => [w, urls[i]] as const) };
}

/** Публичният текст извън полетата (Markdown под рецептата): само абзаци, заглавия и точки. Друго спира експорта, за да не се губи тихо. */
export function safeBlocks(id: string, body = ''): Array<{ k: 'p' | 'h' | 'li'; x: string }> {
  const plain = (s: string) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/(\*\*|__|[*_`])/g, '').trim();
  const out: Array<{ k: 'p' | 'h' | 'li'; x: string }> = [];
  for (const block of body.replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '').split(/\n{2,}/)) {
    if (!block.trim()) continue;
    if (/^\s*(<|```|!\[|\|)/m.test(block)) throw new Error(`Мобилен каталог: рецепта „${id}“ има неподдържан блок в текста си.`);
    const para: string[] = [];
    const flush = () => { if (para.length) out.push({ k: 'p', x: plain(para.splice(0).join(' ')) }); };
    for (const line of block.split('\n')) {
      const h = line.match(/^\s*#{1,6}\s+(.*)/), li = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
      if (h || li) { flush(); out.push({ k: h ? 'h' : 'li', x: plain((h ?? li)![1]) }); } else if (line.trim()) para.push(line.trim());
    }
    flush();
  }
  return out;
}

const itemKey = (i: Recipe['bg']['ingredients'][number]['items'][number] | undefined) =>
  i && typeof i !== 'string' ? `${i.name}${i.note ? ` (${i.note})` : ''}`.normalize('NFC').toLocaleLowerCase('bg').replace(/\s+/g, ' ').trim() : undefined;

async function detail(locale: Locale, r: Recipe, all: Recipe[]) {
  const d = r.data;
  const photos = await getPhotos(r);
  const list = [...photos.values()];
  const at = (f?: string) => { const i = f ? list.findIndex((p) => p.file === f) : -1; return i < 0 ? undefined : i; };
  const cover = at(d.cover) ?? (list.length ? 0 : undefined);
  const possible = possibleAllergens(r.bg.allergens, ingredientNames(r.bg.ingredients), ingredientNames(await englishIngredients(r.id)));
  return {
    schemaVersion: MOBILE_SCHEMA, id: r.id, locale, url: href(locale, 'recipes', r.id),
    title: d.title, description: d.description, intro: d.intro, context: d.context, collection: r.bg.collection,
    category: termLabel(locale, 'category', r.bg.category) ?? d.category, cuisine: d.cuisine, method: d.method, difficulty: d.difficulty,
    time: { prep: d.prepTime, cook: d.cookTime, rest: d.restTime }, servings: d.servings,
    ingredients: d.ingredients.map((g, gi) => ({
      title: g.title,
      // k: един и същ ключ на двата езика (българското име и уточнение) – само по него списъкът за пазаруване събира количества
      items: g.items.map((i, ii) => (typeof i === 'string' ? { n: i, s: false } : { a: i.amount, u: i.unit, n: i.name, o: i.note, s: i.scale && !!i.amount, k: itemKey(r.bg.ingredients[gi]?.items[ii]) })),
    })),
    steps: d.steps.map((s, i) => ({ n: i + 1, title: s.title, text: s.text, why: s.why, cue: s.cue, avoid: s.avoid, minutes: s.time, photo: at(s.photo) })),
    photos: await Promise.all(list.map(async (p) => ({ alt: p.alt, caption: p.caption, ...(await photoFiles(p)) }))),
    cover, hero: at(d.hero) ?? cover,
    mise: d.mise, technique: d.technique, temperature: d.temperature, balance: d.balance, tips: d.tips, mistakes: d.mistakes,
    substitutions: d.substitutions, plating: d.plating, serving: d.serving, storage: d.storage,
    allergens: d.allergens, possibleAllergens: possible.map((a: string) => termLabel(locale, 'allergen', a) ?? a),
    notice: {
      illustrative: r.bg.illustrative ? t(locale, 'recipe.illustrativeText') : undefined,
      review: r.bg.review ? t(locale, `status.${r.bg.status}.text` as never) : undefined,
      translation: locale === 'en' && r.translation && !r.translation.reviewed ? t(locale, 'recipe.translationNote') : undefined,
    },
    notes: safeBlocks(r.id, r.entry.body),
    related: getRelated(r, all).map((x) => x.id),
  };
}

/** Кои рецепти се редуват на началния екран. Правилата за час и ред са в hero-rotation.ts и featured-rotation.ts – общи със сайта. */
async function home(locale: Locale, recipes: Recipe[]) {
  const { manifest, candidates } = await getHeroBuild();
  const { traditional, fine, latest } = homeSections(recipes);
  const rest = traditional.slice(2);
  // Същият подбор като tradPool в src/views/HomePage.astro; tests/mobile-export.test.mjs пази двете еднакви.
  const pool = recipes.filter((r) => r.bg.collection === 'traditional' && !r.bg.featured && !rest.includes(r) && candidates.has(r.id) && recipeFacets(r).cuisine.includes('bulgarian'));
  const ids = (list: Recipe[]) => list.map((r) => r.id);
  const tiles = await getChristmasTiles(locale, 0);
  return {
    hero: manifest.recipes.map((e) => e.id),
    featured: ids(await getFeaturedPool(locale)),
    traditional: { main: ids(pool.filter((r) => r.bg.category === 'Основни ястия')), other: ids(pool.filter((r) => r.bg.category !== 'Основни ястия')) },
    traditionalGrid: ids(rest), fine: ids(fine), latest: ids(latest),
    types: getCategories(recipes, locale).map((c) => recipeType(c.key)), // редът на плочките „по вид ястие“, и когато е зададен в администрацията
    christmas: Object.fromEntries(tiles.map((x) => [x.key, x.cards.map((c) => c.recipe.id)])) as Record<string, string[]>,
  };
}

async function buildLocale(locale: Locale) {
  const recipes = await getRecipes(locale);
  const disc = await getDiscovery(locale);
  const rec = new Map(disc.records.map((x) => [x.i, x]));
  const details = new Map<string, MobileFile>();
  for (const r of recipes) details.set(r.id, file(`${locale}/recipes/${r.id}`, await detail(locale, r, recipes)));
  const index = file(`${locale}/index`, {
    schemaVersion: MOBILE_SCHEMA, locale,
    facets: FACET_ORDER.map((k) => ({ key: k, options: disc.facets[k].map((o) => ({ id: o.id, label: o.label })) })),
    aliases: disc.aliases,
    home: await home(locale, recipes),
    recipes: recipes.map((r) => {
      const x = rec.get(r.id)!;
      const d = r.data;
      return {
        id: r.id, title: d.title, description: d.description, url: x.u, category: x.c, type: recipeType(r.bg.category), collection: r.bg.collection,
        difficulty: d.difficulty, minutes: x.m, servings: d.servings, date: x.d, image: x.im, alt: x.a, tags: x.t, facets: x.f, ingredients: x.k,
        steps: d.steps.length, photos: Object.keys(d.photos).length, detail: ref(details.get(r.id)!),
      };
    }),
  });
  return { locale, count: recipes.length, index, details };
}

async function build() {
  const parts = await Promise.all(locales.map(buildLocale));
  const manifest = {
    schemaVersion: MOBILE_SCHEMA, minSchemaVersion: MOBILE_SCHEMA,
    releaseId: sha256(parts.map((p) => p.index.sha256).join('')).slice(0, 16), generatedAt: new Date(BUILD_NOW).toISOString(),
    locales: Object.fromEntries(parts.map((p) => [p.locale, { count: p.count, index: ref(p.index) }])),
  };
  return { manifest, files: parts.flatMap((p) => [p.index, ...p.details.values()]) };
}
let cached: ReturnType<typeof build> | undefined;
export const getMobileBuild = () => (cached ??= build());

export const jsonResponse = (body: string) => new Response(body, { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
