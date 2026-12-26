// Произход и статус на рецептата: отпечатък на същественото, записи за проба в кухня и сигнал „кадърът показва друго“.
// Чиста логика (без Astro и без браузър): ползват я страницата, администрацията (cms/lib/origin.mjs) и тестовете.
// Четири различни неща, които не се смесват: status („проверена по източник“ не значи „сготвена“), review, translation.* и пробата.
import { mark } from '../cook/session.ts';

export const ORIGIN_FILE = '_origin.json';
export const PARTS = ['ingredients', 'servings', 'steps', 'heat'] as const;
export type Part = (typeof PARTS)[number];
export interface Marks { rev: string; parts: Record<Part, string> }

// ---------- Отпечатък на същественото ----------
/** Различията само в кавички, тирета, интервали, главни букви и точка накрая не са промяна в готвенето */
const plain = (v: unknown): string => String(v ?? '').normalize('NFC').toLowerCase()
  .replace(/[„“”"'’«»]/g, '').replace(/[‐‑–—−]/g, '-').replace(/\s+/g, ' ').replace(/[.,;:!?…]+(?=\s|$)/g, '').trim();
interface ItemLike { name?: string; amount?: number; unit?: string; note?: string }
export interface Essential {
  servings: number; technique?: string; temperature?: string;
  ingredients: readonly { items: readonly (string | ItemLike)[] }[];
  steps: readonly { text: string; time?: number }[];
}
/** Продукти с количества, порции, стъпки с времена, техника и температура – от българския оригинал. Заглавия, снимки и съвети не влизат. */
export function trialMarks(d: Essential): Marks {
  const item = (i: string | ItemLike) => (typeof i === 'string' ? [plain(i)] : [plain(i.name), i.amount ?? null, plain(i.unit), plain(i.note)]);
  const parts: Record<Part, string> = {
    ingredients: mark(JSON.stringify((d.ingredients ?? []).flatMap((g) => (g.items ?? []).map(item)))),
    servings: mark(String(d.servings ?? '')),
    steps: mark(JSON.stringify((d.steps ?? []).map((s) => [plain(s.text), s.time ?? 0]))),
    heat: mark(JSON.stringify([plain(d.technique), plain(d.temperature)])),
  };
  return { rev: PARTS.map((p) => parts[p]).join('.'), parts };
}
export const changedParts = (from: Record<Part, string>, to: Record<Part, string>): Part[] => PARTS.filter((p) => from[p] !== to[p]);

// ---------- Публичният файл (_origin.json) ----------
// Само безопасни полета: дата, порции, отпечатък и бележки за снимки. Кой е готвил и защо записът е приет остава в базата на администрацията.
export interface PublicTrial { on: string; servings: number; rev: string; edited?: true }
export interface PhotoNote { file: string; bg: string; en: string }
export interface OriginData { version: 1; trials: Record<string, PublicTrial>; photos: Record<string, PhotoNote[]> }
export const emptyOrigin = (): OriginData => ({ version: 1, trials: {}, photos: {} });

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const isDay = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z'); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
const REV = /^[0-9a-z]+(\.[0-9a-z]+){3}$/;
const partsOf = (rev: string): Record<Part, string> => Object.fromEntries(rev.split('.').map((v, i) => [PARTS[i], v])) as Record<Part, string>;
/** Повреден или непознат файл не спира сглобяването: невалидните записи се прескачат, непознатите полета не минават нататък */
export function parseOrigin(v: unknown): OriginData {
  const out = emptyOrigin();
  if (!obj(v) || v.version !== 1) return out;
  if (obj(v.trials)) for (const [slug, t] of Object.entries(v.trials)) {
    if (!obj(t) || !isDay(t.on) || typeof t.rev !== 'string' || !REV.test(t.rev) || !(Number.isInteger(t.servings) && (t.servings as number) > 0)) continue;
    out.trials[slug] = { on: t.on, servings: t.servings as number, rev: t.rev, ...(t.edited === true ? { edited: true as const } : {}) };
  }
  if (obj(v.photos)) for (const [slug, l] of Object.entries(v.photos)) {
    if (!Array.isArray(l)) continue;
    const ok = l.filter((n) => obj(n) && [n.file, n.bg, n.en].every((x) => typeof x === 'string' && x.trim())).map((n) => ({ file: n.file as string, bg: n.bg as string, en: n.en as string }));
    if (ok.length) out.photos[slug] = ok;
  }
  return out;
}

// ---------- Проба ----------
export type TrialState = { kind: 'none' } | { kind: 'current' | 'edited'; trial: PublicTrial } | { kind: 'stale'; trial: PublicTrial; changed: Part[] };
/** none – няма запис; current – сготвена по сегашния текст; edited – текстът е пипнат, без да се променя готвенето; stale – нужна е нова проба */
export function trialState(trial: PublicTrial | undefined, now: Marks): TrialState {
  if (!trial) return { kind: 'none' };
  if (trial.rev === now.rev) return { kind: trial.edited ? 'edited' : 'current', trial };
  return { kind: 'stale', trial, changed: changedParts(partsOf(trial.rev), now.parts) };
}

// ---------- Кадърът и текстът ----------
const DIFF = /^(?:На (?:част от )?снимките|Снимките (?:показват|се различават))\s[\s\S]*(?:рецепт|текста)/i;
const DIFF_EN = /^(?:(?:In|On) the photos|The photos (?:show|differ)|Some photos show)\s[\s\S]*(?:recipe|text)/i;
/** Кои от съветите са всъщност бележка „снимките показват друго“. Местата са еднакви на двата езика. */
export function photoDiffIndexes(bgTips: readonly string[]): number[] {
  return bgTips.flatMap((x, i) => (DIFF.test(x) ? [i] : []));
}
/** Разделя съветите на истински съвети и бележки за разлика. Ако преводът е с друг брой редове, се търси по самия текст. */
export function splitTips(tips: readonly string[], bgTips: readonly string[]): { tips: string[]; diffs: string[] } {
  const at = tips.length === bgTips.length ? new Set(photoDiffIndexes(bgTips)) : null;
  const is = (x: string, i: number) => (at ? at.has(i) : DIFF.test(x) || DIFF_EN.test(x));
  return { tips: tips.filter((x, i) => !is(x, i)), diffs: tips.filter(is) };
}

// ---------- Бележката „context“ ----------
// Част от изреченията обясняват откъде е рецептата; останалите са за самото ястие (и понякога за безопасността) и остават в края на страницата.
const FROM = [
  /^Рецептата е (?:написана|разработена|реконструирана) редакционно по /, /^Рецептата е реконструирана по /,
  /^Продуктите, количествата и основните стъпки са от публикацията на рецептата/, /^Количествата са взети от редакционната картичка/,
  /^Времената, мизанпласът, признаците за готовност и съветите са допълнени редакционно/,
  /^Количествата(?:, времената и температурите|, температурите и времената| и времената)? са (?:професионално )?ориентировъчни(?: – рецептата не е изпитана в кухня| и чакат проверка в кухня)?\.$/,
  /^(?:Рецептата е реконструкция; р|Р)едакторска проверка\.$/,
];
const SOURCED = /^(?:Продуктите, количествата и основните стъпки са от публикацията|Количествата са взети от редакционната картичка)/;
const PHOTOS = /^Снимките са (?:от публикацията и са )?илюстративни \(генерирани/;
export const sentences = (s: string | undefined): string[] => (s ?? '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[„“"«]?[A-ZА-Я])/).filter(Boolean);
export interface ContextParts { origin: string[]; diffs: string[]; photos: string[]; rest: string[]; sourced: boolean }
/** Разпределя бележката по смисъл; при друг брой изречения в превода всичко остава в rest – нищо не се губи */
export function splitContext(text: string | undefined, bgText: string | undefined): ContextParts {
  const out: ContextParts = { origin: [], diffs: [], photos: [], rest: [], sourced: false }, own = sentences(text), bg = sentences(bgText);
  if (own.length !== bg.length) return { ...out, rest: own };
  bg.forEach((s, i) => {
    if (SOURCED.test(s)) out.sourced = true;
    (FROM.some((re) => re.test(s)) ? out.origin : DIFF.test(s) ? out.diffs : PHOTOS.test(s) ? out.photos : out.rest).push(own[i]);
  });
  return out;
}
