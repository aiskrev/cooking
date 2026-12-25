// Таймери. Оставащото време винаги се смята от крайния момент, не от брояча на екрана: след заключване или рестарт е вярно.
export interface Timer {
  id: string; label: string; recipeId?: string; step?: number; durationMs: number;
  state: 'running' | 'paused' | 'done'; endsAt?: number; remainingMs?: number; notificationId?: string;
}
export const start = (t: Pick<Timer, 'id' | 'label' | 'recipeId' | 'step' | 'durationMs'>, now: number): Timer => ({ ...t, state: 'running', endsAt: now + t.durationMs });
export const remaining = (t: Timer, now: number): number => (t.state === 'running' ? Math.min(t.durationMs, Math.max(0, (t.endsAt ?? now) - now)) : t.state === 'paused' ? (t.remainingMs ?? 0) : 0);
export const pause = (t: Timer, now: number): Timer => (t.state === 'running' && remaining(t, now) > 0 ? { ...t, state: 'paused', remainingMs: remaining(t, now), endsAt: undefined, notificationId: undefined } : t);
export const resume = (t: Timer, now: number): Timer => (t.state === 'paused' ? { ...t, state: 'running', endsAt: now + (t.remainingMs ?? 0), remainingMs: undefined } : t);
export const reset = (t: Timer, now: number): Timer => start(t, now);
/** Изтеклите стават „done“ точно веднъж; вторият резултат казва за кои да се обади екранът. Известието им остава записано, докато някой не съобщи края. */
export function settle(list: readonly Timer[], now: number): { timers: Timer[]; finished: Timer[] } {
  const finished: Timer[] = [];
  const timers = list.map((t) => {
    if (t.state !== 'running' || (t.endsAt ?? 0) > now) return t;
    const d: Timer = { ...t, state: 'done', endsAt: undefined };
    finished.push(d);
    return d;
  });
  return { timers, finished };
}
/** Краят, докато приложението е отпред. pending: записаното известие още чака (системата може да го забави).
 *  Щом то вече е показано, екранът не повтаря сигнала; ако чака или няма такова, звукът идва от самото приложение. */
export function alertFor(t: Timer, now: number, pending: boolean): { show: boolean; sound: boolean } {
  const sound = pending || !t.notificationId;
  return { sound, show: sound || now - (t.endsAt ?? now) < 5000 };
}
export function clock(ms: number): string {
  const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  const p = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s % 60)}` : `${p(m)}:${p(s % 60)}`;
}
