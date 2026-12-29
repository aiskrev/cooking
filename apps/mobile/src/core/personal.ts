// Личните записи: всяка промяна влиза в таблиците и – при включена синхронизация – в чакащите, в една и съща транзакция. Без React Native.
import type { Data } from '../shared/sync-core.ts';
import { cooking, lastOf, type Book, type Cook } from './sync-map.ts';
import { account, copies, recount, track, untrack, type Category, type Sql } from './sync-store.ts';

export const NOTE_MAX = 500; // толкова приема и профилът
/** Синхронизира ли се категорията в момента */
export const syncs = (q: Sql, c: Category): boolean => { const a = account(q); return !!a?.ok && a.on.includes(c); };

export function toggleFavorite(q: Sql, id: string, now: number): boolean {
  const on = !q.all('SELECT 1 AS x FROM favorite WHERE id = ?', id).length;
  if (on) q.run('INSERT INTO favorite (id, at) VALUES (?, ?)', id, now); else q.run('DELETE FROM favorite WHERE id = ?', id);
  track(q, 'favorite', id, on ? { added: now } : null, now);
  return on;
}
export function saveCollection(q: Sql, id: string, name: string, now: number): void {
  const have = q.all<{ at: number }>('SELECT at FROM collection WHERE id = ?', id)[0];
  if (have) q.run('UPDATE collection SET name = ? WHERE id = ?', name, id); else q.run('INSERT INTO collection (id, name, at) VALUES (?, ?, ?)', id, name, now);
  track(q, 'collection', id, { name, made: have?.at ?? now }, now);
}
export function deleteCollection(q: Sql, id: string, now: number): void {
  q.run('DELETE FROM collection WHERE id = ?', id);
  untrack(q, 'collection_item', `${id}.`); // профилът маха и рецептите ѝ сам
  track(q, 'collection', id, null, now);
}
export function toggleInCollection(q: Sql, collection: string, id: string, now: number): void {
  const on = !q.all('SELECT 1 AS x FROM collection_item WHERE collection = ? AND id = ?', collection, id).length;
  if (on) q.run('INSERT INTO collection_item (collection, id, at) VALUES (?, ?, ?)', collection, id, now); else q.run('DELETE FROM collection_item WHERE collection = ? AND id = ?', collection, id);
  track(q, 'collection_item', `${collection}.${id}`, on ? { added: now } : null, now);
}

// ---------- сготвени ----------
export interface Cooking { id: string; recipe: string; at: number; date: string; titles: Record<string, string>; servings: number | null; rating: number | null; note: string; changes: string }
export function addCooking(q: Sql, id: string, recipe: string, titles: Data, servings: number | null, now: number): void {
  const d = cooking(recipe, titles, servings, now);
  q.run('INSERT INTO cooking (id, recipe, at, body) VALUES (?, ?, ?, ?)', id, recipe, now, JSON.stringify(d));
  q.run('INSERT INTO cooked (id, at, times) VALUES (?, ?, 1) ON CONFLICT(id) DO UPDATE SET at = excluded.at, times = times + 1', recipe, now);
  track(q, 'diary', id, d, now);
}
export const cookings = (q: Sql): Cooking[] => q.all<{ id: string; recipe: string; at: number; body: string; note: string; changes: string }>('SELECT id, recipe, at, body, note, changes FROM cooking ORDER BY at DESC, id').map(({ body, ...r }) => { const d = JSON.parse(body) as Data; return { ...r, date: d.date, titles: d.titles ?? {}, servings: d.servings ?? null, rating: d.rating ?? null }; });
/** Датите и бележките се показват, когато историята се синхронизира или когато вече има бележка: гостът без тях вижда приложението както досега */
export const showsNotes = (q: Sql): boolean => syncs(q, 'diary') || q.all("SELECT 1 AS x FROM cooking WHERE note != '' OR changes != '' LIMIT 1").length > 0;
const clean = (s: string) => s.replace(/\r\n?/g, '\n').trim().slice(0, NOTE_MAX);
export function saveNote(q: Sql, id: string, note: string, changes: string, now: number): void {
  const r = q.all<{ recipe: string }>('SELECT recipe FROM cooking WHERE id = ?', id)[0];
  if (!r) return;
  const d = { note: clean(note), changes: clean(changes) };
  q.run('UPDATE cooking SET note = ?, changes = ? WHERE id = ?', d.note, d.changes, id);
  track(q, 'note', id, { ...d, recipe: r.recipe }, now);
}
export function deleteCooking(q: Sql, id: string, now: number): void {
  const r = q.all<{ recipe: string }>('SELECT recipe FROM cooking WHERE id = ?', id)[0];
  if (!r) return;
  q.run('DELETE FROM cooking WHERE id = ?', id);
  recount(q, r.recipe, -1);
  untrack(q, 'note', id); // бележката си отива заедно с готвенето
  track(q, 'diary', id, null, now);
}
/** Втора версия на бележка. keep: добавя се под сегашната; false – не се побира и нищо не е променено. */
export function resolveCopy(q: Sql, id: string, keep: boolean, now: number): boolean {
  const c = copies(q)[id];
  if (!c) return true;
  if (keep) {
    const r = q.all<{ note: string; changes: string }>('SELECT note, changes FROM cooking WHERE id = ?', c.entry)[0];
    if (!r) return false;
    const join = (a: string, b = '') => (!b || a.includes(b) ? a : a ? `${a}\n\n${b}` : b), note = join(r.note, c.note), changes = join(r.changes, c.changes);
    if (note.length > NOTE_MAX || changes.length > NOTE_MAX) return false;
    saveNote(q, c.entry, note, changes, now);
  }
  track(q, 'copy', id, null, now);
  return true;
}
/** „Изчисти историята“: докато историята е в профила, тук се чистят само разгледаните рецепти */
export function clearHistory(q: Sql): void {
  q.run('DELETE FROM viewed');
  if (!syncs(q, 'diary')) { q.run('DELETE FROM cooked'); q.run('DELETE FROM cooking'); }
}

// ---------- готвене ----------
export function saveSession(q: Sql, s: Cook, book: () => Book, now: number): void {
  q.run('INSERT OR REPLACE INTO session (recipe, body, at) VALUES (?, ?, ?)', s.recipeId, JSON.stringify(s), now);
  if (!syncs(q, 'last')) return;
  const d = lastOf(s, book());
  if (d) track(q, 'last', s.recipeId, d, now);
}
export function endSession(q: Sql, id: string, now: number): void {
  q.run('DELETE FROM session WHERE recipe = ?', id);
  track(q, 'last', id, null, now);
}
