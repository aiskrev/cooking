// F19: съответствие между базата на приложението и обектите в профила (SYNC_BG.md, раздел 10.7). Без React Native – тества се с Node.
import type { Detail, Ingredient, Locale, Step } from './contract.ts';
import { rowKey, type Batch, type Edits, type Manual } from './shopping.ts';
import { ingredientLine } from '../shared/quantities.ts';
import { emptyExtra, idOf, mergeExtra, mergeLists, oneLine, type Base, type Entry, type Extra } from '../shared/list-merge.ts';
import { mark } from '../shared/step-mark.ts';
import { same, type Data } from '../shared/sync-core.ts';

/** Каквото каталогът на устройството знае за рецептата; без текст – само липсва */
export interface Book { titles: Partial<Record<Locale, string>>; bg?: Detail; en?: Detail; sha: Partial<Record<Locale, string>> }

// ---------- дати и номера ----------
export const dayOf = (ms: number): string => { const d = new Date(ms), p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
/** Кога е готвено, за подредбата: часът на отметката, ако датата не е сменяна; иначе обяд на избрания ден */
export const cookedAt = (d: Data): number => (typeof d.created === 'number' && d.created > 0 && dayOf(d.created) === d.date ? d.created : new Date(`${d.date}T12:00:00`).getTime() || 0);
export const cooking = (recipe: string, titles: Data, servings: number | null, now: number): Data => ({ recipe, titles, date: dayOf(now), servings, rating: null, collections: [], family: false, created: now });

// ---------- последна стъпка ----------
/** Същите отпечатъци като в сайта (recipeMarks): от българския текст, за да е едно и също готвене на двата езика */
export const stepKeys = (steps: readonly Pick<Step, 'title' | 'text' | 'minutes'>[]): string[] => steps.map((s) => mark(`${s.title ?? ''}|${s.text}|${s.minutes ?? 0}`));
export interface Cook { recipeId: string; locale: Locale; sha: string; servings: number; step: number; ticked: number[]; done: number[]; detail: Detail; startedAt: number; keys?: string[] }
/** Отпечатъците за готвене, започнато с този текст; null – българският текст го няма или е с друг брой стъпки */
export function keysFor(detail: Detail, bg: Detail | undefined): string[] | null {
  const own = detail.locale === 'bg' ? detail : bg;
  return own && own.steps.length === detail.steps.length ? stepKeys(own.steps) : null;
}
/** Без таймери: алармата звъни само на устройството, на което е пусната */
export function lastOf(s: Cook, book: Book): Data | null {
  const keys = s.keys ?? keysFor(s.detail, book.bg);
  if (!keys?.length || s.servings > 48) return null; // толкова порции приема профилът за започнато готвене
  return { lang: s.locale, titles: { ...book.titles, [s.locale]: s.detail.title }, rev: '', keys, step: Math.min(s.step, keys.length - 1), servings: s.servings, base: s.detail.servings, checks: [...s.ticked].sort((a, b) => a - b), started: s.startedAt };
}
/** Каквото човекът вижда като „едно и също готвене“; езикът и заглавието не са промяна */
export const lastBare = (d: Data): Data => ({ k: d.keys, s: d.step, n: d.servings, c: [...(d.checks ?? [])].sort((a: number, b: number) => a - b) });
/** Полученото от профила с текста на това устройство. Стъпката се търси по отпечатъка ѝ; ако я няма или се повтаря – null, готвенето се започва отначало. */
export function cookFrom(id: string, d: Data, book: Book, here: Cook | null): Cook | null {
  const set = { step: d.step as number, servings: d.servings as number, ticked: [...(d.checks ?? [])] as number[], startedAt: d.started as number };
  if (here && same(here.keys ?? keysFor(here.detail, book.bg), d.keys)) return { ...here, ...set };
  const lang: Locale = d.lang === 'en' ? 'en' : 'bg', other: Locale = lang === 'bg' ? 'en' : 'bg';
  for (const locale of [lang, other]) {
    const detail = book[locale], keys = detail && keysFor(detail, book.bg);
    if (!detail || !keys) continue;
    const equal = same(keys, d.keys), key = d.keys?.[d.step], first = keys.indexOf(key);
    if (!equal && (first < 0 || first !== keys.lastIndexOf(key))) return null;
    // при променена рецепта редът на продуктите може да е друг: отметките не се пренасят
    return { recipeId: id, locale, sha: book.sha[locale] ?? '', ...set, step: equal ? set.step : first, ticked: equal ? set.ticked : [], done: [], detail, keys };
  }
  return null;
}

// ---------- списък ----------
const text = (s: string): string => s.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300); // както го записва сървърът
const flat = (d: Detail): Ingredient[] => d.ingredients.flatMap((g) => g.items);
const linesFor = (b: Batch, l: Locale): string[] | undefined => b.lines[l]?.map((i) => text(ingredientLine(l, i, b.servings / b.base)));
const main = (b: Batch): Ingredient[] => b.lines.bg ?? b.lines.en ?? [];
const shownItems = (e: Entry): string[] => e.itemsByLang?.bg ?? e.items;

/** Местното състояние на списъка: от таблиците batch, manual, edit и checked */
export interface Shelf { batches: Batch[]; manual: Manual[]; edits: Edits; checked: ReadonlySet<string> }
/** entries и extra – списъкът тук във вида на профила; base и seen – последното известно от профила; ver – версията му; send – записът на път */
export interface ListState { entries: Entry[]; extra: Extra; base: Base; seen: Extra; ver: number; send: ListSend | null; hold?: number }
export interface ListSend { key: string; at: number; base: number; entries: Entry[]; extra: Extra }
export const emptyList = (): ListState => ({ entries: [], extra: emptyExtra(), base: {}, seen: emptyExtra(), ver: 0, send: null });

/** Номерата на записите за всяка партида: „tarator“, а за всяка следваща – първият свободен „tarator~2“ */
function numbered(batches: readonly Batch[]): { batch: Batch; ids: string[] }[] {
  const taken = new Set(batches.flatMap((b) => (b.entry ? [b.entry] : [])));
  return batches.map((batch) => {
    const ids: string[] = [];
    for (let n = 0; n < Math.max(1, batch.portions); n++) {
      let id = n === 0 && batch.entry ? batch.entry : batch.recipeId;
      if (n > 0 || !batch.entry) for (let k = 2; taken.has(id); k++) id = `${batch.recipeId}~${k}`;
      taken.add(id); ids.push(id);
    }
    return { batch, ids };
  });
}
type Slot = { id: string; line: number };
/** Обединен ред → съставните му редове в записите */
function parts(list: readonly { batch: Batch; ids: string[] }[]): Map<string, Slot[]> {
  const out = new Map<string, Slot[]>();
  for (const { batch, ids } of list) main(batch).forEach((i, line) => { const k = rowKey(batch, line, i); out.set(k, [...(out.get(k) ?? []), ...ids.map((id) => ({ id, line }))]); });
  return out;
}

/**
 * Списъкът тук като записи за профила. Непроменената партида остава точно каквато е дошла (с полетата, които приложението не познава); при други
 * порции или продукти се прави нова. Отметката се пренася само ако човекът я е сменил тук: ред, сборен от две рецепти, може да е купен наполовина.
 */
export function collectList(l: ListState, s: Shelf, now: number): ListState {
  const list = numbered(s.batches), was = new Map(l.entries.map((e) => [idOf(e), e])), on = new Map<string, Set<number>>(), fresh = new Set<string>();
  const made = new Map<string, Entry>();
  for (const { batch, ids } of list) {
    const bg = linesFor(batch, 'bg'), en = linesFor(batch, 'en'), items = bg ?? en ?? [];
    for (const id of ids) {
      const old = was.get(id);
      if (old && old.servings === batch.servings && same(shownItems(old), items)) made.set(id, old);
      else { made.set(id, { slug: batch.recipeId, servings: batch.servings, titles: { ...batch.titles } as Record<string, string>, items, itemsByLang: { ...(bg ? { bg } : {}), ...(en ? { en } : {}) }, at: 0, ...(id !== batch.recipeId ? { id } : {}), ...(old?.label ? { label: old.label } : {}) }); fresh.add(id); }
      on.set(id, new Set(fresh.has(id) ? [] : old!.checked ?? []));
    }
  }
  for (const [key, slots] of parts(list)) {
    if (s.edits[key]?.hidden) continue; // махнатият ред е само местна редакция: купеното преди това остава отметнато в профила
    const want = s.checked.has(key);
    if (want) for (const x of slots) if (fresh.has(x.id)) on.get(x.id)!.add(x.line);
    if (slots.every((x) => on.get(x.id)!.has(x.line)) !== want) for (const x of slots) { if (want) on.get(x.id)!.add(x.line); else on.get(x.id)!.delete(x.line); }
  }
  const entries = [...made].map(([id, e]) => {
    const checked = [...on.get(id)!].sort((a, b) => a - b), before = fresh.has(id) ? [] : [...(e.checked ?? [])].sort((a, b) => a - b);
    if (!fresh.has(id) && same(checked, before)) return e;
    const { checked: _c, got, ...rest } = e, moved = new Set([...checked.filter((i) => !before.includes(i)), ...before.filter((i) => !checked.includes(i))]);
    const left = Object.fromEntries(Object.entries(got ?? {}).filter(([i]) => !moved.has(Number(i))));
    return { ...rest, at: Math.max(now, (was.get(id)?.at ?? 0) + 1), ...(checked.length ? { checked } : {}), ...(Object.keys(left).length ? { got: left } : {}) };
  });
  const m = { ...l.extra.m }, rows = new Map(s.manual.map((r) => [r.id, r]));
  for (const r of s.manual) {
    const t = oneLine(r.text), d = s.checked.has(`m:${r.id}`), old = m[r.id];
    if (t && (old?.t !== t || !!old.d !== d)) m[r.id] = { t, ...(d ? { d: 1 as const } : {}), at: Math.max(now, (old?.at ?? 0) + 1) };
  }
  for (const [id, r] of Object.entries(m)) if (r.t && !rows.has(id)) m[id] = { x: 1, at: Math.max(now, r.at + 1) };
  const next = { ...l, entries, extra: { ...l.extra, m } };
  return same(next, l) ? l : { ...next, hold: undefined };
}

const bare = (e: Entry): Data => ({ s: e.servings, i: shownItems(e), c: [...(e.checked ?? [])].sort((a, b) => a - b), g: e.got ?? {}, l: e.lines ?? null });
/** За прегледа и за еднаквост: порции, редове и отметки */
export const entryBare = bare;
export interface RemoteList { ver: number; entries: Entry[]; extra: Extra }
/** Сливане с полученото. Еднаквото по съдържание се взима от профила: иначе разлика от милисекунди в часа би го пращала отново и отново. */
export function mergeInto(l: ListState, r: RemoteList): ListState {
  const there = new Map(r.entries.map((e) => [idOf(e), e]));
  const entries = mergeLists(l.entries.map((e) => { const x = there.get(idOf(e)); return x && same(bare(x), bare(e)) ? x : e; }), r.entries, l.base);
  const m = Object.fromEntries(Object.entries(l.extra.m).map(([id, x]) => { const y = r.extra.m[id]; return [id, y && y.t === x.t && !y.d === !x.d && !y.x === !x.x ? y : x]; }));
  return { ...l, entries, extra: mergeExtra({ ...l.extra, m }, r.extra), base: Object.fromEntries(r.entries.map((e) => [idOf(e), e.at ?? 0])), seen: r.extra, ver: r.ver };
}
export const listDirty = (l: ListState): boolean => !!l.send || !same(Object.fromEntries(l.entries.map((e) => [idOf(e), e.at ?? 0])), l.base) || !same(mergeExtra(l.extra, l.extra), mergeExtra(l.seen, l.seen));

/** Партида от запис. Редовете са от каталога, ако дават същия текст – тогава продуктите се събират с другите рецепти; иначе остават, както са написани. */
function batchFrom(e: Entry, portions: number, book: Book, have: Batch | undefined, newId: () => string): Batch {
  const items = shownItems(e), titles = { ...book.titles, ...(e.titles as Batch['titles']) }, id = have?.id ?? newId(), entry = e.id && e.id !== e.slug ? { entry: e.id } : {};
  if (have && have.servings === e.servings && same(linesFor(have, 'bg') ?? linesFor(have, 'en'), items)) return { ...have, portions };
  const first = book.bg ?? book.en;
  if (first) {
    const lines = { ...(book.bg ? { bg: flat(book.bg) } : {}), ...(book.en && (!book.bg || flat(book.en).length === flat(book.bg).length) ? { en: flat(book.en) } : {}) };
    const b: Batch = { id, recipeId: e.slug, servings: e.servings, base: first.servings, portions, titles, lines, ...entry };
    if (same(linesFor(b, first.locale), items)) return b;
  }
  const plain = (l: readonly string[]): Ingredient[] => l.map((n) => ({ n, s: false }));
  const en = e.itemsByLang?.en;
  return { id, recipeId: e.slug, servings: e.servings, base: e.servings, portions, titles, lines: { bg: plain(items), ...(en?.length === items.length ? { en: plain(en) } : {}) }, ...entry };
}
/** Записите от профила обратно в таблиците на приложението */
export function shelfFrom(l: ListState, s: Shelf, bookOf: (id: string) => Book, newId: () => string): Shelf {
  const had = new Map(numbered(s.batches).flatMap(({ batch, ids }) => ids.map((id) => [id, batch] as const)));
  const byId = new Map(l.entries.map((e) => [idOf(e), e])), used = new Set<string>(), batches: Batch[] = [];
  for (const e of l.entries) {
    const id = idOf(e);
    if (used.has(id)) continue;
    used.add(id);
    // „tarator“, „tarator~2“, „tarator~3“ с еднакво съдържание са една партида, добавена още веднъж
    let portions = 1;
    if (id === e.slug) for (let n = 2; ; n++) {
      const x = byId.get(`${e.slug}~${n}`);
      if (!x || used.has(idOf(x)) || x.label || x.servings !== e.servings || !same(shownItems(x), shownItems(e))) break;
      used.add(idOf(x)); portions = n;
    }
    const own = had.get(id);
    batches.push(batchFrom(e, portions, bookOf(e.slug), own && (own.entry ?? own.recipeId) === id && own.recipeId === e.slug ? own : undefined, newId));
  }
  const list = numbered(batches), checked = new Set<string>(), edits = { ...s.edits };
  for (const [key, slots] of parts(list)) {
    if (slots.every((x) => byId.get(x.id)?.checked?.includes(x.line))) checked.add(key);
    // нова рецепта в списъка: редовете ѝ, махнати от предишно пазаруване, се виждат пак
    if (edits[key]?.hidden && slots.some((x) => !had.has(x.id))) delete edits[key];
  }
  const old = new Map(s.manual.map((r) => [r.id, r])), manual: Manual[] = [];
  for (const [id, r] of Object.entries(l.extra.m)) if (r.t) { const x = old.get(id); manual.push(x && oneLine(x.text) === r.t ? x : { id, text: r.t }); if (r.d) checked.add(`m:${id}`); }
  return { batches, manual, edits, checked };
}
