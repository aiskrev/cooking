// „Разгледайте по вид ястие“ на началната страница: всяка плочка показва друга рецепта от своя вид, смяната е в началото на всеки час.
// Няма собствен таймер и заявка: hero-rotation.ts съобщава списъка при отваряне, на :00 и :30 и при връщане към раздела.
import { typeEntry, TYPE_SIZES } from '../lib/featured-rotation';
import type { HeroEntry, HeroLocale } from '../lib/hero-rotation';
import { buildPicture, loadImage, onHeroList } from './hero-rotation';
import { BUSY_RETRY_MS, inUse, watchUse } from './in-use';

const FADE_MS = 300;
const NEAR_PX = 600;

export function startTypeRotation(): void {
  const list = document.querySelector<HTMLElement>('[data-type-rotation]');
  if (!list || list.dataset.ready) return;
  list.dataset.ready = '1';
  const locale: HeroLocale = list.dataset.locale === 'en' ? 'en' : 'bg';
  list.querySelectorAll<HTMLElement>('.cat-tile').forEach(watchUse);
  onHeroList((recipes, nowMs) => {
    list.querySelectorAll<HTMLElement>('.cat-tile').forEach((tile) => {
      const entry = typeEntry(recipes, tile.dataset.type ?? '', nowMs);
      if (entry) void show(tile, entry, locale);
    });
  });
}

const waiting = new WeakMap<HTMLElement, { id: string; timer?: number }>();

async function show(tile: HTMLElement, entry: HeroEntry, locale: HeroLocale): Promise<void> {
  clearTimeout(waiting.get(tile)?.timer);
  const turn: { id: string; timer?: number } = { id: entry.id };
  waiting.set(tile, turn);
  if (tile.dataset.recipeId === entry.id) return;
  const link = tile.querySelector<HTMLAnchorElement>('.cat-recipe');
  const title = tile.querySelector<HTMLElement>('[data-type-title]');
  const old = tile.querySelector('picture');
  if (!link || !title || !old) return;
  const box = tile.getBoundingClientRect();
  const near = !document.hidden && box.top < innerHeight + NEAR_PX && box.bottom > -NEAR_PX;
  const next = buildPicture(entry.image, TYPE_SIZES, '', near ? 'eager' : 'lazy');
  const commit = () => {
    old.replaceWith(next);
    title.textContent = entry[locale].title;
    link.href = entry[locale].href;
    tile.dataset.recipeId = entry.id;
  };
  // Далеч от екрана: сменя се веднага, а снимката се тегли, когато посетителят стигне до нея
  if (!near) { commit(); return; }
  // Снимката се зарежда, преди нещо да се смени; при грешка остава досегашната рецепта
  try { await loadImage(next.querySelector('img')!); } catch { return; }
  const swap = () => {
    if (waiting.get(tile) !== turn) return; // междувременно е дошла по-нова смяна
    // Посетителят тъкмо ползва плочката: не се сменя под ръката му, а щом спре за малко
    if (inUse(tile)) { turn.timer = window.setTimeout(swap, BUSY_RETRY_MS); return; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { commit(); return; }
    tile.classList.add('is-swapping');
    window.setTimeout(() => { if (waiting.get(tile) === turn) commit(); tile.classList.remove('is-swapping'); }, FADE_MS);
  };
  swap();
}
