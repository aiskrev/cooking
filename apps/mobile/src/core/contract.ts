// Договорът с каталога /mobile/v1 (docs/mobile/CONTENT_CONTRACT.md). Нищо не влиза в базата, преди да мине оттук.
export type Locale = 'bg' | 'en';
export const LOCALES: readonly Locale[] = ['bg', 'en'];
export const SCHEMA = 1;

export interface FileRef { url: string; bytes: number; sha256: string }
export interface Manifest { schemaVersion: number; minSchemaVersion: number; releaseId: string; generatedAt: string; locales: Record<Locale, { count: number; index: FileRef }> }
export interface HomeData {
  hero: string[]; featured: string[]; traditional: { main: string[]; other: string[] };
  traditionalGrid: string[]; fine: string[]; latest: string[]; christmas: Record<string, string[]>; types: string[];
}
export interface Summary {
  id: string; title: string; description: string; url: string; category: string; type: string; collection: string; difficulty?: string;
  minutes: number; servings: number; date: string; image?: [url: string, width: number, height: number]; alt?: string;
  tags: string[]; facets: Record<string, string[]>; ingredients: string[]; steps: number; photos: number; detail: FileRef;
}
export interface Facet { key: string; options: { id: string; label: string }[] }
export interface Index { schemaVersion: number; locale: Locale; facets: Facet[]; aliases: string[][]; home: HomeData; recipes: Summary[] }

export interface Ingredient { a?: number; u?: string; n: string; o?: string; s: boolean; k?: string }
export interface Step { n: number; title?: string; text: string; why?: string; cue?: string; avoid?: string; minutes?: number; photo?: number }
export interface PhotoData { alt: string; caption?: string; w: number; h: number; src: [width: number, url: string][] }
export interface Detail {
  schemaVersion: number; id: string; locale: Locale; url: string; title: string; description: string; intro?: string; context?: string;
  collection: string; category: string; cuisine?: string; method: string[]; difficulty?: string; time: { prep: number; cook: number; rest: number };
  servings: number; ingredients: { title?: string; items: Ingredient[] }[]; steps: Step[]; photos: PhotoData[]; cover?: number; hero?: number;
  mise: string[]; technique?: string; temperature?: string; balance?: string; tips: string[]; mistakes: string[]; substitutions: string[];
  plating?: string; serving?: string; storage?: string; allergens: string[]; possibleAllergens: string[];
  notice: { illustrative?: string; review?: string; translation?: string }; notes: { k: 'p' | 'h' | 'li'; x: string }[]; related: string[];
}

export class ContractError extends Error {}
const fail = (m: string): never => { throw new ContractError(m); };
const obj = (v: unknown, w: string): Record<string, any> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : fail(`${w}: очакван обект`));
const str = (v: unknown, w: string, max = 5000): string => (typeof v === 'string' && v.trim() && v.length <= max ? v : fail(`${w}: очакван текст`));
const int = (v: unknown, w: string, min = 0, max = 1e8): number => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fail(`${w}: очаквано число`));
const arr = (v: unknown, w: string, max = 20000): any[] => (Array.isArray(v) && v.length <= max ? v : fail(`${w}: очакван списък`));

export const isId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,159}$/.test(v);
const IMAGE = /^\/_astro\/[A-Za-z0-9._-]{1,220}\.webp$/;
export const isImagePath = (v: unknown): v is string => typeof v === 'string' && IMAGE.test(v) && !v.includes('..');
const PAGES: Record<Locale, string> = { bg: '/bg/recepti/', en: '/en/recipes/' };

function fileRef(v: unknown, w: string, prefix: string): FileRef {
  const r = obj(v, w);
  const url = str(r.url, w, 300), sha256 = str(r.sha256, w, 64);
  if (!/^[0-9a-f]{64}$/.test(sha256)) fail(`${w}: отпечатък`);
  if (url !== `${prefix}.${sha256.slice(0, 16)}.json`) fail(`${w}: недопустим адрес`);
  return { url, sha256, bytes: int(r.bytes, w, 2, 20e6) };
}

export const isTime = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(v) && !Number.isNaN(Date.parse(v));
export function parseManifest(v: unknown): Manifest {
  const m = obj(v, 'manifest');
  if (int(m.minSchemaVersion, 'minSchemaVersion', 1) > SCHEMA) fail('unsupported-schema');
  const locales = obj(m.locales, 'locales');
  const one = (l: Locale) => { const x = obj(locales[l], l); return { count: int(x.count, `${l}.count`, 1, 20000), index: fileRef(x.index, `${l}.index`, `/mobile/v1/${l}/index`) }; };
  // Датата решава кой каталог е по-нов (вграденият или вече приетият): неразчетена стойност би спряла следващите вградени каталози.
  if (!isTime(m.generatedAt)) fail('generatedAt: дата');
  return { schemaVersion: int(m.schemaVersion, 'schemaVersion', 1), minSchemaVersion: m.minSchemaVersion, releaseId: str(m.releaseId, 'releaseId', 64), generatedAt: str(m.generatedAt, 'generatedAt', 40), locales: { bg: one('bg'), en: one('en') } };
}

export function parseIndex(v: unknown, locale: Locale, count: number): Index {
  const x = obj(v, 'index');
  if (x.locale !== locale) fail('index: друг език');
  const recipes = arr(x.recipes, 'recipes');
  if (recipes.length !== count) fail(`index: ${recipes.length} рецепти вместо ${count}`);
  const ids = new Set<string>();
  for (const raw of recipes) {
    const r = obj(raw, 'рецепта');
    if (!isId(r.id)) fail('рецепта: идентификатор');
    if (ids.has(r.id)) fail(`повторен идентификатор ${r.id}`);
    ids.add(r.id);
    str(r.title, r.id, 300); str(r.description, r.id, 1000); int(r.minutes, r.id); int(r.servings, r.id, 1, 1000); int(r.steps, r.id, 1, 200);
    if (r.url !== `${PAGES[locale]}${r.id}/`) fail(`${r.id}: адрес на страницата`);
    if (r.image !== undefined && !(Array.isArray(r.image) && isImagePath(r.image[0]))) fail(`${r.id}: снимка`);
    arr(r.tags, r.id); arr(r.ingredients, r.id); obj(r.facets, r.id);
    fileRef(r.detail, r.id, `/mobile/v1/${locale}/recipes/${r.id}`);
  }
  // Ротациите сочат само към рецепти от същия индекс.
  const h = obj(x.home, 'home');
  const known = (l: unknown, w: string) => { for (const id of arr(l, w)) if (!ids.has(id)) fail(`${w}: непозната рецепта ${id}`); };
  for (const k of ['featured', 'traditionalGrid', 'fine', 'latest']) known(h[k], `home.${k}`);
  for (const t of arr(h.types, 'home.types', 200)) str(t, 'home.types', 100);
  known(h.hero, 'home.hero'); known(h.traditional?.main, 'home.main'); known(h.traditional?.other, 'home.other');
  for (const [k, l] of Object.entries(obj(h.christmas, 'home.christmas'))) known(l, `home.${k}`);
  for (const f of arr(x.facets, 'facets')) { str(f.key, 'facet'); arr(f.options, 'facet'); }
  return x as unknown as Index;
}

export function parseDetail(v: unknown, id: string, locale: Locale): Detail {
  const d = obj(v, id);
  if (d.id !== id || d.locale !== locale) fail(`${id}: друга рецепта`);
  if (int(d.schemaVersion, id, 1) > SCHEMA) fail('unsupported-schema');
  str(d.title, id); int(d.servings, id, 1, 1000);
  const t = obj(d.time, id); int(t.prep, id); int(t.cook, id); int(t.rest, id);
  const photos = arr(d.photos, id, 200);
  for (const p of photos) { str(p.alt, id); int(p.w, id, 1); int(p.h, id, 1); if (!arr(p.src, id, 10).length || !p.src.every((s: any) => Array.isArray(s) && isImagePath(s[1]))) fail(`${id}: адрес на снимка`); }
  arr(d.steps, id, 200).forEach((s, i) => {
    if (s.n !== i + 1) fail(`${id}: номер на стъпка`);
    str(s.text, id); if (s.minutes !== undefined) int(s.minutes, id, 1, 100000);
    if (s.photo !== undefined && !photos[s.photo]) fail(`${id}: снимка на стъпка ${i + 1}`);
  });
  for (const g of arr(d.ingredients, id, 100)) for (const i of arr(g.items, id, 300)) { str(i.n, id); if (i.a !== undefined && !(typeof i.a === 'number' && i.a > 0)) fail(`${id}: количество`); }
  if (!d.steps.length) fail(`${id}: без стъпки`);
  return d as unknown as Detail;
}
