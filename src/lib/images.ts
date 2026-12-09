import { getImage } from 'astro:assets';
import type { Photo } from './recipes';
import { loadSettings } from './watermark/settings-file.mjs';
import { capToRole } from './watermark/geometry.mjs';

/**
 * Роля на публичното изображение. Определя най-голямата публична резолюция и профила на знака.
 * ВАЖНО: всички публични производни минават през услугата за изображения с вграден знак (src/lib/watermark/astro-service.mjs);
 * тук само се задава ролята и (по избор) настройката за конкретна снимка. Оригиналът никога не се публикува.
 */
export type Role = 'hero' | 'lightbox' | 'gallery' | 'step' | 'card' | 'thumb' | 'social' | 'schema' | 'print';

/** Допълнителни параметри към getImage/Picture: роля и (ако има) настройка на знака за тази снимка. */
export function wmProps(photo: Photo, role: Role): { wmRole: Role; wmOv?: string } {
  return photo.wm ? { wmRole: role, wmOv: JSON.stringify(photo.wm) } : { wmRole: role };
}

/** Най-голямата ширина (px) за ролята: по най-дългата страна, без увеличаване над оригинала. */
export function capWidth(photo: Photo, role: Role): number {
  const max = loadSettings().roleMax[role];
  return capToRole(photo.image.width, photo.image.height, max).width;
}

/**
 * Подбира ширини от общата стълбица, които не надвишават оригинала (без увеличаване).
 * Ако оригиналът е по-малък от най-голямата стъпка, добавя и неговата ширина (освен ако е почти същата).
 * Малкият брой различни ширини държи dist/ малък – всички места ползват една и съща стълбица.
 */
export function fitWidths(ladder: number[], max: number): number[] {
  const fit = ladder.filter((w) => w <= max).sort((a, b) => a - b);
  const top = fit[fit.length - 1];
  if (!top) return [max];
  if (top < max && top < ladder[ladder.length - 1] && max / top > 1.1) fit.push(max);
  return fit;
}

/** Атрибути за увеличения изглед (лайтбокс) – само оптимизирани файлове със знак, никога оригиналът. */
export async function lightboxData(photo: Photo) {
  const max = capWidth(photo, 'lightbox');
  const widths = fitWidths([800, 1120, 1600], max);
  const set = async (format: 'avif' | 'webp') => {
    const img = await getImage({ src: photo.image, widths, format, width: widths[widths.length - 1], ...wmProps(photo, 'lightbox') });
    return { srcset: img.srcSet.attribute, src: img.src, width: img.attributes.width as number, height: img.attributes.height as number };
  };
  const [avif, webp] = await Promise.all([set('avif'), set('webp')]);
  return { avif: avif.srcset, webp: webp.srcset, href: webp.src, width: webp.width, height: webp.height };
}

/** Три съотношения (1:1, 4:3, 16:9), както препоръчва Google за Recipe; без увеличаване над оригинала. Със знак. */
export async function schemaImages(photo: Photo, site: URL | undefined): Promise<string[]> {
  const { width: sw, height: sh } = photo.image;
  const ratios: Array<[number, number]> = [[1, 1], [4, 3], [16, 9]];
  const urls: string[] = [];
  for (const [rw, rh] of ratios) {
    let w = Math.min(1200, sw);
    let h = Math.round((w * rh) / rw);
    if (h > sh) { h = sh; w = Math.round((h * rw) / rh); }
    const img = await getImage({ src: photo.image, width: w, height: h, fit: 'cover', format: 'webp', ...wmProps(photo, 'schema') });
    urls.push(new URL(img.src, site).href);
  }
  return urls;
}

/** Оптимизирана снимка за стъпка в структурираните данни (със знак). */
export async function stepImageUrl(photo: Photo, site: URL | undefined): Promise<string> {
  // Ползва се вече сглобеният голям WebP на лайтбокса (същата роля и параметри) – без втори файл за всяка снимка на стъпка (пести място на сървъра).
  const widths = fitWidths([800, 1120, 1600], capWidth(photo, 'lightbox'));
  const img = await getImage({ src: photo.image, widths, format: 'webp', width: widths[widths.length - 1], ...wmProps(photo, 'lightbox') });
  return new URL(img.src, site).href;
}

/** Малка квадратна миниатюра за резултатите от търсенето (само монограма в знака – малък размер). */
export async function thumbUrl(photo: Photo): Promise<string> {
  const img = await getImage({ src: photo.image, width: 192, height: 192, fit: 'cover', format: 'webp', ...wmProps(photo, 'thumb') });
  return img.src;
}

/** Картинка за Open Graph (1200×630 или най-голямата възможна, JPEG) – отделна производна със знак, никога чист оригинал. */
export async function ogImage(photo: Photo, site: URL | undefined) {
  const w = Math.min(1200, photo.image.width);
  const h = Math.round((w * 630) / 1200);
  const img = await getImage({ src: photo.image, width: w, height: h, fit: 'cover', format: 'jpeg', ...wmProps(photo, 'social') });
  return { url: new URL(img.src, site).href, width: w, height: h };
}
