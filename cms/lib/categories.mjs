// Категории (вид ястие): нова категория с имена на български и английски, преди към нея да има рецепти. Съществуващата таксономия не се пипа;
// преименуването и сливането са в api.mjs (taxonomy/rename). Създадените празни категории се пазят в _categories.json до рецептите.
import fs from 'node:fs';
import path from 'node:path';
import { vocabulary } from './recipes.mjs';
import { saveTaxonomyTerm } from './translations.mjs';

const fileOf = (ctx) => path.join(ctx.config.contentDir, '_categories.json');
export function readCreated(ctx) {
  try { const j = JSON.parse(fs.readFileSync(fileOf(ctx), 'utf8')); return Array.isArray(j.created) ? j.created : []; } catch { return []; }
}
export function readMeta(ctx) {
  try { const j = JSON.parse(fs.readFileSync(fileOf(ctx), 'utf8')); return j.meta && typeof j.meta === 'object' ? j.meta : {}; } catch { return {}; }
}
function write(ctx, created, meta = readMeta(ctx)) {
  const f = fileOf(ctx), tmp = f + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify({ version: 1, created, meta }, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, f);
}
const err = (status, error) => ({ ok: false, status, error });

export function createCategory(ctx, { bg, en, descBg = '', descEn = '' }) {
  const b = String(bg ?? '').trim().slice(0, 60), e = String(en ?? '').trim().slice(0, 60);
  if (!b || !e) return err(422, 'Въведете име на български и на английски.');
  const exists = [...vocabulary(ctx).categories.map((c) => c.name), ...readCreated(ctx).map((c) => c.bg)].some((n) => n.toLowerCase() === b.toLowerCase());
  if (exists) return err(409, 'Вече има категория с това име.');
  const t = saveTaxonomyTerm(ctx, 'category', b, e);
  if (t.error) return err(t.status ?? 400, t.error);
  write(ctx, [...readCreated(ctx), { bg: b, en: e, descBg: String(descBg).slice(0, 400), descEn: String(descEn).slice(0, 400), at: Date.now() }]);
  return { ok: true };
}
/** Празна категория (без рецепти) може да се изтрие; категория с рецепти – само чрез сливане. */
export function deleteCategory(ctx, bg) {
  if (vocabulary(ctx).categories.some((c) => c.name === bg && c.count > 0)) return err(409, 'Към категорията има рецепти. Слейте я с друга (преименуване към съществуващо име).');
  const cur = readCreated(ctx);
  if (!cur.some((c) => c.bg === bg)) return err(404, 'Няма такава създадена категория.');
  write(ctx, cur.filter((c) => c.bg !== bg));
  return { ok: true };
}
export const forgetCategory = (ctx, bg) => { const cur = readCreated(ctx); if (cur.some((c) => c.bg === bg)) write(ctx, cur.filter((c) => c.bg !== bg)); };

/**
 * Преименуване в записите на самите категории (рецептите се сменят в api.mjs). `merging` = целта вече е съществувала (сливане):
 * тогава нейните настройки остават, а старият запис се маха. Иначе празната категория, описанията, редът, родителят и корицата се запазват под новото име.
 */
export function renameCategory(ctx, from, to, { merging }) {
  if (from === to) return;
  const created = readCreated(ctx), meta = { ...readMeta(ctx) };
  const nextCreated = merging ? created.filter((c) => c.bg !== from) : created.map((c) => (c.bg === from ? { ...c, bg: to } : c));
  // сливане в собствена подкатегория: целта заема мястото на изходната, иначе се получава затворен кръг от родители
  if (merging) {
    let p = meta[to]?.parent; const seen = new Set();
    while (p && p !== from && !seen.has(p)) { seen.add(p); p = meta[p]?.parent; }
    if (p === from) meta[to] = { ...meta[to], parent: meta[from]?.parent ?? null };
  }
  if (!merging && meta[from]) meta[to] = meta[from];
  delete meta[from];
  for (const [name, m] of Object.entries(meta)) if (m?.parent === from) meta[name] = { ...m, parent: name === to ? null : to };
  write(ctx, nextCreated, meta);
}

// ---- Подредба, родител, корица и архив на категория (метаданни в _categories.json → meta). Имената и адресите не се променят. ----
import { slugs as allSlugs, listPhotoFiles } from './recipes.mjs';

const defaults = (m = {}) => ({ order: Number.isInteger(m.order) ? m.order : null, parent: m.parent ?? null, archived: !!m.archived, cover: m.cover ?? null });

/** Категориите с метаданни и брой рецепти (за страницата и проверките). */
export function categoryList(ctx) {
  const meta = readMeta(ctx), created = new Map(readCreated(ctx).map((c) => [c.bg, c]));
  return vocabulary(ctx).categories.map((c) => ({ name: c.name, count: c.count, created: created.has(c.name), ...defaults(meta[c.name]) })).sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || a.name.localeCompare(b.name, 'bg'));
}

export function setCategoryMeta(ctx, bg, input) {
  const cats = vocabulary(ctx).categories, known = new Set([...cats.map((c) => c.name), ...readCreated(ctx).map((c) => c.bg)]);
  if (!known.has(bg)) return err(404, 'Категорията не е намерена.');
  const meta = readMeta(ctx), next = { ...defaults(meta[bg]) };
  if ('order' in input) {
    const raw = input.order; const n = raw === '' || raw == null ? null : Number(raw);
    if (n !== null && !(Number.isInteger(n) && n >= 0 && n <= 9999)) return err(422, 'Редът е цяло число от 0 до 9999.');
    next.order = n;
  }
  if ('parent' in input) {
    const p = input.parent ? String(input.parent) : null;
    if (p) {
      if (p === bg) return err(422, 'Категория не може да е родител на себе си.');
      if (!known.has(p)) return err(422, 'Родителската категория не съществува.');
      for (let x = p; x; x = meta[x]?.parent) if (x === bg) return err(422, 'Родителят би създал цикъл.');
    }
    next.parent = p;
  }
  if ('archived' in input) {
    const a = input.archived === true || input.archived === 'true' || input.archived === 1;
    const n = cats.find((c) => c.name === bg)?.count ?? 0;
    if (a && n > 0) return err(409, `Към категорията има ${n} рецепти – не може да се архивира. Слейте я или преместете рецептите.`);
    if (a && Object.entries(meta).some(([k, v]) => v?.parent === bg && !v.archived)) return err(409, 'Има неархивирани подкатегории.');
    next.archived = a;
  }
  if ('cover' in input) {
    const c = input.cover ? String(input.cover) : null;
    if (c) {
      const [s, f] = c.split('/');
      if (!s || !f || !allSlugs(ctx).includes(s) || !listPhotoFiles(ctx, s).includes(f)) return err(422, 'Снимката за корица не съществува.');
    }
    next.cover = c;
  }
  const out = { ...meta, [bg]: next };
  if (next.order === null && !next.parent && !next.archived && !next.cover) delete out[bg];
  write(ctx, readCreated(ctx), out);
  return { ok: true, meta: next };
}
