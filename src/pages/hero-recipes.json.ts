// /hero-recipes.json – списъкът със заглавни рецепти за началната страница. Сглобява се със всяка версия на сайта
// (в същата папка като снимките, към които сочи), затова старата и новата версия никога не се смесват.
// Съдържа само публични данни: заглавия, адреси, описания на снимки и имена на оптимизираните файлове.
import type { APIRoute } from 'astro';
import { getHeroBuild } from '../lib/hero-manifest';
import { HERO_ROTATION_ENABLED, HERO_MANIFEST_SCHEMA, HERO_ROTATION_INTERVAL_MS, HERO_SIZES } from '../lib/hero-rotation';

export const prerender = true;

export const GET: APIRoute = async () => {
  // При изключена смяна: празен списък (браузърът не го изтегля изобщо, но адресът остава валиден)
  const manifest = HERO_ROTATION_ENABLED
    ? (await getHeroBuild()).manifest
    : { schemaVersion: HERO_MANIFEST_SCHEMA, catalogVersion: 'disabled', generatedAt: new Date().toISOString(), intervalMs: HERO_ROTATION_INTERVAL_MS, count: 0, sizes: HERO_SIZES, recipes: [] };
  return new Response(JSON.stringify(manifest), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
