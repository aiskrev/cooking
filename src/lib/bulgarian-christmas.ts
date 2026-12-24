// „Българска коледна трапеза“ (/bg/balgarska-koledna-trapeza/, /en/bulgarian-christmas-table/): кои рецепти влизат
// и коя е водещата в даден момент. Чиста логика без зависимости от страницата – ползва се при сглобяването
// (ChristmasTablePage.astro), в браузъра (src/scripts/christmas-table-rotation.ts) и в тестовете.
// Водещата рецепта се сменя на всеки 30 минути по UTC: позиция = floor(unix секунди / 1800) mod N, по постоянен ред.
// Плочките в „Категории“ и на началната страница показват същата рецепта в същия момент (src/lib/christmas-tiles.ts).
import { indexForSlot, nextBoundary, orderIds, slotAt } from './hero-rotation.ts';
import { isChristmas } from './christmas.ts';

/** Етикетът, с който рецептата влиза в секцията (в таксономията: „Bulgarian Christmas table“). */
export const BG_XMAS_TAG = 'българска коледна трапеза';
/** През колко минути се сменя водещата рецепта. Единственото място с това число. */
export const BG_XMAS_INTERVAL_MINUTES = 30;
export const BG_XMAS_INTERVAL_MS = BG_XMAS_INTERVAL_MINUTES * 60_000;
/** Ширина на снимката в плочките „Коледна трапеза“ („Категории“ и началната). */
export const TILE_SIZES = '(min-width: 1280px) 590px, (min-width: 640px) 46vw, calc(100vw - 44px)';
/** Постоянен ключ за подредбата: смяната му разбърква реда (без да се сменя наборът). */
export const BG_XMAS_SEED = 'bg-xmas-v1';

export const isBulgarianChristmas = (r: { tags: readonly string[] }): boolean =>
  r.tags.some((s) => s.normalize('NFC').trim().toLocaleLowerCase('bg') === BG_XMAS_TAG);

/** Постоянен ред на рецептите в секцията: не зависи от реда на файловете, датите или езика. */
export const bgXmasOrder = (ids: readonly string[]): string[] => orderIds(ids, BG_XMAS_SEED);

/** Позицията на водещата рецепта в постоянния ред за момента nowMs; -1 при празна секция. */
export const bgXmasIndex = (nowMs: number, count: number): number => indexForSlot(slotAt(nowMs, BG_XMAS_INTERVAL_MS), count);

/** Следващата смяна (00 или 30 минута по UTC), в ms. */
export const nextBgXmasChange = (nowMs: number): number => nextBoundary(nowMs, BG_XMAS_INTERVAL_MS);

// „Международна коледна трапеза“: коледните рецепти (src/lib/christmas.ts) без тези от българската трапеза.
// Същата смяна на 30 минути, собствен постоянен ред.
export const INTL_XMAS_SEED = 'intl-xmas-v1';
export const isInternationalChristmas = (r: { title: string; tags: readonly string[] }): boolean => isChristmas(r) && !isBulgarianChristmas(r);
export const intlXmasOrder = (ids: readonly string[]): string[] => orderIds(ids, INTL_XMAS_SEED);
