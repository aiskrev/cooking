// Единственият начин друга функция да сложи нещо в списъка за пазаруване: „Какво имам“, седмичното меню, графикът, замените, страницата на рецептата.
//
//   const r = await addToList({ recipeId, servings: 6, items: [0, 3], source: 'pantry' });
//
//   • Количествата се вземат от рецептата; подават се само порциите и номерата на съставките (редът е като на страницата, без items – всички).
//   • source 'recipe' и 'pantry' без sourceKey са главната партида на рецептата: повторно извикване я обновява и не удвоява нищо.
//     'recipe' заменя избора с новия, а 'pantry' добавя избраните към вече записаните.
//   • batch: 'new' – нарочна втора партида на същата рецепта (отделни порции, количествата се събират в „Общо“).
//   • source с sourceKey ('menu', '2027-01-04:dinner') е отделна партида; същият ключ я обновява, дори рецептата да е друга.
//     Ключът е от латински букви, цифри и „.:~_-“. label {bg,en} се показва до рецептата („Понеделник, вечеря“).
//   • replaceSource('menu', '2027-W01', [...]) – цялото меню наведнъж: каквото вече не е в него, се маха от списъка.
//   • Заменен продукт (F08): личните замени на човека (src/scripts/swap-store.ts) се прилагат сами при всяко добавяне. refreshRecipe(recipeId)
//     обновява вече добавените партиди след промяна. Друг източник подава вместо номер { i, bg, en, a, u, eu } или useSwaps(recipeId, [...]).
//   • Отметнатото като купено се пази. При повече порции в „Общо“ се вижда какво остава.
//   • Резултатът казва истината: ok е вярно само ако списъкът е записан в браузъра.
import { ingredientLine, nice } from '../../i18n/ingredients';
import { paintCounts } from '../../scripts/confirm';
import { loadEntries, loadState, updateState } from '../../scripts/shopping-local';
import { activeSwaps, swapsReady } from '../../scripts/swap-store';
import { forShopping } from '../swap/index';
import { carryOver, itemsByName, itemsOf, makeEntry, type Format, type RecipeData, type Swap } from './entry';
import { rowsOf } from './combine';
import { idOf, type Entry, type Extra, type Names } from './merge';
import type { ListState } from './undo';

export type { RecipeData, Swap } from './entry';
export type ListSource = 'recipe' | 'pantry' | 'menu' | 'plan';
export interface AddRequest { recipeId: string; servings: number; items?: readonly (number | Swap)[]; batch?: 'new'; source?: ListSource; sourceKey?: string; label?: Partial<Names> }
/** added – нова в списъка; updated – вече я имаше и е обновена; batch – втора партида */
export interface AddResult { ok: boolean; status: 'added' | 'updated' | 'batch' | 'failed'; id: string; lines: number; reason?: 'storage' | 'network' | 'missing' }

export const format: Format = { line: ingredientLine, nice };
const known = new Map<string, Promise<RecipeData>>(), swaps = new Map<string, Swap[]>();
/** Страница, която вече има данните на рецептата, ги подава, за да няма заявка */
export const knowRecipe = (r: RecipeData): void => { known.set(r.id, Promise.resolve(r)); };
export const useSwaps = (recipeId: string, list: readonly Swap[]): void => { swaps.set(recipeId, [...list]); };

/** Замените за рецептата по номер на съставката */
const swapsOf = (data: RecipeData): Map<number, Swap> => new Map((swaps.get(data.id) ?? forShopping(activeSwaps(data.id), data.servings, data.lines.bg)).map((x) => [x.i, x]));
const index = (x: number | Swap): number => (typeof x === 'number' ? x : x.i);

class Missing extends Error {}
/** Съставките на рецептата на двата езика с оригиналните количества: /kitchen/<рецепта>.json */
export function recipeData(id: string): Promise<RecipeData> {
  let p = known.get(id);
  if (!p) {
    p = fetch(`/kitchen/${encodeURIComponent(id)}.json`).then(async (r) => {
      if (r.status === 404) throw new Missing(id);
      const v = r.ok ? ((await r.json()) as RecipeData) : null;
      if (!v || v.id !== id || !v.lines) throw new Error(`kitchen/${id}.json: ${r.status}`);
      return v;
    });
    p.catch(() => known.delete(id));
    known.set(id, p);
  }
  return p;
}

const cleanKey = (k: string) => k.replace(/[^\w.:~-]/g, '_').replace(/:{2,}/g, ':').slice(0, 90);
const batchId = (r: AddRequest): string => (r.sourceKey ? `${r.source ?? 'recipe'}:${cleanKey(r.sourceKey)}` : r.recipeId);

/** Партидата в състоянието: нова, обновена или втора. Чиста промяна – записът е отделно. */
function put(s: ListState, r: AddRequest, data: RecipeData, now: number): { state: ListState; result: AddResult } {
  let id = batchId(r);
  if (r.batch === 'new') { let n = 2; while (s.entries.some((e) => idOf(e) === `${r.recipeId}~${n}`)) n++; if (s.entries.some((e) => idOf(e) === r.recipeId)) id = `${r.recipeId}~${n}`; }
  const old = s.entries.find((e) => idOf(e) === id), swap = swapsOf(data);
  const all = (data.lines.bg ?? data.lines.en ?? []).map((_, i) => i);
  let items: (number | Swap)[] = (r.items ?? all).map((x) => (typeof x === 'number' ? swap.get(x) ?? x : x));
  if (old && r.source === 'pantry' && !r.sourceKey && old.slug === r.recipeId) {
    const has = (itemsOf(old) ?? itemsByName(old, data)).map((x) => swap.get(index(x)) ?? x), mine = new Set(items.map(index));
    items = [...has.filter((x) => !mine.has(index(x))), ...items].sort((a, b) => index(a) - index(b));
  }
  const next = makeEntry(data, { servings: r.servings, items, id, label: r.label }, now, format), lines = next.items.length;
  if (!lines) return { state: s, result: { ok: false, status: 'failed', id, lines: 0, reason: 'missing' } };
  if (!old) return { state: { ...s, entries: [...s.entries, next] }, result: { ok: true, status: r.batch === 'new' && id !== r.recipeId ? 'batch' : 'added', id, lines } };
  // същата партида: отметките и купеното остават, а при друга рецепта под същия ключ се започва отначало
  const c = old.slug === next.slug ? carryOver(old, next, s.checked) : { entry: next, checked: new Set([...s.checked].filter((k) => !k.startsWith(`${id}::`))) };
  return { state: { ...s, entries: s.entries.map((e) => (e === old ? c.entry : e)), checked: c.checked }, result: { ok: true, status: 'updated', id, lines } };
}

/** Скрит или поправен ред, който вече не идва от никоя рецепта, се забравя: иначе следващата рецепта със същия продукт ще го скрие неочаквано */
export function pruneEdits(s: ListState, now: number): Extra {
  const keys = new Set(rowsOf(s.entries, s.checked, s.extra, 'bg').map((r) => r.key));
  return { ...s.extra, e: Object.fromEntries(Object.entries(s.extra.e).map(([k, v]) => [k, keys.has(k) || (!v.t && !v.h) ? v : { at: now }])) };
}

function commit(fn: Parameters<typeof updateState>[0]): boolean {
  const before = loadState(), saved = updateState((s) => { const n = fn(s); return { ...n, extra: pruneEdits(n, Date.now()) }; });
  if (!saved) updateState(() => before); // без запис списъкът не се показва като променен
  else paintCounts('shopping');
  // с вход и включен списък в профила; без връзка остава в браузъра до следващото отваряне на списъка
  if (saved && document.querySelector('[data-sync]')) import('../../scripts/shopping-store').then((m) => m.syncShopping()).catch(() => {});
  return saved;
}

export async function addToList(r: AddRequest): Promise<AddResult> {
  const fail = (reason: AddResult['reason']): AddResult => ({ ok: false, status: 'failed', id: batchId(r), lines: 0, reason });
  let data: RecipeData;
  try { [data] = await Promise.all([recipeData(r.recipeId), swapsReady]); } catch (e) { return fail(e instanceof Missing ? 'missing' : 'network'); }
  let out = fail('missing');
  const saved = commit((s) => { const x = put(s, r, data, Date.now()); out = x.result; return x.state; });
  return out.ok && !saved ? fail('storage') : out;
}

/** Всички партиди на source под prefix („<prefix>:…“; празен – всички на source) стават точно тези. При грешка в мрежата не се променя нищо. */
export async function replaceSource(source: ListSource, prefix: string, list: readonly (Omit<AddRequest, 'source' | 'batch'> & { sourceKey: string })[]): Promise<{ ok: boolean; results: AddResult[]; removed: number; reason?: AddResult['reason'] }> {
  const reqs = list.map((r): AddRequest => ({ ...r, source, sourceKey: !prefix || r.sourceKey.startsWith(`${prefix}:`) ? r.sourceKey : `${prefix}:${r.sourceKey}` }));
  let data: RecipeData[];
  try { data = await Promise.all(reqs.map((r) => recipeData(r.recipeId))); await swapsReady; } catch (e) { return { ok: false, results: [], removed: 0, reason: e instanceof Missing ? 'missing' : 'network' }; }
  let results: AddResult[] = [], removed = 0;
  const start = prefix ? `${source}:${cleanKey(prefix)}:` : `${source}:`, keep = new Set(reqs.map(batchId));
  const saved = commit((s) => {
    const left = s.entries.filter((e) => !idOf(e).startsWith(start) || keep.has(idOf(e)));
    removed = s.entries.length - left.length; results = [];
    return reqs.reduce((acc, r, i) => { const x = put(acc, r, data[i], Date.now()); results.push(x.result); return x.state; }, { ...s, entries: left });
  });
  return saved ? { ok: results.every((r) => r.ok), results, removed } : { ok: false, results: [], removed: 0, reason: 'storage' };
}

/** След избрана или върната замяна: партидите на рецептата, които вече са в списъка, получават новия продукт или пак оригинала. Порциите и купеното остават. */
export async function refreshRecipe(recipeId: string): Promise<{ ok: boolean; updated: number }> {
  if (!inList(recipeId).length) return { ok: true, updated: 0 };
  let data: RecipeData, updated = 0;
  try { [data] = await Promise.all([recipeData(recipeId), swapsReady]); } catch { return { ok: false, updated: 0 }; }
  const ok = commit((s) => {
    const swap = swapsOf(data), now = Date.now(); let checked = s.checked; updated = 0;
    const entries = s.entries.map((e) => {
      if (e.slug !== recipeId) return e;
      const items = [...new Set((itemsOf(e) ?? itemsByName(e, data)).map(index))].sort((a, b) => a - b).map((i) => swap.get(i) ?? i); if (!items.length) return e;
      const c = carryOver(e, makeEntry(data, { servings: e.servings, items, id: idOf(e), label: e.label }, now, format), checked);
      checked = c.checked; updated++; return c.entry;
    });
    return { ...s, entries, checked };
  });
  return { ok, updated: ok ? updated : 0 };
}

/** Маха партида по нейния номер (idOf); true – беше в списъка и промяната е записана */
export function removeFromList(id: string): boolean {
  let had = false;
  const saved = commit((s) => { had = s.entries.some((e) => idOf(e) === id); return { ...s, entries: s.entries.filter((e) => idOf(e) !== id) }; });
  return had && saved;
}
/** Партидите на рецептата, които вече са в списъка */
export const inList = (recipeId: string): Entry[] => loadEntries().filter((e) => e.slug === recipeId);
