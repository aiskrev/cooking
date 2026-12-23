// Кои рецепти се редуват в „Подбрани рецепти“ на началната страница и кои стоят постоянно в секциите под нея.
// Ползва се от HomePage.astro (шестте карти за часа на сглобяването) и от /bg/featured.json и /en/featured.json (всички останали).
import { getRecipes, type Recipe } from './recipes';
import { getHeroBuild } from './hero-manifest';
import { featureMeta } from './feature-meta';
import { featuredOrder } from './featured-rotation';
import { HERO_ROTATION_ENABLED } from './hero-rotation';
import { t, type Locale } from '../i18n';

/** Постоянните карти на началната. Редът се определя от българските данни – еднакъв е на двата езика. */
export function homeSections(recipes: readonly Recipe[]) {
  const traditional = recipes.filter((r) => r.bg.collection === 'traditional' && !r.bg.featured).slice(0, 6);
  const fine = recipes.filter((r) => r.bg.collection === 'fine-dining').slice(0, 6);
  const used = new Set([...recipes.filter((r) => r.bg.featured), ...traditional, ...fine].map((r) => r.id));
  const latest = recipes.filter((r) => !used.has(r.id))
    .sort((a, b) => b.bg.date.valueOf() - a.bg.date.valueOf() || a.bg.title.localeCompare(b.bg.title, 'bg')).slice(0, 6);
  return { traditional, fine, latest };
}

/**
 * Участват всички рецепти от „Авторска кухня“ и всички с отметка „подбрана“, които имат кадър на готовото ястие и превод.
 * Без рецептите, които и без това стоят постоянно по-надолу. Останалите български рецепти се редуват в „Традиционна българска кухня“.
 */
export async function getFeaturedPool(locale: Locale): Promise<Recipe[]> {
  const { candidates } = await getHeroBuild();
  const { fine, latest } = homeSections(await getRecipes('bg'));
  const fixed = new Set([...fine, ...latest].map((r) => r.id));
  const pool = (await getRecipes(locale)).filter((r) =>
    (r.bg.featured || r.bg.collection === 'fine-dining') && !fixed.has(r.id) && (!HERO_ROTATION_ENABLED || candidates.has(r.id)));
  const byId = new Map(pool.map((r) => [r.id, r]));
  return featuredOrder([...byId.keys()]).map((id) => byId.get(id)!);
}

/** Текстът на картите, който липсва в /hero-recipes.json. Редът е редът на смяната. */
export async function featuredJson(locale: Locale): Promise<Response> {
  const collections = ['fine-dining', 'traditional'] as const;
  const body = {
    labels: collections.map((c) => t(locale, `collection.${c}.short`)),
    rows: (await getFeaturedPool(locale)).map((r) => [r.id, featureMeta(locale, r.data), r.data.description, r.bg.collection === 'fine-dining' ? 0 : 1]),
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
