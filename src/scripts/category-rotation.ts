// Плочките по вид, кухня, продукт и стил в „Категории“: в началото на всеки час – снимка на друга рецепта от групата (src/lib/category-tiles.ts).
// Списъкът се тегли, когато първата секция наближи екрана. Без JavaScript или при грешка остава досегашната снимка.
import { FEATURED_INTERVAL_MS, nextFeaturedChange } from '../lib/featured-rotation';
import { isAssetUrl, pickForTime } from '../lib/hero-rotation';
import type { TileEntry } from '../lib/category-tiles';
import { watchUse } from './in-use';
import { show } from './type-rotation';

const NEAR = '1200px 0px';
const RETRY_MS = 60_000;

async function load(url: string): Promise<Record<string, TileEntry[]> | undefined> {
  try {
    const res = await fetch(url, { credentials: 'same-origin', signal: AbortSignal.timeout(10_000) });
    const data = res.ok ? await res.json() : undefined;
    return data && typeof data === 'object' ? data : undefined;
  } catch { return undefined; }
}

export function startCategoryRotation(): void {
  const root = document.querySelector<HTMLElement>('[data-tiles-src]');
  const tiles = [...(root?.querySelectorAll<HTMLElement>('[data-tile-rotation] > li[data-tile]') ?? [])];
  if (!root || !tiles.length || root.dataset.tilesReady) return;
  root.dataset.tilesReady = '1';
  tiles.forEach(watchUse);
  let data: Record<string, TileEntry[]> | undefined, busy = false, timer = 0;

  const update = async () => {
    if (busy) return;
    busy = true;
    data ??= await load(root.dataset.tilesSrc ?? '');
    busy = false;
    const now = Date.now();
    clearTimeout(timer);
    timer = window.setTimeout(update, data ? Math.max(1000, nextFeaturedChange(now) - now + 250) : RETRY_MS);
    if (!data) return;
    for (const tile of tiles) {
      const entry = pickForTime(data[tile.dataset.tile ?? ''] ?? [], now, FEATURED_INTERVAL_MS), img = tile.querySelector<HTMLImageElement>('picture img');
      if (!entry || !img || !entry.image.avif.every((u) => isAssetUrl(u, 'avif')) || !entry.image.webp.every((u) => isAssetUrl(u, 'webp'))) continue;
      void show(tile, entry, img.getAttribute('sizes') ?? '100vw', '', () => {});
    }
  };
  const start = () => {
    void update();
    // След събуждане на устройството или връщане към раздела таймерът може да е закъснял
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void update(); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) void update(); });
  };
  const seen = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { seen.disconnect(); start(); } }, { rootMargin: NEAR });
  root.querySelectorAll('[data-tile-rotation]').forEach((list) => seen.observe(list));
}
