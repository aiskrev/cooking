// Плочките „Вид ястие“ в „Категории“: всеки час снимка на друга рецепта от вида. Името, броят и връзката на плочката са постоянни.
// В HTML-а е снимката за момента на сглобяването; src/scripts/dish-rotation.ts я сменя с данни от /<език>/dish-tiles.json.
// Логика и ред: dishPools в src/lib/featured-rotation.ts. Документация: docs/homepage-hero-rotation.md
import { getDiscovery, recipesIn, skippedPhotoIds } from './discovery';
import { BUILD_NOW, imageSet } from './hero-manifest';
import { dishPools, FEATURED_INTERVAL_MS } from './featured-rotation';
import { pickForTime, type HeroImage } from './hero-rotation';
import type { Locale } from '../i18n';

/** Същите ширини и роля като картите на рецептите: файловете вече съществуват, нови снимки не се правят. */
export const DISH_WIDTHS = [480, 800];
export interface DishEntry { id: string; image: HeroImage }

async function pools(locale: Locale) {
  const d = await getDiscovery(locale), skipped = new Set(skippedPhotoIds);
  return { d, pools: dishPools(Object.fromEntries(d.facets.dish.map((o) => [o.id, recipesIn(d, 'dish', o.id).filter((r) => d.photos.get(r.id) && !skipped.has(r.id)).map((r) => r.id)]))) };
}

/** Рецептата във всяка плочка за момента на сглобяването; вид без подходяща снимка липсва. */
export async function getDishPicks(locale: Locale): Promise<Map<string, string>> {
  return new Map(Object.entries((await pools(locale)).pools).flatMap(([dish, ids]) => { const id = pickForTime(ids, BUILD_NOW, FEATURED_INTERVAL_MS); return id ? [[dish, id] as const] : []; }));
}

export async function dishTilesJson(locale: Locale): Promise<Response> {
  const { d, pools: all } = await pools(locale);
  const body: Record<string, DishEntry[]> = {};
  for (const [dish, ids] of Object.entries(all)) body[dish] = await Promise.all(ids.map(async (id) => ({ id, image: await imageSet(d.photos.get(id)!, 'card', DISH_WIDTHS) })));
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
