// Компактен публичен индекс за личните функции (налични продукти, общ списък, меню, график, изненада): /bg/kitchen.json и /en/kitchen.json.
// Само публикувани рецепти на избрания език. Зарежда се при нужда (src/scripts/kitchen-data.ts), никога с всяка страница.
import { getDiscovery, type FacetKey } from '../discovery';
import { englishIngredients, type Recipe } from '../recipes';
import { ingredientNames, possibleAllergens } from '../allergens.mjs';
import { productOf } from '../shopping/needs';
import { canonUnit, type UnitKey } from './units';
import type { Locale } from '../../i18n';

/** Продукт: k – общ ключ BG/EN, n – име на езика на индекса, p – обичайно го има вкъщи */
export interface KitchenProduct { k: string; n: string; p?: 1 }
/** Съставка по реда в рецептата: [номер на продукт, количество (0 – без), единица („“ – без или непозната), 1 – преоразмерява се]; null – вода, лед */
export type KitchenLine = [number, number, UnitKey | '', 0 | 1] | null;
export interface KitchenRecipe {
  i: string; u: string; n: string; c: string; s: number; m: number; pr: number; ck: number; rs: number; d: string;
  im?: [string, number, number]; f: Record<FacetKey, string[]>; x: string[]; l: KitchenLine[];
}
export interface KitchenIndex { v: 1; locale: Locale; products: KitchenProduct[]; recipes: KitchenRecipe[] }

export async function buildKitchen(locale: Locale): Promise<KitchenIndex> {
  const disc = await getDiscovery(locale);
  const rec = new Map(disc.records.map((r) => [r.i, r]));
  const products: KitchenProduct[] = [], at = new Map<string, number>();
  const recipes: KitchenRecipe[] = [];
  for (const r of disc.recipes) {
    const x = rec.get(r.id)!;
    recipes.push({
      i: r.id, u: x.u, n: x.n, c: x.c, s: r.data.servings, m: x.m, pr: r.data.prepTime, ck: r.data.cookTime, rs: r.data.restTime, d: x.d,
      ...(x.im ? { im: x.im } : {}), f: x.f,
      x: possibleAllergens(r.bg.allergens, ingredientNames(r.bg.ingredients), ingredientNames(await englishIngredients(r.id))),
      l: lines(r, await englishIngredients(r.id)),
    });
  }
  function lines(r: Recipe, en: Recipe['bg']['ingredients'] | undefined): KitchenLine[] {
    return r.bg.ingredients.flatMap((g, gi) => g.items.map((it, ii): KitchenLine => {
      const name = typeof it === 'string' ? it : it.name, e = en?.[gi]?.items[ii];
      const p = productOf(name, e === undefined ? undefined : typeof e === 'string' ? e : e.name);
      if (!p) return null;
      let n = at.get(p.key);
      if (n === undefined) { n = products.push({ k: p.key, n: locale === 'bg' ? p.bg : p.en, ...(p.pantry ? { p: 1 as const } : {}) }) - 1; at.set(p.key, n); }
      const amount = typeof it === 'string' ? undefined : it.amount;
      const u = typeof it === 'string' || !amount ? undefined : canonUnit(it.unit);
      return [n, amount ? (u ? amount * u[1] : amount) : 0, amount && u ? u[0] : '', typeof it !== 'string' && it.scale && amount ? 1 : 0];
    }));
  }
  return { v: 1, locale, products, recipes };
}
