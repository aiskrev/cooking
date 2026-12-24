// Режим на движението – един източник за всички скриптове. Стойността е в <html data-motion> и се слага още в <head>
// (Base.astro), преди първото рисуване; CSS чете същия атрибут. Изборът на посетителя е в localStorage („motion“);
// без избор важи настройката на системата. Документация: docs/MOTION.md
export type MotionMode = 'full' | 'reduced' | 'off';
export type MotionChoice = 'system' | MotionMode;

const root = document.documentElement;
const system = window.matchMedia('(prefers-reduced-motion: reduce)');
const listeners: Array<(mode: MotionMode) => void> = [];
const isMode = (v: unknown): v is MotionMode => v === 'full' || v === 'reduced' || v === 'off';

const stored = (): string | null => { try { return localStorage.getItem('motion'); } catch { return null; } };
export const motionChoice = (): MotionChoice => { const v = stored(); return isMode(v) ? v : 'system'; };
export const motionMode = (): MotionMode => (isMode(root.dataset.motion) ? root.dataset.motion : system.matches ? 'reduced' : 'full');
/** true: без преместване, мащаб и плавно превъртане – смяната става веднага */
export const still = (): boolean => motionMode() !== 'full';
export const scrollBehavior = (): ScrollBehavior => (still() ? 'auto' : 'smooth');
export const onMotionChange = (fn: (mode: MotionMode) => void): void => { listeners.push(fn); };

function resolve(choice: MotionChoice): void {
  const next: MotionMode = choice === 'system' ? (system.matches ? 'reduced' : 'full') : choice;
  if (root.dataset.motion === next) return;
  root.dataset.motion = next;
  const css = document.querySelector<HTMLStyleElement>('#motion-css'); // общите правила за „Намалени“ и „Изключени“ (Base.astro)
  if (css) css.media = next === 'full' ? 'not all' : 'all';
  // Започнатите анимации не се довършват при спиране
  if (next !== 'full') document.getAnimations?.().forEach((a) => { try { a.finish(); } catch { a.cancel(); } });
  for (const fn of listeners) fn(next);
}

export function setMotion(choice: MotionChoice): void {
  try { if (choice === 'system') localStorage.removeItem('motion'); else localStorage.setItem('motion', choice); } catch { /* без съхранение – важи за страницата */ }
  resolve(choice);
}

system.addEventListener?.('change', () => resolve(motionChoice()));
window.addEventListener('storage', (e) => { if (e.key === 'motion' || e.key === null) { resolve(motionChoice()); sync(); } });
window.addEventListener('pageshow', (e) => { if (e.persisted) { resolve(motionChoice()); sync(); } });

const selects = document.querySelectorAll<HTMLSelectElement>('[data-motion-select]');
const sync = () => selects.forEach((s) => { s.value = motionChoice(); });
selects.forEach((s) => s.addEventListener('change', () => { setMotion(s.value as MotionChoice); sync(); }));
sync();
