// „Българска“ и „Международна коледна трапеза“ (страниците и плочките в „Категории“): водещата рецепта се сменя на всеки 30 минути (логиката е в src/lib/bulgarian-christmas.ts).
// Всички акценти са в HTML-а, видим е този за момента на сглобяването; скриптът показва този за текущия момент –
// и в отворен раздел (таймер до следващата граница), и при връщане към раздела или от кеша на браузъра.
// Без JavaScript остава рецептата от сглобяването. Скритите акценти не зареждат снимките си (loading="lazy").
import { bgXmasIndex, nextBgXmasChange } from '../lib/bulgarian-christmas';
import { BUSY_RETRY_MS, inUse, watchUse } from './in-use';

const FADE_MS = 300;

export function startChristmasTableRotation(): void {
  document.querySelectorAll<HTMLElement>('[data-xmas-table-rotation]').forEach(rotate);
}

function rotate(list: HTMLElement): void {
  if (list.dataset.ready) return;
  list.dataset.ready = '1';
  watchUse(list);
  const items = [...list.querySelectorAll<HTMLElement>(':scope > li')].sort((a, b) => Number(a.dataset.pos) - Number(b.dataset.pos));
  if (items.length < 2) return; // една рецепта (или нито една): няма какво да се сменя
  let timer = 0;

  const show = (next: HTMLElement) => {
    next.hidden = false;
    for (const li of items) if (li !== next) li.hidden = true;
  };
  const schedule = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(() => update(true), ms); };
  const update = (animate: boolean) => {
    const now = Date.now();
    const next = items[bgXmasIndex(now, items.length)];
    if (next && next.hidden) {
      // Посетителят тъкмо ползва акцента: не се сменя под ръката му, а щом спре за малко
      if (animate && inUse(list)) { schedule(BUSY_RETRY_MS); return; }
      const still = !animate || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (still) show(next);
      else {
        list.classList.add('is-swapping');
        window.setTimeout(() => { show(next); list.classList.remove('is-swapping'); }, FADE_MS);
      }
    }
    schedule(Math.max(1000, nextBgXmasChange(now) - now + 250));
  };

  update(false);
  // След събуждане на устройството или връщане към раздела таймерът може да е закъснял
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(true); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) update(false); });
}
