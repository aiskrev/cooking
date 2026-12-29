// F01 „Какво имам в хладилника“: node --test tests/pantry.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { haveMatch, pantry } from '../apps/mobile/src/core/search.ts';
import * as mobileText from '../apps/mobile/src/core/text.ts';
import { addItems, DEFAULT_IGNORED, findRecipes, matchNames, splitList, suggest, suggestions, translateItems } from '../src/lib/kitchen/pantry.ts';
import { fold, fromLatin } from '../src/lib/kitchen/words.ts';
import { isHeading } from '../src/lib/shopping/departments.ts';
import { identify } from '../src/lib/shopping/identity.ts';
import { productOf } from '../src/lib/shopping/needs.ts';
import { realRecipes } from './helpers/recipes.mjs';

const aliases = JSON.parse(fs.readFileSync(new URL('../src/lib/discovery-map.json', import.meta.url), 'utf8')).aliases;
/** Индексът, както го прави src/lib/kitchen/index-build.ts (там е с Astro); полетата, които тук не трябват, липсват */
function indexOf(recipes, l) {
  const names = [], ids = [], products = [], nameAt = new Map(), idAt = new Map(), prodAt = new Map(), at = (m, k, make) => { if (!m.has(k)) m.set(k, make()); return m.get(k); };
  return { v: 1, locale: l, products, names, ids, aliases, recipes: recipes.filter((r) => r.lines[l]).map((r) => ({
    i: r.id, u: `/${r.id}/`, n: r.titles[l], s: r.servings, m: r.time ?? 20,
    k: r.lines.bg.map((x, i) => { if (isHeading(x.n)) return -1; const name = r.lines[l][i].n.toLocaleLowerCase(l).trim(), id = at(idAt, identify(x.n, !!x.a && !x.u).key, () => idAt.size); return at(nameAt, `${name}|${id}`, () => { ids.push(id); return names.push(name) - 1; }); }),
    l: r.lines.bg.map((x, i) => { const p = productOf(x.n, r.lines.en?.[i]?.n); return p ? [at(prodAt, p.key, () => products.push({ k: p.key, n: p[l] }) - 1), x.a ?? 0, '', 1] : null; }),
  })) };
}
/** Измислени рецепти за проба */
const mini = (...list) => indexOf(list.map(([id, time, ...ings]) => ({ id, servings: 4, time, titles: { bg: id }, lines: { bg: ings.map((n) => ({ n, s: false })) } })), 'bg');
const names = (l) => l.flatMap((g) => g.names);
const one = (ing, have) => matchNames([ing], [have], aliases)[0].match;

test('масло и фъстъчено масло, лук и чесън: съмнителното не е сигурно, различното не съвпада', () => {
  assert.equal(one('масло', 'масло'), 'yes'); assert.equal(one('фъстъчено масло', 'масло'), 'maybe'); assert.equal(one('масло', 'фъстъчено масло'), 'no');
  assert.equal(one('чесън', 'лук'), 'no'); assert.equal(one('лук', 'чесън'), 'no'); assert.equal(one('зелен лук', 'лук'), 'maybe'); assert.equal(one('лукчета', 'лук'), 'no');
  assert.deepEqual(matchNames(['студено масло, на кубчета'], ['масло', 'лук'], aliases)[0], { match: 'maybe', why: [{ have: 'масло', how: 'part' }] });
});
test('синоними: само „проверете“, с обяснение', () => {
  assert.deepEqual(matchNames(['говеждо месо'], ['телешко'], aliases)[0], { match: 'maybe', why: [{ have: 'телешко', how: 'alias' }] });
  assert.equal(one('яйце', 'яйца'), 'maybe'); assert.equal(one('яйца', 'eggs'), 'maybe'); assert.equal(one('домати', 'краставици'), 'no');
});
test('един продукт се брои веднъж; подзаглавията и основните продукти не се броят; подредба и филтри', () => {
  const ix = mini(['а', 20, 'масло', 'студено масло', 'масло', 'яйца', 'сол на вкус', 'За плънката:', 'вода'], ['б', 60, 'масло', 'ориз', 'грах'], ['в', 30, 'масло', 'яйца'], ['г', 10, 'ориз']);
  const r = findRecipes(ix, ['масло', 'яйца']);
  assert.deepEqual(r.map((h) => h.recipe.i), ['а', 'в', 'б']); assert.deepEqual([r[0].found.length, r[0].total, r[0].skipped], [2, 2, ['сол на вкус', 'вода']]); assert.deepEqual(r[0].found[0].pos, [0, 1, 2]);
  assert.deepEqual(findRecipes(ix, ['масло'], { maxMissing: 1 }).map((h) => h.recipe.i), ['а', 'в']); assert.deepEqual(findRecipes(ix, ['масло'], { maxMissing: 0 }), []); assert.deepEqual(findRecipes(ix, ['масло'], { maxMinutes: 30 }).map((h) => h.recipe.i), ['а', 'в']);
  // включените основни продукти се броят като всички други
  const all = findRecipes(ix, ['масло', 'яйца'], { ignore: [] })[1]; assert.equal(all.recipe.i, 'а'); assert.deepEqual(names(all.missing), ['сол на вкус', 'вода']);
});
test('празен вход, само игнорирани продукти, „сол и черен пипер“', () => {
  const ix = mini(['а', 20, 'сол', 'черен пипер', 'лук'], ['б', 20, 'сол и черен пипер на вкус', 'лук'], ['в', 20, 'сол, пипер и магданоз', 'лук']);
  assert.deepEqual(findRecipes(ix, []), []); assert.deepEqual(findRecipes(ix, ['сол', 'черен пипер']).map((h) => h.recipe.i), ['в']); assert.equal(findRecipes(ix, ['сол'], { ignore: [] }).length, 3);
  assert.deepEqual(findRecipes(ix, ['лук']).map((h) => [h.recipe.i, h.total]), [['а', 1], ['б', 1], ['в', 2]]);
  assert.deepEqual(names(findRecipes(ix, ['лук'], { ignore: ['salt'] }).find((h) => h.recipe.i === 'б').missing), ['сол и черен пипер на вкус']);
});
test('поставен списък, повторения, поправка на място, латиница', () => {
  assert.deepEqual(splitList('- 200 г масло\n• 3 яйца; лук,чесън , 1,5 кг картофи\n\n2 скилидки чесън,½ ч. л. сода'), ['масло', 'яйца', 'лук', 'чесън', 'картофи', 'чесън', 'сода']);
  assert.deepEqual(splitList(' ;, \n'), []); assert.deepEqual(splitList('гъби'), ['гъби']);
  assert.deepEqual(addItems(['масло'], ['Масло', '„масло“', 'лук']), ['масло', 'лук']); assert.deepEqual(addItems(['а1', 'в3'], ['б2'], 1), ['а1', 'б2', 'в3']);
  assert.equal(addItems([], Array.from({ length: 100 }, (_, i) => `п${i}`)).length, 60); assert.equal(fromLatin('tikva'), 'тиква');
});

test('ред без разпознат продукт не се брои за вода', () => {
  const ix = mini(['а', 20, '1,2–1,5 кг лук', 'кокосова вода', 'топла вода', 'лед', 'масло']);
  assert.deepEqual(names(findRecipes(ix, ['масло'])[0].missing), ['1,2–1,5 кг лук', 'кокосова вода']);
});

const real = realRecipes(), bg = indexOf(real, 'bg'), en = indexOf(real, 'en');
test('автодовършване върху истинските имена', () => {
  const pool = suggestions(bg); assert.equal(suggest(pool, 'масл', [])[0], 'масло'); assert.ok(!suggest(pool, 'масло', ['масло']).includes('масло')); assert.ok(suggest(pool, 'maslo', [], 8, true).includes('масло')); assert.deepEqual(suggest(pool, '  ', []), []);
  assert.ok(suggest(pool, 'лук', []).length <= 8); assert.ok(pool.every((p) => p.n.length <= 60 && !/[(),]\s/.test(p.n)));
});
test('смяна BG ↔ EN: познатите продукти се превеждат, написаното от вас остава', () => {
  assert.deepEqual(translateItems(['масло', 'яйца', 'чесън', 'нещо мое'], bg, en), ['butter', 'eggs', 'garlic', 'нещо мое']); assert.deepEqual(translateItems(['butter', 'eggs'], en, bg), ['масло', 'яйца']);
});
test('съпоставка с мобилното приложение върху истинските рецепти, на двата езика', () => {
  for (const s of [...bg.names, ...en.names]) { assert.equal(fold(s), mobileText.fold(s), s); assert.equal(fromLatin(s), mobileText.fromLatin(s)); }
  const lists = { bg: [['масло', 'яйца', 'брашно', 'захар'], ['лук', 'чесън', 'домати', 'телешко'], ['фъстъчено масло'], ['ориз', 'пилешко', 'сол'], ['картофи', 'прясно мляко', 'магданоз', 'кисело мляко', 'черен пипер']], en: [['butter', 'eggs', 'flour', 'sugar'], ['onion', 'garlic', 'tomatoes', 'beef'], ['rice', 'chicken', 'salt']] };
  let compared = 0;
  for (const [l, ix] of [['bg', bg], ['en', en]]) for (const have of lists[l]) {
    // приложението получава уникалните имена на съставките с малки букви (src/lib/discovery.ts, ingNames)
    const phone = new Map(pantry(ix.recipes.map((r) => ({ id: r.i, title: r.n, ingredients: [...new Set(real.find((x) => x.id === r.i).lines[l].map((x) => x.n.toLocaleLowerCase(l).trim()).filter(Boolean))] })), have, aliases).map((x) => [x.recipe.id, x]));
    const site = new Map(findRecipes(ix, have).map((h) => [h.recipe.i, h]));
    for (const r of ix.recipes) {
      const a = phone.get(r.i), h = site.get(r.i); if (!a && !h) continue;
      const skipped = new Set(h?.skipped ?? findRecipes({ ...ix, recipes: [r] }, have, { ignore: DEFAULT_IGNORED })[0]?.skipped ?? r.k.flatMap((k) => (k >= 0 ? [ix.names[k]] : [])).filter((n) => haveMatch(n, 'x') === 'no' && /сол|пипер|вода|лед|salt|pepper|water|ice/.test(n)));
      const status = new Map(matchNames(ix.names, have, aliases).map((m, i) => [ix.names[i], m.match])), keep = (list) => list.filter((n) => !skipped.has(n) && !isHeading(n) && status.has(n)).sort();
      if (!h) { assert.deepEqual([...keep(a.found), ...keep(a.unsure)], [], `${r.i}: само в приложението`); continue; }
      if (!a) { assert.fail(`${r.i}: само в сайта`); }
      const site3 = { yes: [], maybe: [], no: [] }; for (const g of [...h.found, ...h.unsure, ...h.missing]) for (const n of g.names) site3[status.get(n)].push(n);
      assert.deepEqual([site3.yes.sort(), site3.maybe.sort(), site3.no.sort()], [keep(a.found), keep(a.unsure), keep(a.missing)], `${l} ${r.i} ${have}`);
      assert.ok(h.missing.length <= a.missing.length, r.i); compared++;
    }
  }
  assert.ok(compared > 100, `сравнени ${compared}`);
});
