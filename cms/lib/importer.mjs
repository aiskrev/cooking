// Внос на рецепти (спецификация §24): Markdown с frontmatter, JSON и CSV. Винаги чернови; съществуващи рецепти не се презаписват;
// първо „сух преглед“ (dry-run) без запис, после запис след изрично потвърждение. Снимки не се внасят (ZIP пакетите НЕ са реализирани).
import { slugs, normalize, validate, writeRecipe, recordRevision, parseMarkdown, SLUG_RE } from './recipes.mjs';
import { slugify } from './util.mjs';

export const MAX_ITEMS = 100;

/** Малък разбирач на CSV (RFC 4180): кавички, двойни кавички, нови редове в полета. */
export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  const s = String(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export const CSV_TEMPLATE = 'slug,title,category,description,servings,prepTime,cookTime,ingredients,steps\n'
  + 'primer-supa,Пример: супа,Супи,"Кратко описание на ястието, поне двайсетина знака.",4,15,30,"2|л|вода\n1|ч.л.|сол\n|на вкус|черен пипер","Сварете водата.\nДобавете солта и подправките."\n';

function fromCsv(text) {
  const [head, ...rows] = parseCsv(text);
  if (!head) throw new Error('Празен CSV файл.');
  const col = Object.fromEntries(head.map((h, i) => [h.trim(), i]));
  if (!('title' in col)) throw new Error('Липсва колона „title“.');
  const get = (r, k) => (k in col ? (r[col[k]] ?? '').trim() : '');
  return rows.map((r) => {
    const ingredients = get(r, 'ingredients').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [a, u, ...n] = l.split('|');
      if (n.length === 0) return { name: a.trim() };
      const amount = a.trim() === '' ? undefined : Number(a.trim().replace(',', '.'));
      return { name: n.join('|').trim(), ...(Number.isFinite(amount) ? { amount, scale: true } : {}), ...(u.trim() ? { unit: u.trim() } : {}) };
    });
    const data = {
      title: get(r, 'title'), category: get(r, 'category'), description: get(r, 'description'),
      servings: Number(get(r, 'servings')) || 4, prepTime: Number(get(r, 'prepTime')) || 0, cookTime: Number(get(r, 'cookTime')) || 0,
      ingredients: [{ items: ingredients }], steps: get(r, 'steps').split('\n').map((l) => l.trim()).filter(Boolean).map((text) => ({ text })),
    };
    return { slug: get(r, 'slug'), data, body: '' };
  });
}

/** Превръща качения текст в списък от {slug?, data, body}. Хвърля Error със съобщение на български. */
export function parseItems(format, text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Няма данни за внос.');
  if (text.length > 4 * 1024 * 1024) throw new Error('Файлът е твърде голям (до 4 MB).');
  let items;
  if (format === 'md') { const { data, body } = parseMarkdown(text); items = [{ slug: data.slug, data, body }]; }
  else if (format === 'csv') items = fromCsv(text);
  else if (format === 'json') {
    let j; try { j = JSON.parse(text); } catch { throw new Error('Невалиден JSON.'); }
    const arr = Array.isArray(j) ? j : Array.isArray(j?.recipes) ? j.recipes : [j];
    items = arr.map((x) => (x && typeof x === 'object' && x.data && typeof x.data === 'object' ? { slug: x.slug, data: x.data, body: x.body ?? '' } : { slug: x?.slug, data: x ?? {}, body: x?.body ?? '' }));
  } else throw new Error('Непознат формат (позволени: md, json, csv).');
  if (!items.length) throw new Error('Не са намерени рецепти.');
  if (items.length > MAX_ITEMS) throw new Error(`Най-много ${MAX_ITEMS} рецепти наведнъж.`);
  return items;
}

/** Данните за запис: без снимки (не се внасят), винаги чернова. */
function toDraft(item) {
  const raw = JSON.parse(JSON.stringify(item.data ?? {}));
  delete raw.photos; delete raw.cover; delete raw.carousel; delete raw.slug; delete raw.translation;
  if (Array.isArray(raw.steps)) raw.steps = raw.steps.map((s) => { const { photo, ...rest } = s ?? {}; return rest; });
  return normalize({ ...raw, publication: 'draft', date: undefined }, {});
}

/** Сух преглед: какво ще стане с всеки елемент. Нищо не се записва. */
export function planImport(ctx, items) {
  const existing = new Set(slugs(ctx));
  const seen = new Set();
  return items.map((item, i) => {
    const out = { index: i, title: String(item.data?.title ?? '').slice(0, 120), slug: '', status: 'create', errors: [], warnings: [] };
    try {
      const d = toDraft(item);
      const slug = slugify(item.slug || d.title || '');
      out.slug = slug; out.title = d.title;
      if (!slug || !SLUG_RE.test(slug)) { out.status = 'error'; out.errors.push('Липсва или е невалиден адрес (slug).'); return out; }
      if (existing.has(slug)) { out.status = 'exists'; out.warnings.push('Рецепта с този адрес вече съществува – няма да бъде презаписана.'); return out; }
      if (seen.has(slug)) { out.status = 'error'; out.errors.push('Повтарящ се адрес във файла.'); return out; }
      seen.add(slug);
      const v = validate(ctx, slug, d);
      if (v.errors.length) { out.status = 'error'; out.errors.push(...v.errors.map((e) => e.msg)); }
      out.warnings.push(...v.warnings.map((w) => w.msg));
    } catch (e) { out.status = 'error'; out.errors.push('Неразбираеми данни: ' + String(e.message).slice(0, 120)); }
    return out;
  });
}

/** Записва като чернови само елементите със състояние „create“. Идемпотентно: втори път всичко е „exists“. */
export function commitImport(ctx, items, { userId, actor, ip }) {
  const plan = planImport(ctx, items);
  const created = [];
  for (const p of plan) {
    if (p.status !== 'create') continue;
    const item = items[p.index];
    const d = toDraft(item);
    writeRecipe(ctx, p.slug, d, String(item.body ?? ''));
    recordRevision(ctx, p.slug, 'import', d, String(item.body ?? ''), userId);
    ctx.audit(actor, 'recipe.import', p.slug, null, ip);
    created.push(p.slug);
  }
  return { plan, created };
}
