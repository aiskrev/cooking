// Списъкът за пазаруване в браузъра и сливането му с профила. Браузърът е винаги достатъчен: без профил и без връзка списъкът работи както досега.
import { baseOf, mergeLists, notYetSaved, type Base, type Entry } from '../lib/shopping/merge';
import { ApiError, api, getMe, hasSessionHint } from './account';

const LIST = 'shopping-list', CHECKED = 'shopping-checked', SYNC = 'shopping-sync';
const read = <T>(k: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') as T; } catch { return fallback; } };

export const loadEntries = (): Entry[] => { const v = read<unknown>(LIST, []); return Array.isArray(v) ? v.filter((e) => e && typeof e.slug === 'string') : []; };
export const saveEntries = (l: Entry[]) => { try { localStorage.setItem('shopping-list', JSON.stringify(l)); } catch { /* без съхранение */ } };
export const loadChecked = (): Set<string> => { const v = read<unknown>(CHECKED, []); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []); };
export const saveChecked = (s: Set<string>) => { try { localStorage.setItem('shopping-checked', JSON.stringify([...s])); } catch { /* */ } };

/** Редът е отметнат: по номер (нов запис) или по текста (стар запис) */
export const isChecked = (set: Set<string>, e: Entry, i: number, text?: string) => set.has(`${e.slug}::${i}`) || (text !== undefined && set.has(`${e.slug}::${text}`));

const snapshot = () => { try { return `${localStorage.getItem(LIST)}|${localStorage.getItem(CHECKED)}`; } catch { return ''; } };
/** Записите заедно с отметките им */
function withChecked(): Entry[] {
  const set = loadChecked();
  return loadEntries().map((e) => { const checked = e.items.map((t, i) => (isChecked(set, e, i, t) ? i : -1)).filter((i) => i >= 0); return checked.length ? { ...e, checked } : e; });
}
function writeMerged(entries: Entry[]) {
  saveEntries(entries.map(({ checked: _c, ...e }) => e));
  saveChecked(new Set(entries.flatMap((e) => (e.checked ?? []).map((i) => `${e.slug}::${i}`))));
}

interface Remote { rev: number; entries: Entry[] }
const same = (a: Entry[], b: Entry[]) => a.length === b.length && a.every((e, i) => e.slug === b[i].slug && (e.at ?? 0) === (b[i].at ?? 0));

/** Слива с профила. 'off' – няма вход или функцията е изключена; иначе changed казва дали списъкът в браузъра е друг. */
async function syncOnce(): Promise<'off' | { changed: boolean }> {
  if (!hasSessionHint()) return 'off';
  const me = (await getMe()).user;
  if (!me) return 'off';
  let remote: Remote;
  try { remote = await api<Remote>('/api/account/shopping'); } catch (e) { if (e instanceof ApiError && [401, 404].includes(e.status)) return 'off'; throw e; }
  const state = read<{ u: number; base: Base } | null>(SYNC, null);
  let base: Base = state?.u === me.id ? state.base : {};
  const first = snapshot();
  for (let i = 0; i < 4; i++) {
    const before = snapshot(), all = withChecked();
    // друг профил в същия браузър: рецептите на предишния остават при него
    const local = state && state.u !== me.id ? notYetSaved(all, state.base) : all;
    const merged = mergeLists(local, remote.entries, base);
    if (!same(merged, remote.entries)) {
      try { remote = await api<Remote>('/api/account/shopping', 'PUT', { rev: remote.rev, entries: merged }); } catch (e) {
        if (e instanceof ApiError && e.code === 'stale') { remote = await api<Remote>('/api/account/shopping'); continue; }
        throw e;
      }
    }
    if (snapshot() !== before) { // променено е, докато чакахме: ново сливане, без да се връща изтритото междувременно
      const mine = new Set(local.map((e) => e.slug));
      base = { ...base, ...baseOf(remote.entries.filter((e) => mine.has(e.slug))) };
      continue;
    }
    writeMerged(remote.entries);
    try { localStorage.setItem('shopping-sync', JSON.stringify({ u: me.id, base: baseOf(remote.entries) })); } catch { /* */ }
    return { changed: snapshot() !== first };
  }
  throw new Error('списъкът се променя непрекъснато');
}

let running: ReturnType<typeof syncOnce> | null = null;
export const syncShopping = () => (running ??= syncOnce().finally(() => { running = null; }));

let timer: number | undefined;
/** След промяна: изчаква малко, за да събере няколко отметки в една заявка */
export function syncSoon(done: (r: Awaited<ReturnType<typeof syncOnce>> | 'failed') => void = () => {}) {
  if (!hasSessionHint()) return;
  clearTimeout(timer);
  timer = window.setTimeout(async () => { if (running) { try { await running; } catch { /* следващият опит */ } } syncShopping().then(done, () => done('failed')); }, 1200);
}
