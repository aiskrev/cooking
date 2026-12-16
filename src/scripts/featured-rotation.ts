// Смяна на рецепти всеки час (логиката е в src/lib/featured-rotation.ts): „Подбрани рецепти“ на началната – шест карти,
// „Коледна трапеза“ в „Категории“ – една, „Българска традиционна кухня“ и „Авторска кухня“ там – по една. Всички карти са в HTML-а, но се виждат само тези за текущия час; скритите не зареждат снимките си (loading="lazy").
// Без JavaScript остават тези от момента на сглобяването.
import { CHRISTMAS_VISIBLE, FEATURED_SIZES, FEATURED_SIZES_LARGE, FEATURED_VISIBLE, LEAD_VISIBLE, featuredWindow, nextFeaturedChange } from '../lib/featured-rotation';
import { BUSY_RETRY_MS, inUse, watchUse } from './in-use';

const FADE_MS = 300;

export function startFeaturedRotation(): void {
  rotateHourly('[data-featured-rotation]', FEATURED_VISIBLE, (li, i) => {
    li.querySelectorAll('.card-photo picture source, .card-photo picture img').forEach((el) => el.setAttribute('sizes', i === 0 ? FEATURED_SIZES_LARGE : FEATURED_SIZES));
  });
}

export function startChristmasRotation(): void {
  rotateHourly('[data-christmas-rotation]', CHRISTMAS_VISIBLE);
}

export function startLeadRotation(): void {
  rotateHourly('[data-lead-rotation]', LEAD_VISIBLE);
}

type Place = (li: HTMLElement, i: number) => void;

function rotateHourly(selector: string, visible: number, place?: Place): void {
  document.querySelectorAll<HTMLElement>(selector).forEach((list) => rotateList(list, visible, place));
}

function rotateList(list: HTMLElement, visible: number, place?: Place): void {
  if (list.dataset.ready) return;
  list.dataset.ready = '1';
  watchUse(list);
  const items = [...list.querySelectorAll<HTMLElement>(':scope > li')].sort((a, b) => Number(a.dataset.pos) - Number(b.dataset.pos));
  let timer = 0;

  const shown = () => [...list.children].filter((li) => !(li as HTMLElement).hidden);
  const show = (next: HTMLElement[]) => {
    next.forEach((li, i) => {
      place?.(li, i);
      li.hidden = false;
    });
    for (const li of items) if (!next.includes(li)) li.hidden = true;
    list.prepend(...next); // първата карта е голямата, затова редът в списъка има значение
  };
  const schedule = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(() => update(true), ms); };
  const update = (animate: boolean) => {
    const now = Date.now();
    const next = featuredWindow(now, items.length, visible).map((i) => items[i]);
    const current = shown();
    if (next.length !== current.length || next.some((li, i) => li !== current[i])) {
      // Посетителят тъкмо ползва картите: не се сменят под ръката му, а щом спре за малко
      if (animate && inUse(list)) { schedule(BUSY_RETRY_MS); return; }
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
