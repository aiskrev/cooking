// „Кулинарна карта на света“ (F11): чистата логика – кухня ↔ държава/културен регион, филтри, адрес, увеличаване и попадение.
// Без браузър и без Astro; ползва се от страницата, от скрипта ѝ и от проверките.

export type Part = 'europe' | 'asia' | 'africa' | 'americas' | 'oceania';
export const PARTS: Part[] = ['europe', 'asia', 'africa', 'americas', 'oceania'];
export type Kind = 'country' | 'region' | 'unplaced';
export interface Places {
  cuisines: Record<string, { countries?: string[]; region?: string }>;
  regions: Record<string, { countries: string[]; part: string }>;
  parts: Record<string, string>;
}
export interface Placement { kind: Kind; countries: string[]; region: string | null; parts: Part[] }

/** Къде стои кухнята на картата. Непозната или несигурна кухня няма нито държава, нито регион. */
export function placeOf(places: Places, id: string): Placement {
  const p = Object.hasOwn(places.cuisines, id) ? places.cuisines[id] : undefined;
  const region = p?.region && places.regions[p.region] ? p.region : null;
  const countries = region ? places.regions[region].countries : (p?.countries ?? []);
  const parts = region ? [places.regions[region].part] : countries.map((c) => places.parts[c]);
  return { kind: region ? 'region' : countries.length ? 'country' : 'unplaced', countries, region, parts: [...new Set(parts)].filter((x): x is Part => PARTS.includes(x as Part)) };
}

export interface State { cuisine: string; q: string; part: Part | ''; kind: Kind | '' }
const ID = /^[a-z0-9-]{1,60}$/;
export function parseState(search: string): State {
  const p = new URLSearchParams(search);
  const part = p.get('part') as Part, kind = p.get('kind') as Kind, cuisine = p.get('cuisine') ?? '';
  return { cuisine: ID.test(cuisine) ? cuisine : '', q: (p.get('q') ?? '').slice(0, 60), part: PARTS.includes(part) ? part : '', kind: ['country', 'region'].includes(kind) ? kind : '' };
}
export function toQuery(s: State): string {
  const p = new URLSearchParams();
  for (const k of ['cuisine', 'q', 'part', 'kind'] as const) if (s[k]) p.set(k, s[k]);
  const q = p.toString();
  return q ? `?${q}` : '';
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('bg').replace(/\s+/g, ' ').trim();
/** text – имената на кухнята и държавите ѝ (на двата езика), за търсене. */
export function matches(item: { text: string; parts: string; kind: string }, s: State): boolean {
  if (s.part && !item.parts.split(' ').includes(s.part)) return false;
  if (s.kind && item.kind !== s.kind) return false;
  const words = fold(s.q).split(' ').filter(Boolean), text = fold(item.text);
  return words.every((w) => text.includes(w));
}

export interface Box { x: number; y: number; w: number; h: number }
export const MAX_ZOOM = 12;
/** Изгледът остава вътре в картата, със същото съотношение и най-много MAX_ZOOM пъти увеличение. */
export function clampBox(b: Box, full: Box): Box {
  const w = Math.min(full.w, Math.max(full.w / MAX_ZOOM, b.w)), h = (w * full.h) / full.w;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const fit = (v: number, lo: number, span: number, size: number) => Math.min(lo + span - size, Math.max(lo, v));
  return { x: fit(cx - w / 2, full.x, full.w, w), y: fit(cy - h / 2, full.y, full.h, h), w, h };
}
export const zoomBy = (b: Box, factor: number, full: Box): Box => clampBox({ x: b.x + b.w / 2 - b.w / factor / 2, y: b.y + b.h / 2 - b.h / factor / 2, w: b.w / factor, h: b.h / factor }, full);
export const centerOn = (b: Box, x: number, y: number, full: Box): Box => clampBox({ x: x - b.w / 2, y: y - b.h / 2, w: b.w, h: b.h }, full);

/** Най-близкият маркер до докосването (в единиците на картата), ако е в обсега – така и малките острови се уцелват. */
export function nearest<T extends { x: number; y: number }>(points: T[], x: number, y: number, reach: number): T | null {
  let best: T | null = null, min = reach;
  for (const p of points) { const d = Math.hypot(p.x - x, p.y - y); if (d <= min) { best = p; min = d; } }
  return best;
}
