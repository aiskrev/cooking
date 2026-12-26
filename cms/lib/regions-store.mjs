// Кулинарни области (F12) в администрацията: решенията на редактора живеят в _regions.json до рецептите и стигат до сайта
// със следващото публикуване. Предложенията не се пазят – изчисляват се от текста на рецептата (src/lib/bulgaria/core.ts).
import fs from 'node:fs';
import path from 'node:path';
import { DECISIONS_FILE, detect, KINDS, parseDecisions } from '../../src/lib/bulgaria/core.ts';
import { loadAll } from './reports.mjs';

export const DATA = JSON.parse(fs.readFileSync(new URL('../../src/lib/bulgaria/regions.json', import.meta.url), 'utf8'));
const IDS = DATA.regions.map((r) => r.id);
const fileOf = (ctx) => path.join(ctx.config.contentDir, DECISIONS_FILE);

export function loadDecisions(ctx) {
  try { return parseDecisions(JSON.parse(fs.readFileSync(fileOf(ctx), 'utf8')), IDS); } catch { return {}; }
}

/** Публикуваните рецепти с предложенията и решенията им. pending – предложения без решение. */
export function regionState(ctx) {
  const decisions = loadDecisions(ctx);
  const items = loadAll(ctx).filter((r) => !r.broken && r.s.publication === 'published').map((r) => {
    const proposals = detect(DATA.regions, r.data), own = decisions[r.slug] ?? {};
    return { slug: r.slug, title: r.s.title, proposals, decisions: own, pending: proposals.filter((p) => !own[p.region]) };
  });
  return { items, queue: items.filter((i) => i.pending.length), decided: items.filter((i) => Object.keys(i.decisions).length) };
}

/** input: { slug, region, action: confirm|reject|reset, kind?, note?, from? }. from – предложената област, когато редакторът избере друга. */
export function saveDecision(ctx, input, today) {
  const text = (v) => (typeof v === 'string' ? v.trim() : '');
  const slug = text(input.slug), region = text(input.region), action = text(input.action), kind = text(input.kind), from = text(input.from), note = text(input.note);
  if (!IDS.includes(region) || (from && !IDS.includes(from))) return { status: 422, error: 'Изберете област.' };
  if (!['confirm', 'reject', 'reset'].includes(action)) return { status: 400, error: 'Невалидна заявка.' };
  if (note.length > 500) return { status: 422, error: 'Бележката е най-много 500 знака.' };
  const item = regionState(ctx).items.find((i) => i.slug === slug);
  if (!item) return { status: 404, error: 'Няма публикувана рецепта с този адрес.' };
  const all = loadDecisions(ctx), own = { ...(all[slug] ?? {}) }, before = { ...own };
  const proposal = (id) => item.proposals.find((p) => p.region === id);
  const quotes = (id) => (proposal(id)?.basis ?? []).map((b) => `${b.field}: ${b.quote}`).join(' | ');
  if (action === 'reset') delete own[region];
  else if (action === 'reject') own[region] = { state: 'rejected', on: today, basis: note || quotes(region) };
  else {
    if (!KINDS.includes(kind)) return { status: 422, error: 'Изберете вид: традиционна рецепта, регионален вариант или авторска интерпретация.' };
    const basis = [note && `editor: ${note}`, quotes(region)].filter(Boolean).join(' | ');
    if (!basis) return { status: 422, error: 'Текстът на рецептата не назовава тази област. Напишете на какво се основава връзката.' };
    own[region] = { state: 'confirmed', kind, on: today, basis };
    if (from && from !== region) own[from] = { state: 'rejected', on: today, basis: quotes(from) }; // смяна на областта
  }
  if (Object.keys(own).length) all[slug] = own; else delete all[slug];
  const f = fileOf(ctx), tmp = `${f}.tmp-${process.pid}`;
  if (Object.keys(all).length) { fs.writeFileSync(tmp, JSON.stringify({ version: 1, recipes: all }, null, 2) + '\n', 'utf8'); fs.renameSync(tmp, f); }
  else fs.rmSync(f, { force: true });
  return { ok: true, slug, before, after: own };
}
