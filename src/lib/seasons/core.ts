// Сезонен кулинарен календар: чиста логика без Astro и браузър (сайт, администрация, проверки).
// Денят е календарен ден в Europe/Sofia – часовата зона на устройството няма значение. Периодите са в periods.json.
export const TIMEZONE = 'Europe/Sofia';
export const MIN_ITEMS = 3;
export const LIMIT = 8;

export type Edge = { md?: string; easter?: number };
export interface Period { id: string; start: Edge; end: Edge; priority: number; tags: string[]; exclude: string[]; slugs: string[]; fallback: string[]; sources: string[] }
export interface Override { off?: boolean; start?: string; end?: string; add?: string[]; remove?: string[] }
export type Overrides = Record<string, Override>;
export interface Item { slug: string; tags: readonly string[] }
export type ActivePeriod = Period & { off?: boolean };

const DAY = 86_400_000;
/** Номер на деня (дни от 1970-01-01). Месец 1–12; ден извън месеца прелива, както в Date. */
export const dayNumber = (y: number, m: number, d: number): number => Date.UTC(y, m - 1, d) / DAY;
export const isoOf = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10);
export function parseIso(s: string): number | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? '');
  if (!m) return null;
  const day = dayNumber(+m[1], +m[2], +m[3]);
  return isoOf(day) === s ? day : null;
}
/** Валиден „месец-ден“ (вкл. 02-29). */
export const isMonthDay = (s: unknown): s is string => typeof s === 'string' && /^\d\d-\d\d$/.test(s) && parseIso(`2028-${s}`) !== null;

/** Православен Великден (по юлианския календар, алгоритъм на Мийъс), върнат като григориански ден. Важи за 1900–2099. */
export function orthodoxEaster(year: number): number {
  const d = (19 * (year % 19) + 15) % 30, e = (2 * (year % 4) + 4 * (year % 7) - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31), date = ((d + e + 114) % 31) + 1;
  return dayNumber(year, month, date) + 13;
}

function edgeDay(edge: Edge, year: number): number {
  if (edge.easter !== undefined) return orthodoxEaster(year) + edge.easter;
  const [m, d] = edge.md!.split('-').map(Number);
  // 29 февруари в невисокосна година = 28 февруари (последният ден на зимата)
  return m === 2 && d === 29 ? dayNumber(year, 3, 1) - 1 : dayNumber(year, m, d);
}

/** Прозорецът, който започва в дадената година (включително двата края); краят преди началото е в следващата година. */
export function windowFor(p: Period, year: number): [number, number] {
  const start = edgeDay(p.start, year), end = edgeDay(p.end, year);
  return [start, end >= start ? end : edgeDay(p.end, year + 1)];
}

/** Периодът с ръчната корекция: изключен и/или с други дати (другите рецепти се прилагат в collect). */
export function applyOverrides(periods: readonly Period[], overrides: Overrides = {}): ActivePeriod[] {
  return periods.map((p) => {
    const o = overrides[p.id];
    if (!o) return p;
    const dates = isMonthDay(o.start) && isMonthDay(o.end) ? { start: { md: o.start }, end: { md: o.end } } : {};
    return { ...p, ...dates, off: o.off === true };
  });
}

/** Всички активни периоди за деня, първият е показваният: по приоритет, после по-краткият, после по-късно започналият. */
export function periodsOn(periods: readonly ActivePeriod[], day: number): ActivePeriod[] {
  const year = new Date(day * DAY).getUTCFullYear();
  const hits: { p: ActivePeriod; start: number; length: number }[] = [];
  for (const p of periods) {
    if (p.off) continue;
    for (const y of [year, year - 1]) {
      const [a, b] = windowFor(p, y);
      if (day >= a && day <= b) { hits.push({ p, start: a, length: b - a }); break; }
    }
  }
  return hits.sort((x, y) => y.p.priority - x.p.priority || x.length - y.length || y.start - x.start).map((h) => h.p);
}
export const periodOn = (periods: readonly ActivePeriod[], day: number): ActivePeriod | null => periodsOn(periods, day)[0] ?? null;

/** Следващото (или текущото) настъпване спрямо деня. */
export function occurrence(p: Period, day: number): [number, number] {
  const year = new Date(day * DAY).getUTCFullYear();
  for (const y of [year - 1, year, year + 1]) { const w = windowFor(p, y); if (w[1] >= day) return w; }
  return windowFor(p, year + 2);
}

/** Смените за годините [from, to]: „2026-12-25:christmas,2027-01-02:winter“. Празно id = няма период. */
export function schedule(periods: readonly ActivePeriod[], from: number, to: number): string {
  const out: string[] = [];
  let last: string | null = null;
  for (let day = dayNumber(from, 1, 1); day <= dayNumber(to, 12, 31); day++) {
    const id = periodOn(periods, day)?.id ?? '';
    if (id !== last) { out.push(`${isoOf(day)}:${id}`); last = id; }
  }
  return out.join(',');
}

/** Днешният календарен ден в София („2026-12-26“). */
export function sofiaToday(nowMs: number): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(nowMs).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/**
 * Кои рецепти влизат: ръчно добавените, изричните адреси, после по етикет (без изключените етикети); махнатите – никога.
 * Само съществуващи (публикувани) рецепти. Под MIN_ITEMS се допълва от резервната селекция.
 */
export function collect(p: Period, items: readonly Item[], override: Override = {}, limit = LIMIT): { slugs: string[]; fallback: boolean } {
  const norm = (s: string) => s.normalize('NFC').trim().toLocaleLowerCase('bg');
  const known = new Set(items.map((i) => i.slug)), removed = new Set(override.remove ?? []);
  const tags = new Set(p.tags.map(norm)), exclude = new Set(p.exclude.map(norm));
  const byTag = items.filter((i) => { const t = i.tags.map(norm); return t.some((x) => tags.has(x)) && !t.some((x) => exclude.has(x)); }).map((i) => i.slug).sort();
  const usable = (list: readonly string[]) => [...new Set(list)].filter((s) => known.has(s) && !removed.has(s));
  const main = usable([...(override.add ?? []), ...p.slugs, ...byTag]);
  if (main.length >= Math.min(MIN_ITEMS, limit)) return { slugs: main.slice(0, limit), fallback: false };
  const slugs = usable([...main, ...p.fallback]).slice(0, limit);
  return { slugs, fallback: slugs.length > main.length };
}

/** Проверка на ръчната корекция (от формата или от файла). known – адресите на рецептите. */
export function parseOverride(input: Record<string, unknown>, known: ReadonlySet<string>): { value: Override } | { error: 'dates' | 'slug' | 'many'; detail?: string } {
  const text = (k: string) => String(input[k] ?? '').trim();
  const value: Override = {};
  if (input.off === true || input.off === 'on' || input.off === '1') value.off = true;
  const start = text('start'), end = text('end');
  if (start || end) {
    if (!isMonthDay(start) || !isMonthDay(end)) return { error: 'dates' };
    value.start = start; value.end = end;
  }
  for (const key of ['add', 'remove'] as const) {
    const raw = input[key];
    const list = [...new Set((Array.isArray(raw) ? raw.map(String) : String(raw ?? '').split(/[\s,;]+/)).map((s) => s.trim()).filter(Boolean))];
    if (list.length > 40) return { error: 'many' };
    const bad = list.find((s) => !known.has(s));
    if (bad !== undefined) return { error: 'slug', detail: bad.slice(0, 80) };
    if (list.length) value[key] = list;
  }
  return { value };
}

/** Файлът _seasons.json: { version, periods: { id: корекция } }. Повреден или непознат → без корекции. */
export function readOverrides(json: unknown, ids: readonly string[]): Overrides {
  const src = (json as { version?: unknown; periods?: unknown } | null);
  if (!src || src.version !== 1 || typeof src.periods !== 'object' || !src.periods) return {};
  const out: Overrides = {};
  for (const [id, o] of Object.entries(src.periods as Record<string, Override>)) {
    if (!ids.includes(id) || !o || typeof o !== 'object') continue;
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : undefined);
    out[id] = { off: o.off === true, start: o.start, end: o.end, add: list(o.add), remove: list(o.remove) };
  }
  return out;
}
export const OVERRIDES_FILE = '_seasons.json';
