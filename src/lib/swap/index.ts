// Заместители на продуктите (F08) – общият малък интерфейс: видове и личният избор на човека. Без зависимости и без страница.
//   • В браузъра: activeSwaps(recipeId) и събитието 'recipe:swapped' са в src/scripts/swap-store.ts.
//   • Списъкът за пазаруване прилага замените сам (src/lib/shopping/store-api.ts); хранителни стойности и цена – по to.key и a, ако a я има.
//   • Кой заместител се предлага и къде се решава при сглобяване: src/lib/swap/rules.ts, данни – src/lib/swap/swaps.json, описание – docs/SWAPS.md.
export type Lang = 'bg' | 'en';
export interface Names { bg: string; en: string }
/** Пропорция: a единици u (eu – на английски) за всички порции на рецептата-източник. Пише се само когато я има в източника. */
export interface Ratio { a: number; u: string; eu: string }
export const USES = ['saute', 'fry', 'boil', 'bake', 'dough', 'cream', 'sauce', 'finish'] as const;
export type Use = (typeof USES)[number];
/** checked – проверена от редактор; recipe – от текста на самата рецепта; suggestion – чака редактор */
export type State = 'checked' | 'recipe' | 'suggestion';
export const NOTES = ['taste', 'texture', 'effect', 'limits'] as const;
export type Note = (typeof NOTES)[number];
/** allergens – само когато разпознаването по име греши (растителното мляко не е млечен продукт); иначе се смятат от името */
export interface RecipeSwap { recipe: string; text: string; from: string[]; to: (Names & { ratio?: Ratio; share?: number; allergens?: string[] })[] }
export interface GeneralSwap extends Partial<Record<Note, Names>> {
  from: string; to: Names; fits: Use[]; not?: (Names & { use: Use })[]; ratio: Ratio | null;
  allergens?: string[]; state: 'checked' | 'suggestion'; source: string | null; checked: string | null; by?: string;
}
export interface SwapData { extracted: string; recipes: RecipeSwap[]; suggestions: GeneralSwap[]; words: Record<string, Names> }

export const str = (x: unknown, n = 400): x is string => typeof x === 'string' && !!x.trim() && x.length <= n;
export const names = (x: unknown): x is Names => !!x && str((x as Names).bg) && str((x as Names).en) && !/[а-я]/i.test((x as Names).en);
export interface Product extends Names { key: string }
export interface Option {
  id: string; to: Product; state: State; al: string[]; maybe: string[];
  q?: Ratio; share?: number; text?: Names; source?: string; notes: Partial<Record<Note, Names>>; checked?: string;
}
export interface RowOptions { i: number; from: Product; steps: Record<Lang, number[]>; al: string[]; opts: Option[]; not: { to: Names; why: Names }[] }

// ---------- Личният избор ----------
/** Активна замяна. a, u, eu – количество на новия продукт за base порции (липсва, когато източникът не го дава); rest – каква част от стария остава. */
export interface ActiveSwap { i: number; id: string; from: Product; to: Product & { al: string[] }; base: number; a?: number; u?: string; eu?: string; rest?: number }
export interface Saved { v: 1; at: number; items: ActiveSwap[] }

const prod = (x: unknown): x is Product => names(x) && str((x as Product).key, 200);
/** Повреден или непознат запис се пропуска; останалите остават */
export function readSaved(v: unknown): ActiveSwap[] {
  const l = (v as Saved)?.v === 1 && Array.isArray((v as Saved).items) ? (v as Saved).items : [], seen = new Set<number>(), out: ActiveSwap[] = [];
  for (const x of l) {
    if (!x || !Number.isInteger(x.i) || x.i < 0 || x.i > 300 || seen.has(x.i) || !str(x.id, 500) || !prod(x.from) || !prod(x.to) || !(x.base >= 1)) continue;
    if ((x.a !== undefined && !(Number.isFinite(x.a) && x.a > 0)) || (x.rest !== undefined && !(x.rest > 0 && x.rest < 1))) continue;
    seen.add(x.i); out.push({ ...x, to: { ...x.to, al: Array.isArray(x.to.al) ? x.to.al.filter((a) => str(a, 60)) : [] } });
  }
  return out;
}
export type Refusal = 'cycle' | 'same';
/** Замяната винаги е спрямо оригиналния продукт, затова верига няма. Отказва се само кръг: A вместо B и едновременно B вместо A. */
export function refuse(list: readonly ActiveSwap[], row: RowOptions, o: Option): Refusal | null {
  const rest = list.filter((x) => x.i !== row.i);
  if (list.some((x) => x.i === row.i && x.id === o.id)) return 'same';
  return o.to.key !== row.from.key && rest.some((x) => x.from.key === o.to.key && x.to.key === row.from.key && x.from.key !== x.to.key) ? 'cycle' : null;
}
export function choose(list: readonly ActiveSwap[], row: RowOptions, o: Option, base: number): ActiveSwap[] {
  if (refuse(list, row, o)) return [...list];
  const x: ActiveSwap = { i: row.i, id: o.id, from: row.from, to: { ...o.to, al: o.al }, base, ...(o.q ? { a: o.q.a, u: o.q.u, eu: o.q.eu } : {}), ...(o.share ? { rest: 1 - o.share } : {}) };
  return [...list.filter((y) => y.i !== row.i), x].sort((a, b) => a.i - b.i);
}
export const undo = (list: readonly ActiveSwap[], i?: number): ActiveSwap[] => (i === undefined ? [] : list.filter((x) => x.i !== i));
/** Замени, които вече не отговарят на рецептата (сменен ред или отпаднала възможност), не се прилагат мълчаливо */
export function stillValid(list: readonly ActiveSwap[], rows: readonly RowOptions[]): { ok: ActiveSwap[]; gone: ActiveSwap[] } {
  const ok: ActiveSwap[] = [], gone: ActiveSwap[] = [];
  for (const x of list) { const r = rows.find((y) => y.i === x.i); (r && r.from.key === x.from.key && r.from.bg === x.from.bg && r.opts.some((o) => o.id === x.id && o.to.bg === x.to.bg) ? ok : gone).push(x); }
  return { ok, gone };
}

// ---------- Списък за пазаруване и „Какво имам“ ----------
/** Както го очаква src/lib/shopping/entry.ts. С lines (съставките на български) се пропускат замени за ред, който вече е друг. Количество има само ако източникът го дава; rest – частта от оригинала, която пак трябва. */
export const forShopping = (list: readonly ActiveSwap[], servings: number, lines?: readonly { n: string }[]) =>
  list.filter((x) => !lines || lines[x.i]?.n === x.from.bg).map((x) => ({ i: x.i, bg: x.to.bg, en: x.to.en, s: x.a !== undefined, ...(x.a !== undefined ? { a: (x.a * servings) / x.base, u: x.u, eu: x.eu } : {}), ...(x.rest ? { rest: x.rest } : {}) }));
interface Index { names: string[]; ids: number[]; recipes: { i: string; k: number[] }[] }
/** Индексът с личните замени: липсващите се смятат по новия продукт. При частична замяна оригиналът пак трябва и не се маха. */
export function withSwaps<T extends Index>(ix: T, l: Lang, swaps: (id: string) => readonly ActiveSwap[]): T {
  const ns = [...ix.names], ids = [...ix.ids]; let next = Math.max(-1, ...ids) + 1, touched = false;
  const recipes = ix.recipes.map((r) => {
    const list = swaps(r.i).filter((x) => !x.rest && ix.names[r.k[x.i]] === x.from[l].toLowerCase()); if (!list.length) return r;
    const k = [...r.k]; touched = true;
    for (const x of list) { const n = x.to[l].toLowerCase(); let at = ns.indexOf(n); if (at < 0) { at = ns.push(n) - 1; ids.push(next++); } k[x.i] = at; }
    return { ...r, k };
  });
  return touched ? { ...ix, names: ns, ids, recipes } : ix;
}
