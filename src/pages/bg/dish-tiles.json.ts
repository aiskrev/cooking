// Снимките за плочките „Вид ястие“ в „Категории“ (src/lib/dish-tiles.ts); чете го src/scripts/dish-rotation.ts.
import type { APIRoute } from 'astro';
import { dishTilesJson } from '../../lib/dish-tiles';

export const GET: APIRoute = () => dishTilesJson('bg');
