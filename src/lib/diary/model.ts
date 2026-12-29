// F17 „Личен кулинарен дневник“ – чиста логика без браузър. Един и същ вид запис за гост (localStorage) и за профил (API).
// Стабилен UUID, време на промяна и белег за изтрито – за бъдещо синхронизиране (F19). Личната оценка остава само тук.

export const MAX = { entries: 2000, note: 500, changes: 500, collections: 10, collection: 40, title: 200, photos: 4, servings: 48 } as const;
/** Второ натискане на „Сготвих“ за същата рецепта в този прозорец не прави нов запис */
export const REPEAT_GUARD_MS = 10_000;

export interface Entry {
  id: string; recipe: string; titles: { bg?: string; en?: string };
  date: string; // ГГГГ-ММ-ДД – деня на готвене, по часовника на посетителя
  servings: number | null; rating: number | null; note: string; changes: string;
  collections: string[]; family: boolean; photos: string[];
  created: number; updated: number;
}
export interface Diary { v: 1; entries: Entry[]; gone: Record<string, number> }
export const emptyDiary = (): Diary => ({ v: 1, entries: [], gone: {} });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isId = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);
const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;

export function newId(random: (b: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  const b = random(new Uint8Array(16)); // randomUUID липсва по http извън localhost
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export const dayOf = (at: number): string => { const d = new Date(at), p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
export const isDay = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || v < '2000-01-01' || v > '2100-12-31') return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : '');
const int = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null);
export function collectionList(v: unknown): string[] {
  const list = typeof v === 'string' ? v.split(',') : Array.isArray(v) ? v : [];
  const seen = new Map<string, string>();
  for (const x of list) {
    const name = text(x, MAX.collection).replace(/\s+/g, ' ');
    if (name && !seen.has(name.toLocaleLowerCase('bg'))) seen.set(name.toLocaleLowerCase('bg'), name);
  }
  return [...seen.values()].slice(0, MAX.collections);
}

/** Запис от непознат източник (хранилище, файл, сървър) → годен запис или null. Датата не се измисля. */
export function cleanEntry(v: unknown): Entry | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const e = v as Record<string, any>;
  if (!isId(e.id) || typeof e.recipe !== 'string' || !SLUG.test(e.recipe) || !isDay(e.date)) return null;
  const created = int(e.created, 0, 8.64e15), updated = int(e.updated, 0, 8.64e15);
  if (created === null || updated === null) return null;
  const titles: Entry['titles'] = {};
  for (const l of ['bg', 'en'] as const) { const t = text(e.titles?.[l], MAX.title); if (t) titles[l] = t; }
  return {
    id: e.id, recipe: e.recipe, titles, date: e.date,
    servings: int(e.servings, 1, MAX.servings), rating: int(e.rating, 1, 5),
    note: text(e.note, MAX.note), changes: text(e.changes, MAX.changes),
    collections: collectionList(e.collections), family: e.family === true,
    photos: (Array.isArray(e.photos) ? [...new Set<unknown>(e.photos)].filter(isId) : []).slice(0, MAX.photos),
    created, updated,
  };
}

/** Прочетеното от хранилището; damaged – колко неща не могат да се покажат (целият запис – 1) */
export function parseDiary(raw: unknown): { diary: Diary; damaged: number } {
  const diary = emptyDiary();
  if (raw === null || raw === undefined || raw === '') return { diary, damaged: 0 };
  let v: any = raw;
  if (typeof raw === 'string') { try { v = JSON.parse(raw); } catch { return { diary, damaged: 1 }; } }
  if (!v || v.v !== 1 || !Array.isArray(v.entries)) return { diary, damaged: 1 };
  let damaged = 0;
  const seen = new Set<string>();
  for (const x of v.entries) {
    const e = cleanEntry(x);
    if (e && !seen.has(e.id)) { seen.add(e.id); diary.entries.push(e); } else damaged++;
  }
  if (v.gone && typeof v.gone === 'object') for (const [k, at] of Object.entries(v.gone)) if (isId(k) && typeof at === 'number') diary.gone[k] = at;
  return { diary, damaged };
}

export type NewEntry = Pick<Entry, 'recipe' | 'titles'> & Partial<Pick<Entry, 'id' | 'date' | 'servings' | 'rating' | 'note' | 'changes' | 'collections' | 'family'>>;
export function makeEntry(input: NewEntry, now: number): Entry {
  const e = cleanEntry({ ...input, id: input.id ?? newId(), date: input.date ?? dayOf(now), photos: [], created: now, updated: now });
  if (!e) throw new Error('diary: bad entry');
  return e;
}

/** „Сготвих“: два клика не правят два записа */
export function recentSame(entries: Entry[], recipe: string, now: number): Entry | undefined {
  return entries.find((e) => e.recipe === recipe && now - e.created >= 0 && now - e.created < REPEAT_GUARD_MS);
}

/** Добавя или заменя по id (повторна заявка не дублира); връща нов дневник */
export function put(diary: Diary, entry: Entry): Diary {
  const i = diary.entries.findIndex((e) => e.id === entry.id);
  if (i < 0 && diary.entries.length >= MAX.entries) throw new Error('diary: full');
  const gone = { ...diary.gone }; delete gone[entry.id];
  return { v: 1, entries: i < 0 ? [...diary.entries, entry] : diary.entries.map((e, k) => (k === i ? entry : e)), gone };
}
/** Белегът за изтрито се пази 180 дни – колкото е обещано в „Поверителност“ и за профила */
export const GONE_KEEP_MS = 180 * 86400e3;
export function remove(diary: Diary, id: string, now: number): Diary {
  return { v: 1, entries: diary.entries.filter((e) => e.id !== id), gone: { ...Object.fromEntries(Object.entries(diary.gone).filter(([, at]) => now - at < GONE_KEEP_MS)), [id]: now } };
}

// ---------- Един запис, отворен на две места ----------
/** Записът е променен (current) или изтрит (null) другаде, след като е отворен за редакция */
export class DiaryConflict extends Error { current: Entry | null; constructor(current: Entry | null) { super('diary: conflict'); this.current = current; } }
const FIELDS = ['date', 'servings', 'rating', 'note', 'changes', 'collections', 'family'] as const;
export const sameEntry = (a: Entry, b: Entry): boolean => FIELDS.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));
/** Събира двете промени спрямо отворената версия. Текст, писан и на двете места, се пази целият; null – не се побира и човекът решава. */
export function mergeEdit(base: Entry, theirs: Entry, mine: Entry): Entry | null {
  const same = (k: (typeof FIELDS)[number], a: Entry, b: Entry) => JSON.stringify(a[k]) === JSON.stringify(b[k]);
  const out: Entry = { ...mine, photos: theirs.photos };
  for (const k of FIELDS) {
    if (same(k, theirs, base) || same(k, theirs, mine)) continue;
    if (same(k, mine, base)) { Object.assign(out, { [k]: theirs[k] }); continue; }
    if (k === 'note' || k === 'changes') out[k] = mine[k].includes(theirs[k]) ? mine[k] : theirs[k].includes(mine[k]) ? theirs[k] : `${theirs[k]}\n\n${mine[k]}`;
    else if (k === 'collections') out.collections = collectionList([...theirs.collections, ...mine.collections]);
  }
  return out.note.length > MAX.note || out.changes.length > MAX.changes ? null : out;
}

/** Полета с една стойност, сменени и на двете места по различен начин: при събирането остава моята, а другата се заменя */
export const replaced = (base: Entry, theirs: Entry, mine: Entry): ('date' | 'servings' | 'rating' | 'family')[] =>
  (['date', 'servings', 'rating', 'family'] as const).filter((k) => theirs[k] !== base[k] && theirs[k] !== mine[k] && mine[k] !== base[k]);

export interface Filter { q?: string; collection?: string; rating?: number; family?: boolean; year?: string }
export function filterEntries(entries: Entry[], f: Filter, title: (e: Entry) => string): Entry[] {
  const q = (f.q ?? '').trim().toLocaleLowerCase('bg');
  return entries.filter((e) => (!q || [title(e), e.note, e.changes, ...e.collections].join('\n').toLocaleLowerCase('bg').includes(q))
    && (!f.collection || e.collections.includes(f.collection))
    && (!f.rating || (e.rating ?? 0) >= f.rating)
    && (!f.family || e.family)
    && (!f.year || e.date.startsWith(f.year)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
}
export const collectionsOf = (entries: Entry[]) => [...new Set(entries.flatMap((e) => e.collections))].sort((a, b) => a.localeCompare(b, 'bg'));
/** Преименува (to) или маха (to = '') колекция; връща само променените записи */
export function retag(entries: Entry[], from: string, to: string, now: number): Entry[] {
  return entries.filter((e) => e.collections.includes(from)).map((e) => ({ ...e, collections: collectionList(e.collections.map((c) => (c === from ? to : c))), updated: now }));
}

// ---------- Износ и внос ----------
export const EXPORT_APP = 'moderna-kuhnya-diary';
export interface PhotoData { id: string; type: string; data: string } // base64
export interface DiaryFile { app: typeof EXPORT_APP; v: 1; exported: string; entries: Entry[]; photos: PhotoData[] }
export const makeFile = (entries: Entry[], photos: PhotoData[], now: number): DiaryFile => ({ app: EXPORT_APP, v: 1, exported: new Date(now).toISOString(), entries, photos });

export function parseFile(raw: string, now = Date.now()): { entries: Entry[]; photos: Map<string, PhotoData>; skipped: number } | null {
  let v: any;
  try { v = JSON.parse(raw); } catch { return null; }
  if (!v || v.app !== EXPORT_APP || v.v !== 1 || !Array.isArray(v.entries)) return null;
  const entries = new Map<string, Entry>();
  let skipped = 0;
  for (const x of v.entries.slice(0, MAX.entries)) {
    const e = cleanEntry(x);
    if (!e) { skipped++; continue; }
    // време от бъдещето (грешен часовник или пипнат файл) би побеждавало всяка следваща промяна
    const latest = now + 86400e3; if (e.created > latest) e.created = Date.parse(`${e.date}T12:00:00Z`); if (e.created > latest) e.created = now; if (e.updated > latest) e.updated = e.created;
    const old = entries.get(e.id);
    if (!old || e.updated > old.updated) entries.set(e.id, e);
  }
  const photos = new Map<string, PhotoData>();
  for (const p of Array.isArray(v.photos) ? v.photos : []) if (isId(p?.id) && typeof p.data === 'string' && /^image\/(jpeg|png|webp)$/.test(p.type) && /^[A-Za-z0-9+/]*={0,2}$/.test(p.data)) photos.set(p.id, { id: p.id, type: p.type, data: p.data });
  return { entries: [...entries.values()], photos, skipped };
}

/** Какво от файла трябва да се запише: новите и по-новите от наличните. Повторен внос не добавя нищо. */
export function planImport(current: Entry[], incoming: Entry[]): { write: Entry[]; added: number; updated: number; same: number } {
  const have = new Map(current.map((e) => [e.id, e]));
  const write: Entry[] = [];
  let added = 0, updated = 0, same = 0;
  for (const e of incoming) {
    const old = have.get(e.id);
    if (!old) { added++; write.push(e); } else if (e.updated > old.updated) { updated++; write.push(e); } else same++;
  }
  return { write, added, updated, same };
}

// ---------- Снимки ----------
export const PHOTO = { maxInput: 15 * 1024 * 1024, maxSide: 1600, maxStored: 3 * 1024 * 1024, quality: 0.85 } as const;
/** Истинският тип по подписа на файла, не по името. HEIC се разпознава, за да се обясни отказът. */
export function sniffImage(b: Uint8Array): 'jpeg' | 'png' | 'webp' | 'heic' | null {
  const s = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b.length < 16) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b[0] === 0x89 && s(1, 4) === 'PNG') return 'png';
  if (s(0, 4) === 'RIFF' && s(8, 12) === 'WEBP') return 'webp';
  if (s(4, 8) === 'ftyp' && /^(heic|heix|hevc|hevx|mif1|msf1)$/.test(s(8, 12))) return 'heic';
  return null;
}
export function fit(w: number, h: number, max: number = PHOTO.maxSide): [number, number] {
  const k = Math.min(1, max / Math.max(w, h));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}
