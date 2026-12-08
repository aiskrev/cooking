// Редакционен работен процес: чернова → (непълна) → чака преглед → одобрена → насрочена → публикувана → архив.
// Публичното състояние остава в „publication“ на рецептата (черновите не излизат на сайта). Етапите преди публикуване са в базата.
// Одобрението е вързано за хеша на съдържанието: всяка промяна след него връща рецептата за нов преглед и блокира планираното публикуване.
// Автозаписът пази работно копие на редактора в базата – НЕ променя рецептата, не прави ревизия и не я публикува.
import { readRecipe, slugs, normalize, validate, writeRecipe, recordRevision, contentHash } from './recipes.mjs';

export const STATES = {
  draft: 'Чернова', incomplete: 'Непълна', pending_review: 'Чака преглед', approved: 'Одобрена', scheduled: 'Насрочена', published: 'Публикувана', archived: 'В архив',
};
export const STATE_LEVEL = { draft: '', incomplete: 'warn', pending_review: 'warn', approved: 'ok', scheduled: 'ok', published: 'ok', archived: '' };
const MIN_AHEAD = 60e3, MAX_AHEAD = 366 * 86400e3;
const fail = (status, error) => ({ ok: false, status, error });
const separate = () => process.env.CMS_REVIEW_SEPARATE === '1';

export const rowOf = (ctx, slug) => ctx.db.get('SELECT * FROM recipe_workflow WHERE slug = ?', slug);
export const clearWorkflow = (ctx, slug) => ctx.db.run('DELETE FROM recipe_workflow WHERE slug = ?', slug);

/** Ефективно състояние на рецептата (етапът в базата + публичното състояние + пълнота + остаряло одобрение). */
export function stateOf(ctx, slug, r = readRecipe(ctx, slug)) {
  if (!r || r.error) return null;
  const pub = r.data.publication ?? 'published';
  const row = rowOf(ctx, slug);
  if (pub === 'archived') return { state: 'archived', row: null, stale: false, blockers: [] };
  if (pub === 'published') return { state: 'published', row: null, stale: false, blockers: [] };
  const v = validate(ctx, slug, normalize({ ...r.data, publication: 'draft' }, r.data), { checkTitleAgainstOthers: false });
  const blockers = [...v.errors.map((e) => e.msg), ...v.publishBlockers];
  let stage = row?.stage ?? 'draft', stale = false;
  if ((stage === 'approved' || stage === 'scheduled') && row.approved_hash !== contentHash(ctx, slug)) { stage = 'pending_review'; stale = true; }
  const state = stage === 'draft' && blockers.length ? 'incomplete' : stage;
  return { state, row, stale, blockers };
}

export function workflowList(ctx) {
  return slugs(ctx).map((slug) => {
    const r = readRecipe(ctx, slug);
    if (!r || r.error) return null;
    const s = stateOf(ctx, slug, r);
    return { slug, title: r.data.title, category: r.data.category ?? '', ...s, scheduledAt: s.row?.scheduled_at ?? null, note: s.row?.note ?? '', requestedBy: s.row?.requested_by ?? null, decidedBy: s.row?.decided_by ?? null };
  }).filter(Boolean);
}

function put(ctx, slug, patch) {
  const cur = rowOf(ctx, slug);
  const next = { stage: 'draft', scheduled_at: null, approved_hash: null, requested_by: null, requested_at: null, decided_by: null, decided_at: null, note: '', ...(cur ?? {}), ...patch, updated_at: Date.now() };
  ctx.db.run(`INSERT INTO recipe_workflow (slug, stage, scheduled_at, approved_hash, requested_by, requested_at, decided_by, decided_at, note, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(slug) DO UPDATE SET stage = excluded.stage, scheduled_at = excluded.scheduled_at, approved_hash = excluded.approved_hash,
    requested_by = excluded.requested_by, requested_at = excluded.requested_at, decided_by = excluded.decided_by, decided_at = excluded.decided_at, note = excluded.note, updated_at = excluded.updated_at`,
    slug, next.stage, next.scheduled_at, next.approved_hash, next.requested_by, next.requested_at, next.decided_by, next.decided_at, next.note, next.updated_at);
}

/**
 * Преход: request (изпращане за преглед), withdraw (оттегляне), approve, changes (връщане за корекции), schedule, unschedule.
 * Правата се проверяват в маршрута; тук е бизнес логиката. actor = { email }.
 */
export function transition(ctx, slug, action, actor, { note = '', at } = {}) {
  const r = readRecipe(ctx, slug);
  if (!r || r.error) return fail(404, 'Рецептата не е намерена.');
  const cur = stateOf(ctx, slug, r);
  const now = Date.now(), n = String(note ?? '').trim().slice(0, 500);
  if (cur.state === 'published' || cur.state === 'archived') return fail(409, 'Рецептата вече е публикувана или в архив – работният процес важи за чернови.');
  const row = cur.row;
  switch (action) {
    case 'request':
      if (!['draft', 'incomplete'].includes(cur.state)) return fail(409, 'Рецептата вече е изпратена за преглед.');
      if (cur.blockers.length) return fail(422, 'Рецептата още не е готова за преглед: ' + cur.blockers.slice(0, 3).join(' '));
      put(ctx, slug, { stage: 'pending_review', requested_by: actor.email, requested_at: now, note: n, scheduled_at: null, approved_hash: null, decided_by: null, decided_at: null });
      break;
    case 'withdraw':
      if (cur.state !== 'pending_review') return fail(409, 'Рецептата не чака преглед.');
      put(ctx, slug, { stage: 'draft', note: n, scheduled_at: null, approved_hash: null });
      break;
    case 'approve':
      if (cur.state !== 'pending_review') return fail(409, 'Одобрява се само рецепта, която чака преглед.');
      if (cur.blockers.length) return fail(422, 'Рецептата не е готова за публикуване: ' + cur.blockers.slice(0, 3).join(' '));
      if (separate() && row?.requested_by && row.requested_by === actor.email) return fail(403, 'Рецептата трябва да бъде одобрена от друг човек (CMS_REVIEW_SEPARATE).');
      put(ctx, slug, { stage: 'approved', approved_hash: contentHash(ctx, slug), decided_by: actor.email, decided_at: now, note: n, scheduled_at: null });
      break;
    case 'changes':
      if (!['pending_review', 'approved', 'scheduled'].includes(cur.state)) return fail(409, 'Няма какво да се връща за корекции.');
      if (!n) return fail(422, 'Напишете какво трябва да се поправи.');
      put(ctx, slug, { stage: 'draft', decided_by: actor.email, decided_at: now, note: n, scheduled_at: null, approved_hash: null });
      break;
    case 'schedule': {
      if (cur.state !== 'approved' && cur.state !== 'scheduled') return fail(409, 'Насрочва се само одобрена рецепта.');
      const t = Number(at);
      if (!Number.isFinite(t) || t < now + MIN_AHEAD) return fail(422, 'Изберете момент поне минута напред.');
      if (t > now + MAX_AHEAD) return fail(422, 'Насрочване е възможно до една година напред.');
      put(ctx, slug, { stage: 'scheduled', scheduled_at: Math.round(t), decided_by: actor.email, decided_at: now, note: n || row?.note || '' });
      break;
    }
    case 'unschedule':
      if (cur.state !== 'scheduled') return fail(409, 'Рецептата не е насрочена.');
      put(ctx, slug, { stage: 'approved', scheduled_at: null });
      break;
    default: return fail(400, 'Непознато действие.');
  }
  return { ok: true, state: stateOf(ctx, slug, r).state };
}

/**
 * Изпълнява дължимите насрочвания: прави рецептата „публикувана“ в съдържанието (за следващото сглобяване на сайта).
 * Не стартира сглобяване – то е отделно, видимо действие. Рецепта, променена след одобрението или с блокери, се връща за преглед.
 */
export function runDue(ctx, now = Date.now()) {
  const out = { published: [], returned: [] };
  const due = ctx.db.all("SELECT * FROM recipe_workflow WHERE stage = 'scheduled' AND scheduled_at IS NOT NULL AND scheduled_at <= ? ORDER BY scheduled_at", now);
  for (const row of due) {
    const r = readRecipe(ctx, row.slug);
    const back = (why) => { put(ctx, row.slug, { stage: 'pending_review', scheduled_at: null, approved_hash: null, note: why }); ctx.audit('system', 'recipe.schedule.failed', row.slug, why, null); out.returned.push({ slug: row.slug, why }); };
    if (!r || r.error) { clearWorkflow(ctx, row.slug); continue; }
    if ((r.data.publication ?? 'published') !== 'draft') { clearWorkflow(ctx, row.slug); continue; }
    if (row.approved_hash !== contentHash(ctx, row.slug)) { back('Рецептата е променена след одобрението – нужен е нов преглед.'); continue; }
    const d = normalize({ ...r.data, publication: 'published' }, r.data);
    d.date = String(r.data.date).slice(0, 10);
    const v = validate(ctx, row.slug, d, { checkTitleAgainstOthers: false });
    if (v.errors.length || v.publishBlockers.length) { back('Не е готова за публикуване: ' + [...v.errors.map((e) => e.msg), ...v.publishBlockers].slice(0, 2).join(' ')); continue; }
    writeRecipe(ctx, row.slug, d, r.body);
    recordRevision(ctx, row.slug, 'scheduled-publish', d, r.body, null);
    clearWorkflow(ctx, row.slug);
    ctx.audit('system', 'recipe.scheduled-publish', row.slug, { at: row.scheduled_at }, null);
    out.published.push(row.slug);
  }
  ctx.db.run('DELETE FROM recipe_autosaves WHERE saved_at < ?', now - 30 * 86400e3);
  return out;
}

// ---- Автозапис ----
const MAX_AUTOSAVE = 1.5 * 1024 * 1024;
export function saveAutosave(ctx, slug, userId, { data, body = '', baseMtime = null }) {
  if (!readRecipe(ctx, slug)) return fail(404, 'Рецептата не е намерена.');
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail(400, 'Невалидни данни.');
  const json = JSON.stringify(data), text = String(body ?? '');
  if (json.length + text.length > MAX_AUTOSAVE) return fail(413, 'Работното копие е твърде голямо.');
  const at = Date.now();
  ctx.db.run(`INSERT INTO recipe_autosaves (slug, user_id, data, body, base_mtime, saved_at) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug, user_id) DO UPDATE SET data = excluded.data, body = excluded.body, base_mtime = excluded.base_mtime, saved_at = excluded.saved_at`,
    slug, userId, json, text, Number.isFinite(baseMtime) ? baseMtime : null, at);
  return { ok: true, at };
}
export function getAutosave(ctx, slug, userId) {
  const a = ctx.db.get('SELECT * FROM recipe_autosaves WHERE slug = ? AND user_id = ?', slug, userId);
  if (!a) return null;
  let data = null; try { data = JSON.parse(a.data); } catch { return null; }
  return { data, body: a.body, baseMtime: a.base_mtime, at: a.saved_at };
}
export const clearAutosave = (ctx, slug, userId) => ctx.db.run('DELETE FROM recipe_autosaves WHERE slug = ? AND user_id = ?', slug, userId);
