// F19: синхронизацията на този браузър с профила. Зарежда се само когато човекът я е включил (header-account.ts) или от страницата на профила.
// Менюто, списъкът и започнатото готвене си остават в старите си записи и страниците им не знаят за нея; тук се сравнява какво е
// променено, праща се и се прилага полученото. Чистата логика е в src/lib/sync/core.ts, протоколът – в SYNC_BG.md.
import { absorb, change, compare, diff, emptyState, finishFull, heard, keepKinds, kindsOf, keyOf, lastOf, menuDay, menuFrom, menuObjects, nextBatch, pending, readState, running, same, sessionFrom, settle, view, waitFor,
  type Category, type Change, type Count, type Data, type Kind, type Result, type State } from '../lib/sync/core';
import { newId } from '../lib/diary/model';
import { parseSession, type CookSession } from '../lib/cook/session';
import { addDays, today } from '../lib/menu/dates';
import { KEEP_DAYS } from '../lib/menu/model';
import { idOf, type Entry } from '../lib/shopping/merge';
import { ApiError, api, getMe, hasSessionHint, localFavorites, mergeLocalFavorites, type Me } from './account';
import { photoDelete, photoGet, photoPut, toBase64 } from './diary-photos';
import { guestStore } from './diary-store';
import { keepAll, keepDel, keepGet, keepSet } from './keep';
import { loadMenu, saveMenu } from './menu-store';
import { loadEntries, loadExtra, saveEntries } from './shopping-local';
import { giveList, localList, syncShopping, takeList, type Remote, type Transport } from './shopping-store';
import { syncFlag, type SyncFlag } from './sync-flag';

const V = '/api/account/sync/v1';
export type Phase = 'off' | 'busy' | 'done' | 'wait' | 'error' | 'signin' | 'review' | 'limit' | 'storage';
export interface Status { phase: Phase; at: number; pending: number }

// ---------- състояние ----------
export const load = (u: number): State => readState(keepGet('profile-sync-data', String(u)));
let stored = true;
/** Чете най-новото, променя го и го записва наведнъж: втори раздел не връща старо състояние */
export function mutate(u: number, fn: (s: State) => State): State {
  const was = load(u), next = fn(was);
  if (next !== was) stored = keepSet('profile-sync-data', String(u), next);
  return next;
}
let phase: Phase = 'off';
export function status(): Status { const f = syncFlag(), s = f ? load(f.u) : emptyState(); return { phase: f ? phase : 'off', at: s.done, pending: pending(s) }; }
function say(p: Phase): void { phase = p; document.dispatchEvent(new CustomEvent('profile-sync:status')); }
const setFlag = (f: SyncFlag) => { stored = keepSet('profile-sync', undefined, f); };
const now = () => Date.now();
/** Собственото събитие „storage“ стига само до другите раздели; отворената страница научава оттук */
const tell = (key: string) => window.dispatchEvent(new StorageEvent('storage', { key }));
const changed = () => document.dispatchEvent(new CustomEvent('profile-sync:changed'));

// ---------- от браузъра към състоянието ----------
let applying = false;
const oldDay = () => { const limit = addDays(today(), -KEEP_DAYS); return (id: string) => id !== 'settings' && menuDay(id) < limit; };
const sessions = (u: number): Record<string, CookSession> => Object.fromEntries(keepAll('cook-session').flatMap(([sub, raw]) => {
  const id = sub.startsWith(`u${u}:`) ? sub.slice(`u${u}:`.length) : '', s = id ? parseSession(raw, id, now()) : null;
  return s ? [[id, s]] : [];
}));
export function collect(): void {
  const f = syncFlag();
  if (!f?.ok || applying) return;
  mutate(f.u, (s) => {
    let out = s;
    if (f.on.includes('menu') && keepGet('week-menu') !== undefined) {
      const { menu, damaged } = loadMenu(), t = now();
      if (!damaged) out = diff(out, 'menu', menuObjects(menu), () => (s.seq || s.cursor ? t : 1), oldDay()); // без сведения от профила (повредено състояние) неговото е по-ново
    }
    if (f.on.includes('last')) {
      const all = sessions(f.u), t = now();
      out = diff(out, 'last', Object.fromEntries(Object.entries(all).map(([id, x]) => [id, lastOf(x)])), (id) => all[id]?.at ?? t,
        (id) => { const k = out.objs[keyOf('last', id)]; return k?.data === null && !!all[id] && k.at >= all[id].at; }); // завършено другаде, докато тук още звъни таймер
    }
    return out;
  });
}

// ---------- от състоянието към браузъра ----------
/** Последните стъпки от профила; местният таймер остава, а чужд не идва */
function writeLast(u: number, s: State, objs: Record<string, Data>): boolean {
  const here = sessions(u);
  let good = true;
  for (const [id, d] of Object.entries(objs)) {
    if (here[id] && same(lastOf(here[id]), d)) continue;
    const next = parseSession(sessionFrom(id, d, s.mine[keyOf('last', id)]?.at ?? s.objs[keyOf('last', id)]?.at ?? now(), here[id] ?? null), id, now());
    if (next) { good = keepSet('cook-session', `u${u}:${id}`, next) && good; tell(`cook-session:u${u}:${id}`); }
  }
  return good;
}
function show(f: SyncFlag, was: State, s: State): boolean {
  let good = true;
  if (f.on.includes('menu') && (heard(was, 'menu') || heard(s, 'menu'))) {
    const { menu, damaged } = loadMenu(), old = oldDay();
    const next = menuFrom(Object.fromEntries(Object.entries(view(s, 'menu')).filter(([id]) => !old(id))), menu);
    if (!damaged && !same(menuObjects(next), menuObjects(menu))) { good = saveMenu(next); tell('week-menu'); }
  }
  if (f.on.includes('last')) {
    const objs = view(s, 'last');
    good = writeLast(f.u, s, objs) && good;
    for (const [id, x] of Object.entries(sessions(f.u))) if (!objs[id] && !running(x.timers, now())) { keepDel('cook-session', `u${f.u}:${id}`); tell(`cook-session:u${f.u}:${id}`); }
  }
  return good;
}
/**
 * Полученото от профила се прилага наведнъж, без изчакване по средата: първо се прибира каквото човекът е променил дотук, после се
 * записва в браузъра и накрая – в състоянието. Обратният ред е опасен: състояние, което е пред браузъра, изглежда като
 * изтриване тук и би махнало полученото от профила. Така прекъсване по средата най-много повтаря нещо вече известно.
 */
function commit(f: SyncFlag, fn: (s: State) => State): void {
  collect();
  const was = load(f.u), next = fn(was);
  applying = true;
  try { if (!show(f, was, next)) throw new Stop('storage'); } finally { applying = false; }
  if (next !== was) stored = keepSet('profile-sync-data', String(f.u), next);
}

// ---------- мрежа ----------
interface Page { user: number; now: number; seq: number; cursor: string; more: boolean; full: boolean; changes: Change[] }
class Stop extends Error { constructor(public to: Phase) { super(to); } }
/** Отговорът е за този профил и човекът не е излязъл, докато чакахме */
const owner = (f: SyncFlag, user: number) => { if (user !== f.u) throw new ApiError('owner', 409, 'owner'); };
const still = () => { if (!syncFlag()?.ok) throw new Stop('off'); };

async function push(f: SyncFlag): Promise<'limit' | 'invalid' | undefined> {
  let problem: 'limit' | 'invalid' | undefined;
  for (let i = 0; i < 60; i++) {
    const s = mutate(f.u, (x) => nextBatch(x, newId, now())); // пакетът е записан, преди да тръгне
    if (!s.send.length) return problem;
    const r = await api<{ now: number; results: Result[] }>(`${V}/ops`, 'POST', { owner: f.u, ops: s.send });
    still();
    commit(f, (x) => { const d = settle(x, r.results, now()); problem ??= d.problem; return { ...d.state, skew: r.now - now() }; });
    if (r.results.some((x) => x.status === 'retry')) throw new ApiError('rate', 429, 'rate');
  }
  return problem;
}
async function pushPhotos(f: SyncFlag): Promise<'limit' | undefined> {
  let problem: 'limit' | undefined;
  for (const [id, p] of Object.entries(load(f.u).photos)) {
    if (p.hold && now() - p.hold < 3600e3) { problem = 'limit'; continue; }
    if (load(f.u).mine[keyOf('diary', p.entry)]) continue; // записът още не е приет
    const blob = await photoGet(`u${f.u}:${id}`).catch(() => null);
    let drop = !blob, hold = 0;
    if (blob) {
      try { const r = await api<{ status: string }>(`${V}/photos/${id}`, 'PUT', { owner: f.u, entry: p.entry, data: await toBase64(blob) }); still(); drop = true; if (r.status === 'ok') mutate(f.u, (s) => ({ ...s, objs: { ...s.objs, [keyOf('photo', id)]: { ver: 0, at: now(), data: { entry: p.entry, bytes: blob.size } } } })); }
      catch (e) { if (!(e instanceof ApiError) || e.code === 'owner' || ![404, 409, 413, 415].includes(e.status)) throw e; if (e.status === 404) drop = true; else { hold = now(); problem = 'limit'; } }
    }
    mutate(f.u, (s) => { const { [id]: _, ...rest } = s.photos; return { ...s, photos: drop ? rest : { ...rest, [id]: { ...p, hold } } }; });
    if (drop) await photoDelete(`u${f.u}:${id}`).catch(() => {});
  }
  return problem;
}
/** Всички страници; при изтекъл курсор – наново, с пълно сравнение */
async function pull(f: SyncFlag): Promise<void> {
  const kinds = kindsOf(f.on).join();
  if (!kinds) return;
  let cursor = load(f.u).cursor, full = !cursor;
  const seen = new Set<string>();
  for (let i = 0; i < 100; i++) {
    let p: Page;
    try { p = await api<Page>(`${V}/changes?kinds=${kinds}${cursor ? `&cursor=${cursor}` : ''}`); } catch (e) {
      if (e instanceof ApiError && (e.status === 410 || e.code === 'cursor') && cursor) { cursor = ''; full = true; seen.clear(); continue; }
      throw e;
    }
    owner(f, p.user); still();
    for (const c of p.changes) if (c.deleted) seen.delete(keyOf(c.kind, c.id)); else seen.add(keyOf(c.kind, c.id));
    cursor = p.cursor;
    commit(f, (s) => { const next = absorb(s, p.changes); return p.more ? next : { ...(full ? finishFull(next, seen) : next), cursor, seq: p.seq, skew: p.now - now() }; });
    if (!p.more) return;
  }
}
const list = (f: SyncFlag, looking = false): Transport => {
  const get = async (): Promise<Remote> => { const p = await api<Page>(`${V}/changes?kinds=list`), c = p.changes[0]; owner(f, p.user); if (!looking) still(); return { rev: c?.ver ?? 0, entries: c?.data?.entries ?? [], extra: c?.data?.extra }; };
  return { get, async put(r) {
    still(); // след изход списъкът тук е празен: празното не бива да стигне до профила като изтриване
    const res = (await api<{ results: Result[] }>(`${V}/ops`, 'POST', { owner: f.u, ops: [{ key: newId(), op: 'put', kind: 'list', id: 'main', base: r.rev, at: now(), data: { entries: r.entries, extra: r.extra } }] })).results[0]!;
    if (res.status === 'conflict') throw new ApiError('stale', 409, 'stale');
    if (res.status !== 'ok' && res.status !== 'same') throw new Stop('limit');
    return get();
  } };
};

/** Кой е влязъл. Провал на мрежата не е изход: account.ts помни „няма вход“ до края на страницата, затова тук се пита наново. */
let who: Me | null = null;
async function me(): Promise<Me | null> {
  who ??= (await getMe()).user ?? (await api<{ user: Me | null }>('/api/account/me')).user;
  return who;
}

let timer: number | undefined, current: Promise<void> | null = null, again = false;
async function once(): Promise<void> {
  let f = syncFlag();
  if (!f) { say('off'); return; }
  if (!hasSessionHint()) { say(f.ok ? 'signin' : 'off'); return; }
  say('busy');
  const user = await me();
  if (!user) throw new Stop('signin');
  if (user.id !== f.u) { if (f.ok) await isolate(); throw new Stop('off'); } // влязъл е друг: данните на предишния излизат от браузъра
  if (!f.ok) { if (!resume(f)) throw new Stop('review'); f = syncFlag()!; }
  collect();
  const a = await push(f), b = f.on.includes('photos') ? await pushPhotos(f) : undefined;
  await pull(f);
  if (f.on.includes('list')) { applying = true; try { const r = await syncShopping(list(f)); if (r === 'off') throw new Stop('signin'); if (r.changed) for (const k of ['shopping-list', 'shopping-checked', 'shopping-extra']) tell(k); } finally { applying = false; } }
  const latest = syncFlag();
  if (!latest?.ok || latest.u !== f.u) throw new Stop('off');
  mutate(f.u, (s) => ({ ...s, done: now(), fail: { n: 0, next: 0 } }));
  changed();
  say(!stored ? 'storage' : a || b ? 'limit' : 'done');
}
async function guarded(): Promise<void> {
  try {
    const locks = navigator.locks;
    if (locks) await locks.request('profile-sync', once); else await once();
  } catch (e) {
    applying = false;
    if (e instanceof Stop) { say(e.to); return; }
    if (e instanceof ApiError && (e.status === 401 || e.code === 'csrf' || e.code === 'owner')) {
      // изтекла сесия или друг вход в друг раздел: веднъж се пита кой е влязъл, после спира
      const had = who; who = null;
      if (e.status === 401) { say('signin'); return; }
      const user = await api<{ user: Me | null }>('/api/account/me').then((r) => r.user, () => null);
      if (user && had && user.id === had.id) { who = user; again = true; return; }
      if (user && user.id !== syncFlag()?.u) await isolate();
      say(user ? 'off' : 'signin'); return;
    }
    const f = syncFlag(); if (!f) return;
    const n = Math.min(99, load(f.u).fail.n + 1), wait = waitFor(n);
    mutate(f.u, (s) => ({ ...s, fail: { n, next: wait === null ? 0 : now() + wait } }));
    say(wait !== null || !(e instanceof ApiError) ? 'wait' : 'error');
    if (wait !== null) plan(wait);
  }
}
function plan(ms: number): void { clearTimeout(timer); timer = window.setTimeout(() => void run(), ms); }
/** Една синхронизация наведнъж; поискана по време на друга – след нея */
export function run(): Promise<void> {
  if (current) { again = true; return current; }
  clearTimeout(timer);
  return (current = guarded().finally(() => { current = null; if (again) { again = false; plan(300); } }));
}
/** Натискане на „Синхронизирай“ или върната връзка: броят на опитите започва отначало */
export function retry(): Promise<void> {
  const f = syncFlag(); if (f) mutate(f.u, (s) => ({ ...s, fail: { n: 0, next: 0 }, mine: Object.fromEntries(Object.entries(s.mine).map(([k, m]) => [k, m.hold ? { ...m, hold: undefined } : m])), photos: Object.fromEntries(Object.entries(s.photos).map(([k, p]) => [k, { entry: p.entry }])) }));
  who = null;
  return run();
}
const soon = () => { const f = syncFlag(); if (f?.ok) { const { n, next } = load(f.u).fail; if (!n) plan(1200); else { say('wait'); if (next) plan(Math.max(1200, next - now())); } } };

let started = false;
const LOCAL = new Set(['week-menu', 'shopping-list', 'shopping-checked', 'shopping-extra', 'cook-session']);
export function start(): void {
  if (started) return;
  started = true;
  const f = syncFlag(), wait = f ? load(f.u).fail.next - now() : 0;
  if (wait > 0) { phase = 'wait'; collect(); plan(wait); } else void run();
  document.addEventListener('keep:change', (e) => { if (!applying && LOCAL.has((e as CustomEvent<string>).detail)) { queueMicrotask(collect); soon(); } });
  window.addEventListener('online', () => void retry());
  document.addEventListener('visibilitychange', () => { const g = syncFlag(); if (document.visibilityState === 'visible' && g?.ok && now() - load(g.u).done > 60e3) soon(); });
  document.addEventListener('account:change', (e) => { who = (e as CustomEvent<Me | null>).detail; if (who) void run(); else if (syncFlag()?.ok) say('signin'); });
}

// ---------- за страниците, които пишат направо в профила ----------
/** Промяна без връзка: влиза в опашката. false – синхронизацията не е включена. */
export function queue(kind: Kind, id: string, data: Data | null, restore = false): boolean {
  const f = syncFlag(); if (!f?.ok) return false;
  mutate(f.u, (s) => change(s, kind, id, data, now(), restore));
  soon();
  return stored;
}

// ---------- изход ----------
/** Преди изход: кратък опит да се изпрати чакащото; без връзка не бави изхода */
export async function leave(): Promise<void> {
  const f = syncFlag(); if (!f?.ok) return;
  collect();
  await Promise.race([retry(), new Promise((r) => setTimeout(r, 4000))]).catch(() => {});
}
/** Опашката спира и данните на профила излизат от записите, които следващият човек би видял. Непратеното се пази отделно до следващ вход със същия профил. */
export async function isolate(forget = false): Promise<void> {
  const f = syncFlag(); if (!f) return;
  clearTimeout(timer); again = false;
  if (f.ok) {
    collect();
    setFlag({ ...f, ok: false }); // оттук нататък никой раздел не праща и не прилага
    applying = true;
    try {
      const l = f.on.includes('list') ? takeList(f.u) : null;
      if (f.on.includes('menu')) keepDel('week-menu');
      const s = load(f.u);
      if (!forget && (pending(s) || s.send.length || l)) mutate(f.u, () => ({ ...emptyState(), mine: s.mine, send: s.send, photos: s.photos, ...(l ? { list: l } : {}) }));
      else { for (const id of Object.keys(s.photos)) await photoDelete(`u${f.u}:${id}`).catch(() => {}); keepDel('profile-sync-data', String(f.u)); }
    } finally { applying = false; }
    for (const k of ['week-menu', 'shopping-list', 'shopping-checked', 'shopping-extra']) tell(k);
  }
  if (forget) { keepDel('profile-sync'); keepDel('profile-sync-data', String(f.u)); }
  who = null; changed(); say('off');
}
const emptyHere = (on: Category[]) => (!on.includes('menu') || !Object.keys(loadMenu().menu.slots).length) && (!on.includes('list') || (!loadEntries().length && !Object.values(loadExtra().m).some((m) => m.t)));
/** Нов вход със същия профил. Ако междувременно друг е записал нещо в браузъра, първо се пита (преглед в профила). */
function resume(f: SyncFlag): boolean {
  if (!emptyHere(f.on)) return false;
  const s = load(f.u);
  applying = true;
  try { if (f.on.includes('menu')) keepDel('week-menu'); if (s.list) giveList(f.u, s.list as Parameters<typeof giveList>[1]); } finally { applying = false; }
  mutate(f.u, ({ list: _, ...x }) => x);
  setFlag({ ...f, ok: true });
  return true;
}

// ---------- включване, преглед и спиране (страницата на профила) ----------
export type Row = Count & { category: Category };
export interface Preview { rows: Row[]; remote: State; list: Remote; user: number; left: { notes: number; photos: number } }
const bare = (e: Entry) => ({ s: e.servings, i: e.items, c: e.checked ?? [], l: e.lines ?? null });
const noteOf = (e: { note: string; changes: string }): Data => ({ note: e.note, changes: e.changes });
/** Готвенето без бележката и снимките: те имат свои версии */
export function diaryData(e: { recipe: string; titles: Data; date: string; servings: number | null; rating: number | null; collections: string[]; family: boolean; created: number }): Data {
  return { recipe: e.recipe, titles: e.titles, date: e.date, servings: e.servings, rating: e.rating, collections: e.collections, family: e.family, created: e.created };
}
const trimmed = (o: Record<string, Data>) => Object.fromEntries(Object.entries(o).map(([k, d]) => [k, diaryData(d as Parameters<typeof diaryData>[0])]));
const days = (o: Record<string, Data>) => Object.fromEntries(Object.entries(o).filter(([k]) => /^\d/.test(k)));

/** Само чете: какво има тук и какво – в профила. Нищо не се записва. */
export async function preview(on: Category[]): Promise<Preview> {
  who = null;
  const user = await me(); if (!user) throw new Stop('signin');
  let s = emptyState(), cursor = '';
  for (let i = 0; i < 100; i++) {
    const p = await api<Page>(`${V}/changes?kinds=${kindsOf(on).join() || 'copy'}${cursor ? `&cursor=${cursor}` : ''}`);
    s = { ...absorb(s, p.changes), cursor: p.cursor, seq: p.seq, skew: p.now - now() }; cursor = p.cursor;
    if (!p.more) break;
  }
  const f: SyncFlag = { v: 1, u: user.id, on, ok: true };
  const remoteList = on.includes('list') ? await list(f, true).get() : { rev: 0, entries: [] };
  const guest = (await guestStore.load()).entries, ids = <T>(a: T[], id: (x: T) => string, v: (x: T) => unknown) => Object.fromEntries(a.map((x) => [id(x), v(x)]));
  const cook = Object.fromEntries(Object.entries(sessions(user.id)).map(([id, x]) => [id, lastOf(x)]));
  const notes = ids(guest.filter((e) => e.note || e.changes), (e) => e.id, noteOf);
  const here: Record<Category, () => Count> = {
    favorites: () => compare(ids(localFavorites(), (x) => x, () => 1), Object.fromEntries(Object.keys(view(s, 'favorite')).map((k) => [k, 1]))),
    collections: () => compare({}, view(s, 'collection')),
    list: () => compare(ids(localList(), idOf, bare), ids(remoteList.entries, idOf, bare)),
    menu: () => compare(days(menuObjects(loadMenu().menu)), days(view(s, 'menu'))),
    diary: () => compare(ids(guest, (e) => e.id, diaryData), trimmed(view(s, 'diary'))),
    notes: () => compare(notes, Object.fromEntries(Object.entries(view(s, 'note')).filter(([, d]) => d.note || d.changes))),
    last: () => compare(cook, view(s, 'last')),
    photos: () => compare(ids(guest.flatMap((e) => e.photos), (p) => p, () => 1), Object.fromEntries(Object.keys(view(s, 'photo')).map((k) => [k, 1]))),
  };
  return { rows: on.map((category) => ({ category, ...here[category]() })), remote: s, list: remoteList, user: user.id,
    left: { notes: on.includes('notes') ? 0 : Object.keys(notes).length, photos: on.includes('photos') ? 0 : guest.reduce((n, e) => n + e.photos.length, 0) } };
}

/** Обединяване след прегледа. prefer – чие остава, когато едно и също място е различно на двете страни. */
export async function enable(p: Preview, on: Category[], prefer: 'profile' | 'browser'): Promise<void> {
  const u = p.user, was = syncFlag();
  if (was?.ok && was.u !== u) await isolate();
  const mine = prefer === 'browser', left = load(u), t = now();
  // махната категория с непратени промени: първо да стигнат до профила, иначе биха се загубили
  if (pending(left) > pending(keepKinds(left, kindsOf(on)))) throw new Stop('wait');
  applying = true;
  try {
    let s = keepKinds({ ...p.remote, mine: left.mine, send: left.send, photos: left.photos, skew: left.send.length ? left.skew : p.remote.skew }, kindsOf(on));
    if (on.includes('menu')) {
      const { menu, damaged } = loadMenu(), there = view(s, 'menu'), here = keepGet('week-menu') === undefined || damaged ? {} : menuObjects(menu);
      if (!saveMenu(menuFrom(mine ? { ...there, ...here } : { ...here, ...there }, menu))) throw new Stop('storage');
    }
    if (on.includes('last')) { const there = view(s, 'last'), here = sessions(u); if (!writeLast(u, s, mine ? Object.fromEntries(Object.entries(there).filter(([id]) => !here[id])) : there)) throw new Stop('storage'); }
    if (on.includes('list')) {
      const at = new Map(p.list.entries.map((e) => [idOf(e), e]));
      if (!(was?.ok && was.on.includes('list'))) { keepDel('shopping-sync'); saveEntries(loadEntries().map((e) => { const r = at.get(idOf(e)); return r && !same(bare(localList().find((x) => idOf(x) === idOf(e)) ?? e), bare(r)) ? { ...e, at: mine ? t : 0 } : e; })); }
    }
    const moved: string[] = [];
    if (on.includes('diary')) for (const e of (await guestStore.load()).entries) {
      const has = view(s, 'diary')[e.id], hasNote = view(s, 'note')[e.id];
      if (!has || mine) s = change(s, 'diary', e.id, diaryData(e), t);
      if (on.includes('notes') && (e.note || e.changes) && (!hasNote || mine || !(hasNote.note || hasNote.changes))) s = change(s, 'note', e.id, noteOf(e), t);
      let whole = on.includes('notes') || !(e.note || e.changes);
      for (const id of e.photos) {
        if (!on.includes('photos')) { whole = false; continue; }
        if (view(s, 'photo')[id]) continue;
        const blob = await guestStore.photo(id).catch(() => null);
        if (blob) { await photoPut(`u${u}:${id}`, blob); s = { ...s, photos: { ...s.photos, [id]: { entry: e.id } } }; }
      }
      if (whole) moved.push(e.id); // каквото не е избрано, остава само в браузъра
    }
    stored = keepSet('profile-sync-data', String(u), s);
    if (!stored) { keepDel('profile-sync-data', String(u)); throw new Stop('storage'); }
    setFlag({ v: 1, u, on, ok: true });
    for (const id of moved) await guestStore.remove(id);
  } finally { applying = false; }
  tell('week-menu');
  if (on.includes('favorites')) await mergeLocalFavorites(u).catch(() => 0);
  start();
  await retry();
}
/** Спиране: менюто и списъкът остават в браузъра, копието на дневника се маха; wipe – изтрива менюто и стъпките от профила */
export async function disable(wipe = false, force = false): Promise<void> {
  const f = syncFlag(); if (!f) return;
  if (f.ok) {
    await leave();
    if (wipe) {
      const s = load(f.u);
      for (let ids = Object.keys(s.objs).filter((k) => /^(menu|last)\//.test(k) && s.objs[k]!.data); ids.length; ids = ids.slice(40))
        await api(`${V}/ops`, 'POST', { owner: f.u, ops: ids.slice(0, 40).map((k) => ({ key: newId(), op: 'delete', kind: k.split('/')[0], id: k.slice(k.indexOf('/') + 1), base: s.seq, at: now() + 1 })) });
    }
    if (!force && pending(load(f.u))) throw new Stop('wait'); // непратеното не се изхвърля мълчаливо
  }
  clearTimeout(timer);
  for (const id of Object.keys(load(f.u).photos)) await photoDelete(`u${f.u}:${id}`).catch(() => {});
  keepDel('profile-sync'); keepDel('profile-sync-data', String(f.u)); keepDel('shopping-sync');
  changed(); say('off');
}
export { Stop };
export const canonCategories = (on: Category[]) => on.filter((c) => (c !== 'notes' && c !== 'photos') || on.includes('diary'));
