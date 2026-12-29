// Замените (F08) в сбора: заменен ред се смята по новия продукт; без количество от източника – казва се, че не може.
import type { Line } from './engine.ts';

export interface Picked { i: number; to: { bg: string }; a?: number; rest?: number }
/** alt – редовете за възможните замени, „<ред>|<новият продукт>“; label – името на новия продукт на езика на страницата */
export function applySwaps(lines: readonly Line[], alt: Readonly<Record<string, Line>>, picked: readonly (Picked & { label: string })[]): Line[] {
  return lines.flatMap((x) => {
    const s = picked.find((p) => p.i === x.i);
    if (!s) return [x];
    const next = alt[`${s.i}|${s.to.bg}`];
    const to: Line = next && s.a !== undefined ? next : { i: x.i, n: s.label, g: null, why: 'swap', ...(next?.minor && x.minor ? { minor: 1 as const } : {}), ...(x.g !== null || x.est !== undefined ? { est: x.g ?? x.est } : {}), ...(x.salt ? { salt: 1 as const } : {}) };
    if (!s.rest) return [to];
    const part: Line = { ...x, g: x.g === null ? null : x.g * s.rest, ...(x.est !== undefined ? { est: x.est * s.rest } : {}) };
    return [part, to];
  });
}
