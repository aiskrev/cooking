// Проба в кухня и „кадърът показва друго“. Пробата е независима от status („проверена по източник“ не значи „сготвена“) и от review.
// Базата пази всичко, включително вътрешното (кой, основание, оттеглени записи). Към сайта излиза само безопасното – syncOrigin.
import { readRecipe, slugs, listPhotoFiles, SLUG_RE } from './recipes.mjs';
import { writeOriginFile } from './origin-store.mjs';
import { trialMarks, changedParts, isDay, splitTips, PARTS } from '../../src/lib/origin/index.ts';

const fail = (status, error, extra = {}) => ({ ok: false, status, error, ...extra });
const text = (v) => (typeof v === 'string' ? v.normalize('NFC').replace(/[ \t]+/g, ' ').trim() : '');
export const PART_LABELS = { ingredients: 'продукти и количества', servings: 'порции', steps: 'стъпки', heat: 'техника и температура' };
const partsOf = (rev) => Object.fromEntries(rev.split('.').map((v, i) => [PARTS[i], v]));
const label = (parts) => parts.map((p) => PART_LABELS[p]);

function load(ctx, slug) {
  if (!SLUG_RE.test(String(slug))) return null;
  const r = readRecipe(ctx, slug);
  return r && !r.error ? r : null;
}
const rowsOf = (ctx, slug) => ctx.db.all('SELECT * FROM recipe_trials WHERE slug = ? ORDER BY cooked_on DESC, id DESC', slug);
const notesOf = (ctx, slug) => ctx.db.all('SELECT file, note_bg AS bg, note_en AS en, created_by AS by, updated_at AS at FROM recipe_photo_notes WHERE slug = ? ORDER BY file', slug);

/** Кой текст покрива записът: сготвеният, а ако той вече не е на сайта – последният, потвърден от редактор */
const validRev = (x, now) => (x.rev === now ? x.rev : x.kept_rev ?? x.rev);
/** Състояние по последния валиден запис: none | current | edited | stale (променена след пробата) | changes (пробата е показала, че текстът трябва да се поправи) */
export function stateOf(rows, marks) {
  const last = rows.find((x) => !x.revoked_at);
  if (!last) return { kind: 'none' };
  if (last.result === 'changes') return { kind: 'changes', trial: last };
  const rev = validRev(last, marks.rev);
  if (rev === marks.rev) return { kind: rev === last.rev ? 'current' : 'edited', trial: last };
  return { kind: 'stale', trial: last, changed: changedParts(partsOf(rev), marks.parts) };
}
const shown = (x) => ({ id: x.id, on: x.cooked_on, servings: x.servings, result: x.result, basis: x.basis, cookedBy: x.cooked_by, createdBy: x.created_by, createdAt: x.created_at,
  kept: x.kept_rev ? { note: x.kept_note, by: x.kept_by, at: x.kept_at } : null, revoked: x.revoked_at ? { reason: x.revoked_reason, by: x.revoked_by, at: x.revoked_at } : null });

/** Всичко за редактора: състояние, история, бележки за снимки и разликите, които вече са описани в съветите на рецептата */
export function originOf(ctx, slug) {
  const r = load(ctx, slug);
  if (!r) return fail(404, 'Рецептата не е намерена.');
  const marks = trialMarks(r.data), rows = rowsOf(ctx, slug), st = stateOf(rows, marks), files = listPhotoFiles(ctx, slug);
  return {
    ok: true, slug, rev: marks.rev, servings: r.data.servings ?? 4, state: st.kind, changed: label(st.changed ?? []), trials: rows.map(shown),
    notes: notesOf(ctx, slug).map((n) => ({ ...n, missing: !files.includes(n.file) })), files,
    inTips: splitTips(r.data.tips ?? [], r.data.tips ?? []).diffs,
  };
}

// ---------- Към сайта ----------
/** Сглобява публичния файл от базата. Вътрешните полета не се четат тук, затова не могат да изтекат. */
export function syncOrigin(ctx) {
  const out = { version: 1, trials: {}, photos: {} }, live = new Set(slugs(ctx));
  const by = Map.groupBy(ctx.db.all('SELECT slug, cooked_on, servings, rev, kept_rev, result, revoked_at FROM recipe_trials ORDER BY slug, cooked_on DESC, id DESC'), (x) => x.slug);
  for (const [slug, rows] of by) {
    const last = rows.find((x) => !x.revoked_at);
    const r = live.has(slug) && last?.result === 'ok' && load(ctx, slug); if (!r) continue;
    const rev = validRev(last, trialMarks(r.data).rev);
    out.trials[slug] = { on: last.cooked_on, servings: last.servings, rev, ...(rev !== last.rev ? { edited: true } : {}) };
  }
  for (const n of ctx.db.all('SELECT slug, file, note_bg, note_en FROM recipe_photo_notes ORDER BY slug, file')) {
    if (live.has(n.slug) && listPhotoFiles(ctx, n.slug).includes(n.file)) (out.photos[n.slug] ??= []).push({ file: n.file, bg: n.note_bg, en: n.note_en });
  }
  writeOriginFile(ctx, out);
  return out;
}

// ---------- Проба ----------
/** Днес в България: вечерният запис след полунощ не бива да излиза „в бъдещето“, защото по UTC още е вчера */
export const todaySofia = (now = Date.now()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Sofia' }).format(now);
export function addTrial(ctx, slug, input = {}, email) {
  const r = load(ctx, slug);
  if (!r) return fail(404, 'Рецептата не е намерена.');
  const on = text(input.on), basis = text(input.basis), cookedBy = text(input.cookedBy), servings = Number(input.servings ?? r.data.servings), marks = trialMarks(r.data);
  if (!isDay(on) || on < '2000-01-01') return fail(422, 'Изберете датата, на която е сготвена.');
  if (on > todaySofia()) return fail(422, 'Датата е в бъдещето. Пробата се записва, след като е сготвена.');
  if (!['ok', 'changes'].includes(input.result)) return fail(422, 'Изберете какво е показала пробата.');
  if (!Number.isInteger(servings) || servings < 1 || servings > 500) return fail(422, 'Порциите трябва да са цяло число от 1 до 500.');
  if (basis.length < 10) return fail(422, 'Напишете основанието: какво е сготвено и какво се е видяло (поне 10 знака).');
  if (basis.length > 2000 || cookedBy.length > 120) return fail(422, 'Текстът е твърде дълъг.');
  // готвено е по текст, който междувременно е променен → редакторът трябва да види новия, преди да потвърди
  if (input.rev !== marks.rev) return fail(409, 'Рецептата е променена, откакто отворихте страницата. Презаредете я и проверете дали пробата е по сегашния текст.', { rev: marks.rev });
  const id = ctx.db.run('INSERT INTO recipe_trials (slug, cooked_on, servings, rev, result, basis, cooked_by, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    slug, on, servings, marks.rev, input.result, basis, cookedBy, email, Date.now()).id;
  syncOrigin(ctx);
  return { ok: true, id };
}
const trialOf = (ctx, slug, id) => (/^\d+$/.test(String(id)) ? ctx.db.get('SELECT * FROM recipe_trials WHERE id = ? AND slug = ?', Number(id), slug) : null);
/** Текстът е променен след пробата, но редактор потвърждава с обяснение, че готвенето е същото (напр. поправена дума) */
export function keepTrial(ctx, slug, id, input = {}, email) {
  const r = load(ctx, slug), x = r && trialOf(ctx, slug, id), note = text(input.note);
  if (!x) return fail(404, 'Записът не е намерен.');
  const marks = trialMarks(r.data), st = stateOf(rowsOf(ctx, slug), marks);
  if (st.kind !== 'stale' || st.trial.id !== x.id) return fail(409, 'Този запис не чака потвърждение.');
  if (input.rev !== marks.rev) return fail(409, 'Рецептата е променена, откакто отворихте страницата. Презаредете я.', { rev: marks.rev });
  if (note.length < 10 || note.length > 500) return fail(422, 'Обяснете защо промяната не засяга готвенето (от 10 до 500 знака).');
  ctx.db.run('UPDATE recipe_trials SET kept_rev = ?, kept_note = ?, kept_by = ?, kept_at = ? WHERE id = ?', marks.rev, note, email, Date.now(), x.id);
  syncOrigin(ctx);
  return { ok: true, id: x.id, changed: st.changed };
}
/** Записът не се трие: остава в историята с причината, но вече не важи и не се показва на сайта */
export function revokeTrial(ctx, slug, id, input = {}, email) {
  const x = load(ctx, slug) && trialOf(ctx, slug, id), reason = text(input.reason);
  if (!x || x.revoked_at) return fail(404, 'Записът не е намерен.');
  if (reason.length < 5 || reason.length > 500) return fail(422, 'Напишете причината (от 5 до 500 знака).');
  ctx.db.run('UPDATE recipe_trials SET revoked_reason = ?, revoked_by = ?, revoked_at = ? WHERE id = ?', reason, email, Date.now(), x.id);
  syncOrigin(ctx);
  return { ok: true, id: x.id };
}

// ---------- „Кадърът показва друго“ ----------
export function setPhotoNote(ctx, slug, input = {}, email) {
  if (!load(ctx, slug)) return fail(404, 'Рецептата не е намерена.');
  const file = String(input.file ?? ''), bg = text(input.bg), en = text(input.en);
  const had = ctx.db.get('SELECT 1 AS x FROM recipe_photo_notes WHERE slug = ? AND file = ?', slug, file);
  if (!bg && !en) { // двата празни = премахване; и за снимка, която вече я няма
    if (!had) return fail(404, 'За тази снимка няма бележка.');
    ctx.db.run('DELETE FROM recipe_photo_notes WHERE slug = ? AND file = ?', slug, file);
    syncOrigin(ctx);
    return { ok: true, file, removed: true };
  }
  if (!listPhotoFiles(ctx, slug).includes(file)) return fail(422, 'Изберете снимка от тази рецепта.');
  if (bg.length < 10 || en.length < 10) return fail(422, 'Бележката се вижда на двата езика: напишете я на български и на английски (поне 10 знака).');
  if (bg.length > 400 || en.length > 400) return fail(422, 'Бележката е твърде дълга (до 400 знака).');
  if (!/[Ѐ-ӿ]/.test(bg) || /[Ѐ-ӿ]/.test(en)) return fail(422, 'Проверете езиците: първото поле е на български, второто – на английски.');
  ctx.db.run(`INSERT INTO recipe_photo_notes (slug, file, note_bg, note_en, created_by, updated_at) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (slug, file) DO UPDATE SET note_bg = excluded.note_bg, note_en = excluded.note_en, created_by = excluded.created_by, updated_at = excluded.updated_at`, slug, file, bg, en, email, Date.now());
  syncOrigin(ctx);
  return { ok: true, file };
}

// ---------- Списък „за повторна проба“ ----------
export const VIEWS = { due: 'За повторна проба', tried: 'С валидна проба', photos: 'Кадърът показва друго', none: 'Без записана проба' };
export function trialList(ctx) {
  const trials = Map.groupBy(ctx.db.all('SELECT * FROM recipe_trials ORDER BY cooked_on DESC, id DESC'), (x) => x.slug);
  const notes = Map.groupBy(ctx.db.all('SELECT slug, file FROM recipe_photo_notes'), (x) => x.slug);
  return slugs(ctx).flatMap((slug) => {
    const r = load(ctx, slug); if (!r) return [];
    const st = stateOf(trials.get(slug) ?? [], trialMarks(r.data)), inTips = splitTips(r.data.tips ?? [], r.data.tips ?? []).diffs.length;
    return [{ slug, title: r.data.title ?? slug, publication: r.data.publication ?? 'published', status: r.data.status ?? 'reconstruction', state: st.kind, on: st.trial?.cooked_on ?? null,
      changed: label(st.changed ?? []), photoNotes: (notes.get(slug)?.length ?? 0) + inTips }];
  }).sort((a, b) => a.title.localeCompare(b.title, 'bg'));
}
export const inView = (view, x) => (view === 'due' ? ['stale', 'changes'].includes(x.state) : view === 'tried' ? ['current', 'edited'].includes(x.state) : view === 'photos' ? x.photoNotes > 0 : x.state === 'none');

// ---------- Кошче ----------
/** Записите следват рецептата: в кошчето чакат под номера ѝ, при връщане – под новия адрес; нова рецепта със същия адрес не ги наследява */
export function moveOrigin(ctx, from, to) {
  ctx.db.tx(() => { for (const t of ['recipe_trials', 'recipe_photo_notes']) ctx.db.run(`UPDATE ${t} SET slug = ? WHERE slug = ?`, to, from); });
  syncOrigin(ctx);
}
export function dropOrigin(ctx, slug) {
  ctx.db.tx(() => { for (const t of ['recipe_trials', 'recipe_photo_notes']) ctx.db.run(`DELETE FROM ${t} WHERE slug = ?`, slug); });
}
