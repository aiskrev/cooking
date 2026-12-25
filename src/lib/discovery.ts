// Откриване на рецепти: стабилни фасети (вид ястие, кухня, основен продукт, стил, техника, диета, сезон, трудност, време),
// изведени ИЗКЛЮЧИТЕЛНО от наличните данни на рецептите (категория, етикети, метод, колекция, кухня, заглавие, време) и от
// прегледаното съпоставяне в src/lib/discovery-map.json. Нищо в рецептите не се променя. Идентификаторите на фасетите са
// стабилни и общи за двата езика; етикетите идват от речниците. Една и съща рецепта се брои веднъж във всеки брой.
import { getImage } from 'astro:assets';
import { wmProps } from './images';
import { getRecipes, getCoverPhoto, getCategories, getTags, type Recipe, type Photo } from './recipes';
import { href, t, termLabel, localeInfo, type Locale, type UiKey } from '../i18n';
import { slugify } from './text';
import map from './discovery-map.json';
import { isChristmas } from './christmas';
import fs from 'node:fs';
import path from 'node:path';

export type FacetKey = 'dish' | 'cuisine' | 'ingredient' | 'style' | 'technique' | 'diet' | 'season' | 'occasion' | 'difficulty' | 'time';
export const FACET_ORDER: FacetKey[] = ['dish', 'cuisine', 'ingredient', 'style', 'technique', 'diet', 'season', 'occasion', 'difficulty', 'time'];

type R = Recipe['bg'];
const hasTag = (r: R, ...tags: string[]) => tags.some((x) => r.tags.includes(x));
const title = (r: R) => r.title.toLocaleLowerCase('bg');

interface Rule { id: string; label: (l: Locale) => string; test: (r: R, id: string) => boolean; /** категория, към чиято страница води картата (1:1) */ category?: string }
const L = (key: UiKey) => (l: Locale) => t(l, key);
const cat = (l: Locale, k: string) => termLabel(l, 'category', k) ?? k;

// ---- Вид ястие: шестте категории (запазват адресите си) + две изведени колекции ----
const DISH: Rule[] = [
  { id: 'mains', label: (l) => cat(l, 'Основни ястия'), category: 'Основни ястия', test: (r) => r.category === 'Основни ястия' },
  { id: 'starters', label: (l) => cat(l, 'Мезета и закуски'), category: 'Мезета и закуски', test: (r) => r.category === 'Мезета и закуски' },
  { id: 'desserts', label: (l) => cat(l, 'Десерти'), category: 'Десерти', test: (r) => r.category === 'Десерти' },
  { id: 'pastry', label: (l) => cat(l, 'Тестени и банични'), category: 'Тестени и банични', test: (r) => r.category === 'Тестени и банични' },
  { id: 'soups', label: (l) => cat(l, 'Супи'), category: 'Супи', test: (r) => r.category === 'Супи' },
  { id: 'sides', label: (l) => cat(l, 'Гарнитури'), category: 'Гарнитури', test: (r) => r.category === 'Гарнитури' },
  { id: 'salads', label: L('disc.dish.salads'), test: (r) => hasTag(r, 'салата', 'овчарска салата') },
  { id: 'breakfast', label: L('disc.dish.breakfast'), test: (r) => hasTag(r, 'закуска') },
];

// Регистър на кухните от администрацията (src/content/recipes/_cuisines.json). Ако съществува, той е ЕДИНСТВЕНИЯТ източник на принадлежност към
// кухня (засява се от discovery-map.json, така че нищо не се променя при първото включване); иначе се ползва само discovery-map.json.
interface RegCuisine { id: string; bg: string; en: string; status: string; visible: boolean; order: number }
const registry: { cuisines: RegCuisine[]; assignments: Record<string, string[]> } | null = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/content/recipes/_cuisines.json'), 'utf8')); } catch { return null; }
})();
const shownCuisine = (id: string) => { const c = registry?.cuisines.find((x) => x.id === id); return !registry || (!!c && c.status === 'active' && c.visible); };
const cuisineIds: Record<string, string[]> = registry
  ? Object.entries(registry.assignments).reduce<Record<string, string[]>>((acc, [slug, ids]) => { for (const id of ids) if (shownCuisine(id)) (acc[id] ??= []).push(slug); return acc; }, {})
  : ((map.cuisines ?? {}) as Record<string, string[]>);
const BUILTIN_CUISINES = ['bulgarian', 'japanese', 'korean', 'french', 'italian', 'british', 'thai', 'chinese', 'vietnamese', 'indonesian', 'indian', 'singaporean', 'asian'];
const CUISINE: Rule[] = [
  { id: 'bulgarian', label: L('disc.cui.bulgarian'), test: (r) => r.cuisine === 'Българска' },
  ...(['japanese', 'korean', 'french', 'italian', 'british', 'thai', 'chinese', 'vietnamese', 'indonesian', 'indian', 'singaporean', 'asian'] as const).map((id): Rule => ({ id, label: L(`disc.cui.${id}` as UiKey), test: () => false })),
  // кухни, добавени от администрацията (без превод в речника на интерфейса): имената са от регистъра
  ...(registry?.cuisines ?? []).filter((c) => !BUILTIN_CUISINES.includes(c.id) && shownCuisine(c.id)).sort((a, b) => a.order - b.order).map((c): Rule => ({ id: c.id, label: (l) => (l === 'en' ? c.en : c.bg), test: () => false })),
].filter((r) => shownCuisine(r.id));
// кухнята извън българската се проверява по идентификатора на рецептата (виж recipeFacets)

const INGREDIENT: Array<{ id: string; tags: string[]; title: RegExp }> = [
  { id: 'beef', tags: ['телешко', 'телешко филе', 'телешка буза', 'вагю', 'говеждо'], title: /телешк|говежд|вагю|wagyu|росини|уелингтън/ },
  { id: 'pork', tags: ['свинско'], title: /свинск|свински|босам/ },
  { id: 'lamb', tags: ['агнешко', 'агнешко филе'], title: /агнешк/ },
  { id: 'chicken', tags: ['пилешко', 'пиле'], title: /пилешк|пиле\b|самгетанг/ },
  { id: 'duck', tags: ['патица', 'патешко бутче'], title: /патешк|патиц|соба с патица/ },
  { id: 'game', tags: ['дивеч', 'еленско', 'заешко', 'токачка', 'гълъб', 'козе месо'], title: /еленск|заешк|фазан|токачк|гълъб|пъдпъдък|бизонск|щраус|дивеч/ },
  { id: 'fish', tags: ['риба', 'треска', 'сьомга', 'пъстърва', 'лаврак', 'хек', 'калкан', 'скумрия', 'барбуня', 'черна треска', 'морски дявол', 'морски език', 'гравлакс', 'аншоа', 'руй'], title: /риба|треска|сьомга|пъстърва|пастърва|лаврак|хек\b|калкан|скумрия|барбуня|змиорк|морски дявол|морски език|сардин|алабаш|пикша|риба меч/ },
  { id: 'seafood', tags: ['морски дарове', 'скариди', 'миди', 'октопод', 'калмари', 'стриди', 'гребенки', 'омар', 'лангустини', 'морски таралеж', 'морски ножчета'], title: /скарид|миди|октопод|калмар|стриди|омар|лангустин|гребенк|сепия|абалон|ножчета|скампи|краб|таралеж/ },
  { id: 'mushrooms', tags: ['гъби', 'горски гъби', 'лисички', 'смръчкули'], title: /гъб|манатарк|смръчкул|лисичк|шийтаке/ },
  { id: 'vegetables', tags: ['зеленчуци', 'зеле', 'моркови', 'цвекло', 'резене', 'карфиол', 'патладжан', 'тиква', 'тиквички', 'аспержи', 'артишок', 'целина', 'пащърнак', 'червено зеле', 'савойско зеле'], title: /зеленчук|зеле|морков|цвекло|резене|карфиол|патладжан|тиква|тиквичк|аспержи|артишок|целина|пащърнак/ },
  { id: 'cheese', tags: ['сирене', 'бяло сирене', 'козе сирене', 'кашкавал', 'рикота', 'комте', 'пармезан', 'фета', 'рокфор'], title: /сирене|рикота|комте|рокфор|фета|кашкавал|пармиджано/ },
  { id: 'chocolate', tags: ['шоколад', 'бял шоколад', 'тъмен шоколад', 'какао'], title: /шоколад|какао/ },
];
// Основен продукт се определя само от явни етикети и от заглавието на рецептата – не от всяка съставка

const STYLE: Rule[] = [
  { id: 'traditional', label: L('disc.sty.traditional'), test: (r) => r.collection === 'traditional' },
  { id: 'fine', label: L('disc.sty.fine'), test: (r) => r.collection === 'fine-dining' },
  { id: 'signature', label: L('disc.sty.signature'), test: (r) => hasTag(r, 'авторска кухня') },
];
const TECH_METHODS = ['Печене', 'Запичане', 'Гриловане', 'Задушаване', 'Бавно готвене', 'Варене', 'Къкрене', 'Пържене', 'Сувид', 'Мариноване'];
const TECHNIQUE: Rule[] = [
  ...TECH_METHODS.map((m): Rule => ({ id: slugify(m), label: (l) => termLabel(l, 'method', m) ?? m, test: (r) => r.method.includes(m) })),
  { id: 'konfi', label: L('disc.tech.confit'), test: (r) => hasTag(r, 'конфи') || /конфи/.test(title(r)) },
];
const DIET: Rule[] = [
  { id: 'vegetarian', label: L('disc.diet.vegetarian'), test: (r) => hasTag(r, 'вегетарианско') },
  { id: 'lenten', label: L('disc.diet.lenten'), test: (r) => hasTag(r, 'постно') },
];
const SEASON: Rule[] = [
  { id: 'spring', label: L('disc.season.spring'), test: (r) => hasTag(r, 'пролет') },
  { id: 'summer', label: L('disc.season.summer'), test: (r) => hasTag(r, 'лято') },
  { id: 'autumn', label: L('disc.season.autumn'), test: (r) => hasTag(r, 'есен') },
  { id: 'winter', label: L('disc.season.winter'), test: (r) => hasTag(r, 'зима') },
];
const OCCASION: Rule[] = [
  { id: 'festive', label: L('disc.occ.festive'), test: (r) => hasTag(r, 'празнично', 'Великден', 'Гергьовден') || isChristmas(r) },
  { id: 'christmas', label: L('disc.occ.christmas'), test: isChristmas },
];
const DIFF: Record<string, string> = { лесна: 'easy', средна: 'medium', сложна: 'hard' };
const DIFFICULTY: Rule[] = Object.entries(DIFF).map(([bgv, id]): Rule => ({ id, label: (l) => termLabel(l, 'difficulty', bgv) ?? bgv, test: (r) => r.difficulty === bgv }));
const TIMEB = ['search.time.1', 'search.time.2', 'search.time.3', 'search.time.4'] as const;
const timeBucket = (min: number) => (min <= 30 ? 0 : min <= 60 ? 1 : min <= 120 ? 2 : 3);
const TIME: Rule[] = TIMEB.map((k, i): Rule => ({ id: `t${i + 1}`, label: L(k), test: (r) => timeBucket(r.prepTime + r.cookTime + r.restTime) === i }));

const GROUPS: Record<Exclude<FacetKey, never>, Rule[]> = {
  dish: DISH, cuisine: CUISINE,
  ingredient: INGREDIENT.map((g): Rule => ({ id: g.id, label: L(`disc.ing.${g.id}` as UiKey), test: (r) => hasTag(r, ...g.tags) || g.title.test(title(r)) })),
  style: STYLE, technique: TECHNIQUE, diet: DIET, season: SEASON, occasion: OCCASION, difficulty: DIFFICULTY, time: TIME,
};

/** Идентификатори на фасетите за една рецепта (стабилни, еднакви в двата езика) */
export function recipeFacets(r: Recipe): Record<FacetKey, string[]> {
  const out = {} as Record<FacetKey, string[]>;
  for (const k of FACET_ORDER) out[k] = GROUPS[k].filter((g) => g.test(r.bg, g.id)).map((g) => g.id);
  for (const [id, ids] of Object.entries(cuisineIds)) if (ids.includes(r.id) && !out.cuisine.includes(id)) out.cuisine.push(id);
  return out;
}

export interface FacetOption { id: string; label: string; count: number; href?: string }
export interface RecordIndex {
  i: string; u: string; n: string; c: string; im?: [string, number, number]; a?: string;
  f: Record<FacetKey, string[]>; k: string[]; t: string[]; x: string; d: string; m: number;
}
export interface Discovery {
  locale: Locale;
  total: number;
  records: RecordIndex[];
  facets: Record<FacetKey, FacetOption[]>;
  categories: Array<{ n: string; s: string; c: number }>;
  tags: Array<{ n: string; s: string; c: number; type: TagType }>;
  aliases: string[][];
  photos: Map<string, Photo | undefined>;
  recipes: Recipe[];
  facetsOf: Map<string, Record<FacetKey, string[]>>;
}

export type TagType = 'ingredient' | 'dish' | 'technique' | 'cuisine' | 'season' | 'diet';
const TAG_TYPE: Record<Exclude<TagType, 'ingredient'>, string[]> = {
  season: ['лято', 'пролет', 'есен', 'зима'],
  diet: ['вегетарианско', 'постно'],
  cuisine: ['авторска кухня', 'българска кухня', 'японска кухня', 'банска кухня'],
  technique: ['грил', 'скара', 'сувид', 'конфи', 'фурна', 'тиган', 'пържено', 'панировка', 'глазура', 'глинен съд', 'застройка', 'гранита', 'туил', 'карамел'],
  dish: ['баница', 'кюфтета', 'кебапчета', 'супа', 'чорба', 'яхния', 'гювеч', 'гювече', 'капама', 'сарми', 'мусака', 'тарт', 'торта', 'десерт', 'закуска', 'мезе', 'салата', 'равиоли', 'руло', 'Уелингтън', 'Beef Wellington', 'паприкаш', 'пюре', 'гарнитура', 'хапки', 'омлет', 'суфле', 'палачинки', 'мекици', 'козунак', 'Великден', 'Гергьовден', 'празнично', 'тесто', 'кори', 'тиквеник', 'зелник', 'дроб сарма', 'Киев', 'овчарска салата', 'миш-маш', 'сорбе', 'сладолед', 'мус', 'безе', 'павлова', 'тальолини', 'паста', 'галушки', 'консоме', 'биск', 'бульон', 'сос', 'маслен сос', 'гастрик', 'холандез', 'пралин'],
};
export const tagType = (key: string): TagType => {
  for (const [type, list] of Object.entries(TAG_TYPE)) if (list.includes(key)) return type as TagType;
  return 'ingredient';
};

const ingNames = (r: Recipe) => {
  const set = new Set<string>();
  for (const g of r.data.ingredients) for (const it of g.items) { const n = (typeof it === 'string' ? it : it.name).toLocaleLowerCase(localeInfo[r.locale].intl).trim(); if (n) set.add(n); }
  return [...set];
};

const cache = new Map<Locale, Promise<Discovery>>();
export const getDiscovery = (locale: Locale) => {
  if (!cache.has(locale)) cache.set(locale, build(locale));
  return cache.get(locale)!;
};

async function build(locale: Locale): Promise<Discovery> {
  const recipes = await getRecipes(locale);
  const facetsOf = new Map(recipes.map((r) => [r.id, recipeFacets(r)] as const));
  const photos = new Map<string, Photo | undefined>();
  for (const r of recipes) photos.set(r.id, await getCoverPhoto(r));

  const facets = {} as Record<FacetKey, FacetOption[]>;
  const optionLabel = new Map<string, string>();
  for (const k of FACET_ORDER) {
    const defs = GROUPS[k];
    facets[k] = defs
      .map((g): FacetOption => ({ id: g.id, label: g.label(locale), count: recipes.filter((r) => facetsOf.get(r.id)![k].includes(g.id)).length }))
      .filter((o) => o.count > 0);
    for (const o of facets[k]) optionLabel.set(`${k}:${o.id}`, o.label);
  }
  // Връзки към съществуващи страници на категории (1:1 с брой от самата категория)
  const categories = getCategories(recipes, locale);
  for (const rule of DISH) {
    if (!rule.category) continue;
    const c = categories.find((x) => x.key === rule.category);
    const o = facets.dish.find((x) => x.id === rule.id);
    if (c && o) o.href = href(locale, 'categories', c.slug);
  }

  const records: RecordIndex[] = [];
  for (const r of recipes) {
    const ph = photos.get(r.id);
    let im: RecordIndex['im'];
    if (ph) {
      const img = await getImage({ src: ph.image, width: 480, format: 'webp', ...wmProps(ph, 'thumb') });
      im = [img.src, Number(img.attributes.width), Number(img.attributes.height)];
    }
    const f = facetsOf.get(r.id)!;
    const labels = FACET_ORDER.flatMap((k) => f[k].map((id) => optionLabel.get(`${k}:${id}`))).filter(Boolean) as string[];
    records.push({
      i: r.id, u: href(locale, 'recipes', r.id), n: r.data.title, c: categoryLabel(locale, r),
      ...(im ? { im } : {}), ...(ph ? { a: ph.alt } : {}), f, k: ingNames(r),
      t: r.bg.tags.map((x) => termLabel(locale, 'tag', x) ?? x), x: labels.join(' '), d: r.data.date.toISOString().slice(0, 10),
      m: r.data.prepTime + r.data.cookTime + r.data.restTime,
    });
  }
  const tags = getTags(recipes, locale).map((x) => ({ n: x.name, s: x.slug, c: x.recipes.length, type: tagType(x.key) }));
  return { locale, total: recipes.length, records, facets, categories: categories.map((c) => ({ n: c.name, s: c.slug, c: c.recipes.length })), tags, aliases: map.aliases as string[][], photos, recipes, facetsOf };
}

const categoryLabel = (locale: Locale, r: Recipe) => termLabel(locale, 'category', r.bg.category) ?? r.data.category;

/** Адрес на състоянието на филтрите: /bg/kategorii/?dish=soups,mains&cuisine=japanese#rezultati */
export function discoveryUrl(locale: Locale, state: Partial<Record<FacetKey, string[]>> & { q?: string } = {}): string {
  const p = new URLSearchParams();
  for (const k of FACET_ORDER) if (state[k]?.length) p.set(k, state[k]!.join(','));
  if (state.q) p.set('q', state.q);
  const qs = p.toString();
  return `${href(locale, 'categories')}${qs ? `?${qs}` : ''}#rezultati`;
}

export interface ExploreItem { label: string; href: string }
/**
 * Бягащата лента във футъра: кухните (без сборната „Азиатска“), подредени по брой рецепти, и след всеки две – по един вид ястие.
 * Чете само данните на рецептите (без снимки), затова е евтина за всяка страница. Нова кухня с рецепта влиза сама.
 */
const exploreCache = new Map<Locale, Promise<ExploreItem[]>>();
export const exploreItems = (locale: Locale) => {
  if (!exploreCache.has(locale)) exploreCache.set(locale, buildExplore(locale));
  return exploreCache.get(locale)!;
};
async function buildExplore(locale: Locale): Promise<ExploreItem[]> {
  const recipes = await getRecipes(locale);
  const facets = recipes.map(recipeFacets);
  const list = (k: 'cuisine' | 'dish') => GROUPS[k]
    .map((g) => ({ g, n: facets.filter((f) => f[k].includes(g.id)).length }))
    .filter((x) => x.n > 0 && x.g.id !== 'asian')
    .sort((a, b) => b.n - a.n);
  const categories = getCategories(recipes, locale);
  const cuisines = list('cuisine').map(({ g }) => ({ label: t(locale, 'footer.cuisine', { name: g.label(locale) }), href: discoveryUrl(locale, { cuisine: [g.id] }) }));
  const dishes = list('dish').map(({ g }) => {
    const c = g.category && categories.find((x) => x.key === g.category);
    return { label: g.label(locale), href: c ? href(locale, 'categories', c.slug) : discoveryUrl(locale, { dish: [g.id] }) };
  });
  const out: ExploreItem[] = [];
  while (cuisines.length || dishes.length) out.push(...cuisines.splice(0, 2), ...dishes.splice(0, 1));
  return out;
}

/** Подредба по азбука на езика (bg: Ѐ-ӿ, en: A-Z) */
export const collator = (locale: Locale) => new Intl.Collator(localeInfo[locale].intl, { sensitivity: 'base', numeric: true });

/** Рецептите (най-новите първо) с даден идентификатор на фасета */
export const recipesIn = (d: Discovery, facet: FacetKey, id: string) => d.recipes.filter((r) => d.facetsOf.get(r.id)![facet].includes(id));

/** Избира заглавна снимка на ястие за колекция: първата рецепта със снимка, която още не е използвана на страницата (разнообразие без измислица) */
export function pickPhoto(d: Discovery, candidates: Recipe[], used: Set<string>, avoid: ReadonlySet<string> = skippedPhotos): { photo?: Photo; recipe?: Recipe } {
  for (const r of candidates) { const p = d.photos.get(r.id); if (p && !used.has(r.id)) { used.add(r.id); return { photo: p, recipe: r }; } }
  // Всички вече са използвани: повтаря се снимка, но по възможност не изключена и не от avoid (напр. горната лента)
  for (const r of candidates) { const p = d.photos.get(r.id); if (p && !avoid.has(r.id)) return { photo: p, recipe: r }; }
  for (const r of candidates) { const p = d.photos.get(r.id); if (p) return { photo: p, recipe: r }; }
  return {};
}
/** Рецептите в двете водещи карти („Българска традиционна кухня“ и „Авторска кухня“): ръчно подбрани, сменят се всеки час по този ред */
export const hourlyIds = map.hourly as { traditional: string[]; fine: string[] };
/** Подбраните рецепти от колекцията, които са публикувани и имат снимка; отбелязват се като използвани, за да не се повтарят снимките им в другите карти */
export function hourlyRecipes(d: Discovery, candidates: Recipe[], ids: readonly string[], used: Set<string>): Recipe[] {
  const byId = new Map(candidates.filter((r) => d.photos.get(r.id)).map((r) => [r.id, r]));
  const found = ids.filter((id) => byId.has(id));
  for (const id of found) used.add(id);
  return found.map((id) => byId.get(id)!);
}
/** Рецепти, чиято заглавна снимка не се избира за лентата и картите в „Категории“ (самите рецепти остават навсякъде) */
/** sameCover: рецепти с почти същата снимка като друга; в „Категории“ се показва само другата. */
export const skippedPhotoIds: string[] = [...map.notOnCategories, ...map.sameCover];
/**
 * Подходяща ли е снимката за плочката на продукта: той е единственият основен продукт и е в името („Свинско с праз“, а не
 * „Гъска с кисело зеле“ в „Зеленчуци“). Прегледаните изключения са в tileProducts (discovery-map.json).
 */
export function showsProduct(r: Recipe, id: string): boolean {
  const { skip, add } = map.tileProducts as Record<'skip' | 'add', Record<string, string[] | undefined>>;
  if (add[id]?.includes(r.id)) return true;
  const own = recipeFacets(r).ingredient;
  return own.length === 1 && own[0] === id && INGREDIENT.find((g) => g.id === id)!.title.test(title(r.bg)) && !skip[id]?.includes(r.id);
}
const skippedPhotos: ReadonlySet<string> = new Set(skippedPhotoIds);
