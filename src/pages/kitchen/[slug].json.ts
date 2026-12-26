// /kitchen/<рецепта>.json – съставките на двата езика с оригиналните количества, в реда от страницата. Чете се само при добавяне в списъка
// за пазаруване извън страницата на рецептата (src/lib/shopping/store-api.ts).
import { getRecipes } from '../../lib/recipes';
import type { Recipe } from '../../lib/recipes';
import type { Ing, RecipeData } from '../../lib/shopping/entry';

const lines = (r: Recipe) => r.data.ingredients.flatMap((g) => g.items.map((it): Ing => (typeof it === 'string' ? { n: it, s: false } : { a: it.amount, u: it.unit, n: it.name, o: it.note, s: it.scale && !!it.amount })));

export async function getStaticPaths() {
  const en = new Map((await getRecipes('en')).map((r) => [r.id, r]));
  return (await getRecipes('bg')).map((r) => {
    const x = en.get(r.id);
    const data: RecipeData = { id: r.id, servings: r.data.servings, titles: { bg: r.data.title, ...(x ? { en: x.data.title } : {}) }, lines: { bg: lines(r), ...(x ? { en: lines(x) } : {}) } };
    return { params: { slug: r.id }, props: { data } };
  });
}
export const GET = ({ props }: { props: { data: RecipeData } }) => new Response(JSON.stringify(props.data), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
