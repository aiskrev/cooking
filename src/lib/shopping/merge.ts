// Сливане на списъка за пазаруване от браузъра с този в профила. Чиста логика – тества се без браузър.
// Правилата: последната промяна на една рецепта печели; изтриване се пренася само ако рецептата не е променяна след последното сливане.
// Така нищо не се губи: при спор между „изтрий“ и „промени“ печели промяната.
import type { RawItem } from './needs.ts';

export interface Entry {
  slug: string; servings: number; title?: string; titles?: Record<string, string>; items: string[]; itemsByLang?: Record<string, string[]>;
  raw?: RawItem[]; // съставките на български за избраните порции – за търсене в магазин
  at?: number; // кога е добавена или променена
  checked?: number[]; // отметнати редове (само в профила; в браузъра са в „shopping-checked“)
}
/** Състоянието при последното сливане: slug → at */
export type Base = Record<string, number>;

export const baseOf = (entries: readonly Entry[]): Base => Object.fromEntries(entries.map((e) => [e.slug, e.at ?? 0]));

export function mergeLists(local: readonly Entry[], remote: readonly Entry[], base: Base): Entry[] {
  const L = new Map(local.map((e) => [e.slug, e])), R = new Map(remote.map((e) => [e.slug, e]));
  const out: Entry[] = [];
  // редът от профила, после новите от браузъра – списъкът не се разбърква
  for (const slug of new Set([...R.keys(), ...L.keys()])) {
    const l = L.get(slug), r = R.get(slug), seen = Object.hasOwn(base, slug) ? base[slug] : undefined;
    if (l && r) out.push((l.at ?? 0) >= (r.at ?? 0) ? l : r);
    else { const one = (l ?? r)!; if (seen === undefined || (one.at ?? 0) > seen) out.push(one); } // липсва от едната страна: изтрита е, ако я е имало и не е променяна
  }
  return out;
}

/** При смяна на профила в същия браузър: остават само рецептите, които предишният профил още не е получил. */
export const notYetSaved = (local: readonly Entry[], base: Base): Entry[] => local.filter((e) => !Object.hasOwn(base, e.slug) || (e.at ?? 0) > base[e.slug]);
