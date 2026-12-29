// Какво от рецептата вижда помощникът. Едно място за страницата (page.ts) и за сървъра (cms/lib/assist): двете четат едно и също,
// а отпечатъкът v познава, ако текстът междувременно е променен.
import { mark, recipeMarks } from '../cook/session.ts';
import { splitContext, splitTips } from '../origin/index.ts';
import type { Ing } from '../../i18n/ingredients.ts';
import type { PartKey, StepText } from './types.ts';

type Item = string | { name: string; amount?: number; unit?: string; note?: string; scale?: boolean };
export interface Doc {
  title: string; description: string; intro?: string; context?: string; servings: number; ingredients: { items: Item[] }[];
  steps: { title?: string; text: string; why?: string; cue?: string; avoid?: string; time?: number }[];
  mise?: string[]; technique?: string; temperature?: string; balance?: string; tips?: string[]; mistakes?: string[]; substitutions?: string[]; plating?: string; serving?: string; storage?: string; allergens?: string[];
}
export const ingsOf = (d: Pick<Doc, 'ingredients'>): Ing[] =>
  d.ingredients.flatMap((g) => g.items.map((it): Ing => (typeof it === 'string' ? { n: it, s: false } : { a: it.amount, u: it.unit, n: it.name, o: it.note, s: (it.scale ?? true) && !!it.amount })));
export const stepsOf = (d: Pick<Doc, 'steps'>): StepText[] => d.steps.map((s) => ({ title: s.title ?? '', text: s.text, why: s.why ?? '', cue: s.cue ?? '', avoid: s.avoid ?? '', time: s.time ?? 0 }));
/** d – на езика на страницата, bg – оригиналът: бележките за снимките в съветите се познават по него */
export function partsOf(d: Doc, bg: Doc): [PartKey, string[]][] {
  const one = (s?: string) => (s?.trim() ? [s] : []);
  const all: [PartKey, string[]][] = [
    ['about', [...one(d.description), ...one(d.intro)]], ['mise', d.mise ?? []], ['technique', one(d.technique)], ['temperature', one(d.temperature)], ['balance', one(d.balance)],
    ['tips', splitTips(d.tips ?? [], bg.tips ?? []).tips], ['mistakes', d.mistakes ?? []], ['swaps', d.substitutions ?? []], ['plating', one(d.plating)], ['serving', one(d.serving)], ['storage', one(d.storage)],
    ['note', splitContext(d.context, bg.context).rest], // „Бележка“ в края на страницата: понякога е за безопасността
  ];
  return all.filter(([, v]) => v.length);
}
export function versionOf(l: 'bg' | 'en', d: Doc, bg: Doc): string {
  const ings = ingsOf(d).map((i) => [i.a ?? null, i.u ?? '', i.n, i.o ?? '', i.s]), steps = stepsOf(d).map((s) => [s.title, s.text, s.why, s.cue, s.avoid, s.time]);
  return mark(JSON.stringify([l, d.title, d.servings, ings, steps, partsOf(d, bg), d.allergens ?? []])) + recipeMarks({ steps: bg.steps, servings: bg.servings, ingredients: 0 }).rev;
}
