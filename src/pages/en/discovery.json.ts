// Индекс за откриване на рецепти на страница „Категории и етикети“ (статичен JSON, по един на език; без лични данни).
import type { APIRoute } from 'astro';
import { getDiscovery } from '../../lib/discovery';

export const GET: APIRoute = async () => {
  const d = await getDiscovery('en');
  const body = { recipes: d.records, facets: d.facets, categories: d.categories, tags: d.tags, aliases: d.aliases };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
