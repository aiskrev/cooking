// „Подбрани рецепти“ на началната страница: кои шест се виждат в даден час. Чиста логика без зависимости от страницата –
// ползва се при сглобяването (HomePage.astro), в браузъра (src/scripts/featured-rotation.ts) и в тестовете.
// Участват всички рецепти с отметка „подбрана“ (featured). Редът е постоянен, а часът се брои по UTC: всички виждат едно и също.
import { slotAt, nextBoundary, orderIds, pickForTime } from './hero-rotation.ts';

/** През колко минути се сменят картите. Единственото място с това число. */
export const FEATURED_INTERVAL_MINUTES = 60;
export const FEATURED_INTERVAL_MS = FEATURED_INTERVAL_MINUTES * 60_000;
/** Колко карти се виждат едновременно (първата е голямата). */
export const FEATURED_VISIBLE = 6;
/** Ширина на снимката според мястото: голямата карта заема две колони. */
export const FEATURED_SIZES_LARGE = '(min-width: 960px) 780px, (min-width: 600px) 45vw, 100vw';
export const FEATURED_SIZES = '(min-width: 960px) 360px, (min-width: 600px) 45vw, 100vw';

/** „Коледна трапеза“ в „Категории“: една рецепта на час, по реда от christmasOrder. */
export const CHRISTMAS_VISIBLE = 1;
export const christmasOrder = (ids: readonly string[]): string[] => orderIds(ids, 'christmas-v1');

/** Двете водещи карти в „Категории“: по една рецепта на час, по реда от discovery-map.json. */
export const LEAD_VISIBLE = 1;

/** „Разгледайте по вид ястие“ на началната: по една рецепта на час за всеки вид. Участват всички рецепти от вида, всяка по ред. */
export const TYPE_SIZES = '(min-width: 900px) 220px, 45vw';
export const typeOrder = (ids: readonly string[]): string[] => orderIds(ids, 'type-v1');
export function typeEntry<T extends { id: string; type?: string }>(recipes: readonly T[], type: string, nowMs: number): T | undefined {
  const own = new Map(recipes.filter((r) => type && r.type === type).map((r) => [r.id, r]));
  const id = pickForTime(typeOrder([...own.keys()]), nowMs, FEATURED_INTERVAL_MS);
  return id === undefined ? undefined : own.get(id);
}

export const featuredOrder = (ids: readonly string[]): string[] => orderIds(ids, 'featured-v1');
export const nextFeaturedChange = (nowMs: number): number => nextBoundary(nowMs, FEATURED_INTERVAL_MS);

/** Позициите в постоянния ред, които се виждат сега. Всеки час прозорецът се мести с толкова, колкото се виждат; в края продължава от началото. */
export function featuredWindow(nowMs: number, count: number, visible: number = FEATURED_VISIBLE): number[] {
  if (!(count > 0)) return [];
  const size = Math.min(visible, count);
  if (count <= visible) return Array.from({ length: size }, (_, i) => i);
  const start = (((slotAt(nowMs, FEATURED_INTERVAL_MS) * visible) % count) + count) % count;
  return Array.from({ length: size }, (_, i) => (start + i) % count);
}
