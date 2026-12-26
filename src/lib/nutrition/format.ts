// Как се показва резултатът: закръгляне (стойностите са приблизителни) и числа по езика.
export type Kind = 'kcal' | 'gram' | 'salt' | 'sodium';
export function rounded(kind: Kind, v: number): number {
  if (kind === 'kcal') return v >= 100 ? Math.round(v / 10) * 10 : Math.round(v / 5) * 5;
  if (kind === 'sodium') return v >= 100 ? Math.round(v / 10) * 10 : Math.round(v);
  if (kind === 'salt') return Math.round(v * 10) / 10;
  return v >= 10 ? Math.round(v) : Math.round(v * 10) / 10;
}
/** „≈ 1 250“, „≈ 4,5“; нещо малко, което се закръгля до 0, е „< 0,1“, а не нула */
export function approx(l: 'bg' | 'en', kind: Kind, v: number): string {
  const r = rounded(kind, v), f = (n: number) => new Intl.NumberFormat(l === 'bg' ? 'bg-BG' : 'en-GB', { maximumFractionDigits: 1 }).format(n);
  if (r === 0 && v > 0) return `< ${f(kind === 'kcal' ? 5 : kind === 'sodium' ? 1 : 0.1)}`;
  return `≈ ${f(r)}`;
}
