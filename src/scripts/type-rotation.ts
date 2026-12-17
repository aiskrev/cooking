// „Разгледайте по вид ястие“ и двата акцента в „Традиционна българска кухня“ на началната страница: смяната е в началото на всеки час.
// Няма собствен таймер и заявка: hero-rotation.ts съобщава списъка при отваряне, на :00 и :30 и при връщане към раздела.
import { traditionalPair, TRADITIONAL_SIZES, typeEntry, TYPE_SIZES } from '../lib/featured-rotation';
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
      if (!entry) return;
      const link = tile.querySelector<HTMLAnchorElement>('.cat-recipe'), title = tile.querySelector<HTMLElement>('[data-type-title]');
      if (link && title) void show(tile, entry, TYPE_SIZES, '', () => { title.textContent = entry[locale].title; link.href = entry[locale].href; });
    });
  });
}

interface TraditionalData { main: string[]; other: string[]; text: Record<string, [meta: string, description: string]> }

export function startTraditionalRotation(): void {
  const box = document.querySelector<HTMLElement>('[data-traditional-rotation]');
  if (!box || box.dataset.ready) return;
  box.dataset.ready = '1';
  const locale: HeroLocale = box.dataset.locale === 'en' ? 'en' : 'bg';
  let data: TraditionalData;
  try { data = JSON.parse(box.querySelector('[data-traditional-data]')!.textContent!); } catch { return; }
  const features = [...box.querySelectorAll<HTMLElement>('.feature')];
  features.forEach(watchUse);
  onHeroList((recipes, nowMs) => {
    const byId = new Map(recipes.map((r) => [r.id, r]));
    traditionalPair(data, nowMs).forEach((id, i) => {
      const el = features[i], entry = byId.get(id), text = data.text[id];
      const media = el?.querySelector<HTMLAnchorElement>('.feature-media'), link = el?.querySelector<HTMLAnchorElement>('.feature-title a');
      const meta = el?.querySelector('.feature-meta'), desc = el?.querySelector('.feature-desc');
      if (!entry || !text || !media || !link || !meta || !desc) return;
      void show(el, entry, TRADITIONAL_SIZES, entry[locale].alt, () => {
        media.href = link.href = entry[locale].href;
        link.textContent = entry[locale].title;
        [meta.textContent, desc.textContent] = text;
      });
    });
  });
}

const waiting = new WeakMap<HTMLElement, { id: string; timer?: number }>();

async function show(tile: HTMLElement, entry: HeroEntry, sizes: string, alt: string, apply: () => void): Promise<void> {
  clearTimeout(waiting.get(tile)?.timer);
  const turn: { id: string; timer?: number } = { id: entry.id };
  waiting.set(tile, turn);
  if (tile.dataset.recipeId === entry.id) return;
  const old = tile.querySelector('picture');
  if (!old) return;
  const box = tile.getBoundingClientRect();
  const near = !document.hidden && box.top < innerHeight + NEAR_PX && box.bottom > -NEAR_PX;
  const next = buildPicture(entry.image, sizes, alt, near ? 'eager' : 'lazy');
  const commit = () => {
    tile.querySelector('.lqip')?.remove(); // размазаният кадър е на предишната рецепта
    tile.querySelector('picture')?.replaceWith(next);
    apply();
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
