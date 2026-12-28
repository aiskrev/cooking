// Започнато готвене: какво се пази, как се чете и как се познава, че рецептата е променена. Чиста логика – тества се без браузър.
// Всяка рецепта и всеки профил имат отделен запис (src/scripts/keep.ts: „cook-session:<профил>:<рецепта>“); гостът е „guest“.
// Номерът на стъпката и отметките са по ред в рецептата, затова важат и на двата езика.

export const SESSION_VERSION = 1;
/** Недовършено готвене се предлага толкова дни; после записът се изтрива */
export const SESSION_DAYS = 30;

/** Работи: end е крайният момент. На пауза: left е остатъкът в секунди. up – времето е изтекло и е съобщено. */
export interface Timer { total: number; left: number; end?: number; up?: boolean }
export interface CookSession {
  v: 1; id: string; lang: 'bg' | 'en'; titles: { bg?: string; en?: string };
  rev: string; keys: string[]; // отпечатък на рецептата и на всяка стъпка към момента на записа
  step: number; servings: number; base: number; checks: number[]; photo?: string;
  timers: Record<string, Timer>; started: number; at: number;
}
export interface CookRecipe { id: string; rev: string; keys: string[] }

/** Кратък отпечатък (FNV-1a, 32 бита) – само за сравняване на текст, не за сигурност */
export function mark(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}
interface StepLike { title?: string; text: string; time?: number }
/** Отпечатъци от българския оригинал: стъпки, продукти и порции. Поправка само на снимка или съвет не е промяна на готвенето. */
export function recipeMarks(d: { steps: readonly StepLike[]; servings: number; ingredients: unknown }): { rev: string; keys: string[] } {
  const keys = d.steps.map((s) => mark(`${s.title ?? ''}|${s.text}|${s.time ?? 0}`));
  return { rev: mark(JSON.stringify([keys, d.servings, d.ingredients])), keys };
}

// ---------- Таймери ----------
export const secondsLeft = (t: Timer, now: number): number => (t.end === undefined ? t.left : Math.max(0, Math.min(t.total, Math.ceil((t.end - now) / 1000))));
export const isRunning = (t: Timer | undefined): boolean => t?.end !== undefined;
export const newTimer = (minutes: number): Timer => ({ total: Math.round(minutes * 60), left: Math.round(minutes * 60) });
export const runTimer = (t: Timer, now: number): Timer => (t.end !== undefined || t.left <= 0 ? t : { total: t.total, left: t.left, end: now + t.left * 1000 });
export const pauseTimer = (t: Timer, now: number): Timer => (t.end === undefined ? t : { total: t.total, left: secondsLeft(t, now) });
/** Изтеклите таймери стават „up“ точно веднъж; връща ключовете им */
export function settle(timers: Record<string, Timer>, now: number): { timers: Record<string, Timer>; ended: string[] } {
  const ended = Object.keys(timers).filter((k) => timers[k].end !== undefined && timers[k].end! <= now);
  if (!ended.length) return { timers, ended };
  return { ended, timers: { ...timers, ...Object.fromEntries(ended.map((k) => [k, { total: timers[k].total, left: 0, up: true } satisfies Timer])) } };
}

// ---------- Запис ----------
const int = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function parseTimer(v: unknown): Timer | null {
  if (!obj(v) || !int(v.total, 1, 1e7) || !int(v.left, 0, v.total as number)) return null;
  if (v.end !== undefined && !(typeof v.end === 'number' && Number.isFinite(v.end) && v.end > 0)) return null;
  return { total: v.total, left: v.left, ...(v.end !== undefined ? { end: v.end as number } : {}), ...(v.up === true ? { up: true } : {}) };
}
/** Проверява записа: повреден, чужд или изтекъл → null (и може да се изтрие) */
export function parseSession(v: unknown, id: string, now: number): CookSession | null {
  if (!obj(v) || v.v !== SESSION_VERSION || v.id !== id) return null;
  if (typeof v.rev !== 'string' || !Array.isArray(v.keys) || !v.keys.length || !v.keys.every((k) => typeof k === 'string')) return null;
  if (!int(v.step, 0, v.keys.length - 1) || !int(v.servings, 1, 24) || !int(v.base, 1, 1000)) return null;
  if (typeof v.at !== 'number' || typeof v.started !== 'number' || !Number.isFinite(v.at) || now - v.at > SESSION_DAYS * 864e5) return null;
  const timers: Record<string, Timer> = {};
  if (obj(v.timers)) for (const [k, t] of Object.entries(v.timers)) { const x = parseTimer(t); if (x && /^\d{1,3}$/.test(k) && Number(k) < v.keys.length) timers[k] = x; }
  const titles = obj(v.titles) ? v.titles : {};
  return {
    v: 1, id, lang: v.lang === 'en' ? 'en' : 'bg', titles: { ...(typeof titles.bg === 'string' ? { bg: titles.bg } : {}), ...(typeof titles.en === 'string' ? { en: titles.en } : {}) },
    rev: v.rev, keys: v.keys as string[], step: v.step, servings: v.servings, base: v.base,
    checks: Array.isArray(v.checks) ? [...new Set(v.checks.filter((x): x is number => int(x, 0, 999)))] : [],
    ...(typeof v.photo === 'string' ? { photo: v.photo } : {}), timers, started: v.started, at: v.at,
  };
}

export type Fit = { kind: 'same'; step: number } | { kind: 'changed'; step: number | null };
/**
 * Отговаря ли записът на сегашната рецепта. При промяна: step е новото място на СЪЩАТА стъпка (еднакъв текст, само веднъж в рецептата) или null –
 * тогава продължаването би показало друга стъпка и се предлага само започване отначало.
 */
export function fit(s: CookSession, r: CookRecipe): Fit {
  // приложението няма отпечатък на цялата рецепта (rev е празен): тогава решават отпечатъците на стъпките
  if (s.rev === r.rev || (!s.rev && s.keys.join() === r.keys.join())) return { kind: 'same', step: s.step };
  const key = s.keys[s.step], first = r.keys.indexOf(key);
  return { kind: 'changed', step: first >= 0 && first === r.keys.lastIndexOf(key) ? first : null };
}
/** Пренася записа върху променената рецепта: таймерите остават само при стъпките, които ги има; отметките на продуктите се нулират (редът им може да е друг) */
export function moveTo(s: CookSession, r: CookRecipe, step: number): CookSession {
  const timers: Record<string, Timer> = {};
  for (const [k, t] of Object.entries(s.timers)) { const to = r.keys.indexOf(s.keys[Number(k)]); if (to >= 0) timers[to] = t; }
  return { ...s, rev: r.rev, keys: r.keys, step, checks: [], timers };
}
/** Записът на друг раздел: таймерите, порциите и отметките идват от по-новия; отворената стъпка в този раздел не се мести */
export const mergeTabs = (mine: CookSession, other: CookSession): CookSession => (other.at >= mine.at ? { ...other, step: mine.step, photo: mine.photo } : mine);
