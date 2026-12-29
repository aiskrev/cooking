// Нуждите за сметката от записи в списъка за пазаруване (или от една рецепта, преобразувана в запис): същият продукт и мярка като в „Общо“.
import { linesOf, rowsOf } from '../shopping/combine.ts';
import { isHeading } from '../shopping/departments.ts';
import type { Entry, Extra, Lang } from '../shopping/merge.ts';
import type { Need } from './index.ts';

const NONE: Extra = { v: 1, m: {}, e: {} };
const WATER = /^\s*(?:(?:студена|гореща|топла|прясна|ледена|вряща)\s+)*(?:вода|лед)(?:\s+за\s.*)?\s*(?:[,(].*)?$/i;

/** extra – скритите и ръчните редове на списъка: скритите не се броят, ръчните са позиции без цена */
export function needsOf(entries: readonly Entry[], l: Lang, extra: Extra = NONE): Need[] {
  const rows = rowsOf(entries, new Set(), extra, l), names = new Map(rows.map((r) => [r.key, r.name]));
  const hidden = new Set(rows.filter((r) => r.hidden).map((r) => r.key));
  const needs = entries.flatMap((e) => linesOf(e)).filter((x) => !(x.n === undefined && (isHeading(x.bg))) && !WATER.test(x.bg) && !hidden.has(x.key))
    .map((x): Need => ({ key: x.key, name: names.get(x.key) ?? x.name[l], unit: x.key.slice(x.key.lastIndexOf('|') + 1), ...(x.n === undefined ? {} : { milli: Math.round(x.n * 1000) }) }));
  return [...needs, ...rows.filter((r) => r.manual && !r.hidden).map((r): Need => ({ key: r.key, name: r.name, unit: '?' }))];
}
