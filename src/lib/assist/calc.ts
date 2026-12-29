// Сметнатото в отговорите: само през съществуващите функции за порции (ingredientLine) и замени (swapLine). Без нова аритметика.
import { ingredientLine, type Ing } from '../../i18n/ingredients.ts';
import { swapLine } from '../swap/line.ts';
import type { ActiveSwap } from '../swap/index.ts';
import type { Lang, State } from './types.ts';

/** Колкото е границата в src/scripts/recipe-state.ts (MAX_SERVINGS) */
export const MAX = 24;
export const okServings = (n: number): boolean => Number.isInteger(n) && n >= 1 && n <= MAX;
/** Редът, както е в рецептата */
export const writtenLine = (l: Lang, ing: Ing): string => ingredientLine(l, ing);
/** „½ глава лук“ → „лук“: името без количеството, което някои редове носят в текста си */
export const nameOf = (ing: Ing): string =>
  ing.n.replace(/^(?:(?:около|до|about|up to|approx\.?) )?(?:[\d½¼¾⅓⅔][\d½¼¾⅓⅔.,–\-\s]*)?(?:(?:г|кг|мл|л|ч\. ?ч\.|с\. ?л\.|ч\. ?л\.|глав[аи]|връзк[аи]|щипк[аи]|бр\.|g|kg|ml|l|cups?|tbsp|tsp|heads?|bunch(?:es)?|pinch(?:es)?)\s+(?:of )?)?(?=\S)/iu, '').replace(/,.*$/, '').trim() || ing.n;
/** Редът за толкова порции, с избраната замяна – същият текст, който показва страницата */
export function lineFor(l: Lang, i: number, ing: Ing, servings: number, base: number, swaps: readonly ActiveSwap[] = []): string {
  const s = swaps.find((x) => x.i === i);
  return s ? swapLine(l, s, ing, servings, base) : ingredientLine(l, ing, servings / base);
}
/** Всички редове, които се преизчисляват или са заменени */
export const scaledRows = (l: Lang, ings: readonly Ing[], st: State, servings: number): { i: number; line: string }[] =>
  ings.flatMap((ing, i) => (ing.s || st.swaps.some((x) => x.i === i) ? [{ i, line: lineFor(l, i, ing, servings, st.base, st.swaps) }] : []));
