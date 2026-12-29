// Истинските рецепти за тестовете на помощника (F07): същите данни, които страницата получава при сглобяване, без Astro.
import { recipes, full } from './catalog.mjs';
import data from '../../src/lib/swap/swaps.json' with { type: 'json' };
const { buildPage } = await import('../../src/lib/assist/page-core.ts');
const { ingsOf, stepsOf } = await import('../../src/lib/assist/source.ts');
const { optionsFor } = await import('../../src/lib/swap/rules.ts');
const { termLabel } = await import('../../src/i18n/index.ts');
const { choose } = await import('../../src/lib/swap/index.ts');
export { full, recipes };
const norm = (d) => ({ method: [], allergens: [], tips: [], mistakes: [], substitutions: [], mise: [], restTime: 0, ...d });
/** Данните за страницата: { page, steps, ings, swap, raw } */
export function pageOf(l, bg0, en0, id = 'proba', guide = () => undefined) {
  const bg = norm(bg0), en = en0 && norm(en0), d = l === 'en' ? en : bg, b = ingsOf(bg), e = en ? ingsOf(en) : b;
  let g = 0; const group = bg.ingredients.flatMap((x) => x.items.map(() => x.title));
  const rows = b.map((x, i) => ({ i, bg: x.n, en: e[i]?.n ?? x.n, group: group[g++], a: x.a, u: x.u }));
  const list = optionsFor(data, { id, rows, steps: { bg: bg.steps, en: (en ?? bg).steps }, substitutions: { bg: bg.substitutions, en: en?.substitutions ?? [] } });
  const labels = {}; for (const a of list.flatMap((r) => [...r.al, ...r.opts.flatMap((o) => [...o.al, ...o.maybe])])) labels[a] = termLabel(l, 'allergen', a) ?? a;
  const swap = { labels, rows: list.map((r) => ({ i: r.i, key: r.from.key, steps: r.steps[l], opts: r.opts.map((o) => ({ id: o.id, to: o.to, al: o.al, may: o.maybe, st: o.state, q: o.q, share: o.share, text: o.text?.[l], notes: Object.entries(o.notes).map(([k, v]) => [k, v[l]]) })), not: r.not.map((n) => ({ n: n.to[l], why: n.why[l] })) })) };
  return { l, page: buildPage(l, id, d, bg, en, guide, (x) => x), steps: stepsOf(d), ings: ingsOf(d), swap, base: d.servings, raw: list };
}
export const ctxOf = (p, state = {}) => ({ l: p.l, page: p.page, steps: p.steps, ings: p.ings, swap: p.swap, state: { step: null, servings: p.base, base: p.base, swaps: [], ...state } });
/** Избрана замяна, както я записва страницата */
export const pickSwap = (p, i, n = 0) => { const row = p.raw.find((r) => r.i === i); return choose([], row, row.opts[n], p.base); };
export function real(l, id, state, guide) { const r = recipes.find((x) => x.id === id); return ctxOf(pageOf(l, r.bg, r.en, id, guide), state); }
