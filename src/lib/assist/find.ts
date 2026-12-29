// Намиране в рецептата: за кой продукт е въпросът и кои изречения говорят за търсеното. Думите се свеждат до основа със същите правила като в търсенето.
import { conceptById } from '../search/concepts.ts';
import { PRODUCTS } from '../search/words.ts';
import { hasPhrase, stem, stemsOf } from '../search/vocab.ts';
import { TECHNIQUES } from '../guides/registry.ts';
import { sentences } from '../origin/index.ts';
import { isProductKey, productOf } from '../shopping/needs.ts';
import { mentionOf } from '../swap/rules.ts';
import type { Ctx, Lang, Part, PartKey, Ref } from './types.ts';
import { STOP, TECH_EN, TECH_NAME } from './words.ts';

// ---------- продукти ----------
const CONCEPT_STEMS = [...PRODUCTS].map(([w, id]) => ({ id, w: stemsOf(w) })).filter((x) => x.w.length).sort((a, b) => b.w.length - a.w.length);
/** Понятията във въпроса; по-дългият израз печели: „кисело мляко“ не е и „мляко“ */
export function conceptsIn(q: string): string[] {
  let s = stemsOf(q); const out: string[] = [];
  for (const { id, w } of CONCEPT_STEMS) if (hasPhrase(s, w)) { out.push(id); const at = s.findIndex((_, i) => w.every((x, k) => s[i + k] === x)); s = s.map((x, i) => (i >= at && i < at + w.length ? '\u0000' : x)); }
  return [...new Set(out)];
}
/** Думата, с която стъпките наричат продукта */
export function mention(c: Pick<Ctx, 'l' | 'page' | 'ings' | 'swap'>, i: number): RegExp | null {
  const w = c.page.rows[i]?.w ?? ''; if (!w) return null;
  const key = c.swap.rows.find((r) => r.i === i)?.key ?? 'x', n = c.ings[i]!.n;
  return mentionOf(key, { bg: n, en: n }, { [key]: { bg: w, en: w } }, c.l);
}
/** Редовете, за които е въпросът: първо по името, после по понятието („месото“ → агнешкото) */
export function rowsIn(c: Ctx, q: string): number[] {
  const own = new Set(stemsOf(q)), cs = conceptsIn(q);
  // „масло“ започва като „мас“: ред с друго понятие от търсеното не е за този въпрос
  const other = (i: number) => { const r = c.page.rows[i]!, k = [...r.c, ...(r.m ?? [])]; return cs.length > 0 && k.length > 0 && !k.some((x) => cs.includes(x)); };
  const named = c.ings.flatMap((ing, i) => (mention(c, i)?.test(q) && !other(i) ? [{ i, n: stemsOf(ing.n).filter((w) => own.has(w)).length }] : []));
  if (named.length) { const top = Math.max(...named.map((x) => x.n)); return named.filter((x) => x.n === top).map((x) => x.i); }
  return c.page.rows.flatMap((r, i) => (cs.some((x) => r.c.includes(x)) ? [i] : []));
}
const strip = (w: string) => w.replace(/(?:ите|ата|ето|ото|ъта|ът|та|то|те|а)$/u, '');
/** Познат продукт, който рецептата няма: как да го наречем в отговора. null – думите не са на познат продукт или рецептата го има */
export function absentProduct(c: Ctx, q: string): string | null {
  if (rowsIn(c, q).length) return null;
  const has = new Set(c.swap.rows.map((r) => r.key)), w = q.toLowerCase().match(/\p{L}+/gu) ?? [];
  const known = (words: string[]): { key: string; name: string } | null => {
    if (words.every((x) => STOP.has(x))) return null;
    if (c.l === 'en') { const s = words.join('-'); for (const k of [s, s.replace(/ies$/, 'y'), s.replace(/es$/, ''), s.replace(/s$/, ''), `${s}s`]) if (isProductKey(k)) return { key: k, name: words.join(' ') }; return null; }
    for (const v of [words.join(' '), words.map(strip).join(' '), `${strip(words.join(' '))}а`, `${strip(words.join(' '))}о`, `${strip(words.join(' '))}и`]) { const p = productOf(v); if (p && !p.key.startsWith('x:')) return { key: p.key, name: p.bg }; }
    return null;
  };
  for (const n of [3, 2, 1]) for (let i = 0; i + n <= w.length; i++) { const p = known(w.slice(i, i + n)); if (p) { if (has.has(p.key)) return null; const own = conceptsIn(w.slice(i, i + n).join(' ')); return own.length === 1 && n === 1 ? conceptById.get(own[0]!)![c.l] : p.name; } }
  const cs = conceptsIn(q).filter((x) => !c.page.rows.some((r) => r.c.includes(x) || r.m?.includes(x)));
  return cs.length ? conceptById.get(cs[0]!)![c.l] : null;
}

// ---------- техники ----------
const stepStem = (l: Lang, key: string) => (l === 'bg' ? TECHNIQUES.find((t) => t.key === key)?.stem : TECH_EN[key]) ?? null;
/** Говори ли изречението за техниката */
export const mentionsTech = (l: Lang, key: string, text: string): boolean => !!stepStem(l, key)?.test(text);
/** Техниките, назовани във въпроса */
export const techsIn = (l: Lang, q: string): string[] => TECHNIQUES.map((t) => t.key).filter((k) => (l === 'bg' ? TECH_NAME[k]!.test(q) || mentionsTech(l, k, q) : TECH_EN[k]!.test(q)));

// ---------- текстът ----------
export interface Line { text: string; ref: Ref; field: 'title' | 'text' | 'why' | 'cue' | 'avoid' | PartKey; n?: number }
export function linesOf(c: Pick<Ctx, 'steps' | 'page'>): Line[] {
  const out: Line[] = [];
  c.steps.forEach((s, i) => { for (const f of ['text', 'why', 'cue', 'avoid'] as const) for (const x of sentences(s[f])) out.push({ text: x, ref: { k: 'step', n: i + 1 }, field: f, n: i + 1 }); });
  for (const [p, list] of c.page.parts) for (const t of list) for (const x of t.split(' · ').length > 3 ? t.split(' · ') : p === 'tips' || p === 'mistakes' || p === 'swaps' ? [t] : sentences(t)) out.push({ text: x, ref: { k: 'part', p }, field: p });
  return out;
}
export const partOf = (c: Pick<Ctx, 'page'>, k: PartKey): string[] => c.page.parts.find(([p]) => p === k)?.[1] ?? [];

/** Продукт извън списъка, който стъпките все пак споменават („тесто от брашно и вода“ за капака) */
export const mentioned = (c: Ctx, name: string): Part[] => { const s = stemsOf(name), k = conceptsIn(name); return linesOf(c).filter((x) => hasPhrase(stemsOf(x.text), s) && (!k.length || conceptsIn(x.text).some((y) => k.includes(y)))).slice(0, 3).map((x) => ({ text: x.text, ref: x.ref })); };

/** Какво се търси: думите без служебните; техниките са отделно, защото „пече“ и „печете“ са една и съща работа */
export interface Wanted { stems: string[]; techs: string[] }
export function wanted(l: Lang, q: string, skip?: RegExp): Wanted {
  const text = skip ? q.replace(new RegExp(skip.source, 'giu'), ' ') : q, techs: string[] = [], stems: string[] = [];
  for (const w of text.toLowerCase().match(/\p{L}[\p{L}'’]*/gu) ?? []) {
    if (STOP.has(w)) continue;
    const t = techsIn(l, w); if (t.length) { techs.push(...t.filter((k) => !techs.includes(k))); continue; }
    if (w.length >= 3) stems.push(stem(w));
  }
  return { stems: [...new Set(stems)], techs };
}
const nouns = new Set([...PRODUCTS.keys()].flatMap((w) => stemsOf(w)));
/** Еднаква основа; за дума извън продуктите – и общо начало („втасва“ и „втаса“). „масло“ и „маслини“ не са едно и също. */
function same(a: string, b: string): boolean {
  if (a === b) return true;
  if (nouns.has(a) && nouns.has(b)) return false;
  let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++;
  if (/^[a-z]/.test(a)) return n >= 4 && n === Math.min(a.length, b.length) && Math.max(a.length, b.length) - n <= 2; // „rest“ не е „restore“
  return n >= 4 && n >= Math.min(a.length, b.length) - 1 && Math.max(a.length, b.length) - n <= 4;
}
export function score(l: Lang, w: Wanted, text: string): number {
  const own = stemsOf(text);
  return w.stems.filter((s) => own.some((x) => same(s, x))).length + w.techs.filter((k) => mentionsTech(l, k, text)).length;
}
export const size = (w: Wanted): number => w.stems.length + w.techs.length;

/** Редовете, в които има достатъчно от търсеното. Заглавието на стъпката също говори за какво е текстът. */
export function search(c: Ctx, w: Wanted, opt: { only?: (x: Line) => boolean; limit?: number } = {}): Part[] {
  const need = size(w); if (!need) return [];
  const min = Math.ceil(need * 0.6);
  const hits = linesOf(c).filter((x) => opt.only?.(x) ?? true).map((x, order) => {
    const s = score(c.l, w, x.text), title = x.n ? score(c.l, w, `${c.steps[x.n - 1]!.title} ${x.text}`) : s;
    return { x, order, s: Math.max(s, title - 0.1), own: s };
  }).filter((h) => Math.ceil(h.s) >= min && h.own > 0);
  const top = Math.max(0, ...hits.map((h) => Math.ceil(h.s)));
  return hits.filter((h) => Math.ceil(h.s) === top).sort((a, b) => b.s - a.s || a.order - b.order).slice(0, opt.limit ?? 4).sort((a, b) => a.order - b.order).map((h) => ({ text: h.x.text, ref: h.x.ref }));
}
