// F19 „Синхронизация“ – чистата логика на клиента: какво е чакащо, какво се праща, какво става с отговора. Без браузър (tests/sync.test.mjs).
// objs – последното известно от профила; mine – промените тук, които профилът още не е потвърдил (с версията, върху която са направени);
// send – пакетът на път: пази се преди изпращането, затова след прекъсване се повтаря същият, със същите ключове.
import type { CookSession, Timer } from '../cook/session.ts';
import { emptyMenu, parseKey, type Menu, type Slot } from '../menu/model.ts';

export type Kind = 'favorite' | 'collection' | 'collection_item' | 'menu' | 'diary' | 'note' | 'photo' | 'last' | 'copy';
export type Category = 'favorites' | 'collections' | 'list' | 'menu' | 'diary' | 'notes' | 'last' | 'photos';
export const CATEGORIES: readonly Category[] = ['favorites', 'collections', 'list', 'menu', 'diary', 'notes', 'last', 'photos'];
/** Бележките и снимките са към готвене от дневника */
export const NEEDS_DIARY: readonly Category[] = ['notes', 'photos'];
const KINDS: Record<Category, Kind[]> = { favorites: ['favorite'], collections: ['collection', 'collection_item'], list: [], menu: ['menu'], diary: ['diary'], notes: ['note', 'copy'], last: ['last'], photos: ['photo'] };
export const kindsOf = (on: readonly Category[]): Kind[] => CATEGORIES.filter((c) => on.includes(c)).flatMap((c) => KINDS[c]);

export type Data = Record<string, any>;
export interface Known { ver: number; at: number; data: Data | null } // null – изтрито в профила
export interface Mine { data: Data | null; at: number; base: number; hold?: number } // null – изтрито тук; hold – кога профилът го е отказал
export interface Op { key: string; op: 'put' | 'delete'; kind: Kind; id: string; base: number; at: number; data?: Data }
export interface Result { key: string; status: string; ver?: number; code?: string; current?: { ver: number; at: number; data?: Data; deleted?: boolean } }
export interface Change { kind: Kind; id: string; ver: number; at: number; data?: Data; deleted?: boolean }
export interface State {
  v: 1; cursor: string; seq: number; objs: Record<string, Known>; mine: Record<string, Mine>; send: Op[];
  photos: Record<string, { entry: string; hold?: number }>; // снимки, които чакат качване; самите те са в IndexedDB
  skew: number; done: number; fail: { n: number; next: number }; list?: unknown;
}
export const emptyState = (): State => ({ v: 1, cursor: '', seq: 0, objs: {}, mine: {}, send: [], photos: {}, skew: 0, done: 0, fail: { n: 0, next: 0 } });
const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Повреден запис: започва се отначало с пълно сравнение – от профила нищо не се губи */
export function readState(v: unknown): State {
  if (!isObj(v) || v.v !== 1 || !isObj(v.objs) || !isObj(v.mine) || !Array.isArray(v.send)) return emptyState();
  const good = (o: Record<string, any>) => Object.fromEntries(Object.entries(o).filter(([k, x]) => k.includes('/') && isObj(x) && (x.data === null || isObj(x.data))));
  return { ...emptyState(), ...v, objs: good(v.objs), mine: good(v.mine), send: v.send.filter((o: any) => isObj(o) && typeof o.key === 'string' && typeof o.kind === 'string'), photos: isObj(v.photos) ? v.photos : {}, fail: isObj(v.fail) ? { n: Number(v.fail.n) || 0, next: Number(v.fail.next) || 0 } : { n: 0, next: 0 } } as State;
}

export const keyOf = (kind: Kind, id: string) => `${kind}/${id}`;
const split = (k: string): [Kind, string] => { const i = k.indexOf('/'); return [k.slice(0, i) as Kind, k.slice(i + 1)]; };
/** Сравняване без значение от подредбата на полетата */
export const canon = (v: unknown): string => JSON.stringify(v, (_k, x) => (isObj(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
export const same = (a: unknown, b: unknown) => canon(a) === canon(b);

/** Както е сега за човека: профилът с чакащите промени отгоре */
export function view(s: State, kind: Kind): Record<string, Data> {
  const out: Record<string, Data> = {}, p = `${kind}/`;
  for (const [k, o] of Object.entries(s.objs)) if (k.startsWith(p) && o.data) out[k.slice(p.length)] = o.data;
  for (const [k, m] of Object.entries(s.mine)) if (k.startsWith(p)) { if (m.data) out[k.slice(p.length)] = m.data; else delete out[k.slice(p.length)]; }
  return out;
}
export const pending = (s: State): number => Object.keys(s.mine).length + Object.keys(s.photos).length;

/**
 * Промяна тук. Версията, върху която е направена, се запомня при първата промяна и не се мести от по-късно изтегляне –
 * иначе чужда бележка би била презаписана, без никой да я е видял. restore – изрична отмяна на изтриване от същата страница.
 */
export function change(s: State, kind: Kind, id: string, data: Data | null, at: number, restore = false): State {
  const k = keyOf(kind, id), known = s.objs[k], had = s.mine[k];
  if (had ? same(had.data, data) : data ? !!known?.data && same(known.data, data) : !known?.data) return s;
  // обратно към потвърденото: няма какво да се праща – освен ако старата промяна вече не е на път
  if (had && known && same(known.data, data) && known.ver === had.base && !s.send.some((o) => keyOf(o.kind, o.id) === k)) { const { [k]: _, ...mine } = s.mine; return { ...s, mine }; }
  const base = had && !restore ? had.base : data === null ? Math.max(s.seq, known?.ver ?? 0) : known && (known.data || restore) ? known.ver : 0;
  return { ...s, mine: { ...s.mine, [k]: { data, at: Math.max(at, (had?.at ?? 0) + 1), base } } };
}
/** Сравнява цялото съдържание от браузъра (меню, последни стъпки) с известното; липсващото е изтрито. skip – записи извън обхвата на браузъра. */
export function diff(s: State, kind: Kind, local: Record<string, Data>, at: (id: string) => number, skip: (id: string) => boolean = () => false): State {
  const now = view(s, kind);
  let out = s;
  for (const [id, d] of Object.entries(local)) if (!skip(id) && !same(now[id], d)) out = change(out, kind, id, d, at(id));
  for (const id of Object.keys(now)) if (!Object.hasOwn(local, id) && !skip(id)) out = change(out, kind, id, null, at(id));
  return out;
}

// ---------- изпращане ----------
export const MAX_OPS = 40;
const ORDER: Kind[] = ['diary', 'note', 'collection', 'collection_item', 'favorite', 'menu', 'last', 'photo', 'copy'];
const HOLD = 3600e3; // отказаното заради лимит се опитва пак след час
/** Само променените полета: оценка от едното устройство и дата от другото остават и двете */
function patch(kind: Kind, base: Data | null | undefined, data: Data): Data {
  if (kind !== 'diary' || !base) return data;
  const p = Object.fromEntries(Object.entries(data).filter(([k, v]) => !same(v, base[k])));
  return Object.keys(p).length ? p : data;
}
export function nextBatch(s: State, newKey: () => string, now: number): State {
  if (s.send.length) return s;
  const rank = (k: string) => ORDER.indexOf(split(k)[0]);
  const ready = Object.entries(s.mine).filter(([, m]) => !m.hold || now - m.hold > HOLD).sort(([a], [b]) => rank(a) - rank(b)).slice(0, MAX_OPS);
  return { ...s, send: ready.map(([k, m]) => { const [kind, id] = split(k); return { key: newKey(), op: m.data ? 'put' : 'delete', kind, id, base: m.base, at: Math.round(m.at + s.skew), ...(m.data ? { data: patch(kind, s.objs[k]?.ver === m.base ? s.objs[k]?.data : null, m.data) } : {}) }; }) };
}
/** Отговорът на профила. Каквото човекът е променил междувременно, остава чакащо. */
export function settle(s: State, results: readonly Result[], now: number): { state: State; problem?: 'limit' | 'invalid' } {
  const objs = { ...s.objs }, mine = { ...s.mine }, byKey = new Map(results.map((r) => [r.key, r]));
  let problem: 'limit' | 'invalid' | undefined;
  for (const o of s.send) {
    const r = byKey.get(o.key), k = keyOf(o.kind, o.id), m = mine[k], still = !!m && Math.round(m.at + s.skew) === o.at;
    if (!r || r.status === 'retry') continue;
    if (r.status === 'ok' || r.status === 'same') {
      objs[k] = { ver: r.ver ?? 0, at: o.at, data: o.op === 'delete' ? null : { ...(o.kind === 'diary' ? objs[k]?.data : null), ...o.data } };
      if (still) delete mine[k]; else if (m) mine[k] = { ...m, base: r.ver ?? 0 };
    } else if (r.status === 'limit' || (r.status === 'invalid' && r.code !== 'recipe')) {
      problem = r.status; if (still) mine[k] = { ...m!, hold: r.status === 'limit' ? now : Number.MAX_SAFE_INTEGER };
    } else {
      if (r.current) objs[k] = { ver: r.current.ver, at: r.current.at, data: read(o.kind, r.current.data) };
      if (still) delete mine[k];
    }
  }
  return { state: { ...s, objs, mine, send: [] }, problem };
}

// ---------- получаване ----------
const read = (kind: Kind, d: Data | undefined): Data | null => { if (kind !== 'diary' || !d) return d ?? null; const { updated: _, ...rest } = d; return rest; };
export function absorb(s: State, changes: readonly Change[]): State {
  const objs = { ...s.objs };
  for (const c of changes) { const k = keyOf(c.kind, c.id); if (!c.deleted) objs[k] = { ver: c.ver, at: c.at, data: read(c.kind, c.data) }; else if (objs[k]) objs[k] = { ver: c.ver, at: c.at, data: null }; }
  return { ...s, objs };
}
/** Край на пълното сравнение (първо включване или дълго отсъствие): каквото профилът вече не показва, е изтрито там */
export function finishFull(s: State, seen: ReadonlySet<string>): State {
  return { ...s, objs: Object.fromEntries(Object.entries(s.objs).filter(([k]) => seen.has(k))) };
}
/** Само избраните категории остават в браузъра */
export function keepKinds(s: State, kinds: readonly Kind[]): State {
  const f = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => kinds.includes(split(k)[0])));
  return { ...s, objs: f(s.objs), mine: f(s.mine), send: s.send.filter((o) => kinds.includes(o.kind)), photos: kinds.includes('photo') ? s.photos : {} };
}

// ---------- повторения ----------
export const TRIES = 6;
const WAITS = [5e3, 15e3, 60e3, 300e3, 900e3];
/** Кога е следващият опит след n поредни провала; null – спира до връщане на връзката, ново отваряне или натискане */
export const waitFor = (n: number): number | null => (n >= TRIES ? null : WAITS[Math.min(n, WAITS.length) - 1] ?? 0);

// ---------- меню ----------
export function menuObjects(m: Menu): Record<string, Data> {
  return { settings: { start: m.start, extra: m.extra, people: { ...m.people } }, ...m.slots, ...Object.fromEntries(Object.entries(m.sent).map(([d, mark]) => [`sent.${d}`, { mark }])) };
}
export function menuFrom(objs: Record<string, Data>, was: Menu = emptyMenu()): Menu {
  const s = objs.settings, out: Menu = { v: 1, start: s?.start ?? was.start, extra: s?.extra ?? was.extra, people: { ...was.people, ...s?.people }, slots: {}, sent: {} };
  for (const [id, d] of Object.entries(objs)) { if (parseKey(id)) out.slots[id] = d as Slot; else if (id.startsWith('sent.')) out.sent[id.slice(5)] = d.mark; }
  return out;
}
/** Знаело ли е устройството нещо за този вид от профила – тогава и празното е отговор (изтрито другаде), а не липса на сведения */
export const heard = (s: State, kind: Kind): boolean => [...Object.keys(s.objs), ...Object.keys(s.mine)].some((k) => k.startsWith(`${kind}/`));
export const menuDay = (id: string): string => (id.startsWith('sent.') ? id.slice(5) : id).slice(0, 10);

// ---------- последна стъпка ----------
/** Таймерите не се пращат: алармата звъни само на устройството, на което е пусната */
export const lastOf = (s: CookSession): Data => ({ lang: s.lang, titles: s.titles, rev: s.rev, keys: s.keys, step: s.step, servings: s.servings, base: s.base, checks: s.checks, started: s.started });
export const running = (timers: Record<string, Timer>, now: number): boolean => Object.values(timers).some((t) => t.end !== undefined && t.end > now);
export function sessionFrom(id: string, d: Data, at: number, here: CookSession | null): CookSession {
  return { v: 1, id, lang: d.lang, titles: d.titles, rev: d.rev, keys: d.keys, step: d.step, servings: d.servings, base: d.base, checks: d.checks, timers: here && here.rev === d.rev ? here.timers : {}, ...(here?.photo ? { photo: here.photo } : {}), started: d.started, at };
}

// ---------- преглед преди първото включване ----------
export interface Count { here: number; there: number; same: number; differ: number }
export function compare(here: Record<string, unknown>, there: Record<string, unknown>): Count {
  const both = Object.keys(here).filter((k) => Object.hasOwn(there, k)), equal = both.filter((k) => same(here[k], there[k])).length;
  return { here: Object.keys(here).length, there: Object.keys(there).length, same: equal, differ: both.length - equal };
}
