// „Подбрани рецепти“: показва шестте карти за текущия час (логиката е в src/lib/featured-rotation.ts).
// Всички карти са в HTML-а, но само шест се виждат; скритите не зареждат снимките си (loading="lazy").
// Без JavaScript остават шестте от момента на сглобяването.
import { FEATURED_SIZES, FEATURED_SIZES_LARGE, featuredWindow, nextFeaturedChange } from '../lib/featured-rotation';

const FADE_MS = 300;
const BUSY_RETRY_MS = 30_000;

export function startFeaturedRotation(): void {
  const list = document.querySelector<HTMLElement>('[data-featured-rotation]');
  if (!list || list.dataset.ready) return;
  list.dataset.ready = '1';
  const items = [...list.querySelectorAll<HTMLElement>(':scope > li')].sort((a, b) => Number(a.dataset.pos) - Number(b.dataset.pos));
  let timer = 0;

  const shown = () => [...list.children].filter((li) => !(li as HTMLElement).hidden);
  const show = (next: HTMLElement[]) => {
    next.forEach((li, i) => {
      li.querySelectorAll('.card-photo picture source, .card-photo picture img').forEach((el) => el.setAttribute('sizes', i === 0 ? FEATURED_SIZES_LARGE : FEATURED_SIZES));
      li.hidden = false;
    });
    for (const li of items) if (!next.includes(li)) li.hidden = true;
    list.prepend(...next); // първата карта е голямата, затова редът в списъка има значение
  };
  const schedule = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(() => update(true), ms); };
  const update = (animate: boolean) => {
    const now = Date.now();
    const next = featuredWindow(now, items.length).map((i) => items[i]);
    const current = shown();
    if (next.length !== current.length || next.some((li, i) => li !== current[i])) {
      // Посетителят е върху карта (мишка или клавиатура): не се сменя под ръката му
      if (animate && list.matches(':hover, :focus-within')) { schedule(BUSY_RETRY_MS); return; }
      const still = !animate || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (still) show(next);
      else {
        list.classList.add('is-swapping');
        window.setTimeout(() => { show(next); list.classList.remove('is-swapping'); }, FADE_MS);
      }
    }
    schedule(Math.max(1000, nextFeaturedChange(now) - now + 250));
  };

  update(false);
  // След събуждане на устройството или връщане към раздела таймерът може да е закъснял
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(true); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) update(false); });
}
