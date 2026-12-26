// Данните за блока „Хранителна стойност“ на една страница – смятат се при сглобяване; в страницата влизат само ползваните стойности.
import foods from './foods.json';
import map from './map.json';
import type { Locale } from '../../i18n';
import type { Recipe } from '../recipes';
import { pageSwaps } from '../swap/view';
import type { Line, Per100 } from './engine';
import { matchLine, type FoodMap, type Foods, type Input } from './match';

export interface PageNutrition {
  base: number; lines: Line[]; alt: Record<string, Line>; foods: Record<string, Per100>;
  checked: boolean; // всички ползвани съпоставки са потвърдени от редактор
  sources: { name: string; version: string; retrieved: string; url: string }[];
}
const M = map as unknown as FoodMap, F = foods as unknown as Foods;

export async function pageNutrition(locale: Locale, recipe: Recipe, other: Recipe | undefined): Promise<PageNutrition> {
  const bg = recipe.bg, portions = bg.servings;
  const own = recipe.data.ingredients.flatMap((g) => g.items);
  const ctx = { portions, steps: bg.steps.map((s) => s.text).join(' ') };
  const name = (x: (typeof own)[number]) => (typeof x === 'string' ? x : x.name);
  const lines = bg.ingredients.flatMap((g) => g.items.map((it) => ({ it, group: g.title }))).flatMap(({ it, group }, i) => {
    const x: Input = { i, n: name(it), group, ...(typeof it === 'string' ? {} : { a: it.amount, u: it.unit, o: it.note }) };
    return matchLine(M, F, x, name(own[i] ?? it), ctx) ?? [];
  });
  const alt: Record<string, Line> = {};
  for (const r of (await pageSwaps(locale, recipe, other)).rows) for (const o of r.opts ?? []) {
    const line = matchLine(M, F, { i: r.i, n: o.to.bg, ...(o.q ? { a: o.q.a, u: o.q.u } : {}) }, o.to[locale], ctx);
    if (line) alt[`${r.i}|${o.to.bg}`] = line;
  }
  const ids = [...new Set([...lines, ...Object.values(alt)].flatMap((x) => (x.f === undefined ? [] : [x.f])))];
  const entries = M.foods.filter((e) => ids.includes(e.fdc));
  return {
    base: portions, lines, alt, foods: Object.fromEntries(ids.map((i) => [i, F.foods[i].n])),
    checked: entries.length > 0 && entries.every((e) => e.checked),
    sources: F.sources.filter((s) => ids.some((i) => F.foods[i].s === s.id)).map((s) => ({ name: s.name, version: s.version, retrieved: s.retrieved, url: s.url })),
  };
}
