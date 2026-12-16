// Ползва ли посетителят този елемент в момента: мишката или фокусът са върху него И през последните секунди е имало движение,
// докосване или клавиш в него. Само „:hover“ и „:focus-within“ не стигат: оставена мишка или отворена в нов раздел карта
// държат състоянието с часове и смяната на рецептите спираше завинаги.
export const IDLE_MS = 30_000;
/** През колко време се проверява пак, докато посетителят е върху елемента. */
export const BUSY_RETRY_MS = 10_000;

const EVENTS = ['pointermove', 'pointerdown', 'wheel', 'keydown', 'focusin'] as const;
const lastUse = new WeakMap<HTMLElement, number>();

export function watchUse(el: HTMLElement): void {
  if (lastUse.has(el)) return;
  lastUse.set(el, 0);
  for (const type of EVENTS) el.addEventListener(type, () => { lastUse.set(el, Date.now()); }, { passive: true });
}

export const inUse = (el: HTMLElement): boolean =>
  !document.hidden && Date.now() - (lastUse.get(el) ?? 0) < IDLE_MS && el.matches(':hover, :focus-within');
