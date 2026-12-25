// Обединеният списък за пазаруване („Общо“). Чиста логика: без браузър, тества се с node --test (tests/shopping-combine.test.mjs).
//   • всеки ред се смята наново от ОРИГИНАЛНИТЕ количества × порциите; закръглява се само при показване (4 → 6 → 4 порции е точно);
//   • събират се само г с кг, мл с л, бройки с бройки и еднаква мярка с еднаква мярка, и само за един и същ продукт (identity.ts);
//   • ред без число („сол на вкус“, „2–3 скилидки“) никога не влиза в сбор: показва се отделно с оригиналния си текст;
//   • отметката помни купеното количество: ако после потрябва повече, редът показва какво остава.
// Мобилното приложение (apps/mobile/src/core/shopping.ts) събира по същите мерки, но само редове с еднакво име и закръгля всяка рецепта
// преди сбора; каквото се събира там, се събира и тук – проверява го тестът с истинските рецепти.
import { canonUnit, formatQty, type UnitKey } from '../kitchen/units.ts';
import { DEPARTMENTS, departmentOf, isHeading, type Department } from './departments.ts';
import { bgLabel, headIsPiece, identify } from './identity.ts';
import { idOf, type Entry, type Extra, type Lang, type Names } from './merge.ts';
import { parseLine, type RawItem } from './needs.ts';

const EPS = 1e-6;
const less = (a: number, b: number) => a < b - EPS * Math.max(1, Math.abs(b));

/** Един продукт от една партида, с точното (незакръглено) количество за избраните порции */
export interface Line {
  id: string; // „<партида>::<ред>“ – същият ключ е в „shopping-checked“
  pos: number;
  key: string; // продуктът и мярката; редовете с еднакъв ключ се събират
  bg: string; // българското име: по него са отделът и търсенето в магазин
  name: Names; note: Partial<Names>; text: Names; // text – редът, както се вижда в „По рецепти“
  n?: number; unit: string; // без n: ред без точно количество
  got: number; done: boolean;
}

/** Мярката с общ ключ за двата езика; непозната мярка остава със собственото си име и не се събира с друга */
const measure = (u: string | undefined): [string, number] => canonUnit(u) ?? [`u:${(u ?? '').trim().toLowerCase()}`, 1];

const NOTE = /\s*\(([^()]+)\)\s*$/;
/** Редовете на една партида. Нови записи: от оригиналните количества. Стари: от записаните тогава количества (raw) или от самия текст. */
export function linesOf(e: Entry, checked: ReadonlySet<string> = new Set()): Line[] {
  const id = idOf(e), bgText = e.itemsByLang?.bg ?? e.items, enText = e.itemsByLang?.en ?? e.items;
  const src: { n: string; en?: string; a?: number; u?: string; o?: string; eo?: string }[] = e.lines && e.raw?.length === e.lines.length
    ? e.lines.map((l, p) => ({ n: e.raw![p].n, en: e.raw![p].e, u: e.raw![p].u, o: l.o, eo: l.eo, a: l.a === undefined ? undefined : l.a * (l.s ? e.servings / (e.base || e.servings) : 1) }))
    : e.raw?.length === bgText.length ? e.raw.map((r) => ({ n: r.n, en: r.e, a: r.a, u: r.u })) : bgText.map((t) => parseLine(t.replace(NOTE, '').trim() || t));
  return src.map((l, pos): Line => {
    const text = { bg: bgText[pos] ?? l.n, en: enText[pos] ?? l.en ?? l.n };
    const [unit0, k0] = measure(l.u), has = l.a !== undefined && l.a > 0;
    const who = identify(l.n, has && unit0 === 'pcs');
    let unit = who.unit ?? unit0;
    const times = who.unit ? who.times ?? 1 : k0;
    if (unit === 'head' && headIsPiece(who.key)) unit = 'pcs';
    const n = has ? l.a! * times : undefined;
    const mark = `${id}::${pos}`;
    const old = checked.has(mark) || checked.has(`${id}::${e.items[pos]}`) || checked.has(`${id}::${text.bg}`);
    const got = e.got?.[pos] ?? (old ? n ?? 0 : 0);
    const own = l.n.trim(), en = (l.en ?? l.n).trim();
    // в старите записи уточнението е само в текста: „200 г масло (студено)“
    const tail = (l: Lang, name: string) => { const x = e.lines ? null : NOTE.exec(text[l]); return x && !name.includes(x[0].trim()) ? x[1] : undefined; };
    const bgNote = l.o ?? tail('bg', own), enNote = l.eo ?? tail('en', en), note = { ...(bgNote ? { bg: bgNote } : {}), ...(enNote ? { en: enNote } : {}) };
    return {
      id: mark, pos, key: `${who.key}|${n === undefined ? '?' : unit}`, bg: own, text, n, unit, got,
      name: who.label ?? { bg: own, en }, note,
      done: n === undefined ? old : old && !less(got, n),
    };
  });
}

/** Откъде е редът: рецепта, партида и нейният дял */
export interface Part { id: string; slug: string; title: string; label?: string; again?: number; text: string }
export interface Row {
  key: string; dept: Department; manual: boolean;
  name: string; qty: string; // „масло“ и „500 г“; без точно количество или с поправен текст qty е празно
  calc: string; // при поправен текст: какво излиза по рецептите
  text: string; // целият ред за копиране и споделяне
  parts: Part[];
  got: string; left: string; // „купени 500 г, остават 200 г“ – само при частично купено
  done: boolean; edited: boolean; hidden: boolean;
}

export const titleOf = (e: Entry, l: Lang): string => e.titles?.[l] ?? e.titles?.bg ?? e.title ?? e.slug;
/** Втора, трета… партида на същата рецепта, добавена нарочно */
export const againOf = (e: Entry): number | undefined => (e.id?.startsWith(`${e.slug}~`) ? Number(e.id.slice(e.slug.length + 1)) || undefined : undefined);

/** Количество за показване: бройките са с „бр.“, за да не остане голо число до името */
export function qtyText(l: Lang, n: number, unit: string): string {
  if (unit.startsWith('u:')) return `${formatQty(l, n, 'pcs')} ${unit.slice(2)}`;
  const s = formatQty(l, n, unit as UnitKey);
  return unit === 'pcs' && l === 'bg' ? `${s} бр.` : s;
}

interface Sum { key: string; bg: string; unit: string; names: Set<string>; notes: Set<string>; texts: Set<string>; n: number; got: number; open: number; count: number; parts: Part[] }

/** Редовете на „Общо“ по отдели; скритите са отбелязани с hidden и излизат накрая при извикалия. */
export function rowsOf(entries: readonly Entry[], checked: ReadonlySet<string>, extra: Extra, l: Lang): Row[] {
  const map = new Map<string, Sum>();
  for (const e of entries) {
    const again = againOf(e), base = { id: idOf(e), slug: e.slug, title: titleOf(e, l), ...(e.label ? { label: e.label[l] ?? e.label.bg } : {}), ...(again ? { again } : {}) };
    for (const x of linesOf(e, checked)) {
      if (x.n === undefined && isHeading(x.bg)) continue;
      const s = map.get(x.key) ?? { key: x.key, bg: x.bg, unit: x.unit, names: new Set<string>(), notes: new Set<string>(), texts: new Set<string>(), n: 0, got: 0, open: 0, count: 0, parts: [] };
      const note = x.note[l];
      s.names.add(x.name[l]); s.texts.add(x.text[l]); if (note) s.notes.add(note);
      s.n += x.n ?? 0; s.got += x.got; s.open += x.done ? 0 : 1; s.count++;
      s.parts.push({ ...base, text: x.n === undefined ? x.text[l] : `${qtyText(l, x.n, x.unit)}${note ? ` (${note})` : ''}` });
      map.set(x.key, s);
    }
  }
  const out: Row[] = [...map.values()].map((s) => {
    const vague = s.key.endsWith('|?'), one = s.count === 1, edit = extra.e[s.key];
    // при различни имена на същия продукт се показва най-краткото; пълните са при рецептите
    const short = [...s.names].sort((a, b) => a.length - b.length || (a < b ? -1 : 1))[0];
    const name = vague && s.texts.size === 1 ? [...s.texts][0] : short;
    const left = vague ? 0 : Math.max(0, s.n - s.got), done = vague ? s.open === 0 : !less(s.got, s.n);
    const qty = vague ? '' : qtyText(l, s.n, s.unit), partly = !vague && !done && s.got > EPS;
    const need = partly ? qtyText(l, left, s.unit) : qty;
    const notes = one && s.notes.size ? ` (${[...s.notes][0]})` : '';
    return {
      key: s.key, dept: departmentOf(s.bg), manual: false, name: edit?.t ?? name + (vague ? '' : notes), qty: edit?.t ? '' : qty, calc: edit?.t ? [name + (vague ? '' : notes), qty].filter(Boolean).join(' – ') : '',
      text: edit?.t ?? [name + (vague ? '' : notes), need].filter(Boolean).join(' – '), parts: s.parts,
      got: partly ? qtyText(l, s.got, s.unit) : '', left: partly ? qtyText(l, left, s.unit) : '', done, edited: edit?.t !== undefined, hidden: edit?.h === 1,
    };
  });
  for (const m of manualRows(extra)) out.push({ key: `m:${m.id}`, dept: departmentOf(bgLabel(m.t)), manual: true, name: m.t, qty: '', calc: '', text: m.t, parts: [], got: '', left: '', done: m.d === 1, edited: false, hidden: false });
  const collate = new Intl.Collator(l === 'bg' ? 'bg-BG' : 'en-GB', { sensitivity: 'base', numeric: true });
  return out.sort((a, b) => DEPARTMENTS.indexOf(a.dept) - DEPARTMENTS.indexOf(b.dept) || collate.compare(a.name, b.name) || (a.key < b.key ? -1 : 1));
}

export const manualRows = (x: Extra): { id: string; t: string; d?: 1 }[] => Object.entries(x.m).filter(([, v]) => !v.x && v.t).map(([id, v]) => ({ id, t: v.t!, ...(v.d ? { d: 1 as const } : {}) })).sort((a, b) => (a.id < b.id ? -1 : 1));

/** Отмята или връща редове: пази купеното количество в партидата и ключа в „shopping-checked“. Връща нови записи; входните не се променят. */
export function tick(entries: readonly Entry[], checked: ReadonlySet<string>, on: boolean, which: (x: Line) => boolean, now: number): { entries: Entry[]; checked: Set<string> } {
  const marks = new Set(checked);
  const out = entries.map((e) => {
    const hit = linesOf(e, checked).filter(which);
    if (!hit.length) return e;
    const got: Record<string, number> = { ...e.got };
    for (const x of hit) {
      for (const k of [x.id, `${idOf(e)}::${e.items[x.pos]}`, `${idOf(e)}::${x.text.bg}`]) marks.delete(k);
      delete got[x.pos];
      if (on) { marks.add(x.id); if (x.n !== undefined) got[x.pos] = x.n; }
    }
    const { got: _g, ...rest } = e;
    return { ...rest, ...(Object.keys(got).length ? { got } : {}), at: now };
  });
  return { entries: out, checked: marks };
}

/** Какво още трябва да се купи, по рецепти – за търсене в магазин. Отметнатото, скритото и вече купената част не влизат. */
export function openItems(entries: readonly Entry[], checked: ReadonlySet<string>, extra: Extra): { items: RawItem[]; skipped: boolean } {
  let skipped = false;
  const items: RawItem[] = [], spare = new Map<string, number>(), all = entries.flatMap((e) => linesOf(e, checked).map((x) => ({ x, e })));
  // купеното в повече за една рецепта покрива същия продукт в друга
  for (const { x } of all) if (x.n !== undefined && x.got > x.n) spare.set(x.key, (spare.get(x.key) ?? 0) + x.got - x.n);
  for (const { x, e } of all) {
    if (extra.e[x.key]?.h) { skipped = true; continue; }
    if (x.n === undefined) { if (x.done) skipped = true; else items.push({ n: x.bg, ...(x.name.en !== x.bg ? { e: x.name.en } : {}), slug: e.slug }); continue; }
    const extraGot = Math.min(spare.get(x.key) ?? 0, Math.max(0, x.n - x.got)), left = x.n - x.got - extraGot;
    if (extraGot) spare.set(x.key, spare.get(x.key)! - extraGot);
    if (x.got || extraGot) skipped = true;
    if (left <= EPS * Math.max(1, x.n)) continue;
    const bgUnit = x.unit === 'pcs' ? '' : x.unit.startsWith('u:') ? x.unit.slice(2) : BG_UNIT[x.unit as UnitKey];
    items.push({ n: x.bg, ...(x.name.en !== x.bg ? { e: x.name.en } : {}), a: left, ...(bgUnit ? { u: bgUnit } : {}), slug: e.slug });
  }
  for (const m of manualRows(extra)) if (m.d) skipped = true; else items.push(parseLine(m.t));
  return { items, skipped };
}
const BG_UNIT: Record<UnitKey, string> = { g: 'г', ml: 'мл', pcs: '', tbsp: 'с. л.', tsp: 'ч. л.', pinch: 'щипка', clove: 'скилидка', sprig: 'стрък', bunch: 'връзка', head: 'глава', leaf: 'лист', slice: 'филия' };

/** Текст за копиране и споделяне: само некупеното, по отдели; при частично купен ред – остатъкът */
export function asText(title: string, rows: readonly Row[], deptName: (d: Department) => string): string {
  const open = rows.filter((r) => !r.done && !r.hidden), out = [title];
  for (const d of DEPARTMENTS) { const list = open.filter((r) => r.dept === d); if (list.length) out.push('', deptName(d), ...list.map((r) => `• ${r.text}`)); }
  return out.join('\n');
}
