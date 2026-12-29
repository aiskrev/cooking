// Избраните замени по номер на продукта и номер на заместителя – от данните на сайта, не от браузъра. Само за външния помощник (cms/lib/assist): важат за една заявка и не се записват.
import data from '../swap/swaps.json' with { type: 'json' };
import { choose, type ActiveSwap, type SwapData } from '../swap/index.ts';
import { optionsFor, type Step } from '../swap/rules.ts';
import { ingsOf, type Doc } from './source.ts';
/** null – непознат продукт, непознат заместител или два за един продукт */
export function swapsById(id: string, bg: Doc, en: Doc | null, picks: readonly { i: number; id: string }[]): ActiveSwap[] | null {
  if (!picks.length) return [];
  const b = ingsOf(bg), e = en ? ingsOf(en) : b, group = bg.ingredients.flatMap((g) => g.items.map(() => (g as { title?: string }).title));
  const rows = optionsFor(data as unknown as SwapData, { id, rows: b.map((x, i) => ({ i, bg: x.n, en: e[i]?.n ?? x.n, group: group[i], a: x.a, u: x.u })), steps: { bg: bg.steps as Step[], en: (en ?? bg).steps as Step[] }, substitutions: { bg: bg.substitutions ?? [], en: en?.substitutions ?? [] } });
  let out: ActiveSwap[] = [];
  for (const p of picks) { const row = rows.find((r) => r.i === p.i), o = row?.opts.find((y) => y.id === p.id); if (!row || !o || out.some((y) => y.i === p.i)) return null; out = choose(out, row, o, bg.servings); }
  return out;
}
