// „Кулинарна карта на България“ (F12): чистата логика – предложения от текста на рецептата, решенията на редактора и формите.
// Без браузър и без Astro; ползва се от сайта, от администрацията и от проверките.
export const DECISIONS_FILE = '_regions.json';
export const KINDS = ['traditional', 'variant', 'interpretation'] as const;
export type Kind = (typeof KINDS)[number];
export interface Region { id: string; terms: string[]; shape: number[][]; label: number[] }
/** Полетата, в които назоваването на област е основание. Сервирането, съветите, замените, продуктите и снимките не са. */
export const BASIS_FIELDS = ['title', 'tags', 'description', 'intro', 'context'] as const;
export type BasisField = (typeof BASIS_FIELDS)[number] | 'editor';
export interface Basis { field: BasisField; quote: string }
export interface Proposal { region: string; basis: Basis[] }

/** Предложения само от изрично назоваване в текста на самата рецепта. Нищо тук не е потвърдено. */
export function detect(regions: Region[], data: Partial<Record<(typeof BASIS_FIELDS)[number], unknown>>): Proposal[] {
  const out: Proposal[] = [];
  for (const r of regions) {
    const re = new RegExp(`(?<![\\p{L}])(?:${r.terms.join('|')})[\\p{L}]*`, 'iu'), basis: Basis[] = [];
    for (const field of BASIS_FIELDS) {
      const value = data[field], text = (Array.isArray(value) ? value.join(', ') : typeof value === 'string' ? value : '').replace(/\s+/g, ' ');
      const m = re.exec(text);
      if (!m) continue;
      const from = Math.max(0, m.index - 50), to = Math.min(text.length, m.index + m[0].length + 50);
      basis.push({ field, quote: `${from ? '…' : ''}${text.slice(from, to).trim()}${to < text.length ? '…' : ''}` });
    }
    if (basis.length) out.push({ region: r.id, basis });
  }
  return out;
}

export interface Decision { state: 'confirmed' | 'rejected'; kind?: Kind; on: string; basis: string }
export type Decisions = Record<string, Record<string, Decision>>;
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const SLUG = /^[a-z0-9-]{1,160}$/;
/** Повреден или непознат файл не спира нищо: невалидните записи се прескачат (потвърдено без вид не се приема). */
export function parseDecisions(v: unknown, ids: string[]): Decisions {
  const out: Decisions = {};
  if (!obj(v) || v.version !== 1 || !obj(v.recipes)) return out;
  for (const [slug, list] of Object.entries(v.recipes)) {
    if (!SLUG.test(slug) || !obj(list)) continue;
    for (const [id, d] of Object.entries(list)) {
      if (!ids.includes(id) || !obj(d) || (d.state !== 'confirmed' && d.state !== 'rejected')) continue;
      if (d.state === 'confirmed' && !KINDS.includes(d.kind as Kind)) continue;
      (out[slug] ??= {})[id] = { state: d.state, ...(d.state === 'confirmed' ? { kind: d.kind as Kind } : {}), on: typeof d.on === 'string' ? d.on : '', basis: typeof d.basis === 'string' ? d.basis : '' };
    }
  }
  return out;
}
/** Само потвърдените от редактор връзки на една област, по вид. live – публикуваните рецепти: другите не се показват. */
export function confirmed(decisions: Decisions, region: string, live: Iterable<string>): Record<Kind, string[]> {
  const out: Record<Kind, string[]> = { traditional: [], variant: [], interpretation: [] };
  for (const slug of new Set(live)) { const d = decisions[slug]?.[region]; if (d?.state === 'confirmed') out[d.kind!].push(slug); }
  return out;
}
export const hasRegion = (decisions: Decisions, slug: string) => Object.values(decisions[slug] ?? {}).some((d) => d.state === 'confirmed');

export interface Outline { width: number; height: number; k: number; minX: number; minY: number; scale: number; d: string }
/** Географски точки → координати в контура на страната. */
export const project = (o: Outline, [lon, lat]: number[]): [number, number] => [Math.round((lon * o.k - o.minX) * o.scale * 10) / 10, Math.round((-lat - o.minY) * o.scale * 10) / 10];
export const pathOf = (o: Outline, shape: number[][]) => `M${shape.map((p) => project(o, p).join(' ')).join('L')}Z`;
