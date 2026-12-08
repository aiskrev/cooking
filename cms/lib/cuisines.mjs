// Модул „Кухни“: речник на кухните (id, имена на български и английски, регион, родител, описания, ред, видимост, състояние) и
// принадлежност на рецептите. Не променя имената и съпоставянията, които вече съществуват: началният регистър се засява от
// прегледаното съпоставяне в src/lib/discovery-map.json и от полето „Българска“ в рецептите (само чете).
import fs from 'node:fs';
import path from 'node:path';
import { readRegistry, writeRegistry } from './cuisine-store.mjs';
import { slugs, readRecipe, SLUG_RE } from './recipes.mjs';

export const ID_RE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const err = (status, error) => ({ ok: false, status, error });
const str = (v, max) => String(v ?? '').trim().slice(0, max);

const REGIONS = { europe: ['Европа', 'Europe'], asia: ['Азия', 'Asia'], other: ['Друго', 'Other'] };
// Съществуващите кухни на сайта (имената са същите като в src/i18n/ui) – началното съдържание на регистъра
const SEED = [
  ['bulgarian', 'Българска', 'Bulgarian', 'europe', 'BG'], ['french', 'Френска', 'French', 'europe', 'FR'], ['italian', 'Италианска', 'Italian', 'europe', 'IT'],
  ['british', 'Британска', 'British', 'europe', 'GB'], ['japanese', 'Японска', 'Japanese', 'asia', 'JP'], ['korean', 'Корейска', 'Korean', 'asia', 'KR'],
  ['thai', 'Тайландска', 'Thai', 'asia', 'TH'], ['chinese', 'Китайска', 'Chinese', 'asia', 'CN'], ['vietnamese', 'Виетнамска', 'Vietnamese', 'asia', 'VN'],
  ['indonesian', 'Индонезийска', 'Indonesian', 'asia', 'ID'], ['indian', 'Индийска', 'Indian', 'asia', 'IN'], ['singaporean', 'Сингапурска', 'Singaporean', 'asia', 'SG'],
  ['asian', 'Азиатска (всички)', 'Asian (all)', 'asia', ''],
];

/** Създава регистъра при първо ползване (идемпотентно). Връща регистъра. */
export function ensureRegistry(ctx) {
  const cur = readRegistry(ctx);
  if (cur) return cur;
  const reg = { version: 1, regions: REGIONS, cuisines: [], assignments: {} };
  SEED.forEach(([id, bg, en, region, country], i) => reg.cuisines.push({ id, slug: id, bg, en, region, country, parent: null, descBg: '', descEn: '', order: (i + 1) * 10, visible: true, status: 'active', builtin: true }));
  let map = {};
  try { map = JSON.parse(fs.readFileSync(path.join(ctx.config.appDir, 'src/lib/discovery-map.json'), 'utf8')).cuisines ?? {}; } catch { /* няма съпоставяне */ }
  const add = (slug, id) => { const a = (reg.assignments[slug] ??= []); if (!a.includes(id)) a.push(id); };
  for (const [id, list] of Object.entries(map)) if (reg.cuisines.some((c) => c.id === id)) for (const s of list) add(s, id);
  for (const s of slugs(ctx)) { const r = readRecipe(ctx, s); if (r && !r.error && r.data.cuisine === 'Българска') add(s, 'bulgarian'); }
  writeRegistry(ctx, reg);
  return reg;
}

export function listCuisines(ctx) {
  const reg = ensureRegistry(ctx);
  const counts = {};
  for (const ids of Object.values(reg.assignments)) for (const id of ids) counts[id] = (counts[id] ?? 0) + 1;
  return { regions: reg.regions, cuisines: [...reg.cuisines].sort((a, b) => a.order - b.order).map((c) => ({ ...c, recipes: counts[c.id] ?? 0 })) };
}

function checkFields(reg, c, { self = null } = {}) {
  if (!c.bg || !c.en) return 'Въведете име на български и на английски.';
  const dup = reg.cuisines.find((x) => x.id !== self && (x.bg.toLowerCase() === c.bg.toLowerCase() || x.en.toLowerCase() === c.en.toLowerCase()));
  if (dup) return `Вече има кухня със същото име („${dup.bg}“ / „${dup.en}“).`;
  if (c.region && !(c.region in reg.regions)) return 'Непознат регион.';
  if (c.parent) {
    const p = reg.cuisines.find((x) => x.id === c.parent);
    if (!p) return 'Родителската кухня не съществува.';
    for (let cur = p; cur; cur = cur.parent ? reg.cuisines.find((x) => x.id === cur.parent) : null) if (cur.id === self) return 'Кухня не може да е родител на себе си (цикъл).';
  }
  return null;
}
const clean = (i) => ({
  bg: str(i.bg, 60), en: str(i.en, 60), region: str(i.region, 20) || 'other', country: str(i.country, 40), parent: str(i.parent, 40) || null,
  descBg: str(i.descBg, 600), descEn: str(i.descEn, 600), order: Number.isFinite(Number(i.order)) ? Math.round(Number(i.order)) : undefined, visible: i.visible !== false && i.visible !== 'false' && i.visible !== 0,
});

export function createCuisine(ctx, input) {
  const reg = ensureRegistry(ctx);
  const id = str(input.id || input.slug, 40).toLowerCase();
  if (!ID_RE.test(id)) return err(422, 'Идентификаторът трябва да е от малки латински букви, цифри и тирета (напр. „greek“).');
  if (reg.cuisines.some((c) => c.id === id)) return err(409, 'Вече има кухня с този идентификатор.');
  const c = clean(input);
  const bad = checkFields(reg, c); if (bad) return err(422, bad);
  const order = c.order ?? (Math.max(0, ...reg.cuisines.map((x) => x.order)) + 10);
  reg.cuisines.push({ id, slug: id, ...c, order, status: 'active', builtin: false });
  writeRegistry(ctx, reg);
  return { ok: true, id };
}

export function updateCuisine(ctx, id, input) {
  const reg = ensureRegistry(ctx);
  const cur = reg.cuisines.find((c) => c.id === id);
  if (!cur) return err(404, 'Няма такава кухня.');
  const c = { ...clean({ ...cur, ...input }) };
  if (c.order === undefined) c.order = cur.order;
  const bad = checkFields(reg, c, { self: id }); if (bad) return err(422, bad);
  Object.assign(cur, c); // id/slug са стабилни и не се променят – адресите във филтрите не се чупят
  writeRegistry(ctx, reg);
  return { ok: true };
}

export function setCuisineStatus(ctx, id, status) {
  const reg = ensureRegistry(ctx);
  const cur = reg.cuisines.find((c) => c.id === id);
  if (!cur) return err(404, 'Няма такава кухня.');
  if (!['active', 'archived'].includes(status)) return err(422, 'Непознато състояние.');
  cur.status = status;
  writeRegistry(ctx, reg);
  return { ok: true };
}

/** Преглед преди сливане или изтриване: засегнати рецепти (и превод), без да се променя нищо. */
export function impact(ctx, id) {
  const reg = ensureRegistry(ctx);
  const recipes = Object.entries(reg.assignments).filter(([, ids]) => ids.includes(id)).map(([s]) => s);
  const withEn = recipes.filter((s) => fs.existsSync(path.join(ctx.config.contentDir, s, 'index.en.md')));
  return { id, recipes: recipes.length, slugs: recipes.slice(0, 50), translations: withEn.length, filterUrl: { bg: `/bg/kategorii/?cuisine=${id}#rezultati`, en: `/en/categories/?cuisine=${id}#rezultati` } };
}

/** Слива „from“ в „to“: рецептите се прехвърлят, изходната кухня се архивира (не се изтрива – старите връзки към филтъра остават безобидни). */
export function mergeCuisine(ctx, from, to) {
  const reg = ensureRegistry(ctx);
  const a = reg.cuisines.find((c) => c.id === from), b = reg.cuisines.find((c) => c.id === to);
  if (!a || !b) return err(404, 'Няма такава кухня.');
  if (from === to) return err(422, 'Изберете различна кухня за сливане.');
  if (b.status !== 'active') return err(422, 'Целевата кухня трябва да е активна.');
  let moved = 0;
  for (const [s, ids] of Object.entries(reg.assignments)) {
    if (!ids.includes(from)) continue;
    reg.assignments[s] = [...new Set(ids.map((x) => (x === from ? to : x)))]; moved++;
  }
  reg.cuisines.forEach((c) => { if (c.parent === from) c.parent = to; });
  a.status = 'archived';
  writeRegistry(ctx, reg);
  return { ok: true, moved };
}

export function deleteCuisine(ctx, id) {
  const reg = ensureRegistry(ctx);
  const cur = reg.cuisines.find((c) => c.id === id);
  if (!cur) return err(404, 'Няма такава кухня.');
  if (cur.builtin) return err(409, 'Кухните от първоначалния списък не се изтриват – архивирайте ги.');
  if (impact(ctx, id).recipes) return err(409, 'Към кухнята има рецепти. Преместете ги (сливане) или архивирайте кухнята.');
  if (reg.cuisines.some((c) => c.parent === id)) return err(409, 'Кухнята има подкухни.');
  reg.cuisines = reg.cuisines.filter((c) => c.id !== id);
  writeRegistry(ctx, reg);
  return { ok: true };
}

export function recipeCuisines(ctx, slug) {
  const reg = ensureRegistry(ctx);
  return { assigned: reg.assignments[slug] ?? [], available: reg.cuisines.filter((c) => c.status === 'active').sort((a, b) => a.order - b.order).map(({ id, bg, en, region, visible }) => ({ id, bg, en, region, visible })) };
}

/** Заменя кухните на рецептата. Могат да се задават само активни кухни; рецептата трябва да съществува. */
export function setRecipeCuisines(ctx, slug, ids) {
  if (!SLUG_RE.test(slug) || !readRecipe(ctx, slug)) return err(404, 'Рецептата не е намерена.');
  if (!Array.isArray(ids) || ids.some((x) => typeof x !== 'string')) return err(400, 'Невалиден списък.');
  const reg = ensureRegistry(ctx);
  const uniq = [...new Set(ids)];
  const bad = uniq.find((id) => !reg.cuisines.some((c) => c.id === id && c.status === 'active'));
  if (bad) return err(422, `Кухнята „${bad}“ не съществува или е архивирана.`);
  if (uniq.length) reg.assignments[slug] = uniq; else delete reg.assignments[slug];
  writeRegistry(ctx, reg);
  return { ok: true, assigned: uniq };
}
