// ГЕНЕРИРАН ФАЙЛ от src/lib/shopping/merge.ts и src/lib/shopping/needs.ts – не се редактира тук. Обновяване: npm run shared
export interface RawItem { n: string; e?: string; a?: number; u?: string; slug?: string }
// Сливане на списъка за пазаруване от браузъра с този в профила. Чиста логика – тества се без браузър.
// Правилата: последната промяна на една рецепта печели; изтриване се пренася само ако рецептата не е променяна след последното сливане.
// Така нищо не се губи: при спор между „изтрий“ и „промени“ печели промяната.

export type Lang = 'bg' | 'en';
export type Names = Record<Lang, string>;
/** Оригиналният ред от рецептата, успореден на raw: номер на съставката, количество за base порции, уточнения. was – продуктът, който е заменен. */
export interface EntryLine { i: number; a?: number; eu?: string; o?: string; eo?: string; s?: 1; was?: Names }
export interface Entry {
  slug: string; servings: number; title?: string; titles?: Record<string, string>; items: string[]; itemsByLang?: Record<string, string[]>;
  raw?: RawItem[]; // съставките на български за избраните порции – за търсене в магазин
  at?: number; // кога е добавена или променена
  checked?: number[]; // отметнати редове (само в профила; в браузъра са в „shopping-checked“)
  // Следващите полета ги няма в записите отпреди „Общо“; такива записи продължават да работят
  id?: string; // партида: няма – главната за рецептата; „slug~2“ – втора, добавена нарочно; „menu:…“ – от друга функция (store-api.ts)
  label?: Partial<Names>; // откъде е партидата, напр. „Вторник, вечеря“
  base?: number; lines?: EntryLine[]; // порциите в рецептата и оригиналните количества: от тях се смята всичко
  got?: Record<string, number>; // купено количество по редове: ред → количество (г, мл или бройки)
}
/** Състоянието при последното сливане: партида → at */
export type Base = Record<string, number>;

export const idOf = (e: Pick<Entry, 'slug' | 'id'>): string => e.id ?? e.slug;
export const baseOf = (entries: readonly Entry[]): Base => Object.fromEntries(entries.map((e) => [idOf(e), e.at ?? 0]));

export function mergeLists(local: readonly Entry[], remote: readonly Entry[], base: Base): Entry[] {
  const L = new Map(local.map((e) => [idOf(e), e])), R = new Map(remote.map((e) => [idOf(e), e]));
  const out: Entry[] = [];
  // редът от профила, после новите от браузъра – списъкът не се разбърква
  for (const id of new Set([...R.keys(), ...L.keys()])) {
    const l = L.get(id), r = R.get(id), seen = Object.hasOwn(base, id) ? base[id] : undefined;
    if (l && r) out.push((l.at ?? 0) >= (r.at ?? 0) ? l : r);
    else { const one = (l ?? r)!; if (seen === undefined || (one.at ?? 0) > seen) out.push(one); } // липсва от едната страна: изтрита е, ако я е имало и не е променяна
  }
  return out;
}

/** При смяна на профила в същия браузър: остават само рецептите, които предишният профил още не е получил. */
export const notYetSaved = (local: readonly Entry[], base: Base): Entry[] => local.filter((e) => !Object.hasOwn(base, idOf(e)) || (e.at ?? 0) > base[idOf(e)]);

// ---------- ръчни редове, поправен текст и скрити редове ----------
// Не принадлежат на рецепта, затова са отделно („shopping-extra“). За всеки ред печели последната промяна; изтритото остава
// като белег (x), за да не се върне от друго устройство.
export interface Manual { t?: string; d?: 1; x?: 1; at: number }
export interface Edit { t?: string; h?: 1; at: number }
export interface Extra { v: 1; m: Record<string, Manual>; e: Record<string, Edit> }
export const emptyExtra = (): Extra => ({ v: 1, m: {}, e: {} });
export const EXTRA_MAX = 200, TEXT_MAX = 200;
const KEEP_MARK = 90 * 864e5; // белезите за изтрито се пазят 90 дни

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const time = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
export const oneLine = (v: unknown): string => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TEXT_MAX) : '');

/** Само познатите полета; повредена стойност дава празен запис, а не грешка */
export function readExtra(v: unknown, now: number): Extra {
  const out = emptyExtra();
  if (!isObj(v)) return out;
  const newest = (o: unknown) => (isObj(o) ? Object.entries(o).filter((x): x is [string, Record<string, unknown>] => isObj(x[1]) && !!x[0] && x[0].length <= 300 && x[0] !== '__proto__').sort((a, b) => time(b[1].at) - time(a[1].at)) : []);
  for (const [id, r] of newest(v.m).slice(0, EXTRA_MAX)) {
    const t = oneLine(r.t), at = Math.min(time(r.at), now);
    if (r.x || !t) { if (now - at < KEEP_MARK) out.m[id] = { x: 1, at }; } else out.m[id] = { t, ...(r.d ? { d: 1 } : {}), at };
  }
  for (const [k, r] of newest(v.e).slice(0, EXTRA_MAX)) {
    const t = oneLine(r.t), at = Math.min(time(r.at), now);
    if (t || r.h) out.e[k] = { ...(t ? { t } : {}), ...(r.h ? { h: 1 } : {}), at }; else if (now - at < KEEP_MARK) out.e[k] = { at };
  }
  return out;
}

export function mergeExtra(a: Extra, b: Extra): Extra {
  const one = <T extends { at: number }>(x: Record<string, T>, y: Record<string, T>): Record<string, T> => {
    const out: Record<string, T> = { ...y };
    for (const [k, v] of Object.entries(x)) if (!Object.hasOwn(out, k) || v.at >= out[k].at) out[k] = v;
    return Object.fromEntries(Object.entries(out).sort(([p], [q]) => (p < q ? -1 : 1)));
  };
  return { v: 1, m: one(a.m, b.m), e: one(a.e, b.e) };
}
/** Само промените след дадения момент – при друг профил в същия браузър */
export const extraSince = (x: Extra, since: number): Extra => {
  const f = <T extends { at: number }>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v.at > since));
  return { v: 1, m: f(x.m), e: f(x.e) };
};
export const sameExtra = (a: Extra, b: Extra): boolean => JSON.stringify(mergeExtra(a, a)) === JSON.stringify(mergeExtra(b, b));
