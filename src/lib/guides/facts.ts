// Какво казва каталогът за един продукт или техника. Само сметнати от рецептите числа и дословни редове от тях, всеки с връзка.
// Чиста логика без Astro (проверява се в tests/guides.test.mjs). Няма хранителни стойности, история и препоръки отвън.
import { productOf } from '../shopping/needs.ts';
import { canonUnit, type UnitKey } from '../kitchen/units.ts';
import type { Subject } from './registry.ts';

type Item = string | { name: string; amount?: number; unit?: string; scale?: boolean };
export interface Data {
  title: string; category: string; method: string[]; servings: number; prepTime: number; cookTime: number; restTime: number;
  ingredients: { items: Item[] }[]; steps: { text: string; cue?: string; avoid?: string }[]; tips: string[]; mistakes: string[]; substitutions: string[];
}
/** bg – оригиналът (по него се смята и търси), data – текстът на езика на страницата */
export interface Row { id: string; bg: Data; data: Data }
export interface Use { key: string; qty?: { n: number; unit: UnitKey } }
export interface Quote { id: string; text: string }
export type QuoteKind = 'steps' | 'cues' | 'tips' | 'avoid' | 'swaps';
export interface Facts {
  rows: Row[];
  perServing?: { unit: UnitKey; from: number; to: number };
  minutes?: { from: number; to: number };
  products: string[]; methods: string[];
  quotes: Record<QuoteKind, Quote[]>;
}
/** Праг: под него страница няма – нито адрес, нито връзка към нея */
export const MIN = { recipes: 5, blocks: 3, sameUnit: 5, together: 3 } as const;

/** „3 бр. скилидки чесън“ са скилидки, „1 бр. стрък“ – стръкове; „1 бр. голямо парче“ не е мярка */
function unitOf(name: string, unit: string | undefined): [UnitKey, number] | undefined {
  const u = canonUnit(unit); if (u?.[0] !== 'pcs') return u;
  const n = name.toLowerCase(); return /скилид/.test(n) ? ['clove', 1] : /стрък|клонч/.test(n) ? ['sprig', 1] : /парче|глав|лист|връзк|чесън|джинджифил/.test(n) ? undefined : u;
}

/** Продуктите в рецептата с общото количество, ако цялото е в една и съща единица */
export function usesOf(d: Data): Use[] {
  const out = new Map<string, { sums: Map<UnitKey, number>; open: boolean }>();
  for (const it of d.ingredients.flatMap((g) => g.items)) {
    const p = productOf(typeof it === 'string' ? it : it.name); if (!p) continue;
    const e = out.get(p.key) ?? { sums: new Map(), open: false }; out.set(p.key, e);
    const u = typeof it !== 'string' && it.amount && it.scale !== false ? unitOf(it.name, it.unit) : undefined;
    if (u && typeof it !== 'string') e.sums.set(u[0], (e.sums.get(u[0]) ?? 0) + it.amount! * u[1]); else e.open = true;
  }
  return [...out].map(([key, { sums, open }]) => { const [one] = sums; return { key, ...(one && sums.size === 1 && !open ? { qty: { unit: one[0], n: one[1] } } : {}) }; });
}

const at = (sorted: number[], q: number) => { const i = (sorted.length - 1) * q, a = Math.floor(i); return sorted[a]! + (sorted[Math.min(a + 1, sorted.length - 1)]! - sorted[a]!) * (i - a); };
/** Средната половина на стойностите: най-малките и най-големите четвърти не влизат */
export const middle = (values: number[]) => { const s = [...values].sort((a, b) => a - b); return { from: at(s, 0.25), to: at(s, 0.75) }; };
const nice = (n: number, unit: UnitKey) => (unit === 'g' || unit === 'ml' ? (n >= 100 ? Math.round(n / 10) * 10 : n >= 10 ? Math.round(n / 5) * 5 : Math.max(1, Math.round(n))) : Math.max(0.25, Math.round(n * 4) / 4));
const minutes = (n: number) => (n >= 60 ? Math.round(n / 15) * 15 : Math.round(n / 5) * 5);
/** Подредени по честота; при равенство – по име, за да е еднакъв резултатът при всяко сглобяване */
const ranked = (m: Map<string, number>, min: number) => [...m].filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k]) => k);
const count = (m: Map<string, number>, keys: Iterable<string>) => { for (const k of new Set(keys)) m.set(k, (m.get(k) ?? 0) + 1); };

/** Редове, които не казват нищо за продукта: изреждане на продуктите, обобщения, бележки за снимките */
const EMPTY = /^(?:обща информация|подредете|наредете|пригответе (?:си )?(?:всички )?продуктите|на масата)|снимк| · /i;
/** Дословни редове: думата е в българския текст, показва се същото поле на езика на страницата. Един ред от рецепта във всеки списък и до два на страницата, без повторения. */
function quotes(rows: Row[], stem: RegExp, pick: (d: Data) => (string | undefined)[], limit: number, used: Map<string, number>): Quote[] {
  const found: { pos: number; id: string; text: string }[] = [];
  for (const r of rows) {
    const own = pick(r.data); let best: { pos: number; id: string; text: string } | undefined;
    pick(r.bg).forEach((bg, i) => { const text = own[i]; if (!bg || !text || text.length < 30 || text.length > 260 || EMPTY.test(bg)) return; const pos = bg.search(stem); if (pos >= 0 && (!best || pos < best.pos)) best = { pos, id: r.id, text }; });
    if (best) found.push(best);
  }
  const seen = new Set<string>(), out: Quote[] = [];
  for (const q of found.sort((a, b) => a.pos - b.pos || (a.id < b.id ? -1 : 1))) {
    if (seen.has(q.text.slice(0, 32)) || (used.get(q.id) ?? 0) >= 2) continue; seen.add(q.text.slice(0, 32)); used.set(q.id, (used.get(q.id) ?? 0) + 1); out.push({ id: q.id, text: q.text }); if (out.length === limit) break;
  }
  return out;
}

/** null – каталогът няма достатъчно за полезна страница */
export function factsFor(subject: Subject, kind: 'product' | 'technique', all: Row[], uses: Map<string, Use[]>, pantry: ReadonlySet<string> = new Set()): Facts | null {
  const mine = (r: Row) => uses.get(r.id)!.find((u) => u.key === subject.key);
  const rows = all.filter((r) => (kind === 'product' ? !!mine(r) : r.bg.method.includes(subject.key)));
  if (rows.length < MIN.recipes) return null;
  const together = new Map<string, number>(), methods = new Map<string, number>(), units = new Map<UnitKey, number[]>();
  for (const r of rows) {
    count(together, uses.get(r.id)!.map((u) => u.key).filter((k) => k !== subject.key && !pantry.has(k) && !k.startsWith('x:')));
    count(methods, r.bg.method.filter((m) => m !== subject.key));
    const q = kind === 'product' ? mine(r)!.qty : undefined; if (q) units.set(q.unit, [...(units.get(q.unit) ?? []), q.n / r.bg.servings]);
  }
  const top = [...units].sort((a, b) => b[1].length - a[1].length)[0];
  let perServing: Facts['perServing'];
  if (top && top[1].length >= MIN.sameUnit) { const m = middle(top[1]); perServing = { unit: top[0], from: nice(m.from, top[0]), to: nice(m.to, top[0]) }; }
  const time = middle(rows.map((r) => r.bg.prepTime + r.bg.cookTime + r.bg.restTime));
  const text = subject.not ? rows.filter((r) => !uses.get(r.id)!.some((u) => subject.not!.includes(u.key))) : rows, used = new Map<string, number>();
  const Q = (pick: (d: Data) => (string | undefined)[], limit: number, stem = subject.stem) => quotes(text, stem, pick, limit, used);
  // „С какво може да се замени“: само когато се заменя точно този продукт, а не когато той е заместителят
  const replaced = new RegExp(`вместо (?:[а-я]+ )?${subject.stem.source}|^без ${subject.stem.source}|${subject.stem.source}[^.–;]* (?:може да се|се) замен`, 'i');
  const facts: Facts = {
    rows, ...(perServing ? { perServing } : {}), minutes: { from: minutes(time.from), to: minutes(time.to) }, products: ranked(together, MIN.together).slice(0, 10), methods: ranked(methods, 2),
    quotes: {
      tips: Q((d) => d.tips, 5), cues: Q((d) => d.steps.map((s) => s.cue), 4), avoid: Q((d) => [...d.mistakes, ...d.steps.map((s) => s.avoid)], 4),
      swaps: kind === 'product' ? Q((d) => d.substitutions, 4, replaced) : [], steps: Q((d) => d.steps.map((s) => s.text), kind === 'product' ? 4 : 6),
    },
  };
  const blocks = [facts.perServing, facts.products.length >= 3, facts.methods.length >= 2, ...Object.values(facts.quotes).map((q) => q.length >= 2)].filter(Boolean).length;
  return blocks >= MIN.blocks ? facts : null;
}
