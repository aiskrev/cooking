// Седмичното меню: записът и всяка промяна по него. Чиста логика – без браузър (tests/menu.test.mjs).
// Позиция е „ГГГГ-ММ-ДД.хранене“. Заключената позиция не се мести, заменя или маха, докато не бъде отключена.
// „Остатъци“ (from): ястието не се готви втори път – хората му се добавят към порциите на приготвянето.
import { addDays, isDay } from './dates.ts';

export const MEALS = ['breakfast', 'lunch', 'dinner', 'extra'] as const;
export type Meal = (typeof MEALS)[number];
export const MAX_PEOPLE = 24, MAX_SLOTS = 400, KEEP_DAYS = 120;
export interface Slot { r: string; n: number; lock?: 1; from?: string }
export interface Menu {
  v: 1;
  start: number; // начален ден на седмицата, 1 – понеделник, 0 – неделя
  extra: 0 | 1; // четвърто хранене по избор
  people: Record<Meal, number>; // по подразбиране за нова позиция
  slots: Record<string, Slot>;
  sent: Record<string, string>; // ден → отпечатък на изпратеното към списъка за пазаруване
}
export const emptyMenu = (): Menu => ({ v: 1, start: 1, extra: 0, people: { breakfast: 2, lunch: 2, dinner: 2, extra: 2 }, slots: {}, sent: {} });

export const keyOf = (date: string, meal: Meal): string => `${date}.${meal}`;
export function parseKey(k: string): { date: string; meal: Meal } | null {
  const [date, meal] = k.split('.');
  return isDay(date) && (MEALS as readonly string[]).includes(meal) && k === `${date}.${meal}` ? { date, meal: meal as Meal } : null;
}
/** Редът на позициите по време */
export const rank = (k: string): string => { const p = parseKey(k)!; return `${p.date}.${MEALS.indexOf(p.meal)}`; };

export const people = (v: unknown, or = 2): number => (Number.isInteger(v) && (v as number) >= 1 && (v as number) <= MAX_PEOPLE ? (v as number) : or);
const recipeId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,160}$/.test(v);

/** Повредената част се пропуска, останалото остава. damaged – имало е нещо нечетимо. */
export function readMenu(raw: unknown): { menu: Menu; damaged: boolean } {
  const menu = emptyMenu();
  if (raw === undefined) return { menu, damaged: false };
  const s = raw as Menu;
  if (!s || typeof s !== 'object' || s.v !== 1) return { menu, damaged: true };
  let damaged = false;
  if (Number.isInteger(s.start) && s.start >= 0 && s.start <= 6) menu.start = s.start;
  menu.extra = s.extra ? 1 : 0;
  for (const m of MEALS) menu.people[m] = people(s.people?.[m]);
  for (const [k, v] of Object.entries(s.slots && typeof s.slots === 'object' ? s.slots : {}).slice(0, MAX_SLOTS)) {
    if (!parseKey(k) || !v || typeof v !== 'object' || !recipeId(v.r)) { damaged = true; continue; }
    menu.slots[k] = { r: v.r, n: people(v.n), ...(v.lock ? { lock: 1 as const } : {}), ...(typeof v.from === 'string' && parseKey(v.from) ? { from: v.from } : {}) };
  }
  for (const [k, v] of Object.entries(s.sent && typeof s.sent === 'object' ? s.sent : {})) if (isDay(k) && typeof v === 'string') menu.sent[k] = v;
  return { menu, damaged };
}
/** Старите дни се махат, за да не расте записът без край. Заключените също са минали. */
export function prune(m: Menu, today: string): Menu {
  const limit = addDays(today, -KEEP_DAYS), keep = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => k.slice(0, 10) >= limit));
  return { ...m, slots: keep(m.slots), sent: keep(m.sent) };
}

export type Refusal = 'occupied' | 'locked' | 'empty' | 'same' | 'later' | 'leftover';
export type Change = { ok: true; menu: Menu } | { ok: false; reason: Refusal };
const no = (reason: Refusal): Change => ({ ok: false, reason });
const done = (m: Menu, slots: Record<string, Slot>): Change => ({ ok: true, menu: { ...m, slots } });
/** Връзките „остатъци“ следват преместеното ястие */
const relink = (slots: Record<string, Slot>, map: Record<string, string>) => Object.fromEntries(Object.entries(slots).map(([k, v]) => [k, v.from && map[v.from] ? { ...v, from: map[v.from] } : v]));

/** Слага рецепта. Заета позиция се заменя само с replace; заключена – никога. */
export function put(m: Menu, key: string, r: string, n?: number, replace = false): Change {
  const p = parseKey(key), old = m.slots[key];
  if (!p || !recipeId(r)) return no('empty');
  if (old?.lock) return no('locked');
  if (old && !replace) return no('occupied');
  return done(m, { ...m.slots, [key]: { r, n: people(n, m.people[p.meal]) } });
}
export function move(m: Menu, from: string, to: string): Change {
  const a = m.slots[from];
  if (from === to) return no('same');
  if (!a || !parseKey(to)) return no('empty');
  if (a.lock || m.slots[to]?.lock) return no('locked');
  if (m.slots[to]) return no('occupied');
  const slots = { ...m.slots, [to]: a }; delete slots[from];
  return done(m, relink(slots, { [from]: to }));
}
/** Копието е отделно готвене (или пак остатъци от същото, ако и оригиналът е такъв) */
export function copy(m: Menu, from: string, to: string): Change {
  const a = m.slots[from];
  if (from === to) return no('same');
  if (!a || !parseKey(to)) return no('empty');
  if (m.slots[to]) return no(m.slots[to].lock ? 'locked' : 'occupied');
  const { lock: _, ...b } = a;
  return done(m, { ...m.slots, [to]: b });
}
export function swap(m: Menu, a: string, b: string): Change {
  if (a === b) return no('same');
  const x = m.slots[a], y = m.slots[b];
  if (!x || !y) return x && parseKey(b) ? move(m, a, b) : no('empty');
  if (x.lock || y.lock) return no('locked');
  return done(m, relink({ ...m.slots, [a]: y, [b]: x }, { [a]: b, [b]: a }));
}
export function remove(m: Menu, key: string): Change {
  const a = m.slots[key];
  if (!a) return no('empty');
  if (a.lock) return no('locked');
  const slots = { ...m.slots }; delete slots[key];
  return done(m, slots);
}
export function toggleLock(m: Menu, key: string): Change {
  const a = m.slots[key];
  if (!a) return no('empty');
  const { lock, ...rest } = a;
  return done(m, { ...m.slots, [key]: lock ? rest : { ...rest, lock: 1 } });
}
export function setPeople(m: Menu, key: string, n: number): Change {
  const a = m.slots[key];
  if (!a) return no('empty');
  if (a.lock) return no('locked');
  return done(m, { ...m.slots, [key]: { ...a, n: people(n, a.n) } });
}
/** Остатъци от from за по-късно хранене to */
export function leftover(m: Menu, from: string, to: string): Change {
  const a = m.slots[from];
  if (!a || !parseKey(to)) return no('empty');
  if (from === to) return no('same');
  if (a.from) return no('leftover');
  if (rank(to) <= rank(from)) return no('later');
  if (m.slots[to]) return no(m.slots[to].lock ? 'locked' : 'occupied');
  return done(m, { ...m.slots, [to]: { r: a.r, n: m.people[parseKey(to)!.meal], from } });
}
/** Остатъци с налично, по-ранно приготвяне на същата рецепта; иначе ястието трябва да се сготви */
export function isLeftover(m: Menu, key: string): boolean {
  const v = m.slots[key], src = v?.from ? m.slots[v.from] : undefined;
  return !!src && !src.from && src.r === v.r && rank(v.from!) < rank(key);
}
export interface Cooking { key: string; date: string; meal: Meal; r: string; portions: number; extra: string[] }
/** Какво се готви в тези дни: порции = хората за позицията + хората, които ще доядат остатъците (където и да са) */
export function cookings(m: Menu, dates: readonly string[]): Cooking[] {
  const eat = new Map<string, string[]>();
  for (const k of Object.keys(m.slots)) if (isLeftover(m, k)) { const f = m.slots[k].from!; eat.set(f, [...(eat.get(f) ?? []), k]); }
  const want = new Set(dates);
  return Object.keys(m.slots).filter((k) => want.has(k.slice(0, 10)) && !isLeftover(m, k)).sort((a, b) => (rank(a) < rank(b) ? -1 : 1)).map((key) => {
    const v = m.slots[key], extra = eat.get(key) ?? [];
    return { key, ...parseKey(key)!, r: v.r, portions: Math.min(99, v.n + extra.reduce((s, k) => s + m.slots[k].n, 0)), extra };
  });
}
/** Отпечатък на деня за списъка за пазаруване */
export const dayMark = (m: Menu, date: string): string => cookings(m, [date]).map((c) => `${c.meal}:${c.r}:${c.portions}`).join('|');
export const changedSinceSent = (m: Menu, dates: readonly string[]): boolean => dates.some((d) => m.sent[d] !== undefined && m.sent[d] !== dayMark(m, d));
export const wasSent = (m: Menu, dates: readonly string[]): boolean => dates.some((d) => !!m.sent[d]);
