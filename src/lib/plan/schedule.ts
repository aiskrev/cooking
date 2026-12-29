// График: задачи със зависимости и ограничени ресурси. Времето е в минути (цели числа), без значение от коя начална точка.
//   backward – всичко възможно най-късно, но готово до часа на сервиране;
//   forward  – всичко възможно най-рано след даден момент (най-ранният постижим час, и преизчисляване на оставащото).
// Ръчната работа заема човек; котлонът и съдът – по едно място; в една фурна едновременно може само една температура.
// Никоя задача не се скъсява.
import { NEEDS, type Task } from './tasks.ts';

export interface Resources { cooks: number; ovens: number; burners: number; vessels: number }
export type Res = 'person' | 'oven' | 'burner' | 'vessel';
export interface Block { start: number; end: number; task: Task }
/** Задачата е преместена заради зает ресурс: кой ресурс и коя задача го държи */
export interface Wait { id: string; res: Res; by: string }
export type Starts = Record<string, number>;

/** Цикъл в зависимостите – номерата на задачите по реда им, или null */
export function findCycle(tasks: readonly Task[]): string[] | null {
  const by = new Map(tasks.map((t) => [t.id, t])), state = new Map<string, 1 | 2>(), path: string[] = [];
  const visit = (id: string): string[] | null => {
    if (state.get(id) === 2) return null;
    if (state.get(id) === 1) return path.slice(path.indexOf(id));
    state.set(id, 1); path.push(id);
    for (const a of by.get(id)!.after) if (by.has(a)) { const c = visit(a); if (c) return c; }
    path.pop(); state.set(id, 2); return null;
  };
  for (const t of tasks) { const c = visit(t.id); if (c) return c.reverse(); }
  return null;
}
const ovenKey = (t: Task) => (t.temp === undefined ? `?${t.dish}` : String(t.temp));
/** Кой ресурс не стига, ако task заеме [start, start+minutes) заедно с вече поставените */
export function clash(task: Task, start: number, placed: readonly Block[], r: Resources): { res: Res; by: string } | null {
  const end = start + task.minutes, need = NEEDS[task.kind], over = placed.filter((b) => b.start < end && b.end > start);
  for (const at of [start, ...over.map((b) => b.start).filter((s) => s > start)]) {
    const now = over.filter((b) => b.start <= at && b.end > at), using = (k: 'person' | 'burner' | 'vessel') => now.filter((b) => NEEDS[b.task.kind][k]);
    for (const [res, cap] of [['person', r.cooks], ['burner', r.burners], ['vessel', r.vessels]] as const) {
      const u = need[res] ? using(res) : [];
      if (need[res] && u.length + 1 > cap) return { res, by: u[0]?.task.id ?? task.id };
    }
    if (need.oven) {
      const ovens = now.filter((b) => NEEDS[b.task.kind].oven), temps = new Set(ovens.map((b) => ovenKey(b.task)));
      temps.add(ovenKey(task));
      if (temps.size > r.ovens) return { res: 'oven', by: ovens.find((b) => ovenKey(b.task) !== ovenKey(task))?.task.id ?? task.id };
    }
  }
  return null;
}
/** Ресурс, който изобщо липсва (напр. 0 фурни), не може да се изчака */
export function impossible(tasks: readonly Task[], r: Resources): Res | null {
  for (const t of tasks) { const c = clash(t, 0, [], r); if (c) return c.res; }
  return null;
}

export interface Plan { starts: Starts; waits: Wait[] }
export function backward(tasks: readonly Task[], deadline: number, r: Resources): Plan {
  const starts: Starts = {}, waits: Wait[] = [], placed: Block[] = [], left = new Set(tasks);
  const next = new Map<string, Task[]>(tasks.map((t) => [t.id, []]));
  for (const t of tasks) for (const a of t.after) next.get(a)?.push(t);
  const depth = new Map<string, number>();
  const before = (t: Task): number => { let d = depth.get(t.id); if (d === undefined) { depth.set(t.id, 0); d = t.minutes + Math.max(0, ...t.after.map((a) => { const x = tasks.find((y) => y.id === a); return x ? before(x) : 0; })); depth.set(t.id, d); } return d; };
  while (left.size) {
    const ready = [...left].filter((t) => next.get(t.id)!.every((s) => s.id in starts)).map((t) => ({ t, finish: Math.min(deadline, ...next.get(t.id)!.map((s) => starts[s.id])) }));
    if (!ready.length) throw new Error('cycle');
    ready.sort((a, b) => b.finish - a.finish || before(b.t) - before(a.t) || (a.t.id < b.t.id ? -1 : 1));
    const { t, finish } = ready[0], ideal = finish - t.minutes;
    const options = [ideal, ...placed.map((b) => b.start - t.minutes).filter((s) => s < ideal)].sort((a, b) => b - a);
    let why: ReturnType<typeof clash> = null, at = options[options.length - 1];
    for (const s of options) { const c = clash(t, s, placed, r); if (!c) { at = s; break; } why = c; }
    if (why && at < ideal) waits.push({ id: t.id, ...why });
    starts[t.id] = at; placed.push({ start: at, end: at + t.minutes, task: t }); left.delete(t);
  }
  return { starts, waits };
}
export interface ForwardOptions { from: number; fixed?: readonly Block[]; release?: Starts }
/** fixed – започнати и приключени (не се местят); release – не по-рано от */
export function forward(tasks: readonly Task[], r: Resources, o: ForwardOptions): Plan {
  const starts: Starts = {}, waits: Wait[] = [], placed: Block[] = [...(o.fixed ?? [])];
  const ends = new Map(placed.map((b) => [b.task.id, b.end])), left = new Set(tasks.filter((t) => !ends.has(t.id))), ids = new Set([...tasks.map((t) => t.id), ...ends.keys()]);
  const tail = new Map<string, number>();
  const after = (t: Task): number => { let d = tail.get(t.id); if (d === undefined) { tail.set(t.id, 0); d = t.minutes + Math.max(0, ...tasks.filter((x) => x.after.includes(t.id)).map(after)); tail.set(t.id, d); } return d; };
  while (left.size) {
    const ready = [...left].filter((t) => t.after.every((a) => !ids.has(a) || ends.has(a))).map((t) => ({ t, at: Math.max(o.from, o.release?.[t.id] ?? o.from, ...t.after.map((a) => ends.get(a) ?? o.from)) }));
    if (!ready.length) throw new Error('cycle');
    ready.sort((a, b) => a.at - b.at || after(b.t) - after(a.t) || (a.t.id < b.t.id ? -1 : 1));
    const { t, at } = ready[0];
    const options = [at, ...placed.map((b) => b.end).filter((e) => e > at)].sort((a, b) => a - b);
    let why: ReturnType<typeof clash> = null, start = options[options.length - 1];
    for (const s of options) { const c = clash(t, s, placed, r); if (!c) { start = s; break; } why = c; }
    if (why && start > at) waits.push({ id: t.id, ...why });
    starts[t.id] = start; ends.set(t.id, start + t.minutes); placed.push({ start, end: start + t.minutes, task: t }); left.delete(t);
  }
  return { starts, waits };
}
/** Най-дългата верига от зависими задачи – по-кратко от това не става с никакви ресурси */
export function longestChain(tasks: readonly Task[]): { minutes: number; ids: string[] } {
  const by = new Map(tasks.map((t) => [t.id, t])), memo = new Map<string, { minutes: number; ids: string[] }>();
  const chain = (t: Task): { minutes: number; ids: string[] } => {
    let c = memo.get(t.id);
    if (!c) { memo.set(t.id, (c = { minutes: 0, ids: [] })); const best = t.after.map((a) => by.get(a)).filter((x): x is Task => !!x).map(chain).sort((a, b) => b.minutes - a.minutes)[0]; c = { minutes: t.minutes + (best?.minutes ?? 0), ids: [...(best?.ids ?? []), t.id] }; memo.set(t.id, c); }
    return c;
  };
  return tasks.map(chain).sort((a, b) => b.minutes - a.minutes)[0] ?? { minutes: 0, ids: [] };
}
export interface Problem { kind: Res | 'order'; a: string; b: string }
/** Какво не се връзва в даден (напр. ръчно преместен) график */
export function problems(tasks: readonly Task[], starts: Starts, r: Resources, done: ReadonlyMap<string, number> = new Map()): Problem[] {
  const out: Problem[] = [], placed: Block[] = [], by = new Map(tasks.map((t) => [t.id, t]));
  for (const t of [...tasks].sort((a, b) => starts[a.id] - starts[b.id])) {
    if (done.has(t.id)) continue;
    const s = starts[t.id];
    for (const a of t.after) { const p = by.get(a); if (p && (done.get(a) ?? starts[a] + p.minutes) > s && !done.has(a)) out.push({ kind: 'order', a: t.id, b: a }); }
    const c = clash(t, s, placed, r);
    if (c) out.push({ kind: c.res, a: t.id, b: c.by });
    placed.push({ start: s, end: s + t.minutes, task: t });
  }
  return out;
}
