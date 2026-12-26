// Справочникът със замените: проверка на записите и избор на подходящите за всеки ред. Ползва се при сглобяване и от тестовете.
import { sureAllergens, possibleAllergens } from '../allergens.mjs';
import { productOf } from '../shopping/needs.ts';
import { NOTES, USES, names, str, type GeneralSwap, type Lang, type Names, type Option, type Product, type Ratio, type RecipeSwap, type RowOptions, type SwapData, type Use } from './index.ts';

const day = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().startsWith(x);
const ratioOk = (r: Ratio | null | undefined) => !r || (Number.isFinite(r.a) && r.a > 0 && str(r.u, 20) && str(r.eu, 20));

/** Проверка на един запис. Празен списък – редът е наред; иначе какво не е. */
export function badRecipeSwap(x: RecipeSwap): string[] {
  const e: string[] = [];
  if (!str(x?.recipe, 120) || !str(x?.text)) return ['няма рецепта или текст'];
  if (!Array.isArray(x.from) || !x.from.length || !x.from.every((f) => str(f, 160))) e.push('няма изходен продукт');
  if (!Array.isArray(x.to) || !x.to.length) return [...e, 'няма заместител'];
  for (const t of x.to) {
    if (!names(t)) e.push('заместителят няма име на двата езика');
    if (!ratioOk(t.ratio)) e.push('пропорцията няма количество и единица');
    if (t.allergens && !t.allergens.every((a) => str(a, 60))) e.push('алергенът е празен');
    if (t.share !== undefined && !(t.share > 0 && t.share < 1)) e.push('частта трябва да е между 0 и 1');
  }
  return e;
}
export function badGeneralSwap(x: GeneralSwap, words: SwapData['words'], today = new Date().toISOString().slice(0, 10)): string[] {
  const e: string[] = [];
  if (!str(x?.from, 60)) return ['няма изходен продукт'];
  if (!words[x.from]) e.push(`няма думи за продукта ${x.from}`);
  if (!names(x.to)) return [...e, 'заместителят няма име на двата езика'];
  if (productOf(x.to.bg, x.to.en)?.key === x.from) e.push('продуктът замества сам себе си');
  if (!Array.isArray(x.fits) || !x.fits.length || !x.fits.every((u) => USES.includes(u))) e.push('няма приложима техника');
  for (const n of x.not ?? []) { if (!USES.includes(n.use) || !names(n)) e.push('неприложимото няма техника или обяснение на двата езика'); if (x.fits?.includes(n.use)) e.push(`${n.use} е и подходяща, и неподходяща`); }
  for (const k of NOTES) if (x[k] && !names(x[k])) e.push(`${k} не е на двата езика`);
  if (!ratioOk(x.ratio)) e.push('пропорцията няма количество и единица');
  if (x.ratio && !x.source) e.push('число без източник');
  if (x.state !== 'checked' && x.state !== 'suggestion') e.push('непознато състояние');
  if (x.state === 'checked' && (!day(x.checked) || x.checked > today || !str(x.source))) e.push('проверен запис без дата и източник');
  if (x.state === 'suggestion' && x.checked) e.push('предложение с дата на проверка');
  return e;
}

// ---------- За какво служи продуктът в рецептата ----------
export interface Step { title?: string; text: string; why?: string; cue?: string; avoid?: string }
export interface Row { i: number; bg: string; en: string; a?: number; u?: string; group?: string }
const L = '(?<![\\p{L}])', END = '\\p{L}{0,5}(?![\\p{L}])';
const word = (s: string, end = END) => new RegExp(`${L}(?:${s})${end}`, 'iu');
const TITLE: [Use, RegExp][] = [
  ['dough', word('тест|блат|кори(?!ц)')], ['cream', word('крем(?!а сирене| ?сос| ?суп)|мус')], ['sauce', word('сос|дресинг|заливк|винегрет')], ['finish', word('поднася|сервира|гарнир|поръсва|украс')],
];
const TECH: [Use, RegExp][] = [
  ['saute', word('запърж|задуш|сотир|запот|пропърж|запеч(?:е|а)т|запич', '\\p{L}*')], ['fry', word('пърж|фритюр', '\\p{L}*')], ['boil', word('вар(?:и|я|е)|свар|къкр|кип|заври|ври|потуш', '\\p{L}*')],
  ['bake', word('пече|печ(?:ен|и)|изпеч|опеч|допеч|фурн', '\\p{L}*')], ['dough', word('омес|меси|замес|тест(?!о за палач)|блатов', '\\p{L}*')], ['cream', word('разбий|разбива|разбит|на сняг', '\\p{L}*')],
  ['sauce', word('сос', '\\p{L}{0,4}')], ['finish', word('поръс|гарнир|сервир|поднес|поднас|украс|полей', '\\p{L}*')],
];
/** Изречение по изречение, за да не се смесват действията с различни продукти */
const sentences = (s: Step) => `${s.title ?? ''}. ${s.text}`.split(/(?<=[.;!?])\s+/);
/** Техниките, в които участва редът. Група „За тестото“ или „За крема“ е решаваща; иначе важат изреченията, които споменават продукта. */
export function usesOf(row: Row, rows: readonly Row[], steps: readonly Step[], mention: RegExp | null): Set<Use> {
  const group = TITLE.filter(([, r]) => row.group && r.test(row.group)).map(([u]) => u);
  if (group.length) return new Set(group);
  const flour = rows.some((r) => r.group === row.group && /брашно/i.test(r.bg) && r.u === 'г' && (r.a ?? 0) >= 150);
  if (flour) return new Set(['dough']);
  const out = new Set<Use>();
  if (mention) for (const s of steps) for (const x of sentences(s)) if (mention.test(x)) for (const [u, r] of TECH) if (r.test(x)) out.add(u);
  return out;
}

// ---------- Как продуктът се нарича в стъпките ----------
const GENERIC = /^(?:филе(?:та|то)?|парчет?[оа]|резен(?:а|и)?|кръга|едр[иа]|малк[иа]|голем[иа]|тънк[иа]|дебел[иа]|прес(?:ен|на|но|ни)|сварен[оаи]?|месо|листа|млади|врат(?:на|но)?|настърган[оаи]?|ситно|нарязан[оаи]?|бучки|топки|fillets?|slices?|pieces?|meat|fresh|leaves|large|small|whole|cloves?|chops?|rounds?|thin|thick)$/i;
/** Дума за продукт без запис в words: последното съществително преди уточненията („филета от сьомга с кожа“ → „сьомг“) */
export function stemOf(name: string, l: Lang): string {
  let s = name.toLowerCase().replace(/\([^)]*\)/g, ' ').split(',')[0].replace(l === 'bg' ? /\s(?:с|със|без|по|или|за)\s.*$/ : /\s(?:with|without|or|for|about)\s.*$/, ' ');
  const of = s.split(l === 'bg' ? /\s(?:от|на)\s/ : /\s(?:of|from)\s/);
  s = of.length > 1 && of[0].trim().split(/\s+/).every((w) => GENERIC.test(w) || !/\p{L}/u.test(w)) ? of[1] : of[0];
  const w = s.match(/\p{L}{3,}/gu)?.filter((x) => !GENERIC.test(x)) ?? [], last = w.at(-1) ?? '';
  return l === 'bg' ? last.replace(/(?:ове|еве|ци|и|а|я|о|е|й)$/u, '') : last.replace(/(?:ies|es|s|y)$/u, '');
}
export function mentionOf(key: string, row: Names, words: SwapData['words'], l: Lang): RegExp | null {
  const s = words[key]?.[l] ?? stemOf(row[l], l);
  return s.length >= 3 || words[key] ? word(s, l === 'bg' ? '(?:\\p{L}{0,3}|ията|иите|етата|овете|евете)(?!\\p{L})' : '\\p{L}{0,3}(?!\\p{L})') : null;
}
/** Номерата (от 1) на стъпките, които споменават продукта – в текста и в бележките към него */
export const stepsWith = (r: RegExp | null, steps: readonly Step[]): number[] =>
  r ? steps.flatMap((s, i) => ([s.title, s.text, s.why, s.cue, s.avoid].some((x) => x && r.test(x)) ? [i + 1] : [])) : [];

// ---------- Възможности за рецептата ----------
export interface RecipeInput { id: string; rows: Row[]; steps: Record<Lang, Step[]>; substitutions: { bg: string[]; en: string[] } }

const flat = (s: string) => s.replace(/\s+/g, ' ').trim();
const product = (n: Names): Product => ({ key: productOf(n.bg, n.en)?.key ?? `x:${n.bg.toLowerCase()}`, bg: n.bg, en: n.en });
const allergens = (n: Names) => { const al = [...sureAllergens([n.bg], [n.en]).keys()]; return { al, maybe: (possibleAllergens([], [n.bg], [n.en]) as string[]).filter((a) => !al.includes(a)) }; };

/** Продуктите на рецептата със заместителите им. Заглавия вътре в списъка и вода не са продукти. */
export function optionsFor(data: SwapData, r: RecipeInput): RowOptions[] {
  const own = data.recipes.filter((x) => x.recipe === r.id && !badRecipeSwap(x).length && r.substitutions.bg.some((s) => flat(s) === flat(x.text)));
  return r.rows.flatMap((row): RowOptions[] => {
    const p = productOf(row.bg, row.en); if (!p) return [];
    const from: Product = { key: p.key, bg: row.bg, en: row.en }, opts: Option[] = [], not: RowOptions['not'] = [];
    const steps = { bg: stepsWith(mentionOf(p.key, row, data.words, 'bg'), r.steps.bg), en: stepsWith(mentionOf(p.key, row, data.words, 'en'), r.steps.en) };
    const push = (o: Omit<Option, 'id' | 'al' | 'maybe'>, known?: string[]) => {
      const a = known ? { al: known, maybe: [] } : allergens(o.to), id = `${p.key}>${o.to.key}${o.share ? `/${o.share}` : ''}`;
      if (o.to.key !== p.key || o.state === 'recipe') { if (!opts.some((x) => x.id === id || flat(x.to.bg) === flat(o.to.bg))) opts.push({ id: opts.some((x) => x.to.key === o.to.key) ? `${id}#${opts.length}` : id, ...o, ...a }); }
    };
    for (const x of own) if (x.from.some((f) => flat(f) === flat(row.bg))) for (const t of x.to) {
      const at = r.substitutions.bg.findIndex((s) => flat(s) === flat(x.text)), en = r.substitutions.en[at];
      push({ to: product(t), state: 'recipe', q: t.ratio, share: t.share, text: { bg: x.text, en: en ?? x.text }, notes: {} }, t.allergens);
    }
    const general = data.suggestions.filter((x) => x.from === p.key && !badGeneralSwap(x, data.words).length);
    const uses = general.length ? usesOf(row, r.rows, r.steps.bg, mentionOf(p.key, row, data.words, 'bg')) : new Set<Use>();
    for (const x of general) {
      const no = x.not?.find((n) => uses.has(n.use));
      if (no) { if (!opts.some((o) => o.to.key === product(x.to).key)) not.push({ to: x.to, why: { bg: no.bg, en: no.en } }); continue; }
      if (!x.fits.some((u) => uses.has(u))) continue; // не се разбира за какво служи – не се предлага наслуки
      push({ to: product(x.to), state: x.state, q: x.ratio ?? undefined, notes: Object.fromEntries(NOTES.flatMap((k) => (x[k] ? [[k, x[k]]] : []))), ...(x.source ? { source: x.source } : {}), ...(x.checked ? { checked: x.checked } : {}) }, x.allergens);
    }
    return [{ i: row.i, from, steps, al: allergens(row).al, opts, not }];
  });
}

