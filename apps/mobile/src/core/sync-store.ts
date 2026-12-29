// F19: състоянието на синхронизацията в местната база и прилагането му върху таблиците на приложението. Без React Native – тества се с node:sqlite.
// Всички функции тук се викат вътре в една транзакция: записът и състоянието му се сменят заедно или никак, затова състоянието не изпреварва записите.
import { emptyExtra, idOf, mergeLists, type Entry } from '../shared/list-merge.ts';
import { change, compare, emptyState, keepKinds, keyOf, kindsOf, same, view, type Category as WebCategory, type Count, type Data, type Kind, type Known, type Mine, type Op, type State } from '../shared/sync-core.ts';
import type { Batch, Edits, Manual } from './shopping.ts';
import { collectList, cookFrom, cookedAt, emptyList, entryBare, lastBare, lastOf, listDirty, mergeInto, shelfFrom, type Book, type Cook, type ListState, type RemoteList, type Shelf } from './sync-map.ts';
import type { Timer } from './timers.ts';

type Arg = string | number | null;
export interface Sql { all<T>(sql: string, ...args: Arg[]): T[]; run(sql: string, ...args: Arg[]): unknown }
/** Само каквото приложението има: меню и снимки към дневника няма, затова не се предлагат */
export type Category = Exclude<WebCategory, 'menu' | 'photos'>;
export const CATEGORIES: readonly Category[] = ['favorites', 'collections', 'list', 'diary', 'notes', 'last'];
export const withNeeds = (on: readonly Category[]): Category[] => CATEGORIES.filter((c) => on.includes(c) && (c !== 'notes' || on.includes('diary')));

export interface Account { v: 1; u: number; name: string; on: Category[]; ok: boolean; cursor: string; seq: number; skew: number; done: number; fail: { n: number; next: number } }
export const newAccount = (u: number, name: string): Account => ({ v: 1, u, name, on: [], ok: false, cursor: '', seq: 0, skew: 0, done: 0, fail: { n: 0, next: 0 } });
/** Рецептите на устройството и кое готвене е отворено на екрана в момента */
export interface Env { book: (id: string) => Book; newId: () => string; open?: (recipe: string) => boolean }

// ---------- запис и четене ----------
const KEY = 'profile', LIST = 'profile-list';
const meta = <T>(q: Sql, k: string): T | null => { const r = q.all<{ v: string }>('SELECT v FROM meta WHERE k = ?', k)[0]; try { return r ? (JSON.parse(r.v) as T) : null; } catch { return null; } };
const setMeta = (q: Sql, k: string, v: unknown) => (v === null ? q.run('DELETE FROM meta WHERE k = ?', k) : q.run('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)', k, JSON.stringify(v)));
export function account(q: Sql): Account | null { const a = meta<Account>(q, KEY); return a?.v === 1 && Number.isInteger(a.u) && Array.isArray(a.on) ? { ...newAccount(a.u, a.name ?? ''), ...a, on: withNeeds(a.on) } : null; }
export const saveAccount = (q: Sql, a: Account | null) => setMeta(q, KEY, a);
export const loadList = (q: Sql): ListState => ({ ...emptyList(), ...meta<ListState>(q, LIST) });
export const saveList = (q: Sql, l: ListState | null) => setMeta(q, LIST, l);

interface KnownRow { kind: Kind; id: string; ver: number; at: number; data: string | null }
interface MineRow { kind: Kind; id: string; data: string | null; at: number; base: number; hold: number | null }
const known = (r: KnownRow): Known => ({ ver: r.ver, at: r.at, data: r.data === null ? null : JSON.parse(r.data) });
const waiting = (r: MineRow): Mine => ({ data: r.data === null ? null : JSON.parse(r.data), at: r.at, base: r.base, ...(r.hold ? { hold: r.hold } : {}) });
const sending = (q: Sql): Op[] => q.all<{ body: string }>('SELECT body FROM sync_send ORDER BY n').map((r) => JSON.parse(r.body));
export function loadState(q: Sql, a: Account | null = account(q)): State {
  const s = emptyState();
  if (!a) return s;
  for (const r of q.all<KnownRow>('SELECT * FROM sync_known')) s.objs[keyOf(r.kind, r.id)] = known(r);
  for (const r of q.all<MineRow>('SELECT * FROM sync_mine')) s.mine[keyOf(r.kind, r.id)] = waiting(r);
  return { ...s, cursor: a.cursor, seq: a.seq, skew: a.skew, done: a.done, fail: a.fail, send: sending(q) };
}
const cutKey = (k: string): [Kind, string] => { const i = k.indexOf('/'); return [k.slice(0, i) as Kind, k.slice(i + 1)]; };
const putMine = (q: Sql, k: string, m: Mine) => { const [kind, id] = cutKey(k); q.run('INSERT OR REPLACE INTO sync_mine (kind, id, data, at, base, hold) VALUES (?, ?, ?, ?, ?, ?)', kind, id, m.data && JSON.stringify(m.data), m.at, m.base, m.hold ?? null); };
const drop = (q: Sql, table: 'sync_mine' | 'sync_known', k: string) => { const [kind, id] = cutKey(k); q.run(`DELETE FROM ${table} WHERE kind = ? AND id = ?`, kind, id); };
export function saveState(q: Sql, a: Account, was: State, s: State): Account {
  for (const [k, o] of Object.entries(s.objs)) if (was.objs[k] !== o) { const [kind, id] = cutKey(k); q.run('INSERT OR REPLACE INTO sync_known (kind, id, ver, at, data) VALUES (?, ?, ?, ?, ?)', kind, id, o.ver, o.at, o.data && JSON.stringify(o.data)); }
  for (const k of Object.keys(was.objs)) if (!s.objs[k]) drop(q, 'sync_known', k);
  for (const [k, m] of Object.entries(s.mine)) if (was.mine[k] !== m) putMine(q, k, m);
  for (const k of Object.keys(was.mine)) if (!s.mine[k]) drop(q, 'sync_mine', k);
  if (s.send !== was.send) { q.run('DELETE FROM sync_send'); s.send.forEach((o, n) => q.run('INSERT INTO sync_send (n, body) VALUES (?, ?)', n, JSON.stringify(o))); }
  const next = { ...a, cursor: s.cursor, seq: s.seq, skew: s.skew, done: s.done, fail: s.fail };
  if (!same(next, a)) saveAccount(q, next);
  return next;
}

// ---------- от човека към състоянието ----------
/** Завинаги отказаното (напр. рецепта, която вече не е публикувана) остава само на телефона и не се брои за непратено */
export const FOREVER = 1e15;
const PRESENCE: readonly Kind[] = ['favorite', 'collection_item']; // има го или го няма; датата на добавяне не е разлика
const active = (q: Sql, kind: Kind | 'list'): Account | null => { const a = account(q); return a?.ok && (kind === 'list' ? a.on.includes('list') : kindsOf(a.on).includes(kind)) ? a : null; };
/** Промяна, направена от човека. Вика се в същата транзакция като самата промяна; без включена синхронизация не прави нищо. */
export function track(q: Sql, kind: Kind, id: string, data: Data | null, now: number, restore = false): boolean {
  const a = active(q, kind);
  if (!a) return false;
  const k = keyOf(kind, id), o = q.all<KnownRow>('SELECT * FROM sync_known WHERE kind = ? AND id = ?', kind, id)[0], m = q.all<MineRow>('SELECT * FROM sync_mine WHERE kind = ? AND id = ?', kind, id)[0];
  const s: State = { ...emptyState(), seq: a.seq, objs: o ? { [k]: known(o) } : {}, mine: m ? { [k]: waiting(m) } : {}, send: sending(q) };
  const next = change(s, kind, id, data && PRESENCE.includes(kind) ? s.objs[k]?.data ?? data : data, now, restore);
  if (next === s) return false;
  if (next.mine[k]) putMine(q, k, { ...next.mine[k], hold: undefined }); else drop(q, 'sync_mine', k);
  return true;
}
/** Непратеното за записи, които вече ги няма заедно с главния им запис */
export const untrack = (q: Sql, kind: Kind, prefix: string) => q.run('DELETE FROM sync_mine WHERE kind = ? AND substr(id, 1, ?) = ?', kind, prefix.length, prefix);

const shelf = (q: Sql): Shelf => ({
  batches: q.all<{ body: string }>('SELECT body FROM batch ORDER BY at, rowid').map((r) => JSON.parse(r.body) as Batch), manual: q.all<Manual>('SELECT id, text FROM manual ORDER BY at, rowid'),
  edits: Object.fromEntries(q.all<{ k: string; body: string }>('SELECT k, body FROM edit').map((r) => [r.k, JSON.parse(r.body)])) as Edits, checked: new Set(q.all<{ k: string }>('SELECT k FROM checked').map((r) => r.k)),
});
/** След всяка промяна в списъка, в нейната транзакция */
export function trackList(q: Sql, now: number, back: readonly Entry[] = []): boolean {
  const a = active(q, 'list');
  if (!a) return false;
  const l = loadList(q), have = new Set(l.entries.map(idOf)); // back – при отмяна на триене: записът се връща с всичките си полета
  const next = collectList({ ...l, entries: [...l.entries, ...back.filter((e) => !have.has(idOf(e)))] }, shelf(q), Math.round(now + a.skew));
  if (same(next, l)) return false;
  saveList(q, next);
  return true;
}
export interface Pending { waiting: number; held: number; copies: number }
export function pendingOf(q: Sql): Pending {
  const a = account(q);
  if (!a?.ok) return { waiting: 0, held: 0, copies: 0 };
  const n = (sql: string, ...x: Arg[]) => q.all<{ n: number }>(sql, ...x)[0].n;
  const l = a.on.includes('list') ? loadList(q) : null;
  return { waiting: n('SELECT COUNT(*) AS n FROM sync_mine WHERE COALESCE(hold, 0) < ?', FOREVER) + (l && listDirty(l) ? 1 : 0), held: n('SELECT COUNT(*) AS n FROM sync_mine WHERE hold >= ?', FOREVER), copies: a.on.includes('notes') ? Object.keys(copies(q)).length : 0 };
}
export const copies = (q: Sql): Record<string, Data> => Object.fromEntries(q.all<{ id: string; data: string }>("SELECT id, data FROM sync_known k WHERE kind = 'copy' AND data IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sync_mine m WHERE m.kind = 'copy' AND m.id = k.id)").map((r) => [r.id, JSON.parse(r.data)]));

// ---------- от състоянието към таблиците ----------
export interface Touched { library: boolean; session: boolean; shopping: boolean }
const NOTHING: Touched = { library: false, session: false, shopping: false };
/**
 * Прави таблиците такива, каквото е състоянието. Трие само записи, за които профилът е казал, че ги няма: ред, който синхронизацията не познава, остава.
 * Отворено готвене не се мести под ръцете на човека, а готвене с работещ таймер остава, докато таймерът свърши.
 */
export function apply(q: Sql, on: readonly Category[], was: State, s: State, env: Env, now: number): Touched {
  const out = { ...NOTHING }, kinds = kindsOf(on);
  const sides = (kind: Kind) => {
    const next = view(s, kind), p = `${kind}/`, gone = new Set(Object.keys(view(was, kind)).filter((id) => !next[id]));
    for (const [k, o] of Object.entries(s.objs)) if (o.data === null && !s.mine[k] && k.startsWith(p)) gone.add(k.slice(p.length));
    return { next, gone };
  };
  const hit = () => { out.library = true; };

  if (kinds.includes('favorite')) {
    const { next, gone } = sides('favorite'), have = new Map(q.all<{ id: string; at: number }>('SELECT id, at FROM favorite').map((r) => [r.id, r.at]));
    for (const [id, d] of Object.entries(next)) if (!have.has(id) || (d.added && d.added !== have.get(id))) { q.run('INSERT OR REPLACE INTO favorite (id, at) VALUES (?, ?)', id, d.added || now); hit(); }
    for (const id of gone) if (have.has(id)) { q.run('DELETE FROM favorite WHERE id = ?', id); hit(); }
  }
  if (kinds.includes('collection')) {
    const { next, gone } = sides('collection'), have = new Map(q.all<{ id: string; name: string; at: number }>('SELECT id, name, at FROM collection').map((r) => [r.id, r]));
    for (const id of gone) if (have.delete(id)) { q.run('DELETE FROM collection_item WHERE collection = ?', id); q.run('DELETE FROM collection WHERE id = ?', id); hit(); }
    for (const [id, d] of Object.entries(next)) {
      const h = have.get(id);
      if (!h) q.run('INSERT INTO collection (id, name, at) VALUES (?, ?, ?)', id, d.name, d.made || now); else if (h.name !== d.name) q.run('UPDATE collection SET name = ? WHERE id = ?', d.name, id); else continue;
      have.set(id, { id, name: d.name, at: 0 }); hit();
    }
    const items = sides('collection_item'), key = (x: { collection: string; id: string }) => `${x.collection}.${x.id}`, had = new Set(q.all<{ collection: string; id: string }>('SELECT collection, id FROM collection_item').map(key));
    const each = (k: string): [string, string] => { const i = k.indexOf('.'); return [k.slice(0, i), k.slice(i + 1)]; };
    for (const [k, d] of Object.entries(items.next)) { const [c, id] = each(k); if (!had.has(k) && have.has(c)) { q.run('INSERT INTO collection_item (collection, id, at) VALUES (?, ?, ?)', c, id, d.added || now); hit(); } }
    for (const k of items.gone) if (had.has(k)) { q.run('DELETE FROM collection_item WHERE collection = ? AND id = ?', ...each(k)); hit(); }
  }
  if (kinds.includes('diary')) {
    const { next, gone } = sides('diary'), have = new Map(q.all<{ id: string; recipe: string; body: string }>('SELECT id, recipe, body FROM cooking').map((r) => [r.id, r])), moved = new Map<string, number>();
    const count = (recipe: string, by: number) => moved.set(recipe, (moved.get(recipe) ?? 0) + by);
    for (const [id, d] of Object.entries(next)) {
      const h = have.get(id);
      if (h && same(JSON.parse(h.body), d)) continue;
      if (h) q.run('UPDATE cooking SET recipe = ?, at = ?, body = ? WHERE id = ?', d.recipe, cookedAt(d), JSON.stringify(d), id); else q.run('INSERT INTO cooking (id, recipe, at, body) VALUES (?, ?, ?, ?)', id, d.recipe, cookedAt(d), JSON.stringify(d));
      if (h) count(h.recipe, h.recipe === d.recipe ? 0 : -1);
      count(d.recipe, h && h.recipe === d.recipe ? 0 : 1); hit();
    }
    for (const id of gone) { const h = have.get(id); if (h) { q.run('DELETE FROM cooking WHERE id = ?', id); count(h.recipe, -1); hit(); } }
    for (const [recipe, by] of moved) recount(q, recipe, by);
  }
  if (kinds.includes('note')) {
    const { next, gone } = sides('note');
    for (const r of q.all<{ id: string; note: string; changes: string }>('SELECT id, note, changes FROM cooking')) {
      const d = next[r.id] ?? (gone.has(r.id) ? { note: '', changes: '' } : null);
      if (d && (d.note !== r.note || d.changes !== r.changes)) { q.run('UPDATE cooking SET note = ?, changes = ? WHERE id = ?', d.note ?? '', d.changes ?? '', r.id); hit(); }
    }
    if (!same(view(was, 'copy'), view(s, 'copy'))) hit();
  }
  if (kinds.includes('last')) {
    const { next, gone } = sides('last'), rows = new Map(q.all<{ recipe: string; body: string }>('SELECT recipe, body FROM session').map((r) => [r.recipe, r.body]));
    for (const [id, d] of Object.entries(next)) {
      if (env.open?.(id)) continue;
      const body = rows.get(id), here = body ? (JSON.parse(body) as Cook) : null, book = env.book(id), mineIs = here && lastOf(here, book);
      if (mineIs && same(lastBare(mineIs), lastBare(d))) continue;
      const cook = cookFrom(id, d, book, here), text = cook && JSON.stringify(cook);
      if (!text || text === body) continue;
      q.run('INSERT OR REPLACE INTO session (recipe, body, at) VALUES (?, ?, ?)', id, text, s.mine[keyOf('last', id)]?.at ?? s.objs[keyOf('last', id)]?.at ?? now); out.session = true;
    }
    const busy = new Set(gone.size ? q.all<{ body: string }>('SELECT body FROM timer').map((r) => JSON.parse(r.body) as Timer).filter((t) => t.state === 'running' && (t.endsAt ?? 0) > now).map((t) => t.recipeId) : []);
    for (const id of gone) if (rows.has(id) && !busy.has(id) && !env.open?.(id)) { q.run('DELETE FROM session WHERE recipe = ?', id); out.session = true; }
  }
  return out;
}
/** Екранът „Сготвени“ показва рецепта, докато има поне едно нейно готвене */
export function recount(q: Sql, recipe: string, by: number): void {
  const r = q.all<{ n: number; at: number | null }>('SELECT COUNT(*) AS n, MAX(at) AS at FROM cooking WHERE recipe = ?', recipe)[0];
  if (!r.n) q.run('DELETE FROM cooked WHERE id = ?', recipe);
  else q.run('INSERT INTO cooked (id, at, times) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at, times = MAX(times + ?, excluded.times)', recipe, r.at, r.n, by);
}
function putShelf(q: Sql, was: Shelf, s: Shelf, l: ListState, now: number): boolean {
  let hit = false;
  const run = (sql: string, ...x: Arg[]) => { q.run(sql, ...x); hit = true; };
  const old = new Map(was.batches.map((b) => [b.id, b])), at = new Map(l.entries.map((e) => [idOf(e), e.at ?? now]));
  for (const b of s.batches) { const o = old.get(b.id); old.delete(b.id); if (!o || !same(o, b)) run('INSERT OR REPLACE INTO batch (id, recipe, body, at) VALUES (?, ?, ?, COALESCE((SELECT at FROM batch WHERE id = ?), ?))', b.id, b.recipeId, JSON.stringify(b), b.id, at.get(b.entry ?? b.recipeId) ?? now); }
  for (const id of old.keys()) run('DELETE FROM batch WHERE id = ?', id);
  const rows = new Map(was.manual.map((m) => [m.id, m.text]));
  for (const m of s.manual) { const t = rows.get(m.id); rows.delete(m.id); if (t === undefined) run('INSERT INTO manual (id, text, at) VALUES (?, ?, ?)', m.id, m.text, l.extra.m[m.id]?.at ?? now); else if (t !== m.text) run('UPDATE manual SET text = ? WHERE id = ?', m.text, m.id); }
  for (const id of rows.keys()) run('DELETE FROM manual WHERE id = ?', id);
  for (const k of Object.keys(was.edits)) if (!s.edits[k]) run('DELETE FROM edit WHERE k = ?', k);
  for (const k of s.checked) if (!was.checked.has(k)) run('INSERT OR IGNORE INTO checked (k) VALUES (?)', k);
  for (const k of was.checked) if (!s.checked.has(k)) run('DELETE FROM checked WHERE k = ?', k);
  return hit;
}
/** Списъкът от профила: слива се с този тук и веднага се вижда в приложението */
export function receiveList(q: Sql, r: RemoteList, env: Env, now: number, l = loadList(q)): boolean {
  const next = mergeInto(l, r), was = shelf(q), s = shelfFrom(next, was, env.book, env.newId);
  saveList(q, next);
  return putShelf(q, was, s, next, now);
}

// ---------- преглед и включване ----------
type Here = Record<string, Data>;
/** Местните записи на избраните категории във вида на профила */
function local(q: Sql, kind: Kind, env: Env, now: number): Here {
  const from = <T>(rows: T[], f: (r: T) => [string, Data] | null): Here => Object.fromEntries(rows.flatMap((r) => { const x = f(r); return x ? [x] : []; }));
  switch (kind) {
    case 'favorite': return from(q.all<{ id: string; at: number }>('SELECT id, at FROM favorite'), (r) => [r.id, { added: r.at }]);
    case 'collection': return from(q.all<{ id: string; name: string; at: number }>('SELECT id, name, at FROM collection'), (r) => [r.id, { name: r.name, made: r.at }]);
    case 'collection_item': return from(q.all<{ collection: string; id: string; at: number }>('SELECT collection, id, at FROM collection_item'), (r) => [`${r.collection}.${r.id}`, { added: r.at }]);
    case 'diary': return from(q.all<{ id: string; body: string }>('SELECT id, body FROM cooking'), (r) => { const d = JSON.parse(r.body) as Data; return [r.id, Object.keys(d.titles ?? {}).length ? d : { ...d, titles: { ...env.book(d.recipe).titles } }]; });
    case 'note': return from(q.all<{ id: string; note: string; changes: string; recipe: string }>("SELECT id, note, changes, recipe FROM cooking WHERE note != '' OR changes != ''"), (r) => [r.id, { note: r.note, changes: r.changes, recipe: r.recipe }]);
    // профилът чисти започнато преди повече от 30 дни: такова готвене остава само тук, вместо да изчезне
    case 'last': return from(q.all<{ recipe: string; body: string; at: number }>('SELECT recipe, body, at FROM session'), (r) => { const d = now - r.at < 30 * 864e5 ? lastOf(JSON.parse(r.body), env.book(r.recipe)) : null; return d && [r.recipe, d]; });
    default: return {};
  }
}
const bareOf = (kind: Kind, d: Data): unknown => {
  switch (kind) {
    case 'favorite': case 'collection_item': return 1;
    case 'collection': return d.name;
    case 'note': return [d.note ?? '', d.changes ?? ''];
    case 'last': return lastBare(d);
    default: { const { updated: _u, created: _c, titles: _t, ...rest } = d; return rest; }
  }
};
const bareAll = (kind: Kind, o: Here) => Object.fromEntries(Object.entries(o).map(([id, d]) => [id, bareOf(kind, d)]));
const HEAD: Record<Exclude<Category, 'list'>, Kind> = { favorites: 'favorite', collections: 'collection', diary: 'diary', notes: 'note', last: 'last' };
export interface Remote { state: State; list: RemoteList }
export const noList = (): RemoteList => ({ ver: 0, entries: [], extra: emptyExtra() });
export type Row = Count & { category: Category };
/** Само чете: какво има тук, какво в профила и колко са различни */
export function review(q: Sql, on: readonly Category[], r: Remote, env: Env, now: number): Row[] {
  return on.map((category) => {
    if (category !== 'list') { const kind = HEAD[category], there = Object.fromEntries(Object.entries(view(r.state, kind)).filter(([, d]) => kind !== 'note' || d.note || d.changes)); return { category, ...compare(bareAll(kind, local(q, kind, env, now)), bareAll(kind, there)) }; }
    const mine = collectList(emptyList(), shelf(q), now), manual = (m: Record<string, { t?: string; d?: 1 }>) => Object.fromEntries(Object.entries(m).filter(([, x]) => x.t).map(([id, x]) => [`m:${id}`, [x.t, !!x.d]]));
    const all = (entries: readonly Entry[], m: Record<string, { t?: string; d?: 1 }>) => ({ ...Object.fromEntries(entries.map((e) => [idOf(e), { ...entryBare(e), l: 0 }])), ...manual(m) });
    return { category, ...compare(all(mine.entries, mine.extra.m), all(r.list.entries, r.list.extra.m)) };
  });
}
export interface Left { mine: State['mine']; send: Op[]; skew: number; list: ListState | null }
const leftOf = (q: Sql, user: number): Left | null => { const r = q.all<{ body: string }>('SELECT body FROM sync_left WHERE user = ?', user)[0]; try { return r ? JSON.parse(r.body) : null; } catch { return null; } };
export const hasLeft = (q: Sql, user: number): boolean => !!leftOf(q, user);
/** Махната категория с непратени промени: първо да стигнат до профила, иначе биха се загубили */
export function mayLose(q: Sql, on: readonly Category[]): boolean {
  const a = account(q);
  if (!a?.ok) return false;
  const kinds = kindsOf(on);
  return q.all<{ kind: Kind }>('SELECT DISTINCT kind FROM sync_mine WHERE COALESCE(hold, 0) < ?', FOREVER).some((r) => !kinds.includes(r.kind)) || (a.on.includes('list') && !on.includes('list') && listDirty(loadList(q)));
}
/** Обединяване след прегледа. prefer – чие остава, когато едно и също е различно; при бележка другата версия не се губи никога. */
export function enable(q: Sql, on: readonly Category[], r: Remote, prefer: 'profile' | 'phone', env: Env, now: number): Touched {
  const a = account(q)!, old = a.ok ? loadState(q, a) : emptyState(), kinds = kindsOf(on);
  const left: Left | null = a.ok ? { mine: old.mine, send: old.send, skew: old.skew, list: a.on.includes('list') ? loadList(q) : null } : leftOf(q, a.u);
  const before = a.ok ? kindsOf(a.on) : []; // видовете, които вече се синхронизират, минават само през състоянието: изтритото в профила не се връща
  let s = keepKinds({ ...r.state, mine: left?.mine ?? {}, send: left?.send ?? [], skew: left?.send.length ? left.skew : r.state.skew }, kinds);
  for (const kind of kinds.filter((k) => !before.includes(k))) for (const [id, d] of Object.entries(local(q, kind, env, now))) {
    const k = keyOf(kind, id), there = s.objs[k]?.data;
    if (s.mine[k]) continue;
    if (!there) s = { ...s, mine: { ...s.mine, [k]: { data: d, at: now, base: 0 } } };
    else if (same(bareOf(kind, d), bareOf(kind, there))) continue;
    else if (kind === 'note') s = { ...s, mine: { ...s.mine, [k]: { data: d, at: now, base: 0 } } }; // пазят се и двете: в профила остава неговата, а тази става втора версия
    else if (prefer === 'phone') s = change(s, kind, id, d, now);
  }
  const was: State = { ...old, objs: Object.fromEntries(Object.entries(old.objs).filter(([k]) => kinds.includes(cutKey(k)[0]))) };
  // таблиците първо: така в състоянието не влиза нищо, което още не е на телефона
  const out = apply(q, on, was, s, env, now);
  saveAccount(q, saveState(q, { ...a, on: [...on], ok: true }, old, { ...s, done: 0, fail: { n: 0, next: 0 } }));
  if (on.includes('list')) {
    const t = Math.round(now + s.skew), had = left?.list ?? emptyList(), mine = collectList(a.ok && a.on.includes('list') ? had : { ...emptyList() }, shelf(q), t);
    // непратеното от предишния вход и записаното оттогава на телефона се събират; после – с профила
    const joined: ListState = a.ok && a.on.includes('list') ? mine : { ...mine, entries: mergeLists(mine.entries, had.entries, {}), extra: { ...mine.extra, m: { ...had.extra.m, ...mine.extra.m }, e: { ...had.extra.e } }, base: had.base, send: had.send };
    const there = new Map(r.list.entries.map((e) => [idOf(e), e]));
    if (!left?.list) joined.entries = joined.entries.map((e) => { const x = there.get(idOf(e)); return x && !same(entryBare(x), entryBare(e)) ? { ...e, at: prefer === 'phone' ? Math.max(t, (x.at ?? 0) + 1) : 0 } : e; });
    out.shopping = receiveList(q, r.list, env, now, joined);
  } else saveList(q, null);
  q.run('DELETE FROM sync_left WHERE user = ?', a.u);
  return out;
}

// ---------- изход ----------
/**
 * Опашката и състоянието се махат. wipe – записите на профила излизат и от телефона; keepLeft – непратеното се пази скрито до следващ вход със същия профил.
 * Каквото профилът е отказал завинаги, никога не е било негово и остава. Работещите таймери също: готвенето може да е на котлона.
 */
export function leave(q: Sql, o: { wipe: boolean; keepLeft: boolean }, env: Env, now: number): Touched {
  const a = account(q), out: Touched = { library: true, session: true, shopping: true };
  if (!a) return NOTHING;
  if (a.ok) {
    const s = loadState(q, a), list = a.on.includes('list') ? loadList(q) : null, mine = Object.fromEntries(Object.entries(s.mine).filter(([, m]) => (m.hold ?? 0) < FOREVER)), dirty = !!list && listDirty(list);
    if (o.keepLeft && (Object.keys(mine).length || dirty)) q.run('INSERT OR REPLACE INTO sync_left (user, body, at) VALUES (?, ?, ?)', a.u, JSON.stringify({ mine, send: s.send, skew: s.skew, list: dirty ? list : null } satisfies Left), now);
    if (o.wipe) {
      const own: State = { ...s, objs: s.objs, mine }, held = Object.fromEntries(Object.entries(s.mine).filter(([, m]) => (m.hold ?? 0) >= FOREVER));
      apply(q, a.on, own, { ...emptyState(), mine: held }, { ...env, open: undefined }, now);
      if (kindsOf(a.on).includes('last')) for (const id of Object.keys(view(own, 'last'))) q.run('DELETE FROM session WHERE recipe = ?', id);
      if (list) for (const t of ['batch', 'manual', 'edit', 'checked']) q.run(`DELETE FROM ${t}`);
    }
  }
  for (const t of ['sync_known', 'sync_mine', 'sync_send']) q.run(`DELETE FROM ${t}`);
  saveList(q, null); saveAccount(q, null);
  return out;
}
/** „Изтрий личните данни“: нищо от никой профил не остава на телефона */
export function forgetAll(q: Sql): void {
  for (const t of ['cooking', 'sync_known', 'sync_mine', 'sync_send', 'sync_left']) q.run(`DELETE FROM ${t}`);
  saveList(q, null); saveAccount(q, null);
}
