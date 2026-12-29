// Данните на помощника за страницата на рецептата – смятат се при сглобяване от каталога и от страниците за техники (F16)
import type { Locale } from '../../i18n';
import { getGuides } from '../guides/catalog';
import { getRecipes, type Recipe } from '../recipes';
import { buildPage } from './page-core';
import type { AssistPage } from './types';

export async function assistPage(locale: Locale, recipe: Recipe, other: Recipe | undefined): Promise<AssistPage> {
  const guides = await getGuides(locale), all = await getRecipes(locale), en = locale === 'en' ? recipe.data : other?.data;
  return buildPage(locale, recipe.id, recipe.data, recipe.bg, en, (key) => {
    const g = guides.get('technique', key); return g && { name: g.name, url: g.url, quotes: [...g.facts.quotes.steps, ...g.facts.quotes.cues] };
  }, (id) => all.find((r) => r.id === id)?.data.title ?? '');
}
