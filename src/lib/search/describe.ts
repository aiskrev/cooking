// Условията и причините с думи – за етикетите, реда „Защо“ и „Изненадай ме“
import { formatMinutes } from '../../i18n';
import { tSearch } from '../../i18n/features/search';
import type { Chip, Parsed } from './parse.ts';
import type { Check, Why } from './match.ts';
import type { CuisineName, Term } from './types.ts';

type L = 'bg' | 'en';
type Key = Parameters<typeof tSearch>[1];
const has = (k: string): k is Key => k in tSearch.dict.bg;
const word = (l: L, k: string, id: string) => (has(k) ? tSearch(l, k) : id);
/** „с пиле“, но „със сирене“ */
const withName = (l: L, name: string) => tSearch(l, l === 'bg' && /^[сз]/i.test(name) ? 'c.with.s' : 'c.with', { name });
const cuisineName = (l: L, list: readonly CuisineName[], id: string) => list.find((c) => c.id === id)?.[l].replace(/\s*\(.*$/, '') ?? id;
const joined = (l: L, list: string[], or = false) => new Intl.ListFormat(l === 'bg' ? 'bg' : 'en-GB', { type: or ? 'disjunction' : 'conjunction' }).format(list);
const names = (terms: readonly Term[]) => terms.map((t) => t.label);

export function chipLabel(l: L, c: Chip, p: Parsed, cuisines: readonly CuisineName[]): string {
  const time = (m: number) => formatMinutes(l, m);
  switch (c.kind) {
    case 'max': return p.minMinutes !== undefined && !p.chips.some((x) => x.kind === 'min') ? tSearch(l, 'c.range', { a: time(p.minMinutes), b: time(p.maxMinutes!) }) : tSearch(l, p.strict ? 'c.max.strict' : 'c.max', { t: time(p.maxMinutes!) });
    case 'min': return tSearch(l, p.strict ? 'c.min.strict' : 'c.min', { t: time(p.minMinutes!) });
    case 'servings': return tSearch.n(l, 'c.servings', p.servings!);
    case 'include': return withName(l, names(c.terms!).join(` ${tSearch(l, 'c.or')} `));
    case 'exclude': return tSearch(l, 'c.without', { name: names(c.terms!).join(', ') });
    case 'cuisine': return tSearch(l, 'c.cuisine', { name: cuisineName(l, cuisines, c.ids![0]) });
    case 'difficulty': return tSearch(l, 'c.difficulty', { name: joined(l, c.ids!.map((x) => word(l, `diff.${x}`, x)), true) });
    case 'dish': return joined(l, c.ids!.map((x) => word(l, `dish.${x}`, x)));
    case 'method': return joined(l, c.ids!.map((x) => word(l, `m.${x}`, x)), true);
    case 'notMethod': return tSearch(l, 'c.notMethod', { name: joined(l, c.ids!.map((x) => word(l, `m.${x}`, x))) });
    case 'diet': return word(l, `diet.${p.diet}`, p.diet!);
    case 'text': return tSearch(l, 'c.text', { name: p.text });
  }
}
const short = (s: string) => s.replace(/\s*\(.*$/, '').replace(/:$/, '').trim();
export function whyText(l: L, w: Why, cuisines: readonly CuisineName[]): string {
  switch (w.kind) {
    case 'time': return tSearch(l, 'w.time', { t: formatMinutes(l, w.value) });
    case 'servings': return tSearch.n(l, 'w.servings', w.value);
    case 'include': { const line = short(w.line ?? ''); return !line || line.toLowerCase() === w.term.label.toLowerCase() || line.length > 90 ? tSearch(l, 'w.include.only', { name: w.term.label }) : tSearch(l, 'w.include', { name: w.term.label, line }); }
    case 'exclude': return tSearch(l, 'w.exclude', { names: l === 'bg' ? names(w.terms).join(', ') : joined(l, names(w.terms), true) });
    case 'cuisine': return joined(l, w.ids.map((x) => tSearch(l, 'c.cuisine', { name: cuisineName(l, cuisines, x) })));
    case 'difficulty': return tSearch(l, 'c.difficulty', { name: joined(l, w.ids.map((x) => word(l, `diff.${x}`, x))) });
    case 'dish': return joined(l, w.ids.map((x) => word(l, `dish.${x}`, x)));
    case 'method': return joined(l, w.ids.map((x) => word(l, `m.${x}`, x)));
    case 'notMethod': return tSearch(l, 'c.notMethod', { name: joined(l, w.ids.map((x) => word(l, `m.${x}`, x))) });
    case 'diet': return w.tagged ? tSearch(l, 'w.diet.tagged', { name: word(l, `diet.${w.diet}`, w.diet) }) : tSearch(l, `w.diet.${w.diet}`);
  }
}
/** Уточнение към съставка: целият ред, защото причината често е в бележката */
export const checkText = (l: L, c: Check): string => tSearch(l, `check.${c.why}`, { line: c.line, name: c.term.label });
