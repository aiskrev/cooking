// „Подбрани рецепти“, „Разгледайте по вид ястие“ и двата акцента в „Традиционна българска кухня“ на началната страница: смяната е
// в началото на всеки час; двете плочки в „Коледна трапеза“ – на всеки 30 минути.
// Няма собствен таймер, а заявка има само за текста на подбраните (featured.json): hero-rotation.ts съобщава списъка при отваряне, на :00 и :30 и при връщане към раздела.
import { FEATURED_SIZES, FEATURED_SIZES_LARGE, featuredWindow, traditionalPair, TRADITIONAL_SIZES, typeEntry, TYPE_SIZES } from '../lib/featured-rotation';
import { bgXmasIndex, TILE_SIZES } from '../lib/bulgarian-christmas';
import type { HeroEntry, HeroLocale } from '../lib/hero-rotation';
import { buildPicture, loadImage, onHeroList } from './hero-rotation';
import { BUSY_RETRY_MS, inUse, watchUse } from './in-use';
import { still } from './motion-pref';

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

type FeaturedRow = [id: string, meta: string, description: string, label: number];
interface FeaturedData { labels: string[]; rows: FeaturedRow[] }

async function loadFeatured(url: string): Promise<FeaturedData | undefined> {
  try {
    const res = await fetch(url, { credentials: 'same-origin', signal: AbortSignal.timeout(10_000) });
    const data = res.ok ? await res.json() : undefined;
    return Array.isArray(data?.rows) && Array.isArray(data.labels) ? data : undefined;
  } catch { return undefined; }
}

/** Шестте карти в „Подбрани рецепти“: картите остават, сменя се съдържанието им. */
export function startFeaturedRotation(): void {
  const list = document.querySelector<HTMLElement>('[data-featured-rotation]');
  if (!list || list.dataset.ready) return;
  list.dataset.ready = '1';
  const locale: HeroLocale = list.dataset.locale === 'en' ? 'en' : 'bg';
  const cards = [...list.querySelectorAll<HTMLElement>(':scope > li')];
  cards.forEach(watchUse);
  let loading: Promise<FeaturedData | undefined> | undefined;
  onHeroList(async (recipes, nowMs) => {
    loading ??= loadFeatured(list.dataset.src ?? '');
    const data = await loading;
    if (!data) { loading = undefined; return; } // остават досегашните карти; нов опит при следващата проверка на часа
    const byId = new Map(recipes.map((r) => [r.id, r]));
    const rows = data.rows.filter(([id]) => byId.has(id));
    featuredWindow(nowMs, rows.length).forEach((pos, i) => {
      const [id, meta, description, label] = rows[pos], entry = byId.get(id)!;
      const card = cards[i]?.querySelector<HTMLElement>('.card'), media = card?.querySelector<HTMLAnchorElement>('.card-media');
      const link = card?.querySelector<HTMLAnchorElement>('.card-title a'), metaEl = card?.querySelector('.card-meta');
      const desc = card?.querySelector('.card-desc'), tag = card?.querySelector('.card-foot .tag-soft');
      if (!card || !media || !link || !metaEl || !desc || !tag) return;
      void show(cards[i], entry, i === 0 ? FEATURED_SIZES_LARGE : FEATURED_SIZES, entry[locale].alt, () => {
        card.dataset.slug = id;
        media.href = link.href = entry[locale].href;
        link.textContent = entry[locale].title;
        metaEl.replaceChildren(...metaParts(meta));
        desc.textContent = description;
        tag.textContent = data.labels[label] ?? '';
        document.dispatchEvent(new CustomEvent('recipe-card:changed', { detail: card })); // оценките – src/scripts/summary.ts
      });
    });
  });
}

/** „Основни ястия · 1 ч · средна“ → същите елементи като в RecipeCard.astro (точките са скрити за екранните четци) */
function metaParts(meta: string): HTMLElement[] {
  return meta.split(' · ').flatMap((text, i) => {
    const part = document.createElement('span');
    part.textContent = text;
    if (i === 0) return [part];
    const dot = document.createElement('span');
    dot.setAttribute('aria-hidden', 'true');
    dot.textContent = '·';
    return [dot, part];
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

/** Двете плочки в „Коледна трапеза“: на всеки 30 минути, същата рецепта като в „Категории“ и на страницата на трапезата. */
export function startChristmasTiles(): void {
  const box = document.querySelector<HTMLElement>('[data-christmas-tiles]');
  if (!box || box.dataset.ready) return;
  box.dataset.ready = '1';
  const locale: HeroLocale = box.dataset.locale === 'en' ? 'en' : 'bg';
  const tiles = [...box.querySelectorAll<HTMLElement>('[data-xmas-tile]')];
  tiles.forEach(watchUse);
  let loading: Promise<Record<string, [id: string, text: string][]> | undefined> | undefined;
  onHeroList(async (recipes, nowMs) => {
    loading ??= fetch(box.dataset.src ?? '', { credentials: 'same-origin', signal: AbortSignal.timeout(10_000) }).then((r) => (r.ok ? r.json() : undefined)).catch(() => undefined);
    const data = await loading;
    if (!data) { loading = undefined; return; } // остават досегашните плочки; нов опит при следващата смяна
    const byId = new Map(recipes.map((r) => [r.id, r]));
    for (const tile of tiles) {
      const rows = data[tile.dataset.xmasTile ?? ''] ?? [], row = rows[bgXmasIndex(nowMs, rows.length)], entry = row && byId.get(row[0]);
      const card = tile.querySelector<HTMLAnchorElement>('.dcard'), title = tile.querySelector('.dcard-title'), text = tile.querySelector('.dcard-text');
      if (!entry || !card || !title || !text) continue;
      void show(tile, entry, TILE_SIZES, '', () => { card.href = entry[locale].href; title.textContent = entry[locale].title; text.textContent = row[1]; });
    }
  });
}

const waiting = new WeakMap<HTMLElement, { id: string; timer?: number }>();

/** Сменя рецептата в плочката, щом снимката е заредена и посетителят не я ползва. Ползва се и от category-rotation.ts. */
export async function show(tile: HTMLElement, entry: Pick<HeroEntry, 'id' | 'image'>, sizes: string, alt: string, apply: () => void): Promise<void> {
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
    if (still()) { commit(); return; }
    tile.classList.add('is-swapping');
    window.setTimeout(() => { if (waiting.get(tile) === turn) commit(); tile.classList.remove('is-swapping'); }, FADE_MS);
  };
  swap();
}
