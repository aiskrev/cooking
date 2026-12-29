// ГЕНЕРИРАН ФАЙЛ от src/i18n/amounts.ts и src/i18n/ingredients.ts – не се редактира тук. Обновяване: npm run shared
export type Locale = 'bg' | 'en';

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
export function unitLabel(locale: Locale, unit: string | undefined, amount?: number): string {
  if (!unit) return '';
  if (locale === 'bg') return unit;
  return amount !== undefined && Math.abs(amount - 1) > 1e-9 && unit in PLURAL_UNITS ? PLURAL_UNITS[unit] : unit;
}

/** Съкратен запис на съставка (за JSON в страницата) */
export interface Ing {
  a?: number; // количество
  u?: string; // мерна единица (на езика на записа)
  n: string; // име
  o?: string; // уточнение (в скоби)
  s: boolean; // преоразмерява ли се
}

const SMALL = new Set(['г', 'g', 'мл', 'ml']);
const LARGE = new Set(['кг', 'kg', 'л', 'L']);
const SPOON = new Set(['с. л.', 'ч. л.', 'tbsp', 'tsp']);

/** „Приятно“ закръгляне на преоразмерено количество според мерната единица */
export function nice(v: number, unit: string): number {
  if (SMALL.has(unit)) return v >= 100 ? Math.round(v / 10) * 10 : v >= 20 ? Math.round(v / 5) * 5 : Math.max(1, Math.round(v));
  if (LARGE.has(unit)) return Math.round(v * 20) / 20;
  if (SPOON.has(unit)) return Math.max(0.25, Math.round(v * 4) / 4);
  return Math.max(0.5, Math.round(v * 2) / 2);
}

/** factor = нови порции / базови порции; 1 = оригиналните количества без закръгляне */
export function ingredientLine(locale: Locale, i: Ing, factor = 1): string {
  const scaled = i.a !== undefined && i.s && factor !== 1 ? nice(i.a * factor, i.u ?? '') : i.a;
  const amountText = scaled !== undefined ? formatAmount(locale, scaled) : '';
  const unit = unitLabel(locale, i.u, scaled);
  return [amountText, unit, i.n].filter(Boolean).join(' ') + (i.o ? ` (${i.o})` : '');
}
