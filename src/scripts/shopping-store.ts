// Сливане на списъка за пазаруване в браузъра с профила. Браузърът е винаги достатъчен: без профил и без връзка списъкът работи както досега.
import { linesOf } from '../lib/shopping/combine';
import { baseOf, emptyExtra, extraSince, idOf, mergeExtra, mergeLists, notYetSaved, readExtra, sameExtra, type Base, type Entry, type Extra } from '../lib/shopping/merge';
import { ApiError, api, getMe, hasSessionHint } from './account';
import { loadChecked, loadEntries, loadExtra, saveChecked, saveEntries, saveExtra } from './shopping-local';

const LIST = 'shopping-list', CHECKED = 'shopping-checked', SYNC = 'shopping-sync', EXTRA = 'shopping-extra';
const read = <T>(k: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') as T; } catch { return fallback; } };

const snapshot = () => { try { return [LIST, CHECKED, EXTRA].map((k) => localStorage.getItem(k)).join('|'); } catch { return ''; } };
/** Записите заедно с отметките им */
function withChecked(): Entry[] {
  const set = loadChecked();
  return loadEntries().map((e) => { const id = idOf(e), checked = linesOf(e).flatMap((x) => (set.has(x.id) || set.has(`${id}::${e.items[x.pos]}`) || set.has(`${id}::${x.text.bg}`) ? [x.pos] : [])); return checked.length ? { ...e, checked } : e; });
}
function writeMerged(entries: Entry[], extra: Extra) {
  saveEntries(entries.map(({ checked: _c, ...e }) => e));
  saveChecked(new Set(entries.flatMap((e) => (e.checked ?? []).map((i) => `${idOf(e)}::${i}`))));
  saveExtra(extra);
}

export interface Remote { rev: number; entries: Entry[]; extra?: Extra }
/** Откъде идва списъкът на профила: маршрутът на магазина или общата синхронизация (F19, sync-run.ts). put хвърля ApiError с код „stale“ при по-нова версия. */
export interface Transport { get(): Promise<Remote>; put(r: Remote): Promise<Remote> }
const direct: Transport = { get: () => api<Remote>('/api/account/shopping'), put: (r) => api<Remote>('/api/account/shopping', 'PUT', r) };
const same = (a: Entry[], b: Entry[]) => a.length === b.length && a.every((e, i) => idOf(e) === idOf(b[i]) && (e.at ?? 0) === (b[i].at ?? 0));

/** Слива с профила. 'off' – няма вход или функцията е изключена; иначе changed казва дали списъкът в браузъра е друг. */
async function syncOnce(by: Transport): Promise<'off' | { changed: boolean }> {
  if (!hasSessionHint()) return 'off';
  const me = (await getMe()).user;
  if (!me) return 'off';
  let remote: Remote;
  try { remote = await by.get(); } catch (e) { if (e instanceof ApiError && [401, 404].includes(e.status)) return 'off'; throw e; }
  const state = read<{ u: number; base: Base; at?: number } | null>(SYNC, null);
  let base: Base = state?.u === me.id ? state.base ?? {} : {};
  const first = snapshot();
  for (let i = 0; i < 4; i++) {
    const before = snapshot(), all = withChecked();
    // друг профил в същия браузър: рецептите на предишния остават при него
    const other = !!state && state.u !== me.id, local = other ? notYetSaved(all, state.base ?? {}) : all;
    const mineExtra = other ? extraSince(loadExtra(), state.at ?? 0) : loadExtra();
    const merged = mergeLists(local, remote.entries, base);
    let theirs = readExtra(remote.extra ?? emptyExtra(), Date.now());
    const extra = mergeExtra(mineExtra, theirs);
    if (!same(merged, remote.entries) || !sameExtra(extra, theirs)) {
      try { remote = await by.put({ rev: remote.rev, entries: merged, extra }); theirs = remote.extra ? readExtra(remote.extra, Date.now()) : extra; } catch (e) {
        if (e instanceof ApiError && e.code === 'stale') { remote = await by.get(); continue; }
        throw e;
      }
    }
    if (snapshot() !== before) { // променено е, докато чакахме: ново сливане, без да се връща изтритото междувременно
      const mine = new Set(local.map(idOf));
      base = { ...base, ...baseOf(remote.entries.filter((e) => mine.has(idOf(e)))) };
      continue;
    }
    writeMerged(remote.entries, theirs);
    try { localStorage.setItem('shopping-sync', JSON.stringify({ u: me.id, base: baseOf(remote.entries), at: Date.now() })); } catch { /* */ }
    return { changed: snapshot() !== first };
  }
  throw new Error('списъкът се променя непрекъснато');
}

let running: ReturnType<typeof syncOnce> | null = null;
export const syncShopping = (by: Transport = direct) => (running ??= syncOnce(by).finally(() => { running = null; }));

/** При изход с включена синхронизация: списъкът остава при профила. Непратеното се връща, за да се пази отделно, без да се вижда. */
export function takeList(userId: number): { entries: Entry[]; extra: Extra; base: Base; at: number } | null {
  const state = read<{ u: number; base: Base; at?: number } | null>(SYNC, null), mine = state?.u === userId ? state : null;
  const all = withChecked(), extra = loadExtra(), base = mine?.base ?? {}, at = mine?.at ?? 0;
  const ids = new Set(all.map(idOf)), late = extraSince(extra, at);
  const dirty = notYetSaved(all, base).length > 0 || Object.keys(base).some((id) => !ids.has(id)) || Object.keys(late.m).length + Object.keys(late.e).length > 0;
  writeMerged([], emptyExtra());
  try { localStorage.removeItem('shopping-sync'); } catch { /* */ }
  return dirty ? { entries: all, extra, base, at } : null;
}
export function giveList(userId: number, l: { entries: Entry[]; extra: Extra; base: Base; at: number }): void {
  writeMerged(l.entries, readExtra(l.extra, Date.now()));
  try { localStorage.setItem('shopping-sync', JSON.stringify({ u: userId, base: l.base, at: l.at })); } catch { /* */ }
}
export const localList = withChecked;

let timer: number | undefined;
/** След промяна: изчаква малко, за да събере няколко отметки в една заявка */
export function syncSoon(done: (r: Awaited<ReturnType<typeof syncOnce>> | 'failed') => void = () => {}) {
  if (!hasSessionHint()) return;
  clearTimeout(timer);
  timer = window.setTimeout(async () => { if (running) { try { await running; } catch { /* следващият опит */ } } syncShopping().then(done, () => done('failed')); }, 1200);
}
