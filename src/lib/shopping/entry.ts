// Създаване и промяна на запис в списъка за пазаруване. Чиста логика; показването на реда (ingredientLine, nice) се подава отвън,
// за да се тества без Astro. Количествата се пазят такива, каквито са в рецептата; порциите се прилагат чак при смятане.
import { idOf, type Entry, type EntryLine, type Lang, type Names } from './merge.ts';
import { linesOf } from './combine.ts';
import type { RawItem } from './needs.ts';

/** Съставка от рецептата (както в JSON на страницата, src/i18n/ingredients.ts) */
export interface Ing { a?: number; u?: string; n: string; o?: string; s: boolean }
export interface RecipeData { id: string; servings: number; titles: Partial<Record<Lang, string>>; lines: Partial<Record<Lang, Ing[]>> }
/** Заменен продукт на мястото на съставка i (F08). Количеството е за порциите в рецептата; u и eu са мярката на двата езика.
 *  rest – частта от оригинала, която пак трябва („половината масло“): тогава редовете са два. */
export interface Swap { i: number; bg: string; en?: string; a?: number; u?: string; eu?: string; o?: string; eo?: string; s?: boolean; rest?: number }
export interface Format { line: (l: Lang, ing: Ing, factor: number) => string; nice: (v: number, unit: string) => number }
export const MAX_SERVINGS = 99;
const LANGS = ['bg', 'en'] as const;

const portions = (n: number) => Math.min(MAX_SERVINGS, Math.max(1, Math.round(n) || 1));

/** Нов запис за рецептата. items – номера на съставки или заменени продукти; без items – всички. */
export function makeEntry(r: RecipeData, o: { servings: number; items?: readonly (number | Swap)[]; id?: string; label?: Partial<Names> }, now: number, f: Format): Entry {
  const main = r.lines.bg ?? r.lines.en ?? [], pick = o.items ?? main.map((_, i) => i), seen = new Set<number>();
  const rows = pick.flatMap((x) => {
    const i = typeof x === 'number' ? x : x.i, own = main[i];
    if (!own || seen.has(i)) return [];
    seen.add(i);
    const en = r.lines.en?.[i];
    if (typeof x === 'number') return [{ i, bg: own, en, was: undefined as Names | undefined }];
    const s = x.s ?? own.s;
    const part = (o: Ing): Ing => (o.a === undefined ? o : { ...o, a: o.a * x.rest! });
    const left = x.rest && x.rest > 0 && x.rest < 1 ? [{ i, bg: part(own), en: en && part(en), was: undefined as Names | undefined }] : [];
    return [...left, { i, bg: { n: x.bg, a: x.a, u: x.u, o: x.o, s } as Ing, en: { n: x.en ?? x.bg, a: x.a, u: x.eu ?? x.u, o: x.eo, s } as Ing, was: { bg: own.n, en: en?.n ?? own.n } }];
  });
  const e: Entry = {
    slug: r.id, servings: portions(o.servings), titles: Object.fromEntries(LANGS.flatMap((l) => (r.titles[l] ? [[l, r.titles[l]!]] : []))), items: [], at: now,
    ...(o.id && o.id !== r.id ? { id: o.id } : {}), ...(o.label ? { label: o.label } : {}), base: r.servings,
    raw: rows.map(({ bg, en }): RawItem => ({ n: bg.n, ...(en ? { e: en.n } : {}), ...(bg.a !== undefined ? { a: bg.a } : {}), ...(bg.u ? { u: bg.u } : {}) })),
    lines: rows.map(({ i, bg, en, was }): EntryLine => ({ i, ...(bg.a !== undefined ? { a: bg.a } : {}), ...(en?.u && en.u !== bg.u ? { eu: en.u } : {}), ...(bg.o ? { o: bg.o } : {}), ...(en?.o ? { eo: en.o } : {}), ...(bg.s ? { s: 1 as const } : {}), ...(was ? { was } : {}) })),
  };
  return withServings(e, e.servings, now, f);
}

/** Същата партида за друг брой порции: редовете се смятат от оригинала, затова 4 → 6 → 4 връща същото. Записи без оригинал не се променят. */
export function withServings(e: Entry, servings: number, now: number, f: Format): Entry {
  const { raw, lines, base } = e;
  if (!raw || !lines || !base || raw.length !== lines.length) return e;
  const n = portions(servings), k = n / base;
  const at = (l: Lang) => lines.map((x, p) => f.line(l, l === 'bg' ? { n: raw[p].n, a: x.a, u: raw[p].u, o: x.o, s: !!x.s } : { n: raw[p].e ?? raw[p].n, a: x.a, u: x.eu ?? raw[p].u, o: x.eo, s: !!x.s }, k));
  const bg = at('bg'), en = raw.every((r) => r.e) ? at('en') : undefined;
  return {
    ...e, servings: n, at: now, items: bg, itemsByLang: { bg, ...(en ? { en } : {}) },
    raw: raw.map((r, p) => ({ ...r, ...(lines[p].a !== undefined ? { a: lines[p].s && k !== 1 ? f.nice(lines[p].a! * k, r.u ?? '') : lines[p].a } : {}) })),
  };
}
export const canScale = (e: Entry): boolean => !!e.lines && !!e.base && e.raw?.length === e.lines.length && e.lines.some((x) => x.s && x.a !== undefined);

/** Новата версия на същата партида получава отметките и купеното от старата – по номер на съставката, а при стар запис по името ѝ. */
export function carryOver(old: Entry, next: Entry, checked: ReadonlySet<string>): { entry: Entry; checked: Set<string> } {
  const marks = new Set(checked), id = idOf(next), got: Record<string, number> = {};
  const from = linesOf(old, checked), to = linesOf(next), done: string[] = [];
  const same = (p: number, q: number) => (old.lines && next.lines ? old.lines[p].i === next.lines[q].i && from[p].key === to[q].key : from[p].key === to[q].key);
  const used = new Set<number>();
  for (const x of to) {
    const p = from.findIndex((y, i) => !used.has(i) && same(i, x.pos));
    if (p < 0) continue;
    used.add(p);
    const y = from[p], ticked = [y.id, `${idOf(old)}::${old.items[p]}`, `${idOf(old)}::${y.text.bg}`].some((k) => checked.has(k));
    if (ticked) done.push(x.id);
    if (y.got && x.n !== undefined) got[x.pos] = y.got;
  }
  for (const k of marks) if (k.startsWith(`${id}::`)) marks.delete(k);
  for (const k of done) marks.add(k);
  const { got: _g, ...rest } = next;
  return { entry: { ...rest, ...(Object.keys(got).length ? { got } : {}) }, checked: marks };
}

/** Съставките на партидата като номера и замени – за добавяне към вече избраните */
export const itemsOf = (e: Entry): (number | Swap)[] | null =>
  !e.lines || e.raw?.length !== e.lines.length ? null
    : e.lines.map((x, p) => (x.was ? { i: x.i, bg: e.raw![p].n, ...(e.raw![p].e ? { en: e.raw![p].e } : {}), a: x.a, u: e.raw![p].u, eu: x.eu, o: x.o, eo: x.eo, s: !!x.s } : x.i));

/** Стар запис (без оригинал): кои съставки на рецептата са в него, по име */
export const itemsByName = (e: Entry, r: RecipeData): number[] => {
  const names = new Set((e.raw ?? []).map((x) => x.n)), texts = [...(e.itemsByLang?.bg ?? e.items), ...(e.itemsByLang?.en ?? [])];
  return (r.lines.bg ?? r.lines.en ?? []).flatMap((x, i) => (names.has(x.n) || (!names.size && texts.some((t) => t.includes(x.n) || (r.lines.en?.[i] && t.includes(r.lines.en[i].n)))) ? [i] : []));
};
