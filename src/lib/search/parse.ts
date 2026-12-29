// Свободна заявка → условия („пиле до 30 минути без гъби“). Чиста логика: без браузър, без мрежа, без изкуствен интелект – само думи и правила,
// затова един и същ текст винаги дава един и същ резултат. Каквото не е разпознато, остава обикновено търсене по думи.
//
// Кога една заявка става „с условия“: щом има сигурно условие – време, порции, „без…“, трудност, режим на хранене или „… кухня“. Само имена
// („баница със сирене“, „шоколад“) остават директно търсене, както винаги. „с пиле и ориз“ (със „с“ в началото) също е условие.
import { conceptById } from './concepts.ts';
import type { Constraints, CuisineName, Difficulty, Term } from './types.ts';
import type { Vocab } from './vocab.ts';
import * as W from './words.ts';

export type ChipKind = 'max' | 'min' | 'servings' | 'include' | 'exclude' | 'cuisine' | 'difficulty' | 'method' | 'notMethod' | 'dish' | 'diet' | 'text';
/** Махаем етикет: key е постоянен в рамките на заявката, tok – номерата на думите му */
export interface Chip { key: string; kind: ChipKind; tok: number[]; terms?: Term[]; ids?: string[] }
export type AskKind = 'minutes' | 'servings' | 'about' | 'quick' | 'meal' | 'breakfast' | 'spelling' | 'unknown' | 'list' | 'walnuts' | 'meat' | 'broader' | 'nophrase';
/** Несигурно място: какво приехме и – ако има – готова друга заявка */
export interface Ask { kind: AskKind; word?: string; to?: string; alt?: string }
export interface Token { s: number; e: number; w: string; kind: 'w' | 'n' | 'p' | 'q'; n?: number; hy?: boolean; from?: string; used?: boolean }
export interface Parsed extends Constraints {
  q: string;
  /** думите, които остават за обикновеното търсене */
  text: string;
  /** обикновено търсене: няма условия */
  plain: boolean;
  /** в обикновената заявка има думи, които могат да станат условия */
  soft: boolean;
  include: Term[][]; exclude: Term[]; cuisine: string[]; difficulty: Difficulty[]; method: string[]; notMethod: string[]; dish: string[];
  uncertain: Ask[];
  chips: Chip[];
  tokens: Token[];
  /** думите „без“ и продуктите след тях – за махане на един от няколко */
  lists: Array<{ neg: number[]; items: Array<{ key: string; tok: number[]; sep: number[] }> }>;
  /** заявката с поправения правопис */
  fixed: string;
}
export interface ParseOptions {
  locale: 'bg' | 'en';
  cuisines?: readonly CuisineName[];
  /** думите от рецептите; без тях се разпознават само понятията от concepts.ts */
  vocab?: Vocab;
  /** words – търсене точно на думите; smart – и имената стават условия */
  mode?: 'auto' | 'words' | 'smart';
}

export const MAX_QUERY = 200;
const CYR = /[Ѐ-ӿ]/, LAT = /[a-z]/i;
// еднакви на вид букви от другата клавиатура: „гъби“ с латинско „u“ не, но с латинско „a“, „o“, „e“ – да
const TWINS: Record<string, string> = { a: 'а', e: 'е', o: 'о', p: 'р', c: 'с', x: 'х', y: 'у', k: 'к', m: 'м', t: 'т', h: 'н', b: 'в' };

function tokenize(q: string): Token[] {
  const out: Token[] = [];
  const RE = /„([^“”"„]+)[“”"]|“([^”“]+)”|"([^"]+)"|«([^»]+)»|(\d+\/\d+|\d+(?:[.,]\d+)?(?:\s?[½¼¾])?|[½¼¾])|(\p{L}[\p{L}\p{M}]*(?:['’]\p{L}+)?)|([-‐‑‒–—−])|([,;&+/])/gu;
  const FR: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75 };
  for (const m of q.matchAll(RE)) {
    const s = m.index, e = s + m[0].length, quoted = m[1] ?? m[2] ?? m[3] ?? m[4];
    if (quoted !== undefined) { out.push({ s, e, w: quoted.trim(), kind: 'q' }); continue; }
    if (m[5]) {
      const [a, b] = m[5].split('/'), f = /[½¼¾]/.exec(m[5]);
      out.push({ s, e, w: m[5], kind: 'n', n: b ? Number(a) / Number(b) : (parseFloat(m[5].replace(',', '.')) || 0) + (f ? FR[f[0]] : 0) });
    } else if (m[6]) {
      let w = m[6].toLowerCase().replace(/’/g, "'");
      if (CYR.test(w) && LAT.test(w)) w = w.replace(/[a-z]/g, (c) => TWINS[c] ?? c);
      out.push({ s, e, w: w.replace(/ѝ/g, 'и'), kind: 'w' });
    } else if (m[7]) out.push({ s, e, w: '-', kind: 'p' });
    else out.push({ s, e, w: m[8] === '&' || m[8] === '+' ? 'и' : m[8] === '/' ? 'или' : ',', kind: m[8] === ',' || m[8] === ';' ? 'p' : 'w' });
  }
  // тирето между две думи („gluten-free“, „30-минутна“) само ги свързва; пред дума след интервал („-гъби“) е „без“; само – нищо
  return out.filter((t, i) => {
    if (t.w !== '-' || t.kind !== 'p') return true;
    const a = out[i - 1], b = out[i + 1], left = a && a.e === t.s && a.w !== ',', right = b && b.s === t.e;
    if (a && b && ((left && right) || (a.kind === 'n' && b.kind === 'n'))) { b.hy = true; return false; }
    return !!right && b!.kind !== 'n';
  });
}

/** Разстояние с размяна на съседни букви; над max спира */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let pp: number[] = [], p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1);
      low = Math.min(low, c[j]);
    }
    if (low > max) return max + 1;
    pp = p; p = c;
  }
  return p[b.length];
}

const BG_LAT: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sht', ъ: 'a', ь: 'y', ю: 'yu', я: 'ya' };
const latin = (w: string) => [...w].map((c) => BG_LAT[c] ?? c).join('');
const latinForms = (w: string) => [w, w.replace(/y/g, 'a'), w.replace(/u/g, 'a'), w.replace(/w/g, 'v'), w.replace(/j/g, 'zh'), w.replace(/q/g, 'ya'), w.replace(/x/g, 'h'), w.replace(/c(?!h)/g, 'ts'), w.replace(/ia/g, 'ya')];

const KEYWORDS: readonly string[] = [...new Set([W.PRODUCTS, W.DISHES, W.DIFFICULTY, W.METHODS, W.NOT_METHODS, W.DIETS, W.NEG_WORDS, W.NEG, W.QUICK, W.KITCHEN, W.CMP, W.NUMBERS, W.COLLECTIVE]
  .flatMap((m) => [...(m as ReadonlyMap<string, unknown>).keys()].flatMap((k) => k.split(/[ -]/)))
  .concat(...[W.MINUTE, W.HOUR, W.PEOPLE, W.SERVES, W.WITH, W.AND, W.OR, W.STOP, W.FILLER].map((s) => [...s].flatMap((k) => k.split(' ')))))];

const cuisineForms = new WeakMap<readonly CuisineName[], Map<string, string>>();
function cuisineTable(list: readonly CuisineName[]): Map<string, string> {
  let m = cuisineForms.get(list);
  if (!m) {
    m = new Map();
    for (const c of list) {
      const bg = c.bg.toLowerCase().replace(/\s*\(.*$/, ''), en = c.en.toLowerCase().replace(/\s*\(.*$/, '');
      const base = bg.replace(/а$/, '');
      if (/ск$/.test(base)) for (const e of ['а', 'и', 'о', 'ата', 'ото', 'ите']) m.set(base + e, c.id); else m.set(bg, c.id);
      m.set(en.replace(/-/g, ' '), c.id);
    }
    cuisineForms.set(list, m);
  }
  return m;
}

export function parse(input: string, opts: ParseOptions): Parsed {
  const q = input.normalize('NFC').slice(0, MAX_QUERY).trim(), { vocab, mode = 'auto' } = opts;
  const toks = tokenize(q), cuisines = cuisineTable(opts.cuisines ?? []);
  const out: Parsed = { q, text: q, plain: true, soft: false, include: [], exclude: [], cuisine: [], difficulty: [], method: [], notMethod: [], dish: [], uncertain: [], chips: [], tokens: toks, lists: [], fixed: q };
  if (!toks.length || mode === 'words') return out;

  // ---- Правопис и шльокавица ----
  const MARK = /^(?:made|направен[оаи]?)$/;
  const known = new Set([...KEYWORDS, ...[...cuisines.keys()].flatMap((k) => k.split(' '))]);
  const isKnown = (w: string) => known.has(w) || !!vocab?.knows(w);
  const toCyr = (w: string): string | undefined => {
    if (opts.locale !== 'bg' || w.length < 2 || CYR.test(w)) return undefined;
    const forms = latinForms(w);
    for (const list of [known, vocab?.words ?? []]) for (const x of list) if (CYR.test(x) && forms.includes(latin(x))) return x;
    return undefined;
  };
  const fix = (w: string): string | undefined => {
    if (w.length < 2 || isKnown(w)) return undefined;
    const cyr = toCyr(w); if (cyr) return cyr;
    if (w.length < 4) return undefined;
    const max = w.length >= 8 ? 2 : 1;
    let best: string | undefined, d = max + 1;
    for (const list of [known, vocab?.words ?? []]) for (const x of list) if (x.length > 3 && x[0] === w[0]) { const k = distance(w, x, d - 1); if (k < d) { d = k; best = x; } }
    return best;
  };
  const spelled: Ask[] = [];
  for (const t of toks) {
    if (t.kind !== 'w') continue;
    const f = fix(t.w); if (!f) continue;
    t.from = t.w; t.w = f;
    if (CYR.test(t.from) === CYR.test(f)) spelled.push({ kind: 'spelling', word: q.slice(t.s, t.e), to: f });
  }
  // „pile do 30 minuti“: щом една дума е на шльокавица, и „do“ е „до“, а не английското „do“
  if (toks.some((t) => t.from && !CYR.test(t.from) && CYR.test(t.w))) for (const t of toks) { const f = t.kind === 'w' && !t.from ? toCyr(t.w) : undefined; if (f) { t.from = t.w; t.w = f; } }
  out.fixed = toks.reduceRight((s, t) => (t.from ? s.slice(0, t.s) + t.w + s.slice(t.e) : s), q);

  // ---- Помощници върху думите ----
  const free = (i: number) => i >= 0 && i < toks.length && !toks[i].used;
  const word = (i: number) => (free(i) && toks[i].kind === 'w' ? toks[i].w : undefined);
  /** Най-дългият израз от таблицата, който започва от дума i */
  function look<T>(map: ReadonlyMap<string, T>, i: number, max = 4): { v: T; end: number } | undefined {
    let s = '', hit: { v: T; end: number } | undefined;
    for (let j = i; j < i + max && word(j) !== undefined; j++) { s = s ? `${s} ${word(j)}` : word(j)!; if (map.has(s)) hit = { v: map.get(s)!, end: j + 1 }; else if (toks[j].hy) { const h = s.replace(/ (\S+)$/, '-$1'); if (map.has(h)) hit = { v: map.get(h)!, end: j + 1 }; } }
    return hit;
  }
  const range = (a: number, b: number) => Array.from({ length: b - a }, (_, k) => a + k);
  const use = (a: number, b: number) => { for (let i = a; i < b; i++) toks[i].used = true; return range(a, b); };
  const raw = (tok: readonly number[]) => q.slice(toks[tok[0]].s, toks[tok[tok.length - 1]].e);
  const swap = (tok: readonly number[], by: string) => q.slice(0, toks[tok[0]].s) + by + q.slice(toks[tok[tok.length - 1]].e);
  const ask = (a: Ask) => out.uncertain.push(a);
  const chip = (c: Chip) => { out.chips.push(c); return c; };
  let sure = false; // има ли сигурно условие
  const soft: Array<'cuisine' | 'dish' | 'method' | 'product'> = [];

  toks.forEach((t) => { if (t.kind === 'q') t.used = true; });

  // ---- Числа и време ----
  function number(i: number): { n: number; end: number; word: boolean } | undefined {
    if (!free(i)) return undefined;
    if (toks[i].kind === 'n') return { n: toks[i].n!, end: i + 1, word: false };
    const a = W.NUMBERS.get(toks[i].w); if (a === undefined) return undefined;
    if (a >= 20 && a < 100) { const j = AND1(i + 1) ? i + 2 : i + 1, b = W.NUMBERS.get(word(j) ?? ''); if (b !== undefined && b < 10 && (j === i + 2 || toks[j].hy || LAT.test(toks[j].w))) return { n: a + b, end: j + 1, word: true }; }
    return { n: a, end: i + 1, word: true };
  }
  function AND1(i: number) { const w = word(i); return w !== undefined && W.AND.has(w); }
  /** „30 минути“, „час и половина“, „2 ч. и 15 мин“, „half an hour“, „an hour and a half“ */
  function duration(i: number): { min: number; end: number } | undefined {
    const isMin = (j: number) => W.MINUTE.has(word(j) ?? ''), isHour = (j: number) => W.HOUR.has(word(j) ?? '');
    const half = (j: number) => { const k = word(j) === 'a' ? j + 1 : j; return /^(?:половина|half)$/.test(word(k) ?? '') ? k + 1 : 0; };
    if (/^(?:половин|half)$/.test(word(i) ?? '')) { const j = /^(?:an|а)$/.test(word(i + 1) ?? '') ? i + 2 : i + 1; return isHour(j) ? { min: 30, end: j + 1 } : undefined; }
    if (/^(?:четвърт|quarter)$/.test(word(i) ?? '')) { let j = i + 1; while (/^(?:of|an)$/.test(word(j) ?? '')) j++; return isHour(j) ? { min: 15, end: j + 1 } : undefined; }
    let n: number, j: number;
    if (isHour(i)) { n = 1; j = i; } else if (/^(?:a|an)$/.test(word(i) ?? '') && isHour(i + 1)) { n = 1; j = i + 1; } else { const x = number(i); if (!x) return undefined; n = x.n; j = x.end; }
    if (AND1(j) && half(j + 1) && isHour(half(j + 1))) { n += 0.5; j = half(j + 1); } // „one and a half hours“
    if (isMin(j)) return { min: Math.round(n), end: j + 1 };
    if (!isHour(j)) return undefined;
    let min = n * 60, end = j + 1;
    if (AND1(end) && half(end + 1)) return { min: Math.round(min + 30), end: half(end + 1) };
    const k = AND1(end) ? end + 1 : end, m = number(k);
    if (m && isMin(m.end)) { min += m.n; end = m.end + 1; } else if (AND1(end) && m && m.n < 60 && W.HOUR.has(word(j)!) && !W.PEOPLE.has(word(m.end) ?? '')) { min += m.n; end = m.end; }
    return { min: Math.round(min), end };
  }
  const peopleAt = (i: number) => W.PEOPLE.has(word(i) ?? '') || word(i) === 'ма';
  const setTime = (op: W.Cmp, min: number, tok: number[]) => {
    if (min <= 0 || min > 60 * 24 * 14) return;
    sure = true;
    if (op === 'gt' || op === 'ge') { out.minMinutes = Math.max(out.minMinutes ?? 0, min); if (op === 'gt') out.strict = true; chip({ key: 'min', kind: 'min', tok }); return; }
    out.maxMinutes = Math.min(out.maxMinutes ?? Infinity, min); if (op === 'lt') out.strict = true; else if (out.maxMinutes === min) delete out.strict;
    if (op === 'about') ask({ kind: 'about', word: String(min) });
    chip({ key: 'max', kind: 'max', tok });
  };
  for (let i = 0; i < toks.length; i++) {
    if (!free(i)) continue;
    // между 30 и 60 минути; от 30 до 60 минути; 30–60 минути
    const from = /^(?:между|от|between|from)$/.test(word(i) ?? '') ? i + 1 : i, a = number(from);
    if (a) {
      const da = duration(from), mid = da?.end ?? a.end, joined = from > i ? /^(?:и|до|and|to)$/.test(word(mid) ?? '') : !!toks[mid]?.hy, second = from > i ? mid + 1 : mid;
      const db = joined ? duration(second) : undefined;
      if (db) { const lo = da ? da.min : a.n * (W.HOUR.has(word(db.end - 1) ?? '') && db.min >= 60 ? 60 : 1); if (lo < db.min) { const tok = use(i, db.end); out.minMinutes = lo; out.maxMinutes = db.min; sure = true; chip({ key: 'max', kind: 'max', tok }); continue; } }
    }
    const c = look(W.CMP, i, 5), at = c?.end ?? i, d = duration(at);
    if (d) {
      if (!c && W.HOUR.has(word(at) ?? '')) continue; // само „час“ без „за“ или „до“ не е условие
      let end = d.end; while (/^(?:време|общо|time|total)$/.test(word(end) ?? '')) end++;
      setTime(!c || c.v === 'in' ? 'le' : c.v, d.min, use(i, end)); i = end - 1; continue;
    }
    // „под 30“ без мярка
    if (c && c.v !== 'in' && c.v !== 'about') { const n = number(at); if (n && n.n >= 5 && n.n <= 600 && !peopleAt(n.end)) { ask({ kind: 'minutes', word: raw(range(i, n.end)) }); setTime(c.v, n.n, use(i, n.end)); } }
  }

  // ---- Порции ----
  for (let i = 0; i < toks.length && out.servings === undefined; i++) {
    const pre = W.SERVES.has(word(i) ?? '') || /^(?:до|up|около|about|поне)$/.test(word(i) ?? ''), at = word(i) === 'up' && word(i + 1) === 'to' ? i + 2 : pre ? i + 1 : i;
    const coll = W.COLLECTIVE.get(word(at) ?? '');
    let n = coll !== undefined ? { n: coll, end: at + 1, word: true } : number(at); if (!n) continue;
    if (coll !== undefined && !pre) continue;
    if (toks[n.end]?.hy && number(n.end)) n = number(n.end)!; // „4–6 души“: да стигне за шестима
    let end = n.end; if (word(end) === 'ма') end++; const unit = peopleAt(end) || end > n.end; if (peopleAt(end)) end++;
    if (!Number.isInteger(n.n) || n.n < 1 || n.n > 100) continue;
    if (!unit && coll === undefined) {
      if (!pre || !W.SERVES.has(word(i)!) || /^(?:порции|servings)$/.test(word(i)!)) continue;
      if (n.n > 20) { ask({ kind: 'minutes', word: raw(range(i, end)) }); setTime('le', n.n, use(i, end)); continue; }
      if (n.n >= 10 && !n.word && !/^(?:serves|feeds)$/.test(word(i)!)) ask({ kind: 'servings', word: raw(range(i, end)) });
    }
    out.servings = n.n; sure = true; chip({ key: 'servings', kind: 'servings', tok: use(i, end) });
  }

  // ---- Продукти ----
  const control = (w: string) => W.STOP.has(w) || W.WITH.has(w) || W.AND.has(w) || W.OR.has(w) || W.NEG.has(w) || W.CMP.has(w) || W.MINUTE.has(w) || W.HOUR.has(w) || W.PEOPLE.has(w) || W.SERVES.has(w);
  const lang = opts.locale;
  const termOf = (id: string): Term => ({ id, label: conceptById.get(id)?.[lang] ?? id });
  /** Продукт от дума i. loose – и дума, която само се среща в съставки (след „без“ и „с“) */
  function product(i: number, loose: boolean, phraseFirst: boolean): { term: Term; end: number } | undefined {
    const c = look(W.PRODUCTS, i);
    let g: { term: Term; end: number } | undefined;
    if (vocab) {
      const ws: string[] = []; let j = i;
      while (j < i + 4 && word(j) !== undefined && !control(word(j)!) && !MARK.test(word(j)!) && word(j) !== 'from') ws.push(word(j++)!);
      for (let n = ws.length; n >= 1 && !g; n--) if (n > 1 ? vocab.phrase(ws.slice(0, n)) : loose ? vocab.phrase([ws[0]]) : vocab.product(ws[0])) g = { term: { id: `w:${ws.slice(0, n).join(' ')}`, label: ws.slice(0, n).join(' ') }, end: i + n };
    }
    if (c && (!g || g.end <= c.end || !phraseFirst)) return { term: termOf(c.v), end: c.end };
    return g;
  }

  // „без краве мляко“, „without raw eggs“, „без пържени картофи“: определението не бива да се изключи само, а продуктът след него да стане „с“.
  // Рецептите рядко пишат определението, затова се изключва целият продукт и това се казва. Точен израз от рецептите („козе сирене“) остава точен.
  // „бадемово мляко“ и „слънчогледово масло“ не са мляко и краве масло: изключва се ядката или само точният израз
  const FROM: ReadonlyArray<[RegExp, string]> = [[/^фъстъч/, 'peanuts'], [/^бадемов/, 'almonds'], [/^лешников/, 'hazelnuts'], [/^орехов/, 'walnuts'], [/^сусамов/, 'sesame'], [/^соев/, 'soy']];
  const PLANT = /^(?:овес|кокос|ориз|растител|веган|слънчоглед|маслин|царевич|рапич|тиквен|какаов|ленен|кашу|oat|coconut|rice|plant|vegan|cashew|cocoa|shea)/, HEAD = /^(?:butter|milk|stock|broth|oil|flour|sauce|powder|cream|paste|juice|cheese|bread|yogh?urt)$/;
  const adjective = (w: string) => !CYR.test(w) || !/не$/.test(w);
  /** Определения, които сами не са продукт, макар да се срещат в съставките: „едър лук“, „стар кашкавал“, „full fat milk“ */
  const MOD = /^(?:(?:ед|ост|мок|доб|бист)(?:ър|р[аои])|стар[аои]?|прясн[аои]|пресен|прясно|ситно|едро|дребно|фино|тънко|прекалено|много|твърде|твърд[аои]?|чист[аои]?|бърз[аои]?|изцеден[аои]?|full|low|reduced|half|whole|skim(?:med)?|semi|fat|sugar(?=-)|freshly|squeezed|too|much|very|extra)$/;
  const GRAIN = /^(?:пшениц|елд|ръж|ориз|овес|царевиц|лимец|ечемик|нахут|wheat|rye|oat|rice|corn|buckwheat|spelt|barley|chickpea)/;
  /** „мляко от бадеми“, „сос от соя“: забранено е това, от което е направено */
  const MADE = /^(?:мляко|млека|масло|масла|сос|сосове|кайма|паста|пюре|сок|бульон|супа|крем|чипс|олио|milk|butter|oil|sauce|paste|juice|soup|stock|broth|cream|puree|mince)$/, NUTTY = new Set(['almonds', 'peanuts', 'hazelnuts', 'walnuts', 'sesame', 'soy', 'coconut', 'oats', 'rice', 'cashews', 'nuts', 'sunflower']);
  const at = (k: number): { v?: string; end: number } | undefined => look(W.PRODUCTS, k) ?? (vocab && word(k) !== undefined && !control(word(k)!) && vocab.product(word(k)!) ? { end: k + 1 } : undefined);
  type Out = { term: Term; end: number; ask?: Ask; also?: { term: Term; at: number; sep: number[] } };
  /** Второто съществително в английско словосъчетание, което само е продукт: „milk chocolate“, „pork sausage“; „not spicy chicken“ не е такова */
  const PAIR = /^(?:chocolate|sausages?|bacon|ham|mince|beans?|cheese|cheeses|broth|yogh?urt)$/;
  function excluded(i: number, loose: boolean): Out | undefined {
    // „without a lot of sugar“
    let from = i; if (/^(?:lots?|bit|kind|type|amount|pieces?)$/.test(word(i) ?? '') && word(i + 1) === 'of') from = i + 2;
    const p = plain(from, loose), end = p?.end ?? (word(from) !== undefined && !control(word(from)!) ? from + 1 : undefined); if (end === undefined) return p;
    const head = word(end - 1) ?? '', marked = MARK.test(word(end) ?? '') && /^(?:от|of|from|with)$/.test(word(end + 1) ?? ''), of = word(marked ? end + 1 : end);
    const cereal = /^(?:брашно|хляб|тесто|макарони|нишесте|flour|bread|dough|pasta|starch)$/.test(head), cheesy = /^(?:сирене|сиренце|кашкавал|cheese|yogh?urt)$/.test(head), dairy = /^(?:мляко|млека|масло|масла|крем|milk|butter|cream)$/.test(head);
    // само каквото наистина се прави от нещо: „яйца от телешко“, „ориз от пиле“ са продукт и отделно с какво е ястието
    if (marked || ((of === 'от' || of === 'of' || of === 'from') && (cereal || cheesy || MADE.test(head)))) {
      // „сок от лимон“: при „направено от“ стига и продукт, познат само от рецептите
      const from2 = (k: number): { v?: string; end: number } | undefined => at(k) ?? (cereal && GRAIN.test(word(k) ?? '') ? { end: k + 1 } : undefined);
      const start = end + (marked ? 2 : 1); let k = start;
      while (k < start + 3 && word(k) !== undefined && !control(word(k)!) && (MOD.test(word(k)!) || (!from2(k) && adjective(word(k)!)))) k++;
      const m = from2(k);
      if (m) {
        const term: Term = m.v ? termOf(m.v) : { id: `w:${word(k)}`, label: word(k)! }, grain = cereal && GRAIN.test(word(k) ?? ''), milk = cheesy && m.v === 'dairy';
        const ask: Ask = { kind: 'broader', word: raw(range(from, m.end)), to: term.label };
        // „брашно от пшеница“, „сирене от козе мляко“: забранени са и двете, иначе остава пшеничното брашно
        if ((grain || milk) && p) return { term: p.term, end: m.end, ask: { ...ask, to: `${p.term.label}, ${term.label}` }, also: { term, at: start, sep: range(end, start) } };
        // „мляко от гъби“ и „брашно от бадеми“ не са направени оттам: тогава второто си остава отделно условие
        if (marked || (dairy ? NUTTY.has(m.v ?? '') : cereal ? grain : !cheesy)) return { term, end: m.end, ask };
      }
    }
    // „milk chocolate“, „pork sausage“: два продукта един до друг на английски – изключват се и двата
    if (p && !CYR.test(head) && !/s$/.test(head) && PAIR.test(of ?? '') && !HEAD.test(of ?? '')) { const b = look(W.PRODUCTS, end); if (b && b.v !== p.term.id) return { ...p, end: b.end, also: { term: termOf(b.v), at: end, sep: [] }, ask: { kind: 'broader', word: raw(range(from, b.end)), to: `${p.term.label}, ${termOf(b.v).label}` } }; }
    return p;
  }
  function plain(i: number, loose: boolean): Out | undefined {
    const p = product(i, loose, true);
    // „прясно изцеден“, „full fat“ са изрази от съставките, но не са продукт: продуктът е след тях
    if (p && p.end - i > 1 && !range(i, p.end).every((x) => MOD.test(word(x)!))) return p;
    const w = word(i); if (w === undefined || (control(w) && !W.NOT_METHODS.has(w))) return p;
    const label = (end: number) => raw(range(i, end));
    if (look(W.PRODUCTS, i)) return p && !CYR.test(w) && !/s$/.test(w) && HEAD.test(word(p.end) ?? '') ? { term: p.term, end: p.end + 1, ask: { kind: 'broader', word: label(p.end + 1), to: p.term.label } } : p; // „peanut butter“
    const seed = FROM.find(([re]) => re.test(w));
    if (seed && (look(W.DISHES, i + 1) || word(i + 1) === undefined)) return { term: termOf(seed[1]), end: i + 1 }; // „без лешников десерт“: десертът остава
    if (seed && !control(word(i + 1)!)) return { term: termOf(seed[1]), end: i + 2, ask: { kind: 'broader', word: label(i + 2), to: termOf(seed[1]).label } };
    if (!MOD.test(w) && (vocab?.product(w) || (vocab?.head(w) && !W.NOT_METHODS.has(w)))) return p; // „без каперси“
    let k = i; while (k < i + 4 && word(k) !== undefined && !look(W.PRODUCTS, k) && (MOD.test(word(k)!) || (!at(k) && (!control(word(k)!) || W.NOT_METHODS.has(word(k)!)) && adjective(word(k)!) && (!vocab?.head(word(k)!) || W.NOT_METHODS.has(word(k)!))))) k++;
    if (k === i || !at(k)) return p;
    const t = product(k, false, true); if (!t) return p;
    if (range(i, k).some((x) => PLANT.test(word(x)!))) { const s = range(i, t.end).map((x) => word(x)!).join(' '); return { term: { id: `w:${s}`, label: s }, end: t.end, ask: { kind: 'nophrase', word: label(t.end) } }; }
    return { term: t.term, end: t.end, ask: { kind: 'broader', word: label(t.end), to: t.term.label } };
  }

  // ---- Изключени ----
  const exclude = (term: Term, tok: number[], own = true) => {
    sure = true;
    const key = `exclude:${term.id}`;
    if (!out.exclude.some((t) => t.id === term.id)) { out.exclude.push(term); if (own) chip({ key, kind: 'exclude', tok, terms: [term] }); }
    else out.chips.find((x) => x.key === key)?.tok.push(...tok);
    return key;
  };
  const notMethod = (ids: string[], tok: number[]) => { sure = true; out.notMethod.push(...ids.filter((x) => !out.notMethod.includes(x))); return chip({ key: `notMethod:${ids.join()}`, kind: 'notMethod', ids, tok }).key; };
  const method = (ids: string[], tok: number[]) => { out.method.push(...ids.filter((x) => !out.method.includes(x))); return chip({ key: `method:${ids.join()}`, kind: 'method', ids, tok }).key; };
  const productAhead = (from: number) => range(from, toks.length).some((k) => free(k) && toks[k].kind === 'w' && W.PRODUCTS.has(toks[k].w));
  // „gluten-free“, „nut free“, „nut allergy“
  for (let i = 0; i < toks.length; i++) {
    const p = look(W.PRODUCTS, i); if (!p || !/^(?:free|allergy)$/.test(word(p.end) ?? '') || word(p.end + 1) === 'of') continue;
    // „gluten and dairy-free“
    if (AND1(i - 1) || toks[i - 1]?.w === ',') for (let k = i - 2; k >= 0; k--) { const b = look(W.PRODUCTS, k); if (b && b.end === i - 1) { exclude(termOf(b.v), use(k, i)); break; } if (!free(k)) break; }
    exclude(termOf(p.v), use(i, p.end + 1)); i = p.end;
  }
  for (let i = 0; i < toks.length; i++) {
    const nw = look(W.NEG_WORDS, i); if (nw) { exclude(termOf(nw.v), use(i, nw.end)); continue; }
    const dash = free(i) && toks[i].kind === 'p' && toks[i].w === '-', neg = dash ? { v: 'hard' as const, end: i + 1 } : look(W.NEG, i, 5); if (!neg) continue;
    const list: Parsed['lists'][number] = { neg: range(i, neg.end), items: [] };
    let j = neg.end, sep: number[] = [], joined = false; const terms: Array<{ term: Term; tok: number[] }> = [];
    for (;;) {
      const start = j; while (W.FILLER.has(word(j) ?? '')) j++;
      if (terms.length === 0 && /^(?:с|със|with)$/.test(word(j) ?? '')) j++;
      const m = look(W.NOT_METHODS, j), hard = word(j) === 'hard' && /^(?:cheese|cheeses|boiled)$/.test(word(j + 1) ?? ''), diff = hard ? undefined : look(W.DIFFICULTY, j), p = m && !/(?:ен|ена|ено|ени|ed)$/.test(word(m.end - 1) ?? '') ? product(j, neg.v === 'hard', true) : excluded(j, neg.v === 'hard');
      if (m && (!p || m.end >= p.end)) { const tok = use(start, m.end); list.items.push({ key: m.v.is ? method(m.v.is, tok) : notMethod(m.v.not!, tok), tok, sep }); sure = true; j = m.end; }
      else if (diff && !p && !list.items.length) { const v = (['easy', 'medium', 'hard'] as Difficulty[]).filter((x) => !diff.v.includes(x)); out.difficulty = v; const tok = use(start, diff.end); list.items.push({ key: chip({ key: 'difficulty', kind: 'difficulty', ids: v, tok }).key, tok, sep }); sure = true; j = diff.end; }
      else if (p) { const more = (p as Out).ask, also = (p as Out).also; if (more) ask(more); const cut = also ? also.at - also.sep.length : p.end; let tok = use(start, cut); terms.push({ term: p.term, tok }); list.items.push({ key: exclude(p.term, tok), tok, sep });
        if (also) { use(cut, also.at); tok = use(also.at, p.end); terms.push({ term: also.term, tok }); list.items.push({ key: exclude(also.term, tok), tok, sep: also.sep }); } j = p.end;
        // „без телешки кокал и лук“: непознатото съществително остава при продукта си, за да не стане лукът „с“
        if (word(j) !== undefined && !control(word(j)!) && !look(W.PRODUCTS, j) && !look(W.DISHES, j) && !look(cuisines, j) && !look(W.METHODS, j) && !look(W.DIFFICULTY, j) && !look(W.QUICK, j) && !look(W.DIETS, j) && !vocab?.product(word(j)!) && AND1(j + 1) && excluded(j + 2, false)) tok.push(...use(j, ++j)); }
      else if (neg.v === 'hard' && !list.items.length && word(j) !== undefined && !control(word(j)!)) { // непозната дума след „без“ никога не се подминава
        const term = { id: `w:${word(j)}`, label: word(j)! }, tok = use(start, j + 1); list.items.push({ key: exclude(term, tok), tok, sep }); ask({ kind: 'unknown', word: term.label }); j++;
      } else { j = start; break; }
      // „…, …“, „… и …“: още изключени, докато следват продукти
      const comma = free(j) && toks[j].kind === 'p' && toks[j].w === ',', and = AND1(j) || word(j) === 'нито' || word(j) === 'nor', or = W.OR.has(word(j) ?? '');
      if (!comma && !and && !or) break;
      const next = j + 1; if (look(W.NEG, next, 5) || W.WITH.has(word(next) ?? '')) break;
      if (!excluded(next, false) && !look(W.NOT_METHODS, next)) break;
      if (comma) { // „без гъби, пиле до 30 минути“: след запетаята списъкът продължава само ако до края му няма друго
        let k = next, more = true; for (;;) { const x = excluded(k, false); if (!x) { more = false; break; } k = x.end; if (k >= toks.length || AND1(k) || W.OR.has(word(k) ?? '')) break; if (toks[k]?.w !== ',') { more = false; break; } k++; }
        if (!more) break;
      }
      if (and || comma) joined = true;
      sep = [j]; j = next;
    }
    if (!list.items.length) continue;
    use(i, neg.end); out.lists.push(list);
    // „телешко без лук и чесън“: може да е искал и чесън
    if (joined && terms.length > 1) { const last = terms[terms.length - 1], before = out.lists.length && range(0, i).some((k) => free(k) && toks[k].kind === 'w' && W.PRODUCTS.has(toks[k].w)); if (before) ask({ kind: 'list', word: last.term.label, alt: `${removeTokens(q, toks, [...last.tok, ...list.items[list.items.length - 1].sep])} ${CYR.test(raw(last.tok)) ? 'с' : 'with'} ${raw(last.tok)}` }); }
    i = j - 1;
  }

  // ---- Режим, трудност, кухня, вид ястие, начин ----
  for (let i = 0; i < toks.length; i++) {
    if (word(i) === undefined) continue;
    const pre = /^(?:за|for)$/.test(word(i - 1) ?? '') ? i - 1 : i;
    const diet = look(W.DIETS, i); if (diet) { out.diet = diet.v; sure = true; chip({ key: 'diet', kind: 'diet', tok: use(pre, diet.end) }); continue; }
    if (look(new Map([...W.NOT_DIFFICULTY].map((x) => [x, true])), i)) continue;
    const quick = look(W.QUICK, i); if (quick) { const tok = use(i, quick.end); if (out.maxMinutes === undefined) { ask({ kind: 'quick' }); setTime('le', 30, tok); } continue; }
    const df = look(W.DIFFICULTY, i); if (df) { if (!out.difficulty.length) { out.difficulty = [...df.v]; chip({ key: 'difficulty', kind: 'difficulty', ids: df.v, tok: use(i, df.end) }); sure = true; } continue; }
    const cu = look(cuisines, i); if (cu) {
      const by = /^(?:по|in)$/.test(word(i - 1) ?? '') ? i - 1 : i, k = look(W.KITCHEN, cu.end), tok = use(by, k?.end ?? cu.end);
      if (!out.cuisine.includes(cu.v)) out.cuisine.push(cu.v);
      chip({ key: `cuisine:${cu.v}`, kind: 'cuisine', ids: [cu.v], tok }); if (k) sure = true; soft.push('cuisine'); i = tok[tok.length - 1]; continue;
    }
    const di = look(W.DISHES, i), me = look(W.METHODS, i);
    if (di && (!me || di.end >= me.end)) { if (!out.dish.length) { out.dish = [...di.v.v]; if (di.v.ask) ask({ kind: di.v.ask, word: raw(range(i, di.end)) }); chip({ key: 'dish', kind: 'dish', ids: di.v.v, tok: use(i, di.end) }); soft.push('dish'); } continue; }
    if (me) { method(me.v, use(i, me.end)); soft.push('method'); }
  }

  // ---- Включени продукти: „с пиле и ориз“, „пиле или пуйка“, само „пиле“ ----
  let last = -1; // края на предишния включен продукт
  for (let i = 0; i < toks.length; i++) {
    if (word(i) === undefined || (control(word(i)!) && !W.PRODUCTS.has(word(i)!))) continue;
    const c1 = word(i - 1), withIt = c1 !== undefined && W.WITH.has(c1), and = c1 !== undefined && W.AND.has(c1), or = c1 !== undefined && W.OR.has(c1);
    const p = product(i, withIt, withIt); if (!p) continue;
    const start = withIt || and || or ? i - 1 : i;
    if (start === 0 && withIt) sure = true;
    const tok = use(start, p.end), group = or && last === start ? out.include[out.include.length - 1] : undefined;
    if (group) { if (!group.some((t) => t.id === p.term.id)) group.push(p.term); const x = out.chips.filter((y) => y.kind === 'include').pop()!; x.tok.push(...tok); x.terms = group; x.key = `include:${group.map((t) => t.id).join()}`; }
    else if (!out.include.some((g) => g.some((t) => t.id === p.term.id))) { out.include.push([p.term]); chip({ key: `include:${p.term.id}`, kind: 'include', tok, terms: [p.term] }); }
    last = p.end; soft.push('product'); i = p.end - 1;
  }

  // ---- Уточнения за изключените ----
  const ex = (id: string) => out.exclude.some((t) => t.id === id), tokOf = (id: string) => out.chips.find((c) => c.key === `exclude:${id}`)!.tok;
  const say = (tok: number[], bg: string, en: string) => { const t = tok[tok.length - 1]; return q.slice(0, toks[t].s) + (CYR.test(q.slice(toks[t].s, toks[t].e)) || (toks[t].from && lang === 'bg') ? bg : en) + q.slice(toks[t].e); };
  if (ex('walnuts') && !ex('nuts')) ask({ kind: 'walnuts', alt: say(tokOf('walnuts'), 'ядки', 'nuts') });
  if (ex('meat') && !ex('fish') && !out.diet) ask({ kind: 'meat', alt: say(tokOf('meat'), 'месо и риба', 'meat or fish') });

  if (soft.includes('cuisine') && soft.includes('dish')) sure = true;
  if (!sure && !(mode === 'smart' && soft.length)) {
    // директно търсене: нищо от разпознатото не се прилага
    return { ...out, plain: true, soft: soft.length > 0, text: q, include: [], exclude: [], cuisine: [], difficulty: [], method: [], notMethod: [], dish: [], uncertain: [], chips: [], lists: [] };
  }
  out.plain = false; out.soft = soft.length > 0;
  out.uncertain.unshift(...spelled);

  // ---- Остатъкът е обикновен текст ----
  const rest: number[] = [];
  toks.forEach((t, i) => { if (t.kind === 'q' || (!t.used && t.kind !== 'p' && !(t.kind === 'w' && control(t.w)))) rest.push(i); });
  out.text = rest.map((i, k) => `${k ? (toks[i].hy && rest[k - 1] === i - 1 ? '-' : ' ') : ''}${toks[i].kind === 'q' || toks[i].from ? toks[i].w : q.slice(toks[i].s, toks[i].e)}`).join('');
  if (out.text) chip({ key: 'text', kind: 'text', tok: rest });
  return out;
}

const EDGE = /^(?:[\s,;.+&/]|-(?!\p{L})|(?:и|или|но|с|със|and|or|but|with)(?![\p{L}\p{N}]))+|(?:[\s,;+&/-]|(?<![\p{L}\p{N}])(?:и|или|но|с|със|and|or|but|with))+$/giu;
function removeTokens(q: string, toks: readonly Token[], kill: readonly number[]): string {
  let s = q; for (const i of [...new Set(kill)].sort((a, b) => b - a)) s = `${s.slice(0, toks[i].s)} ${s.slice(toks[i].e)}`;
  return s.replace(/\s+/g, ' ').replace(/ -(?= )/g, '').replace(/\s*,(?:\s*,)+/g, ',').replace(/ ,/g, ',').replace(EDGE, '').trim();
}
/** Заявката без едно от условията; останалите се разпознават както преди */
export function without(p: Parsed, key: string): string {
  const c = p.chips.find((x) => x.key === key); if (!c) return p.q;
  if (p.chips.length === 1) return ''; // останалите думи („ядене“, „рецепта“) не търсят нищо
  const kill = [...c.tok];
  for (const l of p.lists) {
    const at = l.items.findIndex((x) => x.key === key); if (at < 0) continue;
    if (l.items.length === 1) kill.push(...l.neg); else kill.push(...(at === 0 ? l.items[1].sep : l.items[at].sep));
  }
  return removeTokens(p.q, p.tokens, kill);
}
/** Заявката с друг текст на мястото на едно условие: „под 30 минути“ → „до 45 минути“ */
export function swap(p: Parsed, key: string, by: string): string {
  const c = p.chips.find((x) => x.key === key); if (!c) return p.q;
  const tok = [...c.tok].sort((a, b) => a - b), first = p.tokens[tok[0]], rest = tok.slice(1);
  const s = [...rest].reverse().reduce((q, i) => `${q.slice(0, p.tokens[i].s)} ${q.slice(p.tokens[i].e)}`, p.q);
  return `${s.slice(0, first.s)}${by} ${s.slice(first.e)}`.replace(/\s+/g, ' ').replace(/ (?=[,;.])/g, '').trim();
}
