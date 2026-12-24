// Рецептите за двете коледни плочки на началната страница (src/lib/christmas-tiles.ts); чете го src/scripts/type-rotation.ts.
import type { APIRoute } from 'astro';
import { christmasTablesJson } from '../../lib/christmas-tiles';

export const GET: APIRoute = () => christmasTablesJson('en');
