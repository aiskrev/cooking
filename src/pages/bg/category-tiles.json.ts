// Снимките за плочките в „Категории“ (src/lib/category-tiles.ts); чете го src/scripts/category-rotation.ts.
import type { APIRoute } from 'astro';
import { categoryTilesJson } from '../../lib/category-tiles';

export const GET: APIRoute = () => categoryTilesJson('bg');
