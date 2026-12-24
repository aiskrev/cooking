// Двете коледни плочки – „Международна“ (коледните рецепти без българските) и „Българска коледна трапеза“ (етикетът ѝ) – за
// „Категории“ и за началната страница. Кои рецепти влизат, редът и смяната на 30 минути: src/lib/bulgarian-christmas.ts.
// Плочка без рецепти не се връща. /bg/christmas-tables.json и /en/christmas-tables.json носят реда и текстовете за началната.
import { getDiscovery, recipesIn } from './discovery';
import { getHeroBuild } from './hero-manifest';
import { bgXmasIndex, bgXmasOrder, intlXmasOrder, isBulgarianChristmas } from './bulgarian-christmas';
import type { Locale } from '../i18n';

export async function getChristmasTiles(locale: Locale, nowMs: number) {
  const d = await getDiscovery(locale);
  const all = recipesIn(d, 'occasion', 'christmas');
  const bgIds = new Set(d.recipes.filter((r) => isBulgarianChristmas(r.bg)).map((r) => r.id));
  return ([['intlxmas', false, intlXmasOrder], ['bgxmas', true, bgXmasOrder]] as const).flatMap(([key, bg, order]) => {
    const group = all.filter((r) => bgIds.has(r.id) === bg);
    const byId = new Map(group.filter((r) => d.photos.get(r.id)).map((r) => [r.id, r]));
    const ids = order([...byId.keys()]);
    if (!ids.length) return [];
    const now = bgXmasIndex(nowMs, ids.length);
    return [{ key, n: group.length, cards: ids.map((id, pos) => ({ recipe: byId.get(id)!, photo: d.photos.get(id), pos, visible: pos === now })) }];
  });
}

/** Редът и описанията; заглавието, връзката и снимката началната взема от /hero-recipes.json, който и без това тегли. */
export async function christmasTablesJson(locale: Locale): Promise<Response> {
  const { candidates } = await getHeroBuild();
  const tiles = await getChristmasTiles(locale, 0);
  const body = Object.fromEntries(tiles.map((x) => [x.key, x.cards.filter((c) => candidates.has(c.recipe.id)).map((c) => [c.recipe.id, c.recipe.data.description])]));
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
