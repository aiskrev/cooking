// Стъпките и времената на една рецепта за графика за готвене (F15): /plan/<рецепта>.json. Само публикуваното; зарежда се при нужда.
import type { APIRoute } from 'astro';
import { getRecipes } from '../../lib/recipes';
import { href } from '../../i18n';
import type { PlanRecipe } from '../../lib/plan/tasks';

export async function getStaticPaths() {
  const [bg, en] = await Promise.all([getRecipes('bg'), getRecipes('en')]);
  const other = new Map(en.map((r) => [r.id, r]));
  return bg.map((r) => {
    const e = other.get(r.id), steps = (d: typeof r.data) => d.steps.map((s) => ({ ...(s.title ? { title: s.title } : {}), text: s.text, ...(s.time ? { time: s.time } : {}) }));
    const body: PlanRecipe = {
      id: r.id, servings: r.data.servings, prep: r.data.prepTime, cook: r.data.cookTime, rest: r.data.restTime,
      titles: { bg: r.data.title, ...(e ? { en: e.data.title } : {}) }, urls: { bg: href('bg', 'recipes', r.id), ...(e ? { en: href('en', 'recipes', r.id) } : {}) },
      steps: { bg: steps(r.data), ...(e ? { en: steps(e.data) } : {}) },
    };
    return { params: { slug: r.id }, props: { body } };
  });
}
export const GET: APIRoute = ({ props }) => new Response(JSON.stringify((props as { body: PlanRecipe }).body), { headers: { 'content-type': 'application/json; charset=utf-8' } });
