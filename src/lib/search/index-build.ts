// /{език}/search.json: разпознатите продукти във всяка съставка, за търсенето с условия и „Изненадай ме“. Само публикувани рецепти на езика.
// Зарежда се при нужда (src/scripts/search-data.ts), заедно с kitchen.json.
import { getDiscovery } from '../discovery';
import { englishIngredients } from '../recipes';
import { ingredientNames } from '../allergens.mjs';
import { slugify } from '../text';
import { termLabel, type Locale } from '../../i18n';
import { buildIndex } from './index-core.ts';
import type { CuisineName, SearchIndex } from './types.ts';

/** Кухните с поне една рецепта на този език */
export async function searchCuisines(locale: Locale): Promise<CuisineName[]> {
  const [own, bg, en] = await Promise.all([getDiscovery(locale), getDiscovery('bg'), getDiscovery('en')]);
  const name = (d: typeof bg, id: string) => d.facets.cuisine.find((x) => x.id === id)?.label;
  return own.facets.cuisine.map((x) => ({ id: x.id, bg: name(bg, x.id) ?? x.label, en: name(en, x.id) ?? x.label }));
}
export async function buildSearch(locale: Locale): Promise<SearchIndex> {
  const { recipes } = await getDiscovery(locale), en = new Map((await getDiscovery('en')).recipes.map((r) => [r.id, r]));
  const raw = await Promise.all(recipes.map(async (r) => {
    const enLines = ingredientNames(await englishIngredients(r.id)), bg = ingredientNames(r.bg.ingredients);
    return {
      id: r.id, bg, en: enLines, names: locale === 'bg' ? bg : enLines, title: [r.bg.title, en.get(r.id)?.data.title ?? ''] as [string, string],
      tags: r.bg.tags.map((x) => ({ bg: x, en: termLabel('en', 'tag', x) ?? '', name: termLabel(locale, 'tag', x) ?? x })),
      methods: r.bg.method.map((x) => ({ key: slugify(x), name: termLabel(locale, 'method', x) ?? x })),
      category: r.data.category, ...(r.data.cuisine ? { cuisine: r.data.cuisine } : {}), ...(r.data.difficulty ? { difficulty: r.data.difficulty } : {}),
    };
  }));
  return buildIndex(locale, raw, await searchCuisines(locale));
}
