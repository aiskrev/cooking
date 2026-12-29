// Сезонен календар (F13) в администрацията: ръчните корекции живеят във _seasons.json до рецептите (както _site.json)
// и стигат до сайта със следващото публикуване. Правилата са общите с публичния сайт (src/lib/seasons/core.ts).
import fs from 'node:fs';
import path from 'node:path';
import { applyOverrides, collect, OVERRIDES_FILE, parseOverride, readOverrides } from '../../src/lib/seasons/core.ts';
import { loadAll } from './reports.mjs';

export const DATA = JSON.parse(fs.readFileSync(new URL('../../src/lib/seasons/periods.json', import.meta.url), 'utf8'));
const IDS = DATA.periods.map((p) => p.id);
const fileOf = (ctx) => path.join(ctx.config.contentDir, OVERRIDES_FILE);

export function loadOverrides(ctx) {
  try { return readOverrides(JSON.parse(fs.readFileSync(fileOf(ctx), 'utf8')), IDS); } catch { return {}; }
}

/** Публикуваните рецепти със снимка – същите, които сайтът може да покаже. */
export function seasonItems(ctx) {
  return loadAll(ctx).filter((r) => !r.broken && r.s.publication === 'published' && r.files.length).map((r) => ({ slug: r.slug, title: r.s.title, tags: r.data.tags ?? [] }));
}

export function seasonState(ctx) {
  const overrides = loadOverrides(ctx), items = seasonItems(ctx), title = new Map(items.map((i) => [i.slug, i.title]));
  const periods = applyOverrides(DATA.periods, overrides);
  return {
    periods, overrides,
    collection: (p) => { const c = collect(p, items, overrides[p.id]); return { ...c, items: c.slugs.map((slug) => ({ slug, title: title.get(slug) })) }; },
  };
}

/** input – полетата от формата; празна корекция маха записа. Връща { ok, before, after } или { status, error }. */
export function saveOverride(ctx, id, input) {
  if (!IDS.includes(id)) return { status: 404, error: 'Няма такъв период.' };
  const r = parseOverride(input, new Set(seasonItems(ctx).map((i) => i.slug)));
  if (r.error === 'dates') return { status: 422, error: 'Въведете и двете дати във формата ММ-ДД (например 02-01), или оставете и двете празни.' };
  if (r.error === 'many') return { status: 422, error: 'Най-много 40 адреса в едно поле.' };
  if (r.error === 'slug') return { status: 422, error: `Няма публикувана рецепта със снимка с адрес „${r.detail}“.` };
  const all = loadOverrides(ctx), before = all[id] ?? {};
  if (Object.keys(r.value).length) all[id] = r.value; else delete all[id];
  const clean = Object.fromEntries(Object.entries(all).map(([k, o]) => [k, JSON.parse(JSON.stringify({ ...o, off: o.off || undefined }))]));
  const f = fileOf(ctx), tmp = `${f}.tmp-${process.pid}`;
  if (Object.keys(clean).length) { fs.writeFileSync(tmp, JSON.stringify({ version: 1, periods: clean }, null, 2) + '\n', 'utf8'); fs.renameSync(tmp, f); }
  else fs.rmSync(f, { force: true });
  return { ok: true, before, after: r.value };
}
