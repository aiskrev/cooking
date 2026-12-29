// „Себестойност и бюджет“ (F09): цените, въведени от човека, и сметката. Чиста логика без зависимости (тества се с node --test).
//   • пари – цели стотни (центове); количества – цели хилядни от мярката; деленето е с цели числа (BigInt), половинка нагоре;
//   • нуждите от всички рецепти се събират преди закръгляне към опаковки;
//   • различни валути не се събират (няма курс); изтекла цена не се ползва; непълното е „известна междинна сума“.

export const CURRENCIES = ['EUR', 'BGN', 'USD', 'GBP', 'CHF', 'RON'] as const;
export type Currency = (typeof CURRENCIES)[number];
export const PRICE_UNITS = ['g', 'kg', 'ml', 'l', 'pcs', 'clove', 'sprig', 'bunch', 'head', 'leaf', 'slice', 'tbsp', 'tsp', 'pinch'] as const;
export type PriceUnit = (typeof PRICE_UNITS)[number];
/** qty – хилядни от unit; cents – цена на опаковката в стотни; date, until – ГГГГ-ММ-ДД */
export interface Price { qty: number; unit: PriceUnit; cents: number; cur: Currency; shop?: string; date: string; until?: string; name?: string }
/** prices и have са по ключ на нуждата („flour|g“); have – колко има вкъщи, в хилядни от мярката на нуждата */
export interface Store { v: 1; prices: Record<string, Price>; have: Record<string, number> }
export const emptyStore = (): Store => ({ v: 1, prices: {}, have: {} });
export const MAX = { cents: 10_000_000, qty: 1_000_000_000, entries: 2000 };

const decimal = (s: string, places: number): number | null => {
  const m = new RegExp(`^(\\d{1,9})(?:[.,](\\d{1,${places}}))?$`).exec(s.replace(/[\s\u00a0\u202f]/g, ''));
  return m ? Number(m[1]) * 10 ** places + Number((m[2] ?? '').padEnd(places, '0')) : null;
};
/** „2“, „2,5“, „2.00“ → стотни; повече от два знака или нула – не е цена */
export const parseMoney = (s: string): number | null => { const n = decimal(s, 2); return n !== null && n > 0 && n <= MAX.cents ? n : null; };
/** „500“, „0,75“ → хилядни */
export const parseQty = (s: string): number | null => { const n = decimal(s, 3); return n !== null && n > 0 && n <= MAX.qty ? n : null; };

/** Колко хилядни от мярката на нуждата има в опаковката; null – мерките не се сравняват (г с мл, брой с грамове) */
export function packIn(unit: string, p: Pick<Price, 'qty' | 'unit'>): { num: number; den: number } | null {
  if (p.unit === unit) return { num: p.qty, den: 1 };
  if ((p.unit === 'kg' && unit === 'g') || (p.unit === 'l' && unit === 'ml')) return { num: p.qty * 1000, den: 1 };
  const spoon = unit === 'tbsp' ? 15 : unit === 'tsp' ? 5 : 0;
  if (spoon && (p.unit === 'ml' || p.unit === 'l')) return { num: p.qty * (p.unit === 'l' ? 1000 : 1), den: spoon };
  return null;
}
/** Мерките, в които може да се въведе опаковка за тази нужда; първата е предложената */
export function unitsFor(unit: string): PriceUnit[] {
  if (unit === 'g') return ['g', 'kg'];
  if (unit === 'ml') return ['ml', 'l'];
  if (unit === 'tbsp' || unit === 'tsp') return [unit, 'ml', 'l'];
  return (PRICE_UNITS as readonly string[]).includes(unit) ? [unit as PriceUnit] : ['pcs'];
}

const divRound = (a: bigint, b: bigint) => (a * 2n + b) / (b * 2n);
const divCeil = (a: bigint, b: bigint) => (a + b - 1n) / b;

/** milli – нужното в хилядни от unit (за всички рецепти заедно); без milli – редът е без точно количество */
export interface Need { key: string; name: string; unit: string; milli?: number }
export type Status = 'ok' | 'noprice' | 'expired' | 'unit' | 'noamount';
export interface Line extends Need { status: Status; price?: Price; used?: number; packs?: number; buy?: number; have?: number; cur?: Currency }
export interface Sum { cur: Currency; used: number; buy: number; count: number }
export interface Estimate {
  lines: Line[]; sums: Sum[]; missing: Line[];
  complete: boolean; // всяка позиция има цена и всичко е в една валута
  perPortion?: number; // само при една валута; от стойността на използваното
}

export const expired = (p: Price, today: string): boolean => !!p.until && p.until < today;

/** Един и същ продукт в една и съща мярка се събира, преди да се закръгли към опаковки */
export function addUp(needs: readonly Need[]): Need[] {
  const map = new Map<string, Need>();
  for (const n of needs) {
    const old = map.get(n.key);
    if (!old) map.set(n.key, { ...n });
    else if (n.milli !== undefined) old.milli = (old.milli ?? 0) + n.milli;
  }
  return [...map.values()];
}

export function estimate(needs: readonly Need[], store: Store, today: string, portions?: number): Estimate {
  const lines: Line[] = addUp(needs).map((n): Line => {
    if (n.milli === undefined) return { ...n, status: 'noamount' };
    const price = store.prices[n.key], have = store.have[n.key];
    if (!price) return { ...n, status: 'noprice', ...(have ? { have } : {}) };
    if (expired(price, today)) return { ...n, status: 'expired', price, ...(have ? { have } : {}) };
    const pack = packIn(n.unit, price);
    if (!pack) return { ...n, status: 'unit', price };
    const need = BigInt(n.milli) * BigInt(pack.den), size = BigInt(pack.num), cents = BigInt(price.cents);
    const left = BigInt(Math.max(0, n.milli - (have ?? 0))) * BigInt(pack.den);
    const packs = Number(divCeil(left, size));
    return { ...n, status: 'ok', price, cur: price.cur, used: Number(divRound(cents * need, size)), packs, buy: packs * price.cents, ...(have ? { have } : {}) };
  });
  const sums = CURRENCIES.flatMap((cur): Sum[] => {
    const l = lines.filter((x) => x.status === 'ok' && x.cur === cur);
    return l.length ? [{ cur, used: l.reduce((s, x) => s + x.used!, 0), buy: l.reduce((s, x) => s + x.buy!, 0), count: l.length }] : [];
  });
  const missing = lines.filter((x) => x.status !== 'ok'), complete = !!lines.length && !missing.length && sums.length === 1;
  return { lines, sums, missing, complete, ...(sums.length === 1 && portions ? { perPortion: Number(divRound(BigInt(sums[0].used), BigInt(Math.round(portions)))) } : {}) };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const validDate = (s: unknown): s is string => typeof s === 'string' && DATE.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const int = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) > 0 && (v as number) <= max;
const text = (v: unknown, n: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined);
const safeKey = (k: string) => k.length <= 200 && !['__proto__', 'constructor', 'prototype'].includes(k) && k.includes('|');

export function readPrice(v: unknown): Price | null {
  const p = v as Price;
  if (!p || typeof p !== 'object' || !int(p.qty, MAX.qty) || !int(p.cents, MAX.cents) || !PRICE_UNITS.includes(p.unit) || !CURRENCIES.includes(p.cur) || !validDate(p.date)) return null;
  const shop = text(p.shop, 60), name = text(p.name, 120);
  return { qty: p.qty, unit: p.unit, cents: p.cents, cur: p.cur, date: p.date, ...(validDate(p.until) ? { until: p.until } : {}), ...(shop ? { shop } : {}), ...(name ? { name } : {}) };
}
/** Повреден запис се пропуска, останалото остава. dropped – колко са пропуснати. */
export function readStore(v: unknown): { store: Store; dropped: number } {
  const s = v as Store, store = emptyStore(); let dropped = 0;
  if (!s || typeof s !== 'object' || s.v !== 1) return { store, dropped: v === undefined ? 0 : 1 };
  for (const [k, p] of Object.entries(s.prices ?? {}).slice(0, MAX.entries)) { const ok = safeKey(k) ? readPrice(p) : null; if (ok) store.prices[k] = ok; else dropped++; }
  for (const [k, n] of Object.entries(s.have ?? {}).slice(0, MAX.entries)) { if (safeKey(k) && int(n, MAX.qty)) store.have[k] = n; else dropped++; }
  return { store, dropped };
}
/** Внесеният файл се добавя към записаното; при еднакъв продукт печели внесеното */
export const mergeStore = (a: Store, b: Store): Store => ({ v: 1, prices: { ...a.prices, ...b.prices }, have: { ...a.have, ...b.have } });
