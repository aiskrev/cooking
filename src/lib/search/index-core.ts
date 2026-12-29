// Сглобява /bg/search.json от готови данни. Без Astro – същата функция ползват и тестовете върху истинските рецепти.
import { CONCEPTS } from './concepts.ts';
import { readIngredient, readTitle, type Level } from './concept-text.ts';
import type { CuisineName, SearchIndex } from './types.ts';

export interface RawRecipe {
  id: string;
  /** съставките по ред, с бележките: български, английски, на езика на индекса */
  bg: string[]; en: string[]; names: string[];
  title: [bg: string, en: string];
  tags: Array<{ bg: string; en: string; name: string }>;
  methods: Array<{ key: string; name: string }>;
  category: string; cuisine?: string; difficulty?: string;
}
const pack = (m: Map<number, Level>) => [...m].map(([i, l]) => i * 4 + l);

export function buildIndex(locale: 'bg' | 'en', recipes: readonly RawRecipe[], cuisines: CuisineName[]): SearchIndex {
  const idx: SearchIndex = { v: 1, locale, c: CONCEPTS.map((c) => c.id), l: [], t: [], m: [], cuisines, r: {} };
  const seen = new Map<string, number>();
  const at = <T>(list: T[], key: string, make: () => T) => { let n = seen.get(key); if (n === undefined) { n = list.push(make()) - 1; seen.set(key, n); } return n; };
  for (const r of recipes) {
    const lines = r.bg.map((bg, i) => {
      const en = r.en.length === r.bg.length ? r.en[i] : '', name = r.names.length === r.bg.length ? r.names[i] : bg;
      return at(idx.l, `l|${bg}|${en}`, () => { const x = readIngredient(bg, en); return [name, (x.optional ? 1 : 0) | (x.either ? 2 : 0), ...pack(x.levels)]; });
    });
    const tags = r.tags.map((x) => at(idx.t, `t|${x.bg}`, () => [x.name, ...pack(readTitle(x.bg, x.en))]));
    const methods = r.methods.map((x) => at(idx.m, `m|${x.key}`, () => [x.key, x.name]));
    idx.r[r.id] = [lines, tags, methods, [...readTitle(...r.title).keys()], [r.category, r.cuisine ?? '', r.difficulty ?? '']];
  }
  return idx;
}
