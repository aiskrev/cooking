// ГЕНЕРИРАН ФАЙЛ от src/lib/hero-rotation.ts – не се редактира тук. Обновяване: npm run shared
// Смяна на рецептата в заглавната част на началната страница – обща логика без зависимости.
// Ползва се на три места: при сглобяването (списъкът /hero-recipes.json и статичната резервна рецепта),
// в браузъра (src/scripts/hero-rotation.ts) и в тестовете (tests/hero-rotation.test.mjs).
// Тук няма импорти и няма синтаксис, който Node не може да махне сам (само типове) – тестовете го зареждат направо.
// Документация: docs/homepage-hero-rotation.md

/** Главен изключвател. false = статична рецепта, без списък, без таймери (изисква ново сглобяване). */
export const HERO_ROTATION_ENABLED = true;
/** През колко минути се сменя рецептата. Единственото място с това число. */
export const HERO_ROTATION_INTERVAL_MINUTES = 30;
export const HERO_ROTATION_INTERVAL_MS = HERO_ROTATION_INTERVAL_MINUTES * 60_000;
/** Публичният адрес на списъка (част от всяка сглобена версия). */
export const HERO_MANIFEST_PATH = '/hero-recipes.json';
/** Версия на формата на списъка. Браузърът отказва непознати версии (и оставя статичната рецепта). */
export const HERO_MANIFEST_SCHEMA = 1;
/** Постоянен ключ за подредбата: смяната му разбърква реда (без да се сменя наборът). */
export const HERO_ORDER_SEED = 'hero-v1';
/** Стълбица на ширините – същата като на статичната снимка, за да се ползват едни и същи файлове. */
export const HERO_WIDTHS = [480, 800, 1120];
export const HERO_SIZES = '(min-width: 1280px) 650px, (min-width: 900px) calc(58vw - 90px), calc(100vw - 56px)';

export type HeroLocale = 'bg' | 'en';
export interface HeroText { title: string; href: string; alt: string }
export interface HeroImage { width: number; height: number; widths: number[]; avif: string[]; webp: string[] }
/** type – видът ястие (за плочките „Разгледайте по вид ястие“); може да липсва в списък от по-стара версия */
export interface HeroEntry { id: string; type?: string; illustrative: boolean; bg: HeroText; en: HeroText; image: HeroImage }
export interface HeroManifest {
  schemaVersion: number;
  catalogVersion: string;
  generatedAt: string;
  intervalMs: number;
  count: number;
  sizes: string;
  recipes: HeroEntry[];
}

/** Номер на 30-минутния интервал от началото на Unix времето (UTC). Не зависи от часовата зона и лятното часово време. */
export function slotAt(nowMs: number, intervalMs: number = HERO_ROTATION_INTERVAL_MS): number {
  return Math.floor(nowMs / intervalMs);
}

/** Следващата граница (00 или 30 минута при 30-минутен интервал), в ms. */
export function nextBoundary(nowMs: number, intervalMs: number = HERO_ROTATION_INTERVAL_MS): number {
  return (slotAt(nowMs, intervalMs) + 1) * intervalMs;
}

/** Позиция в списъка за даден интервал (работи и за отрицателни стойности). */
export function indexForSlot(slot: number, count: number): number {
  if (!(count > 0)) return -1;
  return ((slot % count) + count) % count;
}

/** 32-битов FNV-1a хеш (детерминиран, еднакъв в Node и в браузъра). */
export function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * Постоянна разбъркана подредба по идентификатор: едни и същи рецепти дават винаги един и същ ред,
 * без значение от реда на файловете, датите или езика. Дублираните идентификатори се махат.
 */
export function orderIds(ids: readonly string[], seed: string = HERO_ORDER_SEED): string[] {
  const unique = [...new Set(ids)];
  return unique
    .map((id) => ({ id, k: fnv1a(`${seed}:${id}`) }))
    .sort((a, b) => a.k - b.k || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((x) => x.id);
}

/** Рецептата за даден момент: позиция = интервал mod броя рецепти. */
export function pickForTime<T>(list: readonly T[], nowMs: number, intervalMs: number = HERO_ROTATION_INTERVAL_MS): T | undefined {
  const i = indexForSlot(slotAt(nowMs, intervalMs), list.length);
  return i < 0 ? undefined : list[i];
}

/** Кратък отпечатък на каталога (за да се вижда, че списъкът е сменен). */
export function catalogVersionOf(entries: readonly HeroEntry[]): string {
  return fnv1a(JSON.stringify(entries)).toString(16).padStart(8, '0');
}

// ---------- Проверка на списъка (браузърът не вярва на нищо, което не е минало оттук) ----------
const ID = /^[a-z0-9][a-z0-9-]{0,159}$/;
const ASSET = /^\/_astro\/[A-Za-z0-9._-]{1,200}\.(avif|webp)$/;
const PATH_PREFIX: Record<HeroLocale, string> = { bg: '/bg/recepti/', en: '/en/recipes/' };
const MAX_TEXT = 400;

/** Описание на снимка за списъка: празно или прекалено дълго → заглавието (един текст не бива да спира публикуването). */
export const heroAlt = (alt: unknown, title: string): string => (isText(alt) ? alt : title);
/** Име на снимка, от което се получава допустим адрес в /_astro/ (останалите рецепти не участват). */
export const isSafePhotoName = (file: string): boolean => /^[A-Za-z0-9][A-Za-z0-9._-]{0,159}$/.test(file) && !file.includes('..');
const isText = (v: unknown, max = MAX_TEXT): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const isPosInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 10_000;

/** Адрес на рецепта: само този сайт, само /<език>/<раздел>/<id>/ – без схеми, хостове, „..“ или параметри. */
export function isRecipeHref(href: unknown, locale: HeroLocale, id: string): boolean {
  return typeof href === 'string' && href === `${PATH_PREFIX[locale]}${id}/`;
}

/** Адрес на снимка: само оптимизирани файлове в /_astro/ (никога оригинали или чужди адреси). */
export function isAssetUrl(url: unknown, ext: 'avif' | 'webp'): boolean {
  return typeof url === 'string' && ASSET.test(url) && url.endsWith(`.${ext}`) && !url.includes('..');
}

function validText(v: any, locale: HeroLocale, id: string): HeroText | null {
  if (!v || typeof v !== 'object') return null;
  if (!isText(v.title) || !isText(v.alt) || !isRecipeHref(v.href, locale, id)) return null;
  return { title: v.title, href: v.href, alt: v.alt };
}

function validImage(v: any): HeroImage | null {
  if (!v || typeof v !== 'object') return null;
  const { width, height, widths, avif, webp } = v;
  if (!isPosInt(width) || !isPosInt(height)) return null;
  if (!Array.isArray(widths) || widths.length === 0 || widths.length > 8 || !widths.every(isPosInt)) return null;
  for (let i = 1; i < widths.length; i++) if (widths[i] <= widths[i - 1]) return null;
  if (!Array.isArray(avif) || !Array.isArray(webp) || avif.length !== widths.length || webp.length !== widths.length) return null;
  if (!avif.every((u: unknown) => isAssetUrl(u, 'avif')) || !webp.every((u: unknown) => isAssetUrl(u, 'webp'))) return null;
  return { width, height, widths: [...widths], avif: [...avif], webp: [...webp] };
}

/** Една рецепта от списъка или null, ако нещо не е както трябва. */
export function validateEntry(v: any): HeroEntry | null {
  if (!v || typeof v !== 'object' || typeof v.id !== 'string' || !ID.test(v.id)) return null;
  const bg = validText(v.bg, 'bg', v.id);
  const en = validText(v.en, 'en', v.id);
  const image = validImage(v.image);
  if (!bg || !en || !image || typeof v.illustrative !== 'boolean') return null;
  return { id: v.id, ...(typeof v.type === 'string' && ID.test(v.type) ? { type: v.type } : {}), illustrative: v.illustrative, bg, en, image };
}

export type ManifestResult =
  | { ok: true; manifest: HeroManifest; dropped: number }
  | { ok: false; reason: 'not-object' | 'unsupported-schema' | 'bad-interval' | 'bad-recipes' | 'duplicate-id' };

/**
 * Проверява списъка преди употреба. Неизправна рецепта се пропуска (еднакво за всички посетители);
 * неизправна обвивка, непозната версия или повтарящ се идентификатор отхвърлят целия списък.
 */
export function validateManifest(data: unknown): ManifestResult {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, reason: 'not-object' };
  const m = data as any;
  if (m.schemaVersion !== HERO_MANIFEST_SCHEMA) return { ok: false, reason: 'unsupported-schema' };
  if (!Number.isInteger(m.intervalMs) || m.intervalMs < 60_000 || m.intervalMs > 86_400_000) return { ok: false, reason: 'bad-interval' };
  if (!Array.isArray(m.recipes) || m.recipes.length > 20_000) return { ok: false, reason: 'bad-recipes' };
  const seen = new Set<string>();
  const recipes: HeroEntry[] = [];
  let dropped = 0;
  for (const raw of m.recipes) {
    if (raw && typeof raw === 'object' && typeof raw.id === 'string') {
      if (seen.has(raw.id)) return { ok: false, reason: 'duplicate-id' };
      seen.add(raw.id);
    }
    const e = validateEntry(raw);
    if (e) recipes.push(e);
    else dropped++;
  }
  return {
    ok: true,
    dropped,
    manifest: {
      schemaVersion: m.schemaVersion,
      catalogVersion: typeof m.catalogVersion === 'string' ? m.catalogVersion.slice(0, 64) : '',
      generatedAt: typeof m.generatedAt === 'string' ? m.generatedAt.slice(0, 40) : '',
      intervalMs: m.intervalMs,
      count: recipes.length,
      sizes: typeof m.sizes === 'string' && m.sizes.length <= 300 ? m.sizes : HERO_SIZES,
      recipes,
    },
  };
}

/** srcset от успоредните списъци с файлове и ширини. */
export function srcsetOf(files: readonly string[], widths: readonly number[]): string {
  return files.map((f, i) => `${f} ${widths[i]}w`).join(', ');
}
