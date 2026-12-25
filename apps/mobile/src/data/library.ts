import type { Detail, Locale } from '../core/contract';
import { rows, type Batch, type Edits, type Manual } from '../core/shopping';
import { cachedDetail, loadDetail, summary } from './catalog';
import { all, db, newId, one, run, setMeta, touch, tx, useLive } from './db';

// ---------- Любими, сготвени, разгледани, колекции ----------
export const useIsFavorite = (id: string) => useLive(['library'], () => !!one('SELECT 1 AS x FROM favorite WHERE id = ?', id), [id]);
export function toggleFavorite(id: string): boolean {
  const on = !one('SELECT 1 AS x FROM favorite WHERE id = ?', id);
  if (on) run('INSERT INTO favorite (id, at) VALUES (?, ?)', id, Date.now()); else run('DELETE FROM favorite WHERE id = ?', id);
  touch('library');
  return on;
}
const ids = (table: 'favorite' | 'cooked' | 'viewed') => all<{ id: string }>(`SELECT id FROM ${table} ORDER BY at DESC`).map((r) => r.id);
export const useIds = (table: 'favorite' | 'cooked' | 'viewed') => useLive(['library'], () => ids(table), [table]);
export function markViewed(id: string): void {
  run('INSERT OR REPLACE INTO viewed (id, at) VALUES (?, ?)', id, Date.now());
  run('DELETE FROM viewed WHERE id NOT IN (SELECT id FROM viewed ORDER BY at DESC LIMIT 60)');
  touch('library');
}
export function markCooked(id: string): void {
  run('INSERT INTO cooked (id, at, times) VALUES (?, ?, 1) ON CONFLICT(id) DO UPDATE SET at = excluded.at, times = times + 1', id, Date.now());
  touch('library');
}
export interface Collection { id: string; name: string; items: string[] }
export const useCollections = (): Collection[] => useLive(['library'], () =>
  all<{ id: string; name: string }>('SELECT id, name FROM collection ORDER BY at').map((c) => ({ ...c, items: all<{ id: string }>('SELECT id FROM collection_item WHERE collection = ? ORDER BY at DESC', c.id).map((x) => x.id) })));
export function saveCollection(name: string, id?: string): string {
  const key = id ?? newId();
  if (id) run('UPDATE collection SET name = ? WHERE id = ?', name.trim(), id); else run('INSERT INTO collection (id, name, at) VALUES (?, ?, ?)', key, name.trim(), Date.now());
  touch('library');
  return key;
}
export const deleteCollection = (id: string) => { run('DELETE FROM collection WHERE id = ?', id); touch('library'); };
export function toggleInCollection(collection: string, id: string): void {
  if (one('SELECT 1 AS x FROM collection_item WHERE collection = ? AND id = ?', collection, id)) run('DELETE FROM collection_item WHERE collection = ? AND id = ?', collection, id);
  else run('INSERT INTO collection_item (collection, id, at) VALUES (?, ?, ?)', collection, id, Date.now());
  touch('library');
}
export function clearHistory(): void { tx(() => db.execSync('DELETE FROM viewed; DELETE FROM cooked;')); touch('library'); }
export function clearPersonal(): void {
  tx(() => db.execSync('DELETE FROM viewed; DELETE FROM cooked; DELETE FROM favorite; DELETE FROM collection; DELETE FROM collection_item; DELETE FROM batch; DELETE FROM manual; DELETE FROM edit; DELETE FROM checked; DELETE FROM session;'));
  setMeta('pantry', null);
  touch('library', 'shopping', 'session');
}

// ---------- Списък за пазаруване ----------
const batches = (): Batch[] => all<{ body: string }>('SELECT body FROM batch ORDER BY at').map((r) => JSON.parse(r.body));
const edits = (): Edits => Object.fromEntries(all<{ k: string; body: string }>('SELECT k, body FROM edit').map((r) => [r.k, JSON.parse(r.body)]));
export const useShopping = (locale: Locale) => useLive(['shopping'], () => {
  const b = batches();
  const manual = all<Manual>('SELECT id, text FROM manual ORDER BY at');
  return { batches: b, rows: rows(b, manual, edits(), locale), checked: new Set(all<{ k: string }>('SELECT k FROM checked').map((r) => r.k)) };
}, [locale]);
export const useBatch = (recipeId: string): Batch | null => useLive(['shopping'], () => findBatch(recipeId), [recipeId]);
export const findBatch = (recipeId: string): Batch | null => { const r = one<{ body: string }>('SELECT body FROM batch WHERE recipe = ?', recipeId); return r ? JSON.parse(r.body) : null; };
const flat = (d: Detail) => d.ingredients.flatMap((g) => g.items);
/** mode „replace“ сменя порциите, „more“ добавя още една партида със същите порции. Ръчните редакции и отметките остават. */
export async function addToList(recipeId: string, servings: number, mode: 'replace' | 'more' = 'replace'): Promise<void> {
  const have = findBatch(recipeId);
  let b: Batch;
  if (have && mode === 'more') b = { ...have, portions: have.portions + 1 };
  else {
    b = { id: have?.id ?? newId(), recipeId, servings, base: servings, portions: 1, titles: {}, lines: {} };
    for (const l of ['bg', 'en'] as const) {
      if (!summary(l, recipeId)) continue;
      const d = cachedDetail(l, recipeId) ?? (await loadDetail(l, recipeId).catch(() => null))?.detail;
      if (d) { b.titles[l] = d.title; b.lines[l] = flat(d); b.base = d.servings; }
    }
    if (!b.lines.bg && !b.lines.en) throw new Error('no-detail');
  }
  // Нова покупка: редове на тази рецепта, които са били махнати или отметнати като купени, се връщат в списъка.
  if (!have || mode === 'more') for (const { key } of rows([b], [], {}, 'bg')) { run("DELETE FROM edit WHERE k = ? AND body LIKE '%\"hidden\":true%'", key); run('DELETE FROM checked WHERE k = ?', key); }
  run('INSERT OR REPLACE INTO batch (id, recipe, body, at) VALUES (?, ?, ?, COALESCE((SELECT at FROM batch WHERE id = ?), ?))', b.id, recipeId, JSON.stringify(b), b.id, Date.now());
  touch('shopping');
}
interface Snapshot { batch: any[]; manual: any[]; edit: any[]; checked: any[] }
const TABLES = ['batch', 'manual', 'edit', 'checked'] as const;
/** Всяко триене в списъка връща функция за отмяна. */
function undoable(change: () => void): () => void {
  const snap = Object.fromEntries(TABLES.map((t) => [t, all<any>(`SELECT * FROM ${t}`)])) as unknown as Snapshot;
  tx(change);
  touch('shopping');
  return () => {
    tx(() => { for (const t of TABLES) { run(`DELETE FROM ${t}`); for (const r of snap[t]) { const k = Object.keys(r); run(`INSERT INTO ${t} (${k.join()}) VALUES (${k.map(() => '?').join()})`, ...(Object.values(r) as string[])); } } });
    touch('shopping');
  };
}
export const removeBatch = (id: string) => undoable(() => run('DELETE FROM batch WHERE id = ?', id));
export const addManual = (text: string) => { const t = text.trim(); if (t) { run('INSERT INTO manual (id, text, at) VALUES (?, ?, ?)', newId(), t.slice(0, 200), Date.now()); touch('shopping'); } };
export function editRow(key: string, text: string): void {
  const t = text.trim().slice(0, 200);
  if (key.startsWith('m:')) { if (t) run('UPDATE manual SET text = ? WHERE id = ?', t, key.slice(2)); } else if (t) run('INSERT OR REPLACE INTO edit (k, body) VALUES (?, ?)', key, JSON.stringify({ text: t })); else run('DELETE FROM edit WHERE k = ?', key);
  touch('shopping');
}
const hide = (key: string) => { if (key.startsWith('m:')) run('DELETE FROM manual WHERE id = ?', key.slice(2)); else run('INSERT OR REPLACE INTO edit (k, body) VALUES (?, ?)', key, JSON.stringify({ hidden: true })); run('DELETE FROM checked WHERE k = ?', key); };
export const removeRow = (key: string) => undoable(() => hide(key));
export const removeChecked = (keys: readonly string[]) => undoable(() => keys.forEach(hide));
export const clearList = () => undoable(() => db.execSync('DELETE FROM batch; DELETE FROM manual; DELETE FROM edit; DELETE FROM checked;'));
export function toggleChecked(key: string): void {
  if (one('SELECT 1 AS x FROM checked WHERE k = ?', key)) run('DELETE FROM checked WHERE k = ?', key); else run('INSERT INTO checked (k) VALUES (?)', key);
  touch('shopping');
}

// ---------- Готвене ----------
/** Сесията пази целия текст, с който е започната: ново издание не разменя стъпките по средата. */
export interface Session { recipeId: string; locale: Locale; sha: string; servings: number; step: number; ticked: number[]; done: number[]; detail: Detail; startedAt: number }
export const getSession = (id: string): Session | null => { const r = one<{ body: string }>('SELECT body FROM session WHERE recipe = ?', id); return r ? JSON.parse(r.body) : null; };
export const useSession = (id: string) => useLive(['session'], () => getSession(id), [id]);
export const useLatestSession = (): Session | null => useLive(['session'], () => { const r = one<{ body: string }>('SELECT body FROM session ORDER BY at DESC LIMIT 1'); return r ? JSON.parse(r.body) : null; });
export const saveSession = (s: Session) => { run('INSERT OR REPLACE INTO session (recipe, body, at) VALUES (?, ?, ?)', s.recipeId, JSON.stringify(s), Date.now()); touch('session'); };
export const endSession = (id: string) => { run('DELETE FROM session WHERE recipe = ?', id); touch('session'); };
