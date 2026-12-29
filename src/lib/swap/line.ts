// Как се изписва заменен ред: „зехтин (вместо 40 г масло)“. Старото количество се смята от оригинала, затова 4 → 6 → 4 порции връща същото.
import { ingredientLine, type Ing } from '../../i18n/ingredients.ts';
import { tSwap } from '../../i18n/features/swap.ts';
import type { Lang, Names } from './index';

export interface Shown { to: Names; base: number; a?: number; u?: string; eu?: string; rest?: number }
export function swapLine(l: Lang, x: Shown, ing: Ing, servings: number, base: number): string {
  const k = servings / base, old: Ing = { ...ing, o: undefined }, from = ingredientLine(l, old, k);
  const to = x.a === undefined ? x.to[l] : ingredientLine(l, { a: x.a, u: l === 'bg' ? x.u : x.eu, n: x.to[l], s: true }, servings / x.base);
  if (!x.rest) return tSwap(l, 'line', { to, from });
  return ing.a === undefined ? tSwap(l, 'line.someOf', { to, from }) : tSwap(l, 'line.part', { to, rest: ingredientLine(l, { ...old, a: ing.a * x.rest }, k), name: ing.n });
}
