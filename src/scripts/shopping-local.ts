// Списъкът за пазаруване в този браузър: рецепти („shopping-list“), отметки („shopping-checked“), ръчни, поправени и скрити редове („shopping-extra“).
// Всяка промяна чете наново от браузъра, прилага се и се записва наведнъж – така втори раздел не връща старо състояние.
import { idOf, mergeExtra, readExtra, type Entry, type Extra } from '../lib/shopping/merge';
import type { ListState } from '../lib/shopping/undo';
import { keepGet, keepSet, onKeepChange } from './keep';

export type { ListState } from '../lib/shopping/undo';
export type ListView = 'recipes' | 'total';

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
/** Повреден запис не спира страницата: липсващите полета се допълват, а каквото не е рецепта, се пропуска */
function readEntry(v: any): Entry[] {
  if (!v || typeof v !== 'object' || typeof v.slug !== 'string' || !v.slug) return [];
  const byLang = v.itemsByLang && typeof v.itemsByLang === 'object' ? Object.fromEntries(Object.entries(v.itemsByLang).filter(([, a]) => Array.isArray(a)).map(([l, a]) => [l, strings(a)])) : undefined;
  const items = Array.isArray(v.items) ? strings(v.items) : byLang?.bg ?? byLang?.en ?? [];
  if (!items.length && !byLang?.bg?.length && !byLang?.en?.length) return [];
  const { raw, lines, got, ...rest } = v, okRaw = Array.isArray(raw) && raw.every((r) => r && typeof r.n === 'string');
  return [{
    ...rest, servings: Number(v.servings) > 0 ? Number(v.servings) : 1, items, ...(byLang ? { itemsByLang: byLang } : {}),
    ...(okRaw ? { raw } : {}), ...(okRaw && Array.isArray(lines) && lines.length === raw.length && lines.every((l) => l && typeof l === 'object') ? { lines } : {}),
    ...(got && typeof got === 'object' && !Array.isArray(got) ? { got } : {}),
  }];
}
export function loadEntries(): Entry[] {
  const v = keepGet('shopping-list'), seen = new Set<string>();
  return (Array.isArray(v) ? v.flatMap(readEntry) : []).filter((e) => !seen.has(idOf(e)) && seen.add(idOf(e)));
}
export const saveEntries = (l: Entry[]): boolean => keepSet('shopping-list', undefined, l);
export const loadChecked = (): Set<string> => new Set(strings(keepGet('shopping-checked')));
export const saveChecked = (s: ReadonlySet<string>): boolean => keepSet('shopping-checked', undefined, [...s]);
export const loadExtra = (): Extra => readExtra(keepGet('shopping-extra'), Date.now());
const extraEmpty = (x: Extra) => !Object.keys(x.m).length && !Object.keys(x.e).length;
export const loadView = (): ListView => (keepGet<{ view?: string }>('shopping-extra')?.view === 'total' ? 'total' : 'recipes');
/** Ръчните и скритите редове; изгледът е само за този браузър и не отива в профила */
export function saveExtra(x: Extra, view: ListView = loadView()): boolean {
  if (extraEmpty(x) && view === 'recipes' && keepGet('shopping-extra') === undefined) return true; // нищо за помнене
  return keepSet('shopping-extra', undefined, { ...mergeExtra(x, x), ...(view === 'total' ? { view } : {}) });
}
export const saveView = (view: ListView): boolean => saveExtra(loadExtra(), view);

export const loadState = (): ListState => ({ entries: loadEntries(), checked: loadChecked(), extra: loadExtra() });
/** Прилага промяна върху най-новото състояние. false – браузърът не позволи запис (състоянието е само на тази страница). */
export function updateState(fn: (s: ListState) => ListState): boolean {
  const old = loadState(), next = fn(old);
  // отметки на рецепти, които вече ги няма, не се пазят
  const ids = new Set(next.entries.map(idOf)), checked = new Set([...next.checked].filter((k) => ids.has(k.slice(0, k.indexOf('::')))));
  const a = saveEntries(next.entries), b = saveChecked(checked), c = saveExtra(next.extra);
  return a && b && c;
}
/** Списъкът е променен от друг раздел */
export function onListChange(fn: () => void): void { for (const k of ['shopping-list', 'shopping-checked', 'shopping-extra']) onKeepChange(k, fn); }
