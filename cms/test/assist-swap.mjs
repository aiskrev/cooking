// Първата предложена замяна за рецепта – за тестовете на F07 и за сценария в браузър
import data from '../../src/lib/swap/swaps.json' with { type: 'json' };
import { optionsFor } from '../../src/lib/swap/rules.ts';
import { ingsOf } from '../../src/lib/assist/source.ts';
import { readRecipe } from '../lib/recipes.mjs';
export function pickOf(ctx, slug) {
  const d = readRecipe(ctx, slug).data, rows = ingsOf(d).map((x, i) => ({ i, bg: x.n, en: x.n, a: x.a, u: x.u }));
  const r = optionsFor(data, { id: slug, rows, steps: { bg: d.steps, en: d.steps }, substitutions: { bg: d.substitutions ?? [], en: [] } }).find((y) => y.opts.length);
  return r ? { i: r.i, id: r.opts[0].id, to: r.opts[0].to.bg } : null;
}
