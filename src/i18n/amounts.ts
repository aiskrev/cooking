// Изписване на количества и мерни единици – без речниците на сайта, за да се ползва и от сървъра (cms/lib/assist) и от тестовете.
import type { Locale } from './index';

/** Количество с дроби: 1.5 -> „1½“ (bg: 0,4 / en: 0.4 за десетични) */
export function formatAmount(locale: Locale, n: number): string {
  const frac = [[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [0.333, '⅓'], [0.667, '⅔']] as const;
  const whole = Math.floor(n + 1e-9);
  const rest = n - whole;
  if (rest < 0.04) return String(whole);
  for (const [v, ch] of frac) if (Math.abs(rest - v) < 0.04) return (whole ? String(whole) : '') + ch;
  if (rest > 0.96) return String(whole + 1);
  const s = String(Math.round(n * 10) / 10);
  return locale === 'bg' ? s.replace('.', ',') : s;
}

const PLURAL_UNITS: Record<string, string> = { clove: 'cloves', bunch: 'bunches', head: 'heads', sprig: 'sprigs', pinch: 'pinches', slice: 'slices', leaf: 'leaves' };
/** Показвана мерна единица: английските формати за „скилидка/връзка…“ се членуват по количество (1 clove, 2 cloves). */
export function unitLabel(locale: Locale, unit: string | undefined, amount?: number): string {
  if (!unit) return '';
  if (locale === 'bg') return unit;
  return amount !== undefined && Math.abs(amount - 1) > 1e-9 && unit in PLURAL_UNITS ? PLURAL_UNITS[unit] : unit;
}
