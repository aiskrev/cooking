// F17: личният дневник в профила. Всяка заявка е ограничена до собственика (user_id); чужд запис и чужда снимка изглеждат несъществуващи.
// Снимките са в DATA_DIR/diary/<профил>/ – извън публичното съдържание и изданията; преоразмеряват се и губят EXIF.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { sniff } from './media.mjs';
import { allow } from './community.mjs';

export const LIMITS = { entries: 2000, perEntry: 4, perUser: 100, photoBytes: 3 * 1024 * 1024, side: 1600, pixels: 40e6 };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;
const bad = (error, status = 400) => ({ status, error });
const NOT_FOUND = bad('Записът не е намерен.', 404);

const userDir = (ctx, userId) => path.join(ctx.paths.diary, String(Number(userId)));
const fileOf = (ctx, userId, id) => path.join(userDir(ctx, userId), `${id}.webp`);
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia', year: 'numeric', month: '2-digit', day: '2-digit' });
const json = (s, fallback) => { try { return JSON.parse(s) ?? fallback; } catch { return fallback; } };

/** Отметки, записани от по-стара версия след миграцията (връщане назад и пак напред), получават идентификатор */
export function ensureIds(ctx, userId) {
  for (const r of ctx.db.all('SELECT id FROM cook_events WHERE user_id = ? AND uid IS NULL', userId)) ctx.db.run('UPDATE cook_events SET uid = ? WHERE id = ?', randomUUID(), r.id);
}

const entryOf = (r, photos) => ({
  id: r.uid, recipe: r.recipe_slug, titles: json(r.titles, {}), date: r.cooked_on ?? day.format(r.cooked_at),
  servings: r.servings, rating: r.rating, note: r.note ?? '', changes: r.changes ?? '',
  collections: json(r.collections, []), family: !!r.family, photos, created: r.created_at, updated: r.updated_at,
});
/** Един запис на собственика (за синхронизацията, F19) или null */
export function getEntry(ctx, userId, uid) {
  const r = ctx.db.get('SELECT * FROM cook_events WHERE user_id = ? AND uid = ?', userId, uid);
  return r && entryOf(r, ctx.db.all('SELECT id FROM diary_photos WHERE event_id = ? ORDER BY created_at, id', r.id).map((p) => p.id));
}
export function listDiary(ctx, userId) {
  ensureIds(ctx, userId);
  const photos = new Map();
  for (const p of ctx.db.all('SELECT id, event_id AS event FROM diary_photos WHERE user_id = ? ORDER BY created_at, id', userId)) (photos.get(p.event) ?? photos.set(p.event, []).get(p.event)).push(p.id);
  return ctx.db.all('SELECT * FROM cook_events WHERE user_id = ? ORDER BY cooked_at DESC, id DESC LIMIT ?', userId, LIMITS.entries).map((r) => entryOf(r, photos.get(r.id) ?? []));
}

const text = (v, max) => (v === undefined || v === null ? '' : typeof v === 'string' && v.trim().length <= max ? v.replace(/\r\n?/g, '\n').trim() : null);
const optional = (v, min, max) => (v === undefined || v === null ? null : Number.isInteger(v) && v >= min && v <= max ? v : undefined);
function input(b) {
  const date = typeof b.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? new Date(`${b.date}T12:00:00Z`) : null;
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== b.date || b.date < '2000-01-01' || date.getTime() > Date.now() + 2 * 86400e3) return bad('Невалидна дата.');
  if (typeof b.recipe !== 'string' || !SLUG.test(b.recipe)) return bad('Невалидна рецепта.');
  const servings = optional(b.servings, 1, 48), rating = optional(b.rating, 1, 5);
  if (servings === undefined) return bad('Порциите трябва да са цяло число от 1 до 48.');
  if (rating === undefined) return bad('Оценката трябва да е цяло число от 1 до 5.');
  const note = text(b.note, 500), changes = text(b.changes, 500);
  if (note === null || changes === null) return bad('Бележката е твърде дълга (най-много 500 знака).');
  const list = b.collections ?? [];
  if (!Array.isArray(list) || list.length > 10 || !list.every((c) => typeof c === 'string' && c.trim() && c.length <= 40)) return bad('Най-много 10 колекции с имена до 40 знака.');
  const titles = {};
  for (const l of ['bg', 'en']) { const t = text(b.titles?.[l], 200); if (t) titles[l] = t; }
  const stamp = (v) => (Number.isInteger(v) && v >= 0 && v <= Date.now() + 86400e3 ? v : Date.now());
  return { value: { slug: b.recipe, date: b.date, noon: date.getTime(), servings, rating, note: note || null, changes: changes || null, collections: JSON.stringify(list.map((c) => c.trim())), family: b.family === true ? 1 : 0, titles: JSON.stringify(titles), created: stamp(b.created), updated: stamp(b.updated) } };
}

/** Създаване или промяна по клиентски UUID: повторната заявка не прави втори запис */
export function saveEntry(ctx, userId, uid, body) {
  if (!UUID.test(uid)) return NOT_FOUND;
  // раздел, отворен от предишен профил, не бива да запише неговите записи в новия
  if (body.owner !== userId) return bad('Профилът е сменен. Презаредете страницата.', 409);
  const v = input(body);
  if (v.error) return v;
  if (!allow(ctx, 'diary:' + userId, 3000, 3600e3)) return bad('Твърде много заявки.', 429);
  const e = v.value;
  return ctx.db.tx(() => {
    ensureIds(ctx, userId);
    const have = ctx.db.get('SELECT id, cooked_at, cooked_on, updated_at FROM cook_events WHERE user_id = ? AND uid = ?', userId, uid);
    // редакция (base – кога е променена отворената версия): чужда промяна или изтриване не се презаписва мълчаливо
    if (body.base !== undefined && !have) return { ...bad('Записът е изтрит на друго място.', 409), code: 'gone' };
    if (body.base !== undefined && (have.updated_at ?? null) !== body.base) return { ...bad('Записът е променен на друго място.', 409), code: 'changed' };
    ctx.db.run('DELETE FROM diary_deleted WHERE user_id = ? AND uid = ?', userId, uid);
    if (have) {
      // непроменена дата пази часа на отметката
      const at = (have.cooked_on ?? day.format(have.cooked_at)) === e.date ? have.cooked_at : e.noon;
      ctx.db.run('UPDATE cook_events SET recipe_slug = ?, cooked_at = ?, cooked_on = ?, servings = ?, note = ?, rating = ?, changes = ?, collections = ?, family = ?, titles = ?, updated_at = ? WHERE id = ? AND user_id = ?',
        e.slug, at, e.date, e.servings, e.note, e.rating, e.changes, e.collections, e.family, e.titles, e.updated, have.id, userId);
      return { ok: true, created: false };
    }
    if (ctx.db.get('SELECT COUNT(*) AS n FROM cook_events WHERE user_id = ?', userId).n >= LIMITS.entries) return bad('Дневникът е пълен.', 409);
    ctx.db.run('INSERT INTO cook_events (user_id, uid, recipe_slug, cooked_at, cooked_on, servings, note, rating, changes, collections, family, titles, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      userId, uid, e.slug, e.noon, e.date, e.servings, e.note, e.rating, e.changes, e.collections, e.family, e.titles, e.created, e.updated);
    return { ok: true, created: true };
  });
}

/** Изтрива записа (по id на реда), снимките му и оставя белег за бъдещо синхронизиране */
export function deleteRow(ctx, userId, row) {
  const photos = ctx.db.all('SELECT id FROM diary_photos WHERE user_id = ? AND event_id = ?', userId, row.id);
  ctx.db.tx(() => {
    ctx.db.run('DELETE FROM cook_events WHERE id = ? AND user_id = ?', row.id, userId);
    if (row.uid) ctx.db.run('INSERT OR REPLACE INTO diary_deleted (user_id, uid, deleted_at) VALUES (?, ?, ?)', userId, row.uid, Date.now());
  });
  for (const p of photos) fs.rmSync(fileOf(ctx, userId, p.id), { force: true });
}
export function deleteEntry(ctx, userId, uid) {
  const row = ctx.db.get('SELECT id, uid FROM cook_events WHERE user_id = ? AND uid = ?', userId, uid);
  if (!row) return ctx.db.get('SELECT uid FROM diary_deleted WHERE user_id = ? AND uid = ?', userId, uid) ? { ok: true } : NOT_FOUND;
  deleteRow(ctx, userId, row);
  return { ok: true };
}

export async function savePhoto(ctx, userId, uid, id, body) {
  if (!UUID.test(uid) || !UUID.test(id)) return NOT_FOUND;
  if (body.owner !== userId) return bad('Профилът е сменен. Презаредете страницата.', 409);
  const event = () => ctx.db.get('SELECT id FROM cook_events WHERE user_id = ? AND uid = ?', userId, uid);
  const check = () => {
    const ev = event();
    if (!ev) return NOT_FOUND;
    const had = ctx.db.get('SELECT event_id FROM diary_photos WHERE user_id = ? AND id = ?', userId, id);
    if (had) return had.event_id === ev.id ? { ok: true } : bad('Снимката вече е към друг запис.', 409);
    if (ctx.db.get('SELECT COUNT(*) AS n FROM diary_photos WHERE event_id = ?', ev.id).n >= LIMITS.perEntry) return bad('Към един запис се добавят до 4 снимки.', 409);
    if (ctx.db.get('SELECT COUNT(*) AS n FROM diary_photos WHERE user_id = ?', userId).n >= LIMITS.perUser) return bad('Достигнат е лимитът от 100 снимки.', 409);
    return { event: ev.id };
  };
  const first = check();
  if (!first.event) return first;
  if (!allow(ctx, 'diary-photo:' + userId, 300, 3600e3)) return bad('Твърде много заявки.', 429);
  if (typeof body.data !== 'string' || body.data.length > LIMITS.photoBytes * 1.4) return bad('Снимката е твърде голяма.', 413);
  const raw = Buffer.from(body.data, 'base64');
  if (raw.length > LIMITS.photoBytes) return bad('Снимката е твърде голяма.', 413);
  const kind = sniff(raw);
  if (!['jpeg', 'png', 'webp'].includes(kind)) return bad('Файлът не е снимка JPEG, PNG или WebP.', 415);
  let out;
  try {
    const opts = { limitInputPixels: LIMITS.pixels, failOn: 'error' };
    if ((await sharp(raw, opts).metadata()).format !== kind) return bad('Файлът не е снимка JPEG, PNG или WebP.', 415);
    // без withMetadata(): EXIF, GPS и останалите данни не се пренасят
    out = await sharp(raw, opts).rotate().resize({ width: LIMITS.side, height: LIMITS.side, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  } catch { return bad('Снимката не може да се прочете.', 415); }
  const now = check(); // докато се обработваше, записът може да е изтрит или броят – достигнат
  if (!now.event) return now;
  fs.mkdirSync(userDir(ctx, userId), { recursive: true, mode: 0o700 });
  const file = fileOf(ctx, userId, id), tmp = `${file}.tmp`;
  try {
    fs.writeFileSync(tmp, out, { mode: 0o600 }); fs.renameSync(tmp, file); // прекъснат запис не оставя половин снимка
    ctx.db.run('INSERT INTO diary_photos (user_id, id, event_id, bytes, created_at) VALUES (?, ?, ?, ?, ?)', userId, id, now.event, out.length, Date.now());
  } catch (e) {
    fs.rmSync(tmp, { force: true }); fs.rmSync(file, { force: true });
    if (e?.code === 'ENOSPC') return bad('Няма свободно място на сървъра.', 507);
    throw e;
  }
  return { ok: true };
}
export function readPhoto(ctx, userId, id) {
  if (!UUID.test(id) || !ctx.db.get('SELECT 1 AS ok FROM diary_photos WHERE user_id = ? AND id = ?', userId, id)) return null;
  try { return fs.readFileSync(fileOf(ctx, userId, id)); } catch { return null; }
}
export function deletePhoto(ctx, userId, id) {
  if (!UUID.test(id)) return NOT_FOUND;
  if (!ctx.db.run('DELETE FROM diary_photos WHERE user_id = ? AND id = ?', userId, id).changes) return NOT_FOUND;
  fs.rmSync(fileOf(ctx, userId, id), { force: true });
  return { ok: true };
}

/** За износа на личните данни: записите със снимките им */
export const exportDiary = (ctx, userId) => listDiary(ctx, userId).map((e) => ({ ...e, photos: e.photos.map((id) => ({ id, type: 'image/webp', data: readPhoto(ctx, userId, id)?.toString('base64') ?? '' })) }));
export const removeUserFiles = (ctx, userId) => fs.rmSync(userDir(ctx, userId), { recursive: true, force: true });
/** Белегът за изтрит запис се пази 180 дни, както е обещано в „Поверителност“ */
export const GONE_KEEP_MS = 180 * 86400e3;
/** Файлове без запис (прекъсване между записа на файла и на реда) */
export function purgeDiary(ctx) {
  ctx.db.run('DELETE FROM diary_deleted WHERE deleted_at < ?', Date.now() - GONE_KEEP_MS);
  if (!fs.existsSync(ctx.paths.diary)) return;
  for (const user of fs.readdirSync(ctx.paths.diary)) for (const f of fs.readdirSync(path.join(ctx.paths.diary, user))) {
    const full = path.join(ctx.paths.diary, user, f), id = f.replace(/\.webp(\.tmp)?$/, '');
    if (Date.now() - fs.statSync(full).mtimeMs > 3600e3 && (f.endsWith('.tmp') || !ctx.db.get('SELECT 1 AS ok FROM diary_photos WHERE user_id = ? AND id = ?', Number(user), id))) fs.rmSync(full, { force: true });
  }
}
