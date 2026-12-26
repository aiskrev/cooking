// Покритие на справочника със замените (F08): числител и знаменател. bash tools/c20/unit.sh няма нужда от него; пуска се с
//   docker run … node tools/c20/swap-coverage.mjs [--list]   (виж docs/SWAPS.md)
import { badGeneralSwap, badRecipeSwap, optionsFor } from '../../src/lib/swap/rules.ts';
import { ids, input, swaps } from './swap-lib.mjs';
const d = swaps(), all = ids(), flat = (s) => s.replace(/\s+/g, ' ').trim();
let lines = 0, usedLines = 0, withText = 0, products = 0, own = 0, sugg = 0, any = 0, recOwn = 0, recAny = 0, notes = 0; const stale = [], left = [];
for (const id of all) {
  const r = input(id), mine = d.recipes.filter((x) => x.recipe === id), opts = optionsFor(d, r);
  if (r.substitutions.bg.length) withText++;
  for (const s of r.substitutions.bg) { lines++; if (mine.some((x) => flat(x.text) === flat(s))) usedLines++; else left.push(`${id}: ${s}`); }
  for (const x of mine) if (!r.substitutions.bg.some((s) => flat(s) === flat(x.text)) || !x.from.every((f) => r.rows.some((q) => flat(q.bg) === flat(f)))) stale.push(`${id}: ${x.text}`);
  let o = 0, a = 0; for (const p of opts) { products++; const has = p.opts.some((q) => q.state === 'recipe'); if (has) { own++; o++; } if (p.opts.some((q) => q.state !== 'recipe')) sugg++; if (p.opts.length) { any++; a++; } notes += p.not.length; }
  if (o) recOwn++; if (a) recAny++;
}
const bad = [...d.recipes.flatMap((x) => badRecipeSwap(x).map((e) => `${x.recipe}: ${e}`)), ...d.suggestions.flatMap((x) => badGeneralSwap(x, d.words).map((e) => `${x.from}: ${e}`))];
const pairs = d.recipes.reduce((n, x) => n + x.to.length, 0);
console.log(JSON.stringify({
  рецепти: all.length, 'с раздел „Замени“': withText, 'рецепти с поне една замяна': `${recAny}/${all.length}`, 'рецепти със замяна от собствения текст': `${recOwn}/${withText}`,
  'редове в „Замени“, превърнати в избор': `${usedLines}/${lines}`, 'продукти с избор': `${any}/${products}`, 'продукти с избор от рецептата': `${own}/${products}`, 'продукти с предложение': `${sugg}/${products}`,
  'двойки от рецептите': pairs, 'с количество от източника': d.recipes.flatMap((x) => x.to).filter((t) => t.ratio).length, 'общи предложения': d.suggestions.length, 'проверени от редактор': d.suggestions.filter((x) => x.state === 'checked').length,
  'отказани като неподходящи': notes, остарели: stale.length, невалидни: bad.length,
}, null, 1));
if (process.argv.includes('--list')) console.log([...stale.map((x) => `ОСТАРЯЛ ${x}`), ...left.map((x) => `само текст: ${x}`)].join('\n'));
for (const b of bad) console.log('НЕВАЛИДЕН', b);
