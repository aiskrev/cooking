// Рецептите за „Подбрани рецепти“ на началната страница (src/lib/featured-pool.ts); чете го src/scripts/type-rotation.ts.
import type { APIRoute } from 'astro';
import { featuredJson } from '../../lib/featured-pool';

export const GET: APIRoute = () => featuredJson('bg');
