// Плочките „Вид ястие“, „Кухни“, „Основен продукт“ и „Стилове“ в „Категории“: всеки час снимка на друга рецепта от групата.
// Името, броят и връзката на плочката са постоянни. В HTML-а е снимката за момента на сглобяването;
// src/scripts/category-rotation.ts я сменя с данни от /<език>/category-tiles.json.
// Логика и ред: tilePools в src/lib/featured-rotation.ts. Документация: docs/homepage-hero-rotation.md
import { discoveryUrl, getDiscovery, hourlyIds, pickPhoto, recipesIn, showsProduct, skippedPhotoIds, type Discovery, type FacetKey } from './discovery';
import { BUILD_NOW, imageSet } from './hero-manifest';
import { FEATURED_INTERVAL_MS, TILE_MIN, tilePools } from './featured-rotation';
import { pickForTime, type HeroImage } from './hero-rotation';
import { href, type Locale } from '../i18n';

const TILE_FACETS = ['dish', 'cuisine', 'ingredient', 'style'] as const satisfies readonly FacetKey[];
export type TileFacet = (typeof TILE_FACETS)[number];
/** Същите ширини и роля като картите на рецептите: файловете вече съществуват, нови снимки не се правят. Плочките за продукт са малки. */
export const tileWidths = (facet: TileFacet): number[] => (facet === 'ingredient' ? [480] : [480, 800]);
export interface TileEntry { id: string; image: HeroImage }
/** Ключът на плочката в /<език>/category-tiles.json и в data-tile. */
export const tileKey = (facet: TileFacet, id: string): string => `${facet}:${id}`;

/** Рецептите в двете водещи карти най-горе: те се сменят отделно и снимките им не влизат в големите групи по-надолу. */
const leadIds = [...hourlyIds.traditional, ...hourlyIds.fine];

/** Редакционни колекции (само от наличните данни); снимките им са постоянни. */
export function editorialCollections(d: Discovery) {
  const has = (id: string, k: FacetKey, v: string) => d.facetsOf.get(id)![k].includes(v);
  const used = new Set([...skippedPhotoIds, ...leadIds]), avoid = new Set(used);
  return [
    { key: 'desserts', list: d.recipes.filter((r) => has(r.id, 'dish', 'desserts') && has(r.id, 'style', 'fine')), url: discoveryUrl(d.locale, { dish: ['desserts'], style: ['fine'] }) },
    { key: 'seafood', list: d.recipes.filter((r) => has(r.id, 'style', 'fine') && (has(r.id, 'ingredient', 'fish') || has(r.id, 'ingredient', 'seafood'))), url: discoveryUrl(d.locale, { style: ['fine'], ingredient: ['fish', 'seafood'] }) },
    { key: 'festive', list: recipesIn(d, 'occasion', 'festive'), url: discoveryUrl(d.locale, { occasion: ['festive'] }) },
    { key: 'recent', list: d.recipes.slice(0, 12), url: href(d.locale, 'recipes') },
  ].filter((c) => c.list.length > 0).map((c) => ({ ...c, pick: pickPhoto(d, c.list, used, avoid) }));
}

async function pools(locale: Locale) {
  const d = await getDiscovery(locale), skipped = new Set(skippedPhotoIds);
  const leads = new Set(leadIds), fixed = new Set(editorialCollections(d).map((c) => c.pick.recipe?.id));
  const groups = Object.fromEntries(TILE_FACETS.flatMap((k) => d.facets[k].map((o) => {
    const shown = recipesIn(d, k, o.id).filter((r) => d.photos.get(r.id) && !skipped.has(r.id)), fit = k === 'ingredient' ? shown.filter((r) => showsProduct(r, o.id)) : shown;
    const all = (fit.length ? fit : shown).map((r) => r.id);
    // Малката група (напр. „Закуски“) пази и рецептите от водещите карти: иначе би се въртяла с по две-три снимки
    const own = all.filter((id) => !fixed.has(id)), free = own.filter((id) => !leads.has(id));
    return [tileKey(k, o.id), free.length >= TILE_MIN ? free : own.length > 1 ? own : all] as const;
  })));
  return { d, pools: tilePools(groups) };
}

/** Рецептата във всяка плочка за момента на сглобяването; група без подходяща снимка липсва. */
export async function getTilePicks(locale: Locale): Promise<Map<string, string>> {
  return new Map(Object.entries((await pools(locale)).pools).flatMap(([key, ids]) => { const id = pickForTime(ids, BUILD_NOW, FEATURED_INTERVAL_MS); return id ? [[key, id] as const] : []; }));
}

export async function categoryTilesJson(locale: Locale): Promise<Response> {
  const { d, pools: all } = await pools(locale);
  const body: Record<string, TileEntry[]> = {};
  for (const [key, ids] of Object.entries(all)) {
    const widths = tileWidths(key.split(':')[0] as TileFacet);
    body[key] = await Promise.all(ids.map(async (id) => ({ id, image: await imageSet(d.photos.get(id)!, 'card', widths) })));
  }
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
