// „Изненадай ме“ (F14): кои рецепти подхождат и коя да се покаже. Чиста логика; случайността идва отвън (rng), за да се проверява.
//
// Какво значи всеки избор – само по полета, които рецептата наистина има:
//   quick        общо време (подготовка + готвене + почивка) най-много 20 минути
//   traditional  рецептата е в колекцията „Традиционна българска кухня“
//   new          сред последно добавените: най-новата четвърт от рецептите, но не повече от 60; показва се датата
//   dessert      категория „Десерти“
//   guests       рецептата е поне за 6 порции и не е гарнитура
// Няколко избора важат заедно. Условията от текста („без гъби“, „италианска“) се проверяват от match.ts. За разлика от търсенето, тук рецепта,
// за която не е сигурно, че е без изключения продукт, изобщо не се предлага.
import type { Hit, Facts, Manual, Matcher } from './match.ts';
import type { Constraints } from './types.ts';

export const MOODS = ['quick', 'traditional', 'new', 'dessert', 'guests'] as const;
export type Mood = (typeof MOODS)[number];
export const QUICK = 20, GUESTS = 6, NEW_MAX = 60, RECENT = 40;

/** Последно добавените; при еднаква дата – в реда на каталога */
export function newest(recipes: readonly Facts[]): Set<string> {
  const byDate = [...recipes].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)), n = Math.min(NEW_MAX, Math.ceil(recipes.length / 4));
  return new Set(byDate.slice(0, n).map((r) => r.i));
}
export function fitsMood(r: Facts, mood: Mood, fresh: ReadonlySet<string>): boolean {
  switch (mood) {
    case 'quick': return r.m > 0 && r.m <= QUICK;
    case 'traditional': return r.f.style.includes('traditional');
    case 'new': return fresh.has(r.i);
    case 'dessert': return r.f.dish.includes('desserts');
    case 'guests': return r.s >= GUESTS && !r.f.dish.includes('sides');
  }
}
export interface Pool<T extends Facts> { sure: Array<Hit<T>>; /** отговарят, но за изключен продукт трябва проверка – не се предлагат */ doubtful: number }
export function pool<T extends Facts>(matcher: Pick<Matcher<T>, 'search'>, recipes: readonly T[], moods: readonly Mood[], c: Constraints = {}, manual: Manual = {}): Pool<T> {
  const fresh = newest(recipes), all = matcher.search(c, manual).filter((h) => moods.every((m) => fitsMood(h.r, m, fresh)));
  const sure = all.filter((h) => h.v.sure);
  return { sure, doubtful: all.length - sure.length };
}
/** Случайна рецепта, която не е предлагана наскоро. again – всички вече са показани и започваме отначало; only – няма друга. */
export function pick<T extends Facts>(hits: ReadonlyArray<Hit<T>>, recent: readonly string[], rng: () => number): { hit: Hit<T>; again: boolean; only: boolean } | undefined {
  if (!hits.length) return undefined;
  const one = (l: ReadonlyArray<Hit<T>>) => l[Math.min(l.length - 1, Math.max(0, Math.floor(rng() * l.length)))];
  if (hits.length === 1) return { hit: hits[0], again: recent.includes(hits[0].r.i), only: true };
  const fresh = hits.filter((h) => !recent.includes(h.r.i));
  if (fresh.length) return { hit: one(fresh), again: false, only: false };
  return { hit: one(hits.filter((h) => h.r.i !== recent[0])), again: true, only: false }; // не и същата два пъти подред
}
/** Новият списък с последните предложения (най-новото отпред). При започване отначало показаните от този избор се забравят. */
export function remember(recent: readonly string[], id: string, again: readonly string[] = []): string[] {
  return [id, ...recent.filter((x) => x !== id && !again.includes(x))].slice(0, RECENT);
}
/** Повреден или чужд запис → празен списък */
export const cleanRecent = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length < 200).slice(0, RECENT) : []);
