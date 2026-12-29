// F19: частният протокол за синхронизация, версия 1 (описан в docs/roadmap/cooking-20/SYNC_BG.md).
// Любими, дневник и списък остават в старите си таблици и минават през старите си правила; тук са само версиите, конфликтите и повторенията.
// Всяка заявка към базата е ограничена до user_id на собственика. Съдържание на записи не се пише в журнала.
import { sha256 } from './crypto.mjs';
import { isPublished } from './community.mjs';
import { deleteEntry, deletePhoto, ensureIds, getEntry, saveEntry } from './diary.mjs';
import { getShoppingList, putShoppingList } from './shopping.mjs';
import { listDevices, purgeDevices } from './devices.mjs';

const DAY = 86400e3;
export const VERSION = 1;
export const KINDS = ['favorite', 'collection', 'collection_item', 'list', 'menu', 'diary', 'note', 'photo', 'last', 'copy'];
export const SYNC = { ops: 50, page: 200, pageMax: 500, opsKeepMs: 30 * DAY, opsKeep: 20000, goneKeepMs: 180 * DAY, menuKeepDays: 150, lastKeepMs: 30 * DAY,
  max: { favorite: 1000, collection: 100, collection_item: 5000, menu: 1000, last: 30, copy: 100 } };
// Видове с естествен ключ (рецепта, ден и хранене): един и същ запис може честно да бъде добавен пак, затова решава времето на промяната.
const NATURAL = new Set(['favorite', 'collection_item', 'menu', 'last']);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const SLOT = /^(\d{4}-\d{2}-\d{2})\.(breakfast|lunch|dinner|extra)$/;
const slug = (v) => typeof v === 'string' && v.length <= 120 && SLUG.test(v);
const slot = (v) => typeof v === 'string' && DATE.test(SLOT.exec(v)?.[1] ?? '');
const local = (v) => /^[A-Za-z0-9-]{1,64}$/.test(v);
const ID = {
  favorite: slug, last: slug, list: (v) => v === 'main', diary: (v) => UUID.test(v), note: (v) => UUID.test(v), photo: (v) => UUID.test(v), copy: (v) => UUID.test(v),
  collection: local, collection_item: (v) => { const i = v.indexOf('.'); return i > 0 && local(v.slice(0, i)) && slug(v.slice(i + 1)); },
  menu: (v) => v === 'settings' || slot(v) || (v.startsWith('sent.') && DATE.test(v.slice(5))),
};

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : undefined);
const line = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
const names = (v, max) => Object.fromEntries(['bg', 'en'].flatMap((l) => (line(v?.[l], max) ? [[l, line(v[l], max)]] : [])));
const mark = (v) => (typeof v === 'string' && /^[a-z0-9]{1,16}$/.test(v) ? v : '');

/** Само познатите полета на видовете, които се пазят тук; null – негоден запис. Таймерите не се приемат: алармата остава на своето устройство. */
const CLEAN = {
  collection(d) { const name = line(d.name, 80); return name ? { name, made: int(d.made, 0, 1e14) ?? 0 } : null; },
  collection_item: (d) => ({ added: int(d.added, 0, 1e14) ?? 0 }),
  menu(d, id) {
    if (id === 'settings') {
      const start = int(d.start, 0, 6), people = Object.fromEntries(['breakfast', 'lunch', 'dinner', 'extra'].map((m) => [m, int(d.people?.[m], 1, 24) ?? 2]));
      return start === undefined ? null : { start, extra: d.extra ? 1 : 0, people };
    }
    if (id.startsWith('sent.')) return typeof d.mark === 'string' && d.mark.length <= 800 ? { mark: d.mark } : null;
    const n = int(d.n, 1, 24);
    return slug(d.r) && n ? { r: d.r, n, ...(d.lock ? { lock: 1 } : {}), ...(slot(d.from) ? { from: d.from } : {}) } : null;
  },
  last(d) {
    const keys = Array.isArray(d.keys) && d.keys.length && d.keys.length <= 300 && d.keys.every(mark) ? d.keys : null;
    const step = keys ? int(d.step, 0, keys.length - 1) : undefined, servings = int(d.servings, 1, 48), base = int(d.base, 1, 1000);
    if (step === undefined || !servings || !base) return null;
    return { lang: d.lang === 'en' ? 'en' : 'bg', titles: names(d.titles, 200), rev: mark(d.rev), keys, step, servings, base,
      checks: Array.isArray(d.checks) ? [...new Set(d.checks.filter((x) => int(x, 0, 999) !== undefined))].slice(0, 300) : [], started: int(d.started, 0, 1e14) ?? 0 };
  },
};

// ---------- четене ----------
function state(ctx, userId) {
  ensureIds(ctx, userId); // отметки, записани от стара версия на сайта, получават идентификатор – и с него версия
  return ctx.db.get('SELECT epoch, seq, floor FROM sync_state WHERE user_id = ?', userId) ?? ctx.db.tx(() => {
    ctx.db.run('INSERT INTO sync_state (user_id, epoch) VALUES (?, lower(hex(randomblob(8))))', userId);
    return ctx.db.get('SELECT epoch, seq, floor FROM sync_state WHERE user_id = ?', userId);
  });
}
const rowOf = (ctx, userId, kind, id) => ctx.db.get('SELECT kind, id, seq, deleted, data, at FROM sync_objects WHERE user_id = ? AND kind = ? AND id = ?', userId, kind, id);

function dataOf(ctx, userId, r) {
  switch (r.kind) {
    case 'favorite': return { added: ctx.db.get('SELECT created_at AS t FROM favorites WHERE user_id = ? AND recipe_slug = ?', userId, r.id)?.t ?? 0 };
    case 'diary': { const e = getEntry(ctx, userId, r.id); if (!e) return null; const { note: _n, changes: _c, photos: _p, id: _i, ...data } = e; return data; }
    case 'note': { const e = getEntry(ctx, userId, r.id); return e && { note: e.note, changes: e.changes }; }
    case 'photo': return ctx.db.get('SELECT e.uid AS entry, p.bytes FROM diary_photos p JOIN cook_events e ON e.id = p.event_id WHERE p.user_id = ? AND p.id = ?', userId, r.id);
    case 'list': { const { entries, extra } = getShoppingList(ctx, userId); return { entries, extra: extra ?? { v: 1, m: {}, e: {} } }; }
    default: return JSON.parse(r.data ?? 'null');
  }
}
const shown = (ctx, userId, r) => (r.deleted ? { ver: r.seq, at: r.at, deleted: true } : { ver: r.seq, at: r.at, data: dataOf(ctx, userId, r) });

export function status(ctx, userId) {
  const s = state(ctx, userId);
  const counts = Object.fromEntries(KINDS.map((k) => [k, 0]));
  for (const r of ctx.db.all('SELECT kind, COUNT(*) AS n FROM sync_objects WHERE user_id = ? AND deleted = 0 GROUP BY kind', userId)) counts[r.kind] = r.n;
  return { v: VERSION, user: userId, now: Date.now(), seq: s.seq, counts, limits: { ops: SYNC.ops, page: SYNC.pageMax, ...SYNC.max } };
}

// Курсорът е непрозрачен за клиента: епоха, докъде е прочетено и – при пълно четене – откъде нататък трябват и белезите за изтрито.
const CURSOR = /^([0-9a-f]{16})\.(\d{1,15})(?:\.f(\d{1,15}))?$/;
export function changes(ctx, userId, { cursor, kinds, limit } = {}) {
  const s = state(ctx, userId);
  const want = kinds === undefined || kinds === '' ? KINDS : [...new Set(String(kinds).split(','))];
  if (!want.every((k) => KINDS.includes(k))) return { status: 400, code: 'kinds', error: 'Непознат вид запис.' };
  let from = 0, full = s.seq, whole = true;
  if (cursor) {
    const m = CURSOR.exec(cursor);
    if (!m) return { status: 400, code: 'cursor', error: 'Невалиден курсор.' };
    from = Number(m[2]); whole = m[3] !== undefined; full = whole ? Number(m[3]) : 0;
    // връщане от копие, непознато бъдеще или белези, които вече са махнати: клиентът трябва да сравни всичко
    if (m[1] !== s.epoch || from > s.seq || (whole ? full : from) < s.floor) return { status: 410, code: 'cursor_expired', error: 'Нужно е пълно сравнение.' };
  }
  const n = Math.min(SYNC.pageMax, Math.max(1, Number.parseInt(limit, 10) || SYNC.page));
  const rows = ctx.db.all(`SELECT kind, id, seq, deleted, data, at FROM sync_objects WHERE user_id = ? AND seq > ? AND kind IN (SELECT value FROM json_each(?)) AND (deleted = 0 OR seq > ?) ORDER BY seq LIMIT ?`,
    userId, from, JSON.stringify(want), whole ? full : 0, n + 1);
  const more = rows.length > n, page = rows.slice(0, n), to = more ? page.at(-1).seq : s.seq;
  return { ok: true, v: VERSION, user: userId, now: Date.now(), seq: s.seq, full: whole, more, cursor: `${s.epoch}.${to}${more && whole ? `.f${full}` : ''}`,
    changes: page.map((r) => ({ kind: r.kind, id: r.id, ...shown(ctx, userId, r) })) };
}

// ---------- промени ----------
class Retry extends Error {}
const touch = (ctx, userId, kind, id, deleted = 0) => ctx.db.run('INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (?, ?, ?, ?)', userId, kind, id, deleted);
const setAt = (ctx, userId, kind, id, at) => ctx.db.run('UPDATE sync_objects SET at = ? WHERE user_id = ? AND kind = ? AND id = ?', at, userId, kind, id);
function store(ctx, userId, kind, id, data) {
  touch(ctx, userId, kind, id);
  ctx.db.run('UPDATE sync_objects SET data = ? WHERE user_id = ? AND kind = ? AND id = ?', JSON.stringify(data), userId, kind, id);
}
const full = (ctx, userId, kind) => ctx.db.get('SELECT COUNT(*) AS n FROM sync_objects WHERE user_id = ? AND kind = ? AND deleted = 0', userId, kind).n >= (SYNC.max[kind] ?? Infinity);
// подредбата на полетата няма значение при сравняване
const canon = (v) => JSON.stringify(v, (_k, x) => (isObj(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
const same = (a, b) => canon(a) === canon(b);
const bad = (error, code = 'invalid') => ({ status: 'invalid', code, error });
const LIMIT = { status: 'limit', code: 'limit', error: 'Достигнат е лимитът за този вид записи.' };
const clip = (v) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim() : '');

/** Другата версия на бележката остава отделно, докато човекът не избере какво да прави с нея */
function keepCopy(ctx, userId, op, incoming, why, from) {
  const e = getEntry(ctx, userId, op.id), status = why === 'deleted' ? 'deleted' : 'copied';
  // два раздела на един браузър могат да пратят един и същи текст с различни ключове: пази се веднъж
  const twin = ctx.db.all("SELECT id, data FROM sync_objects WHERE user_id = ? AND kind = 'copy' AND deleted = 0", userId).find((r) => { const d = JSON.parse(r.data); return d.entry === op.id && d.note === incoming.note && d.changes === incoming.changes; });
  if (twin) return { status, copy: twin.id };
  if (full(ctx, userId, 'copy')) return LIMIT; // клиентът запазва своята версия и опитва пак
  store(ctx, userId, 'copy', op.key, { entry: op.id, recipe: e?.recipe ?? (slug(op.data?.recipe) ? op.data.recipe : ''), date: e?.date ?? '', ...incoming, why, from });
  setAt(ctx, userId, 'copy', op.key, op.at);
  return { status, copy: op.key };
}

function saveDiary(ctx, userId, id, current, patch, at) {
  const r = saveEntry(ctx, userId, id, { ...(current ?? { collections: [], titles: {}, created: at }), ...patch, owner: userId, updated: at });
  if (r.status === 429) throw new Retry();
  return r.ok ? null : r.status === 409 ? LIMIT : bad(r.error);
}

function put(ctx, userId, op, cur, from) {
  const { kind, id, base, at } = op, live = !!cur && !cur.deleted, d = isObj(op.data) ? op.data : kind === 'favorite' || kind === 'collection_item' ? {} : null;
  if (!d) return bad('Липсва съдържание.');
  if (kind === 'photo' || kind === 'copy') return bad('Този вид се записва по друг начин.', 'kind');

  if (kind === 'list') {
    if (!Array.isArray(d.entries)) return bad('Невалидна заявка.');
    if ((cur?.seq ?? 0) > base) return { status: 'conflict' }; // сливат го правилата на списъка в клиента (src/lib/shopping/merge.ts)
    const before = getShoppingList(ctx, userId), r = putShoppingList(ctx, userId, { rev: before.rev, entries: d.entries, extra: isObj(d.extra) ? d.extra : undefined });
    return r.ok ? { status: 'ok' } : { ...LIMIT, error: r.error };
  }

  if (kind === 'note') {
    const incoming = { note: clip(d.note), changes: clip(d.changes) };
    if (incoming.note.length > 500 || incoming.changes.length > 500) return bad('Бележката е твърде дълга (най-много 500 знака).');
    const entry = getEntry(ctx, userId, id), text = incoming.note || incoming.changes;
    if (!entry && !base && !rowOf(ctx, userId, 'diary', id)) return { ...LIMIT, code: 'no_entry', error: 'Записът не е намерен.' }; // готвенето още не е прието: първо то
    if (!entry) return text ? keepCopy(ctx, userId, op, incoming, 'deleted', from) : { status: 'deleted' }; // изтритото готвене не се връща, но написаното не се губи
    const now = { note: entry.note, changes: entry.changes };
    if (same(incoming, now)) return { status: 'same' };
    if (live && cur.seq > base && (now.note || now.changes)) return text ? keepCopy(ctx, userId, op, incoming, 'edited', from) : { status: 'superseded' };
    return saveDiary(ctx, userId, id, entry, incoming, at) ?? { status: 'ok' };
  }

  const data = kind === 'favorite' ? {} : kind === 'diary' ? d : CLEAN[kind](d, id);
  if (!data) return bad('Невалидни данни за този вид запис.');
  if (kind === 'collection_item') { const c = rowOf(ctx, userId, 'collection', id.slice(0, id.indexOf('.'))); if (!c || c.deleted) return { status: 'deleted' }; }

  if (live) {
    if (kind === 'favorite' || kind === 'collection_item') return { status: 'same' };
    const now = dataOf(ctx, userId, cur);
    if (kind === 'diary') { const { owner: _o, id: _i, note: _n, changes: _c, photos: _p, created: _cr, updated: _u, ...patch } = d; if (same({ ...now, ...patch }, now)) return { status: 'same' }; }
    else if (same(data, now)) return { status: 'same' };
    if (cur.seq > base && at <= cur.at) return { status: 'superseded' };
  } else if (cur ? cur.seq !== base : base > 0) {
    // изтрито от друго устройство: стар клиент не го връща; ново добавяне след изтриването е възможно само при естествен ключ
    if (!NATURAL.has(kind) || at <= (cur?.at ?? Date.now() - SYNC.goneKeepMs)) return { status: 'deleted' };
  }

  if (!live && full(ctx, userId, kind)) return LIMIT;
  if (kind === 'favorite') {
    if (!isPublished(ctx, id)) return bad('Рецептата не е намерена.', 'recipe');
    ctx.db.run('INSERT INTO favorites (user_id, recipe_slug, created_at) VALUES (?, ?, ?)', userId, id, at);
  } else if (kind === 'diary') {
    const { note: _n, changes: _c, photos: _p, ...patch } = d, failed = saveDiary(ctx, userId, id, getEntry(ctx, userId, id), patch, at);
    if (failed) return failed;
  } else store(ctx, userId, kind, id, data);
  return { status: 'ok' };
}

function remove(ctx, userId, op, cur) {
  const { kind, id, base, at } = op;
  if (kind === 'list' || kind === 'note') return bad('Този вид не се изтрива – изпратете празно съдържание.', 'kind');
  if (!cur || cur.deleted) return { status: 'same' };
  if (kind !== 'copy' && kind !== 'photo') {
    // промяна, която изтриващият не е видял, печели пред изтриването; за готвенето се брои и бележката му
    const newest = kind === 'diary' ? Math.max(cur.seq, rowOf(ctx, userId, 'note', id)?.seq ?? 0) : cur.seq;
    if (newest > base && !(NATURAL.has(kind) && at > cur.at)) return { status: 'kept' };
  }
  if (kind === 'favorite') ctx.db.run('DELETE FROM favorites WHERE user_id = ? AND recipe_slug = ?', userId, id);
  else if (kind === 'diary') deleteEntry(ctx, userId, id);
  else if (kind === 'photo') deletePhoto(ctx, userId, id);
  else touch(ctx, userId, kind, id, 1);
  if (kind === 'collection') for (const r of ctx.db.all("SELECT id FROM sync_objects WHERE user_id = ? AND kind = 'collection_item' AND deleted = 0 AND substr(id, 1, ?) = ?", userId, id.length + 1, `${id}.`)) touch(ctx, userId, 'collection_item', r.id, 1);
  return { status: 'ok' };
}

const SHOWN = new Set(['superseded', 'kept', 'conflict', 'copied', 'deleted']);
function answer(ctx, userId, op, r) {
  const cur = rowOf(ctx, userId, op.kind, op.id), out = { key: op.key, kind: op.kind, id: op.id, ...r };
  if (['ok', 'same'].includes(r.status)) out.ver ??= cur?.seq ?? 0;
  if (SHOWN.has(r.status)) out.current = cur ? shown(ctx, userId, cur) : { ver: 0, at: 0, deleted: true };
  return out;
}

function runOne(ctx, userId, raw, from) {
  const key = typeof raw?.key === 'string' ? raw.key : '';
  const no = (error, code) => ({ key, kind: String(raw?.kind ?? '').slice(0, 40), id: String(raw?.id ?? '').slice(0, 200), ...bad(error, code) });
  if (!UUID.test(key)) return no('Липсва ключ на операцията.', 'key');
  if (!KINDS.includes(raw.kind)) return no('Непознат вид запис.', 'kind');
  if (typeof raw.id !== 'string' || !ID[raw.kind](raw.id)) return no('Невалиден идентификатор.', 'id');
  if (raw.op !== 'put' && raw.op !== 'delete') return no('Непознато действие.', 'op');
  const now = Date.now();
  const op = { key, op: raw.op, kind: raw.kind, id: raw.id, base: int(raw.base, 0, 1e15) ?? 0, at: Math.min(int(raw.at, 0, 1e14) ?? now, now), data: raw.data };
  const hash = sha256(canon([raw.op, raw.kind, raw.id, raw.base ?? 0, raw.at ?? 0, raw.data ?? null]));
  try {
    return ctx.db.tx(() => {
      const done = ctx.db.get('SELECT hash, result FROM sync_ops WHERE user_id = ? AND op_key = ?', userId, key);
      if (done) return done.hash === hash ? { ...answer(ctx, userId, op, JSON.parse(done.result)), repeat: true } : no('Ключът вече е ползван за друга операция.', 'key_reused');
      const cur = rowOf(ctx, userId, op.kind, op.id), r = op.op === 'put' ? put(ctx, userId, op, cur, from) : remove(ctx, userId, op, cur);
      if (r.status === 'invalid' || r.status === 'limit') return answer(ctx, userId, op, r); // нищо не е записано; след поправка ключът може да е същият
      if (r.status === 'ok') setAt(ctx, userId, op.kind, op.id, op.at); // времето на самата промяна, а не на пристигането ѝ
      const out = answer(ctx, userId, op, r);
      ctx.db.run('INSERT INTO sync_ops (user_id, op_key, hash, result, created_at) VALUES (?, ?, ?, ?, ?)', userId, key, hash, JSON.stringify({ status: r.status, ...(out.ver !== undefined ? { ver: out.ver } : {}), ...(r.copy ? { copy: r.copy } : {}) }), now);
      return out;
    });
  } catch (e) {
    if (e instanceof Retry) return { key, kind: op.kind, id: op.id, status: 'retry', code: 'rate', error: 'Твърде много заявки.' };
    throw e;
  }
}

/** Операциите се изпълняват една по една, всяка в своя транзакция: прекъсната заявка оставя цели записи и може да се повтори */
export function applyOps(ctx, userId, ops, from = '') {
  if (!Array.isArray(ops) || !ops.length) return { status: 400, error: 'Невалидна заявка.' };
  if (ops.length > SYNC.ops) return { status: 413, code: 'too_many', error: 'Твърде много операции в една заявка.' };
  state(ctx, userId);
  const results = ops.map((op) => runOne(ctx, userId, op, line(from, 60)));
  // таван за профил: 30-дневният срок сам не спира клиент, който праща без край
  ctx.db.run('DELETE FROM sync_ops WHERE user_id = ? AND rowid IN (SELECT rowid FROM sync_ops WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT -1 OFFSET ?)', userId, userId, SYNC.opsKeep);
  return { ok: true, v: VERSION, user: userId, now: Date.now(), seq: state(ctx, userId).seq, results };
}
export const photoGone = (ctx, userId, id) => !!rowOf(ctx, userId, 'photo', id)?.deleted;

// ---------- износ и почистване ----------
export function exportSync(ctx, userId) {
  const of = (kind) => ctx.db.all('SELECT id, data, at FROM sync_objects WHERE user_id = ? AND kind = ? AND deleted = 0 ORDER BY id', userId, kind).map((r) => ({ id: r.id, ...JSON.parse(r.data ?? '{}'), changedAt: r.at }));
  const items = of('collection_item');
  return {
    menu: of('menu'), lastSteps: of('last'), noteCopies: of('copy'),
    collections: of('collection').map((c) => ({ ...c, recipes: items.filter((i) => i.id.startsWith(`${c.id}.`)).map((i) => i.id.slice(c.id.length + 1)) })),
    devices: listDevices(ctx, userId).map(({ current: _c, ...d }) => d),
  };
}

export function purgeSync(ctx) {
  const t = Date.now();
  purgeDevices(ctx);
  ctx.db.run('DELETE FROM sync_ops WHERE created_at < ?', t - SYNC.opsKeepMs);
  const oldDay = new Date(t - SYNC.menuKeepDays * DAY).toISOString().slice(0, 10);
  ctx.db.tx(() => {
    for (const r of ctx.db.all("SELECT user_id AS u, kind, id FROM sync_objects WHERE deleted = 0 AND ((kind = 'menu' AND id != 'settings' AND substr(replace(id, 'sent.', ''), 1, 10) < ?) OR (kind = 'last' AND at < ?))", oldDay, t - SYNC.lastKeepMs)) touch(ctx, r.u, r.kind, r.id, 1);
    // белезите за изтрито се махат след 180 дни; който не се е обаждал оттогава, прави пълно сравнение
    for (const r of ctx.db.all('SELECT user_id AS u, MAX(seq) AS seq FROM sync_objects WHERE deleted = 1 AND at < ? GROUP BY user_id', t - SYNC.goneKeepMs)) ctx.db.run('UPDATE sync_state SET floor = MAX(floor, ?) WHERE user_id = ?', r.seq, r.u);
    ctx.db.run('DELETE FROM sync_objects WHERE deleted = 1 AND at < ?', t - SYNC.goneKeepMs);
  });
}
