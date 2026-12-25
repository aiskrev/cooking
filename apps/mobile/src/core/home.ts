// Кои рецепти стоят на началния екран в даден момент: същите функции и същият ред като на сайта (UTC).
import type { HomeData, Summary } from './contract.ts';
import { indexForSlot, nextBoundary, pickForTime, slotAt } from '../shared/hero-rotation.ts';
import { featuredWindow, traditionalPair, typeEntry } from '../shared/featured-rotation.ts';

export interface HomePick { hero?: string; featured: string[]; traditional: string[]; christmas: { key: string; id: string }[]; types: { type: string; id: string }[] }
export function homeAt(home: HomeData, recipes: readonly Summary[], now: number): HomePick {
  const inHero = new Set(home.hero);
  const typed = recipes.filter((r) => inHero.has(r.id)).map((r) => ({ id: r.id, type: r.type }));
  const pools = home.traditional;
  return {
    hero: pickForTime(home.hero, now),
    featured: featuredWindow(now, home.featured.length).map((i) => home.featured[i]),
    traditional: pools.main.length + pools.other.length >= 2 ? traditionalPair(pools, now) : [],
    christmas: Object.entries(home.christmas).filter(([, l]) => l.length).map(([key, l]) => ({ key, id: l[indexForSlot(slotAt(now), l.length)] })),
    types: home.types.filter((type) => typed.some((r) => r.type === type)).map((type) => ({ type, id: typeEntry(typed, type, now)!.id })),
  };
}
export const nextChange = (now: number): number => nextBoundary(now);
/** Без интернет: само рецепти, чиято снимка е на устройството (мястото на липсващата заема следващата налична). */
export const onlyAvailable = (ids: readonly string[], ok: (id: string) => boolean, pool: readonly string[]): string[] => {
  const used = new Set(ids.filter(ok));
  const spare = pool.filter((id) => ok(id) && !used.has(id));
  return ids.map((id) => (ok(id) ? id : spare.shift())).filter((x): x is string => !!x);
};
