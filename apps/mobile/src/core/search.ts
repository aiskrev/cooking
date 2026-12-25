// Търсене и филтри върху индекса. Чиста логика: SQLite връща кандидатите по думи (FTS5), тук са думите, филтрите и „Какво имам вкъщи“.
import type { Summary } from './contract.ts';
import { fold, words } from './text.ts';

/** Заявка за FTS5: всяка дума е начало на дума, всички трябва да се срещат. Кавичките пазят от специалните знаци на FTS. */
export function ftsQuery(q: string, aliases: readonly string[][] = []): string | null {
  const list = words(q).slice(0, 8);
  if (!list.length) return null;
  const term = (w: string) => `"${w}"*`;
  return list.map((w) => {
    const same = new Set([w]);
    if (w.length >= 3) for (const group of aliases) if (group.some((a) => fold(a) === w)) for (const a of group) { const f = words(a); if (f.length === 1) same.add(f[0]); }
    return same.size > 1 ? `(${[...same].map(term).join(' OR ')})` : term(w);
  }).join(' AND ');
}

/** Текстът за индексиране: заглавие, после всичко останало. Латиницата идва от идентификатора („banitsa“ намира „Баница“). */
export const searchText = (r: Summary) => ({ title: fold(r.title), rest: fold([r.category, r.difficulty ?? '', ...r.tags, ...r.ingredients, r.id].join(' ')), extra: fold(r.description) });

export type Filters = Record<string, string[]>;
/** В една група: която и да е от избраните; между групите: всички. */
export const matches = (r: Summary, f: Filters): boolean => Object.entries(f).every(([k, ids]) => !ids.length || ids.some((id) => (r.facets[k] ?? []).includes(id)));
export const activeCount = (f: Filters): number => Object.values(f).reduce((n, l) => n + l.length, 0);
export const toggle = (f: Filters, key: string, id: string): Filters => {
  const l = f[key] ?? [];
  return { ...f, [key]: l.includes(id) ? l.filter((x) => x !== id) : [...l, id] };
};

export type Match = 'yes' | 'maybe' | 'no';
const STAPLES = /^(сол|морска сол|вода|черен пипер|salt|sea salt|water|black pepper)$/;
/** „yes“: името е същото или е същият продукт с уточнение след него; „maybe“: обща дума, но може да е друг продукт. */
export const haveMatch = (ingredient: string, have: string): Match => matchWords(words(ingredient), words(have));
function matchWords(a: readonly string[], b: readonly string[]): Match {
  if (!a.length || !b.length) return 'no';
  if (a.join(' ') === b.join(' ')) return 'yes';
  return b.every((w) => w.length >= 3 && a.some((x) => x === w || (w.length >= 4 && x.startsWith(w)))) ? 'maybe' : 'no';
}
/** Едни и същи продукти се повтарят в стотици рецепти: всеки се разбива веднъж. */
const seen = new Map<string, readonly string[]>();
const split = (s: string): readonly string[] => { let w = seen.get(s); if (!w) seen.set(s, (w = words(s))); return w; };
export interface Pantry { recipe: Summary; found: string[]; unsure: string[]; missing: string[] }
/** aliases: „яйца“ намира и „яйце“, а след смяна на езика и „eggs“. Съвпадение само през синоним е „провери дали е същото“ (говеждо и телешко са в една група). */
export function pantry(recipes: readonly Summary[], have: readonly string[], aliases: readonly string[][] = []): Pantry[] {
  if (!have.length) return [];
  const mine = have.map(words);
  const like = mine.map((w) => (w.length === 1 ? aliases.map((g) => g.map(words)).filter((g) => g.some((x) => x.length === 1 && x[0] === w[0])).flat().filter((x) => x.join(' ') !== w[0]) : []));
  const match = (w: readonly string[], i: number): Match => { const m = matchWords(w, mine[i]); return m === 'no' && like[i].some((x) => matchWords(w, x) !== 'no') ? 'maybe' : m; };
  return recipes.map((recipe) => {
    const out: Pantry = { recipe, found: [], unsure: [], missing: [] };
    for (const i of recipe.ingredients) {
      const w = split(i);
      if (STAPLES.test(w.join(' '))) continue;
      const m = mine.map((_, i) => match(w, i));
      (m.includes('yes') ? out.found : m.includes('maybe') ? out.unsure : out.missing).push(i);
    }
    return out;
  }).filter((x) => x.found.length + x.unsure.length > 0)
    .sort((a, b) => a.missing.length - b.missing.length || b.found.length - a.found.length || (a.recipe.title < b.recipe.title ? -1 : 1));
}
