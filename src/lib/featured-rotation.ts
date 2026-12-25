// „Подбрани рецепти“ на началната страница: кои шест се виждат в даден час. Чиста логика без зависимости от страницата –
// ползва се при сглобяването (HomePage.astro), в браузъра (src/scripts/type-rotation.ts) и в тестовете.
// Участват всички рецепти от „Авторска кухня“ и тези с отметка „подбрана“ (src/lib/featured-pool.ts). Редът е постоянен, а часът се брои по UTC: всички виждат едно и също.
import { slotAt, nextBoundary, orderIds, pickForTime } from './hero-rotation.ts';

/** През колко минути се сменят картите. Единственото място с това число. */
export const FEATURED_INTERVAL_MINUTES = 60;
export const FEATURED_INTERVAL_MS = FEATURED_INTERVAL_MINUTES * 60_000;
/** Колко карти се виждат едновременно (първата е голямата). */
export const FEATURED_VISIBLE = 6;
/** Ширина на снимката според мястото: голямата карта заема две колони. */
export const FEATURED_SIZES_LARGE = '(min-width: 960px) 780px, (min-width: 600px) 45vw, 100vw';
export const FEATURED_SIZES = '(min-width: 1280px) 300px, (min-width: 960px) 30vw, (min-width: 600px) 45vw, calc(100vw - 44px)';

/** „Коледна трапеза“ в „Категории“: една рецепта на час, по реда от christmasOrder. */
export const CHRISTMAS_VISIBLE = 1;
export const christmasOrder = (ids: readonly string[]): string[] => orderIds(ids, 'christmas-v1');

/** Двете водещи карти в „Категории“: по една рецепта на час, по реда от discovery-map.json. */
export const LEAD_VISIBLE = 1;

/** „Разгледайте по вид ястие“ на началната: по една рецепта на час за всеки вид. Участват всички рецепти от вида, всяка по ред. */
export const TYPE_SIZES = '(min-width: 900px) 270px, 176px';
export const typeOrder = (ids: readonly string[]): string[] => orderIds(ids, 'type-v1');
export function typeEntry<T extends { id: string; type?: string }>(recipes: readonly T[], type: string, nowMs: number): T | undefined {
  const own = new Map(recipes.filter((r) => type && r.type === type).map((r) => [r.id, r]));
  const id = pickForTime(typeOrder([...own.keys()]), nowMs, FEATURED_INTERVAL_MS);
  return id === undefined ? undefined : own.get(id);
}

/**
 * „Вид ястие“ в „Категории“: по една снимка на час за всеки вид. Рецепта от няколко вида (напр. салата, която е и мезе) влиза само
 * в най-малкия от тях: две плочки не показват една и съща снимка, а малките видове не остават без рецепти.
 */
export function dishPools(groups: Record<string, readonly string[]>): Record<string, string[]> {
  const used = new Set<string>(), out: Record<string, string[]> = {};
  const keys = Object.keys(groups).sort((a, b) => groups[a].length - groups[b].length || (a < b ? -1 : 1));
  for (const key of keys) {
    const own = groups[key].filter((id) => !used.has(id));
    out[key] = orderIds(own.length ? own : groups[key], 'dish-v1');
    for (const id of out[key]) used.add(id);
  }
  return out;
}

/** „Традиционна българска кухня“ на началната: двата големи акцента, нови на всеки час. */
export const TRADITIONAL_SIZES = '(min-width: 900px) 640px, calc(100vw - 32px)';
/** Първият акцент е основно ястие, вторият – от друг вид: така никога няма две капами или два гювеча един до друг. */
export interface TraditionalPools { main: readonly string[]; other: readonly string[] }
export function traditionalPair(pools: TraditionalPools, nowMs: number): string[] {
  const main = orderIds(pools.main, 'traditional-v1'), other = orderIds(pools.other, 'traditional-v1');
  // Само от един вид (малък каталог): двата акцента са две поредни рецепти от него
  if (!main.length || !other.length) return featuredWindow(nowMs, main.length + other.length, 2).map((i) => [...main, ...other][i]);
  return [main, other].map((ids) => pickForTime(ids, nowMs, FEATURED_INTERVAL_MS)!);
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
