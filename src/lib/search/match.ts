// Отговаря ли една рецепта на условията от заявката и защо. Чиста логика – ползват я търсенето, „Изненадай ме“ и тестовете.
//
// „Без …“ се проверява по ВСИЧКИ съставки, етикетите, заглавието и – когато зад продукта стои алерген – по разпознатите алергени.
//   – има го в състава (дори като бульон, сос или мазнина) → рецептата се скрива;
//   – може да го има („по желание“, „или“, готов продукт с неизвестен състав) → остава, но накрая и с бележка „Проверете …“.
// Липсата на знак не е гаранция за алергия: това се казва до резултатите при всяко „без“.
import { conceptById } from './concepts.ts';
import { hasPhrase, stemsOf } from './vocab.ts';
import type { Constraints, Diet, SearchIndex, SearchRow, Term } from './types.ts';
import type { KitchenRecipe } from '../kitchen/index-build.ts';

export type Facts = Pick<KitchenRecipe, 'i' | 'n' | 'c' | 's' | 'm' | 'd' | 'f' | 'x'>;
export type Why =
  | { kind: 'time'; value: number } | { kind: 'servings'; value: number; exact: boolean }
  | { kind: 'include'; term: Term; line?: string } | { kind: 'exclude'; terms: Term[] }
  | { kind: 'cuisine' | 'difficulty' | 'dish' | 'method' | 'notMethod'; ids: string[] } | { kind: 'diet'; diet: Diet; tagged: boolean };
export interface Check { term: Term; line: string; why: 'optional' | 'either' | 'may' }
export interface Verdict { ok: boolean; sure: boolean; score: number; why: Why[]; checks: Check[] }
export interface Hit<T extends Facts = Facts> { r: T; v: Verdict }
/** Ръчните филтри на страницата за търсене – сравняват се по показваната стойност, както в Pagefind */
export type Manual = Partial<Record<'category' | 'cuisine' | 'difficulty' | 'method' | 'time' | 'tag', string>>;
/** Кое условие да се смени, когато няма резултат. „Без …“ е последно и винаги е отделно, изрично действие. */
export interface Option { key: string; kind: 'max' | 'min' | 'servings' | 'drop' | 'exclude' | 'filters'; value?: number }

/** Продуктите, които не влизат в режима на хранене */
export const DIET_BANS: Record<Diet, readonly string[]> = {
  lenten: ['meat', 'fish', 'seafood', 'dairy', 'butter', 'eggs', 'gelatine'],
  vegetarian: ['meat', 'fish', 'seafood', 'gelatine'],
  vegan: ['meat', 'fish', 'seafood', 'dairy', 'butter', 'eggs', 'gelatine', 'honey'],
};
const NO: Verdict = { ok: false, sure: false, score: 0, why: [], checks: [] };
const EMPTY: SearchRow = [[], [], [], [], ['', '', '']];

export function makeMatcher<T extends Facts>(idx: SearchIndex, recipes: readonly T[], timeLabel: (bucket: string) => string = (b) => b) {
  const num = new Map(idx.c.map((id, i) => [id, i] as const));
  const lineStems = new Map<number, string[]>(), tagStems = idx.t.map((x) => stemsOf(x[0]));
  const stems = (n: number) => { let s = lineStems.get(n); if (!s) lineStems.set(n, (s = stemsOf(idx.l[n][0]))); return s; };
  const level = (packed: readonly (string | number)[], c: number, from: number) => { for (let i = from; i < packed.length; i++) { const v = packed[i] as number; if (v >> 2 === c) return v & 3; } return 0; };

  /** Най-силното присъствие на продукта: 3 – самият той, 2 – в състава, 1 – възможно, 0 – няма знак */
  function presence(r: Facts, term: Term): { level: number; line?: string; why?: Check['why'] } {
    const row = idx.r[r.i] ?? EMPTY;
    if (term.id.startsWith('w:')) {
      const p = stemsOf(term.id.slice(2)); let may: { level: number; line?: string; why?: Check['why'] } | undefined;
      for (const n of row[0]) if (hasPhrase(stems(n), p)) { const l = idx.l[n]; if (!l[1]) return { level: 3, line: l[0] }; may ??= { level: 1, line: l[0], why: l[1] & 1 ? 'optional' : 'either' }; }
      if (hasPhrase(stemsOf(r.n), p) || row[1].some((t) => hasPhrase(tagStems[t], p))) return { level: 2, line: r.n };
      return may ?? { level: 0 };
    }
    const c = num.get(term.id), k = conceptById.get(term.id);
    if (c === undefined || !k) return { level: 0 };
    let best: { level: number; line?: string; why?: Check['why'] } = { level: 0 };
    for (const n of row[0]) { const l = idx.l[n], v = level(l, c, 2); if (v > best.level || (v === best.level && v && best.line?.endsWith(':'))) best = { level: v, line: l[0], ...(v === 1 ? { why: l[1] & 1 ? 'optional' as const : l[1] & 2 ? 'either' as const : 'may' as const } : {}) }; }
    if (best.level < 2 && (row[3].includes(c) || row[1].some((t) => level(idx.t[t], c, 1) > 1))) best = { level: best.level ? 3 : 2, line: r.n }; // етикет „свинско“ и „свинско или телешко“ в съставките – ястието е такова
    if (best.level < 2 && k.a?.some((a) => r.x.includes(a))) best = { level: 2, line: best.line };
    if (best.level < 2 && k.id === 'vegetables' && r.f.ingredient.includes('vegetables')) best = { level: 3 };
    return best;
  }

  function judge(r: Facts, c: Constraints): Verdict {
    const why: Why[] = [], checks: Check[] = [], row = idx.r[r.i];
    let score = 0;
    if (!row) return NO; // без данни за съставките нищо не се обещава
    if (c.maxMinutes !== undefined || c.minMinutes !== undefined) {
      if (!(r.m > 0)) return NO;
      if (c.maxMinutes !== undefined && (c.strict ? r.m >= c.maxMinutes : r.m > c.maxMinutes)) return NO;
      if (c.minMinutes !== undefined && (c.strict ? r.m <= c.minMinutes : r.m < c.minMinutes)) return NO;
      why.push({ kind: 'time', value: r.m });
    }
    if (c.servings !== undefined) {
      if (r.s < c.servings) return NO;
      why.push({ kind: 'servings', value: r.s, exact: r.s === c.servings });
      score += r.s === c.servings ? 25 : Math.max(0, 18 - 3 * (r.s - c.servings));
    }
    const some = (want: readonly string[] | undefined, have: readonly string[]) => !want?.length || want.some((x) => have.includes(x));
    if (!some(c.cuisine, r.f.cuisine) || !some(c.difficulty, r.f.difficulty) || !some(c.dish, r.f.dish)) return NO;
    const methods = [...row[2].map((m) => idx.m[m][0]), ...r.f.technique];
    if (!some(c.method, methods) || c.notMethod?.some((m) => methods.includes(m))) return NO;
    if (c.dish?.length) { why.push({ kind: 'dish', ids: c.dish.filter((x) => r.f.dish.includes(x)) }); if (r.f.dish.includes(c.dish[0])) score += 4; }
    if (c.cuisine?.length) why.push({ kind: 'cuisine', ids: c.cuisine.filter((x) => r.f.cuisine.includes(x)) });
    if (c.difficulty?.length) why.push({ kind: 'difficulty', ids: c.difficulty.filter((x) => r.f.difficulty.includes(x)) });
    if (c.method?.length) why.push({ kind: 'method', ids: c.method.filter((x) => methods.includes(x)) });
    if (c.notMethod?.length) why.push({ kind: 'notMethod', ids: [...c.notMethod] });
    for (const group of c.include ?? []) {
      let hit: { term: Term; line?: string; s: number } | undefined;
      for (const term of group) {
        const p = presence(r, term); if (p.level < 3) continue;
        const n = num.get(term.id), k = conceptById.get(term.id), words = stemsOf(term.id.slice(2));
        const inTitle = n !== undefined ? row[3].includes(n) : hasPhrase(stemsOf(r.n), words), main = !!k?.f && r.f.ingredient.includes(k.f);
        const first = row[0].slice(0, 3).some((l) => idx.l[l][0] === p.line), s = (inTitle ? 30 : 0) + (main ? 20 : 0) + (first ? 6 : 0);
        if (!hit || s > hit.s) hit = { term, line: p.line, s };
      }
      if (!hit) return NO;
      why.push({ kind: 'include', term: hit.term, ...(hit.line ? { line: hit.line } : {}) }); score += hit.s;
    }
    const doubt = (term: Term): boolean => { // false: рецептата отпада
      const p = presence(r, term);
      if (p.level >= 2) return false;
      if (p.level === 1 && !checks.some((x) => x.term.id === term.id)) checks.push({ term, line: p.line!, why: p.why! });
      return true;
    };
    if (c.diet) {
      if (!DIET_BANS[c.diet].every((id) => doubt({ id, label: conceptById.get(id)![idx.locale] }))) return NO;
      const tagged = r.f.diet.includes(c.diet); if (tagged) score += 40;
      why.push({ kind: 'diet', diet: c.diet, tagged });
    }
    if (c.exclude?.length) {
      if (!c.exclude.every(doubt)) return NO;
      const clean = c.exclude.filter((t) => !checks.some((x) => x.term.id === t.id));
      if (clean.length) why.push({ kind: 'exclude', terms: clean });
    }
    return { ok: true, sure: !checks.length, score, why, checks };
  }

  const values = (r: Facts): Record<keyof Manual, string[]> => {
    const row = idx.r[r.i] ?? EMPTY;
    return { category: [row[4][0]], cuisine: row[4][1] ? [row[4][1]] : [], difficulty: row[4][2] ? [row[4][2]] : [], method: row[2].map((m) => idx.m[m][1]), time: r.f.time.map(timeLabel), tag: row[1].map((t) => idx.t[t][0]) };
  };
  const fits = (r: Facts, m: Manual) => { const v = values(r); return (Object.keys(m) as Array<keyof Manual>).every((k) => !m[k] || v[k].includes(m[k]!)); };

  /** Сигурните първи, после по близост до заявката, после най-новите; при равенство – по заглавие */
  function search(c: Constraints, manual: Manual = {}): Array<Hit<T>> {
    const out: Array<Hit<T>> = [];
    for (const r of recipes) if (fits(r, manual)) { const v = judge(r, c); if (v.ok) out.push({ r, v }); }
    return out.sort((a, b) => Number(b.v.sure) - Number(a.v.sure) || b.v.score - a.v.score || (a.r.d < b.r.d ? 1 : a.r.d > b.r.d ? -1 : 0) || a.r.n.localeCompare(b.r.n, idx.locale));
  }
  /** Наличните стойности в ръчните филтри за тези резултати */
  function counts(hits: ReadonlyArray<Hit<T>>): Record<keyof Manual, Record<string, number>> {
    const out: Record<keyof Manual, Record<string, number>> = { category: {}, cuisine: {}, difficulty: {}, method: {}, time: {}, tag: {} };
    for (const { r } of hits) { const v = values(r); for (const k of Object.keys(out) as Array<keyof Manual>) for (const x of new Set(v[k])) out[k][x] = (out[k][x] ?? 0) + 1; }
    return out;
  }
  /** При нула: само промени, след които наистина има резултат */
  function relax(c: Constraints, manual: Manual = {}): Option[] {
    const out: Option[] = [], left = (x: Constraints, m = manual) => search(x, m);
    if (c.maxMinutes !== undefined || c.minMinutes !== undefined) {
      const { maxMinutes, minMinutes, strict, ...rest } = c, only = left({ ...rest, ...(minMinutes !== undefined && maxMinutes !== undefined ? { minMinutes, ...(strict ? { strict } : {}) } : {}) }).map((h) => h.r.m).filter((m) => m > 0);
      if (only.length) out.push(maxMinutes !== undefined ? { key: 'max', kind: 'max', value: Math.min(...only) } : { key: 'min', kind: 'min', value: Math.max(...only) });
    }
    if (c.servings !== undefined) { const { servings: _, ...rest } = c, s = left(rest).map((h) => h.r.s); if (s.length) out.push({ key: 'servings', kind: 'servings', value: Math.max(...s) }); }
    const drop = (key: string, x: Constraints) => { if (left(x).length) out.push({ key, kind: 'drop' }); };
    (c.include ?? []).forEach((g, i) => drop(`include:${g.map((t) => t.id).join()}`, { ...c, include: c.include!.filter((_, k) => k !== i) }));
    for (const id of c.cuisine ?? []) drop(`cuisine:${id}`, { ...c, cuisine: c.cuisine!.filter((x) => x !== id) });
    if (c.dish?.length) drop('dish', { ...c, dish: [] });
    if (c.difficulty?.length) drop('difficulty', { ...c, difficulty: [] });
    if (c.diet) { const { diet: _, ...rest } = c; drop('diet', rest); }
    if (Object.values(manual).some(Boolean) && left(c, {}).length) out.push({ key: 'filters', kind: 'filters' });
    for (const t of c.exclude ?? []) if (left({ ...c, exclude: c.exclude!.filter((x) => x.id !== t.id) }).length) out.push({ key: `exclude:${t.id}`, kind: 'exclude' });
    return out;
  }
  return { judge, presence, search, counts, relax, fits };
}
export type Matcher<T extends Facts = Facts> = ReturnType<typeof makeMatcher<T>>;
