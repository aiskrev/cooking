// Планът: настройки, задачи, часове, ход на готвенето и история. Чиста логика – моментът „сега“ идва отвън (в минути от 1970 г.).
import { backward, findCycle, forward, impossible, longestChain, type Block, type Res, type Resources, type Starts, type Wait } from './schedule.ts';
import { KINDS, MAX_MINUTES, NEEDS, type Kind, type Task } from './tasks.ts';

export interface Dish { id: string; recipe: string; portions: number; date?: string; meal?: string }
export type Event = 'plan' | 'start' | 'done' | 'undone' | 'late' | 'move' | 'edit';
export interface Entry { at: number; e: Event; task?: string; n?: number }
export interface State {
  v: 1;
  serve: number; // минути от 1970 г.; 0 – още не е избран
  res: Resources;
  dishes: Dish[];
  tasks: Task[];
  starts: Starts; // празно – графикът още не е направен
  started: Record<string, number>;
  done: Record<string, number>;
  log: Entry[];
}
export const LATE = 10, LOG_MAX = 200, MAX_DISHES = 8;
export const emptyState = (): State => ({ v: 1, serve: 0, res: { cooks: 1, ovens: 1, burners: 4, vessels: 8 }, dishes: [], tasks: [], starts: {}, started: {}, done: {}, log: [] });
const note = (s: State, at: number, e: Event, task?: string, n?: number): Entry[] => [...s.log, { at, e, ...(task ? { task } : {}), ...(n === undefined ? {} : { n }) }].slice(-LOG_MAX);

const num = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const text = (v: unknown): v is string => typeof v === 'string' && /^[\w:.~-]{1,200}$/.test(v);
export function readState(raw: unknown): { state: State; damaged: boolean } {
  const state = emptyState();
  if (raw === undefined) return { state, damaged: false };
  const s = raw as State;
  if (!s || typeof s !== 'object' || s.v !== 1 || !Array.isArray(s.dishes) || !Array.isArray(s.tasks)) return { state, damaged: true };
  state.serve = num(s.serve, 0, 1e9) ? s.serve : 0;
  for (const [k, min, max] of [['cooks', 1, 6], ['ovens', 0, 4], ['burners', 0, 8], ['vessels', 1, 20]] as const) if (num(s.res?.[k], min, max)) state.res[k] = s.res[k];
  state.dishes = s.dishes.filter((d) => d && text(d.id) && text(d.recipe) && num(d.portions, 1, 99)).slice(0, MAX_DISHES);
  const dishes = new Set(state.dishes.map((d) => d.id));
  state.tasks = s.tasks.filter((t) => t && text(t.id) && dishes.has(t.dish) && (KINDS as readonly string[]).includes(t.kind) && num(t.minutes, 1, MAX_MINUTES) && Number.isInteger(t.step) && Array.isArray(t.after));
  const ids = new Set(state.tasks.map((t) => t.id));
  state.tasks = state.tasks.map((t) => ({ ...t, after: t.after.filter((a) => ids.has(a)) }));
  for (const k of ['starts', 'started', 'done'] as const) for (const [id, v] of Object.entries(s[k] ?? {})) if (ids.has(id) && num(v, 0, 1e9)) state[k][id] = v;
  // без започната работа непълен график не се показва; започнатото и приключеното не се губят
  if (!Object.keys(state.started).length && !Object.keys(state.done).length && state.tasks.some((t) => !(t.id in state.starts))) state.starts = {};
  state.log = Array.isArray(s.log) ? s.log.filter((e) => e && num(e.at, 0, 1e9) && typeof e.e === 'string').slice(-LOG_MAX) : [];
  return { state, damaged: state.tasks.length !== s.tasks.length || state.dishes.length !== s.dishes.length };
}

export type Reason =
  | { kind: 'chain'; ids: string[]; minutes: number }
  | { kind: 'resource'; res: Res; task: string; by: string };
export type Scheduled =
  | { ok: true; state: State; waits: Wait[]; late?: { earliest: number; reason: Reason } }
  | { ok: false; cycle: string[] }
  | { ok: false; missing: Res };

/** Нов график отначало (ходът на готвенето се занулява). Ако часът е невъзможен: най-ранният постижим и причината. */
export function schedule(s: State, now: number): Scheduled {
  const cycle = findCycle(s.tasks);
  if (cycle) return { ok: false, cycle };
  const missing = impossible(s.tasks, s.res);
  if (missing) return { ok: false, missing };
  const back = backward(s.tasks, s.serve, s.res), first = Math.min(s.serve, ...Object.values(back.starts));
  const made = (starts: Starts): State => ({ ...s, starts, started: {}, done: {}, log: note(s, now, 'plan') });
  if (first >= now) return { ok: true, state: made(back.starts), waits: back.waits };
  const ahead = forward(s.tasks, s.res, { from: now }), end = Math.max(now, ...s.tasks.map((t) => ahead.starts[t.id] + t.minutes));
  // напред се получава навреме (различна подредба): същата, изтеглена възможно най-късно
  if (end <= s.serve) return { ok: true, state: made(Object.fromEntries(Object.entries(ahead.starts).map(([k, v]) => [k, v + s.serve - end]))), waits: ahead.waits };
  const chain = longestChain(s.tasks), w = ahead.waits[ahead.waits.length - 1];
  const reason: Reason = chain.minutes > s.serve - now || !w ? { kind: 'chain', ids: chain.ids, minutes: chain.minutes } : { kind: 'resource', res: w.res, task: w.id, by: w.by };
  return { ok: true, state: made(ahead.starts), waits: ahead.waits, late: { earliest: end, reason } };
}
/** Кога ще е готово всичко по сегашните часове */
export const readyAt = (s: State): number => Math.max(0, ...s.tasks.map((t) => s.done[t.id] ?? (s.starts[t.id] ?? 0) + t.minutes));

/** Преизчислява само незапочнатото: никоя задача не тръгва по-рано от release; приключените и започнатите не се местят. */
function reflow(s: State, release: Starts, from: number): State {
  const fixed: Block[] = s.tasks.filter((t) => t.id in s.done || t.id in s.started).map((t) => {
    const start = s.started[t.id] ?? s.starts[t.id], end = s.done[t.id] ?? Math.max(start + t.minutes, from);
    return { start: Math.min(start, end), end, task: t };
  });
  const open = s.tasks.filter((t) => !(t.id in s.done) && !(t.id in s.started));
  const next = forward(open, s.res, { from, fixed, release });
  return { ...s, starts: { ...s.starts, ...next.starts } };
}
const releaseOf = (s: State, plus = 0) => Object.fromEntries(Object.entries(s.starts).map(([k, v]) => [k, v + plus]));

export function start(s: State, id: string, now: number): State {
  if (!(id in s.starts) || id in s.done || id in s.started) return s;
  const x = { ...s, started: { ...s.started, [id]: now }, starts: { ...s.starts, [id]: now }, log: note(s, now, 'start', id) };
  return reflow(x, releaseOf(x), now);
}
export function finish(s: State, id: string, now: number): State {
  if (!(id in s.starts) || id in s.done) return s;
  const x = { ...s, done: { ...s.done, [id]: now }, log: note(s, now, 'done', id) };
  // по-ранното приключване не дърпа останалото напред; по-късното го избутва
  return reflow(x, releaseOf(x), now);
}
export function undone(s: State, id: string, now: number): State {
  if (!(id in s.done)) return s;
  const done = { ...s.done }, started = { ...s.started }; delete done[id]; delete started[id];
  return { ...s, done, started, log: note(s, now, 'undone', id) };
}
/** „Закъснявам с 10 минути“: ръчната работа в ход се удължава, незапочнатото се мести с 10 минути. Печене и изчакване не се скъсяват. */
export function late(s: State, now: number, by = LATE): State {
  const tasks = s.tasks.map((t) => (t.id in s.started && !(t.id in s.done) && NEEDS[t.kind].person ? { ...t, minutes: t.minutes + by } : t));
  const x = { ...s, tasks, log: note(s, now, 'late', undefined, by) };
  return reflow(x, releaseOf(x, by), now);
}
/** Ръчно преместване на една незапочната задача; последиците се показват, не се поправят тихо */
export function moveTask(s: State, id: string, by: number, now: number): State {
  if (!(id in s.starts) || id in s.done || id in s.started) return s;
  return { ...s, starts: { ...s.starts, [id]: s.starts[id] + by }, log: note(s, now, 'move', id, by) };
}
export type Edit = { minutes?: number; kind?: Kind; temp?: number | null; after?: string | null };
/** Ръчна настройка на задача: графикът трябва да се направи наново */
export function edit(s: State, id: string, e: Edit, now: number): State {
  const tasks = s.tasks.map((t) => {
    if (t.id !== id) return t;
    const x = { ...t };
    if (e.minutes !== undefined && num(e.minutes, 1, MAX_MINUTES)) { x.minutes = e.minutes; x.src = 'user'; }
    if (e.kind) x.kind = e.kind;
    if (e.temp !== undefined) { if (e.temp === null) delete x.temp; else if (num(e.temp, 50, 300)) x.temp = e.temp; }
    if (e.after !== undefined) x.after = e.after && e.after !== id ? [e.after] : [];
    return x;
  });
  // след промяна на настройка незапочнатото се подрежда пак
  return { ...s, tasks, log: note(s, now, 'edit', id) };
}
export const running = (s: State): boolean => Object.keys(s.started).length + Object.keys(s.done).length > 0;
/** Промяна след започване: приключеното и започнатото остават, останалото се подрежда наново към часа на сервиране */
export function replan(s: State, now: number): Scheduled {
  const cycle = findCycle(s.tasks);
  if (cycle) return { ok: false, cycle };
  const missing = impossible(s.tasks, s.res);
  if (missing) return { ok: false, missing };
  if (!running(s)) return schedule(s, now);
  const open = s.tasks.filter((t) => !(t.id in s.done) && !(t.id in s.started));
  const back = backward(open.map((t) => ({ ...t, after: t.after.filter((a) => open.some((o) => o.id === a)) })), s.serve, s.res);
  const release = Object.fromEntries(open.map((t) => [t.id, Math.max(now, back.starts[t.id])]));
  const x = reflow({ ...s, log: note(s, now, 'plan') }, release, now);
  return { ok: true, state: x, waits: back.waits, ...(readyAt(x) > s.serve ? { late: { earliest: readyAt(x), reason: { kind: 'chain', ...longestChain(open) } as Reason } } : {}) };
}
