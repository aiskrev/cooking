// Списък за пазаруване. Всяка рецепта пази своя принос (партида) отделно; общите редове се смятат при показване.
// Събира се само при еднакъв ключ на продукта (k – общ за BG и EN) и съвместими единици: г↔кг, мл↔л, иначе само същата единица.
import type { Ingredient, Locale } from './contract.ts';
import { formatAmount, nice, unitLabel } from '../shared/quantities.ts';

export interface Batch {
  id: string; recipeId: string; servings: number; base: number; portions: number; // portions: колко пъти е добавена (още една партида)
  titles: Partial<Record<Locale, string>>; lines: Partial<Record<Locale, Ingredient[]>>;
  entry?: string; // само за партида от профила (F19), която не е главната за рецептата: „tarator~2“, „menu:…“
}
export interface Manual { id: string; text: string }
/** Редакция на ред от собственика: пази се отделно и не се губи при промяна на порциите. */
export type Edits = Record<string, { text?: string; hidden?: boolean }>;
export interface Row { key: string; text: string; sources: { batchId: string; recipeId: string; title: string }[]; manual: boolean; edited: boolean }

const UNIT: Record<string, [string, number]> = { 'г': ['g', 1], g: ['g', 1], 'кг': ['g', 1000], kg: ['g', 1000], 'мл': ['ml', 1], ml: ['ml', 1], 'л': ['ml', 1000], L: ['ml', 1000], l: ['ml', 1000] };
const LABEL: Record<Locale, Record<string, [string, string]>> = { bg: { g: ['г', 'кг'], ml: ['мл', 'л'] }, en: { g: ['g', 'kg'], ml: ['ml', 'L'] } };

export const scaled = (i: Ingredient, factor: number): number | undefined => (i.a !== undefined && i.s && factor !== 1 ? nice(i.a * factor, i.u ?? '') : i.a);

/**
 * Редът на списъка, в който влиза съставка at. Без ключ или без количество („сол на вкус“): отделен ред за всяка рецепта.
 * Единицата за ключа е винаги от един и същ език.
 */
export function rowKey(b: Batch, at: number, i: Ingredient): string {
  const u = ((b.lines.bg ?? b.lines.en ?? [])[at] ?? i).u;
  return i.k && i.a !== undefined ? `${i.k}|${UNIT[u ?? '']?.[0] ?? (u ?? '')}` : `${b.entry ?? b.recipeId}|${at}`;
}

interface Sum { key: string; name: string; note?: string; dim?: string; unit?: string; amount?: number; sources: Row['sources'] }
export function rows(batches: readonly Batch[], manual: readonly Manual[], edits: Edits, locale: Locale): Row[] {
  const map = new Map<string, Sum>();
  for (const b of batches) {
    const lines = b.lines[locale] ?? b.lines.bg ?? b.lines.en ?? [];
    const stable = b.lines.bg ?? lines;
    const source = { batchId: b.id, recipeId: b.recipeId, title: b.titles[locale] ?? b.titles.bg ?? b.titles.en ?? b.recipeId };
    lines.forEach((i, at) => {
      const u = (stable[at] ?? i).u;
      const dim = UNIT[u ?? ''];
      const amount = scaled(i, b.servings / b.base);
      const key = rowKey(b, at, i);
      const add = amount === undefined ? undefined : amount * (dim ? dim[1] : 1) * b.portions;
      const s = map.get(key);
      if (s) { if (add !== undefined) s.amount = (s.amount ?? 0) + add; if (!s.sources.some((x) => x.batchId === b.id)) s.sources.push(source); } else map.set(key, { key, name: i.n, note: i.o, dim: dim?.[0], unit: i.u, amount: add, sources: [source] });
    });
  }
  const out: Row[] = [];
  for (const s of map.values()) {
    if (edits[s.key]?.hidden) continue;
    const text = edits[s.key]?.text ?? line(s, locale);
    out.push({ key: s.key, text, sources: s.sources, manual: false, edited: edits[s.key]?.text !== undefined });
  }
  for (const m of manual) out.push({ key: `m:${m.id}`, text: m.text, sources: [], manual: true, edited: false });
  return out;
}

function line(s: Sum, locale: Locale): string {
  let amount = s.amount, unit = s.unit;
  if (amount !== undefined && s.dim) {
    const [small, large] = LABEL[locale][s.dim];
    [amount, unit] = amount >= 1000 ? [Math.round(amount / 10) / 100, large] : [Math.round(amount), small];
    // 1,25 кг с две цифри: formatAmount показва ¼ и ½, а останалото с една – тук точността е важна
    if (unit === large && Math.round(amount * 10) !== amount * 10) return finish(`${String(amount).replace('.', locale === 'bg' ? ',' : '.')} ${large}`, s);
  }
  return finish([amount === undefined ? '' : formatAmount(locale, amount), unitLabel(locale, unit, amount)].filter(Boolean).join(' '), s);
}
const finish = (q: string, s: Sum) => [q, s.name].filter(Boolean).join(' ') + (s.note ? ` (${s.note})` : '');

export const asText = (title: string, list: readonly Row[], checked: ReadonlySet<string>): string =>
  [title, '', ...list.filter((r) => !checked.has(r.key)).map((r) => `• ${r.text}`)].join('\n');
