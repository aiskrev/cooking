// Списъкът със заглавни рецепти за началната страница (сглобява се заедно със сайта; публикува се като /hero-recipes.json).
// Източник на истината: същите колекции и правила за публикуване като на целия сайт (src/lib/recipes.ts).
// Снимките минават през услугата със знак (роля „hero“), със същите ширини като статичната снимка – файловете се споделят.
import { getImage } from 'astro:assets';
import { getRecipes, getPhoto, type Recipe, type Photo } from './recipes';
import { capWidth, fitWidths, wmProps, type Role } from './images';
import { slugify } from './text';
import { href } from '../i18n';
import {
  HERO_MANIFEST_SCHEMA, HERO_ROTATION_INTERVAL_MS, HERO_SIZES, HERO_WIDTHS, HERO_ROTATION_ENABLED,
  orderIds, catalogVersionOf, pickForTime, validateEntry, heroAlt, isSafePhotoName, type HeroEntry, type HeroManifest,
} from './hero-rotation';

/** Кодът на вида ястие – от българското име, общ за двата езика. */
export const recipeType = (category: string): string => slugify(category);

export type ExclusionReason = 'missing-translation' | 'missing-title' | 'no-finished-dish-photo' | 'missing-image-file' | 'unsafe-file-name' | 'invalid-entry';
export interface HeroCandidate { entry: HeroEntry; photo: Photo }
export interface HeroBuild { manifest: HeroManifest; candidates: Map<string, HeroCandidate>; excluded: Array<{ id: string; reason: ExclusionReason }> }

/** Кадърът на завършеното ястие: изрично зададеният за героя, иначе заглавният (cover). Без него рецептата не участва. */
export const finishedDishFile = (r: Recipe): string | undefined => r.bg.hero ?? r.bg.cover;

export async function imageSet(photo: Photo, role: Role = 'hero', ladder: number[] = HERO_WIDTHS) {
  const widths = fitWidths(ladder, capWidth(photo, role));
  const width = widths[widths.length - 1];
  const wm = wmProps(photo, role);
  // Същите параметри като <Photo role={role} … widths={ladder}> → едни и същи файлове (без дублиране).
  const [avif, webp] = await Promise.all([
    getImage({ src: photo.image, widths, width, format: 'avif', ...wm }),
    getImage({ src: photo.image, widths, width, format: 'webp', ...wm }),
  ]);
  const files = (srcset: string) => srcset.split(',').map((s) => s.trim().split(/\s+/)[0]);
  return {
    width: webp.attributes.width as number,
    height: webp.attributes.height as number,
    widths,
    avif: files(avif.srcSet.attribute),
    webp: files(webp.srcSet.attribute),
  };
}

async function build(): Promise<HeroBuild> {
  const bgs = await getRecipes('bg');
  const ens = new Map((await getRecipes('en')).map((r) => [r.id, r]));
  const excluded: HeroBuild['excluded'] = [];
  // 1) Кои рецепти отговарят на условията (без снимки – евтино)
  const eligible = new Map<string, { bg: Recipe; en: Recipe; photo: Photo; file: string }>();
  for (const bg of [...bgs].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const en = ens.get(bg.id);
    if (!en) { excluded.push({ id: bg.id, reason: 'missing-translation' }); continue; }
    if (!bg.data.title?.trim() || !en.data.title?.trim()) { excluded.push({ id: bg.id, reason: 'missing-title' }); continue; }
    const file = finishedDishFile(bg);
    if (!file) { excluded.push({ id: bg.id, reason: 'no-finished-dish-photo' }); continue; }
    if (!isSafePhotoName(file)) { excluded.push({ id: bg.id, reason: 'unsafe-file-name' }); continue; }
    const photo = await getPhoto(bg, file);
    if (!photo) { excluded.push({ id: bg.id, reason: 'missing-image-file' }); continue; }
    eligible.set(bg.id, { bg, en, photo, file });
  }
  // 2) Производни снимки: за всички при включена смяна; при изключена – само за първата (статичната), без излишни файлове
  const ordered = orderIds([...eligible.keys()]);
  const found = new Map<string, HeroCandidate>();
  for (const id of HERO_ROTATION_ENABLED ? ordered : ordered.slice(0, 1)) {
    const { bg, en, photo, file } = eligible.get(id)!;
    const raw = {
      id,
      type: recipeType(bg.bg.category),
      illustrative: bg.bg.illustrative === true,
      bg: { title: bg.data.title, href: href('bg', 'recipes', id), alt: heroAlt(photo.alt, bg.data.title) },
      en: { title: en.data.title, href: href('en', 'recipes', id), alt: heroAlt(en.data.photos[file]?.alt, en.data.title) },
      image: await imageSet(photo),
    };
    const entry = validateEntry(raw);
    if (!entry) { excluded.push({ id, reason: 'invalid-entry' }); continue; }
    found.set(id, { entry, photo });
  }
  const order = ordered.filter((id) => found.has(id));
  const recipes = order.map((id) => found.get(id)!.entry);
  const candidates = new Map(order.map((id) => [id, found.get(id)!]));
  return {
    candidates,
    excluded,
    manifest: {
      schemaVersion: HERO_MANIFEST_SCHEMA,
      catalogVersion: catalogVersionOf(recipes),
      generatedAt: new Date(BUILD_NOW).toISOString(),
      intervalMs: HERO_ROTATION_INTERVAL_MS,
      count: recipes.length,
      sizes: HERO_SIZES,
      recipes,
    },
  };
}

// Един момент за цялото сглобяване: BG и EN показват една и съща статична рецепта, дори сглобяването да мине през граница.
export const BUILD_NOW = Date.now();
let cached: Promise<HeroBuild> | undefined;
/** Изчислява се веднъж за сглобяване (споделя се от началните страници и от /hero-recipes.json). */
export function getHeroBuild(): Promise<HeroBuild> {
  cached ??= build();
  return cached;
}

/**
 * Рецептата в статичния HTML (видима без JavaScript и докато браузърът реши коя е текущата):
 * тази за момента на сглобяването. При изключена смяна – първата в постоянния ред.
 */
export async function getStaticHero(): Promise<HeroCandidate | undefined> {
  const { manifest, candidates } = await getHeroBuild();
  const entry = HERO_ROTATION_ENABLED ? pickForTime(manifest.recipes, BUILD_NOW, manifest.intervalMs) : manifest.recipes[0];
  return entry ? candidates.get(entry.id) : undefined;
}
