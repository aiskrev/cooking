// F06: проверка на рецепта по условията – с измислени рецепти само за теста. Пускане: bash tools/c20/unit.sh tests/search-match.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIndex } from '../src/lib/search/index-core.ts';
import { readIngredient } from '../src/lib/search/concept-text.ts';
import { CONCEPTS } from '../src/lib/search/concepts.ts';
import { makeMatcher } from '../src/lib/search/match.ts';
import { parse } from '../src/lib/search/parse.ts';

const facets = { dish: ['mains'], cuisine: [], ingredient: [], style: [], technique: [], diet: [], season: [], occasion: [], difficulty: ['easy'], time: ['t1'] };
const make = (i, lines, o = {}) => ({ facts: { i, n: o.n ?? i, c: 'Основни ястия', s: o.s ?? 4, m: o.m ?? 30, d: o.d ?? '2026-01-01', f: { ...facets, ...o.f }, x: o.x ?? [] }, raw: { id: i, bg: lines, en: lines.map((_, k) => o.en?.[k] ?? ''), names: lines, title: [o.n ?? i, ''], tags: (o.tags ?? []).map((bg) => ({ bg, en: '', name: bg })), methods: (o.methods ?? []).map((key) => ({ key, name: key })), category: 'Основни ястия', difficulty: 'лесна' } });
const M = (...list) => makeMatcher(buildIndex('bg', list.map((r) => r.raw), []), list.map((r) => r.facts));
const T = (id) => ({ id, label: id }), ids = (h) => h.map((x) => x.r.i);
const lv = (bg, id, en) => readIngredient(bg, en).levels.get(CONCEPTS.findIndex((c) => c.id === id)) ?? 0;

test('време: „под 30“ не включва 30, „до 30“ включва; без време нищо не се обещава', () => {
  const m = M(make('a', ['лук'], { m: 29 }), make('b', ['лук'], { m: 30 }), make('c', ['лук'], { m: 31 }), make('нула', ['лук'], { m: 0 }));
  assert.deepEqual(ids(m.search({ maxMinutes: 30, strict: true })), ['a']); assert.deepEqual(ids(m.search({ maxMinutes: 30 })), ['a', 'b']);
  assert.deepEqual(ids(m.search({ minMinutes: 30, strict: true })), ['c']); assert.deepEqual(ids(m.search({ minMinutes: 30 })), ['b', 'c']);
});
test('порции: стига за толкова хора, най-близките са първи', () => assert.deepEqual(ids(M(make('2', ['лук'], { s: 2 }), make('12', ['лук'], { s: 12 }), make('6', ['лук'], { s: 6 }), make('8', ['лук'], { s: 8 })).search({ servings: 6 })), ['6', '8', '12']));
test('„без“ гледа всички съставки, бележката, етикетите, заглавието и алергените', () => {
  const m = M(make('ред', ['лук', 'сол', 'сушени манатарки']), make('бележка', ['сол', 'пълнеж (с печурки)']), make('етикет', ['сол'], { tags: ['гъби'] }), make('заглавие', ['сол'], { n: 'Крем с гъби' }), make('чиста', ['сол', 'лук']));
  assert.deepEqual(ids(m.search({ exclude: [T('mushrooms')] })), ['чиста']);
  const a = M(make('x', ['сос'], { x: ['Ядки'] }), make('y', ['сос']));
  assert.deepEqual(ids(a.search({ exclude: [T('nuts')] })), ['y']); assert.deepEqual(ids(a.search({ exclude: [{ id: 'w:сос', label: 'сос' }] })), []);
  assert.deepEqual(ids(M(make('бульон', ['пилешки бульон']), make('z', ['ориз'])).search({ exclude: [T('chicken')] })), ['z']);
});
test('несигурното остава най-отдолу и казва кое да се провери', () => {
  const m = M(make('по желание', ['сол', 'печурки (по желание)'], { d: '2026-09-09' }), make('или', ['масло или зехтин']), make('чиста', ['сол']));
  const h = m.search({ exclude: [T('mushrooms')] }); assert.equal(ids(h).at(-1), 'по желание'); assert.deepEqual(h.at(-1).v.checks.map((c) => [c.term.id, c.line, c.why]), [['mushrooms', 'печурки (по желание)', 'optional']]);
  assert.equal(h.at(-1).v.sure, false); assert.ok(!h.at(-1).v.why.some((w) => w.kind === 'exclude')); // не твърди „без гъби“
  const b = m.search({ exclude: [T('butter')] }); assert.equal(b.at(-1).v.checks[0].why, 'either');
  assert.equal(ids(M(make('q', ['каперси (по желание)']), make('w', ['каперси'])).search({ exclude: [{ id: 'w:каперси', label: 'каперси' }] })).join(), 'q');
});
test('„с“ иска самия продукт – не бульон, не „по желание“; „или“ приема кой да е', () => {
  const m = M(make('пиле', ['пилешки гърди']), make('бульон', ['пилешки бульон']), make('желание', ['пилешки гърди (по желание)']), make('пуйка', ['пуешко филе']));
  assert.deepEqual(ids(m.search({ include: [[T('chicken')]] })), ['пиле']); assert.deepEqual(ids(m.search({ include: [[T('chicken'), T('turkey')]] })).sort(), ['пиле', 'пуйка']);
  assert.deepEqual(ids(m.search({ include: [[T('chicken')], [T('turkey')]] })), []);
  assert.deepEqual(ids(M(make('t', ['печена тиква на кубчета']), make('k', ['тиквички'])).search({ include: [[{ id: 'w:тиква', label: 'тиква' }]] })), ['t']);
});
test('постно: етикетът е първи, но не прикрива месо, риба, мляко или яйца в съставките', () => {
  const m = M(make('обявена', ['леща'], { f: { diet: ['lenten'] } }), make('по съставки', ['боб'], { d: '2026-12-01' }), make('с масло', ['краве масло'], { f: { diet: ['lenten'] } }), make('с яйце', ['яйце']), make('месо', ['телешко']));
  const h = m.search({ diet: 'lenten' }); assert.deepEqual(ids(h), ['обявена', 'по съставки']); assert.deepEqual(h.map((x) => x.v.why.find((w) => w.kind === 'diet').tagged), [true, false]);
  assert.deepEqual(ids(M(make('мед', ['мед']), make('боб', ['боб'])).search({ diet: 'vegan' })), ['боб']);
});
test('прочит на съставки: производни, приличащи думи, отрицания', () => {
  assert.equal(lv('пилешки бульон', 'chicken'), 2); assert.equal(lv('свински гърди без кожа (с месо и мазнина)', 'pork', 'pork belly with layers of meat and fat'), 3); assert.equal(lv('свинска мас', 'pork', 'pork lard'), 2);
  assert.equal(lv('кокосово мляко', 'dairy', 'coconut milk'), 0); assert.equal(lv('шери оцет', 'wine', 'sherry vinegar'), 0); assert.equal(lv('шери', 'wine', 'sherry'), 3);
  assert.equal(lv('съдове (Не се добавят захар, мед, желатин.)', 'sugar', 'jars (No sugar, honey or gelatin are added.)'), 0); assert.equal(lv('индийско орехче', 'walnuts', 'nutmeg'), 0);
  assert.equal(lv('масло или зехтин', 'butter', 'butter or olive oil'), 1); assert.equal(lv('бульон', 'meat'), 1); assert.equal(lv('праз лук', 'onion', 'leek'), 1);
});
test('„без лук“ хваща и редовете, в които името не е на първо място', () => {
  const m = M(make('кг', ['1,2–1,5 кг лук']), make('foie', ['Качествен, напълно сготвен foie gras de canard, подходящ за нарязване']), make('чиста', ['ориз']));
  assert.deepEqual(ids(m.search({ exclude: [T('onion')] })).sort(), ['foie', 'чиста'].sort()); assert.deepEqual(ids(m.search({ exclude: [T('meat')] })).sort(), ['кг', 'чиста']); assert.deepEqual(ids(m.search({ exclude: [T('duck')] })).sort(), ['кг', 'чиста']);
});
test('няма данни за рецептата → не се показва в резултат с условия', () => { const a = make('a', ['лук']), b = make('b', ['лук']); const m = makeMatcher(buildIndex('bg', [a.raw], []), [a.facts, b.facts]); assert.deepEqual(ids(m.search({ exclude: [T('mushrooms')] })), ['a']); });
test('ръчните филтри се комбинират с условията, броячите са за показаното', () => {
  const m = M(make('a', ['лук'], { methods: ['Варене'], tags: ['зима'] }), make('b', ['лук'], { methods: ['Печене'] }), make('c', ['гъби'], { methods: ['Варене'] }));
  const h = m.search({ exclude: [T('mushrooms')] }, { method: 'Варене' }); assert.deepEqual(ids(h), ['a']);
  assert.deepEqual([m.counts(h).method, m.counts(h).tag, m.counts(h).cuisine], [{ Варене: 1 }, { зима: 1 }, {}]);
});
test('при нула: предлага време, порции, друго условие; „без“ е последно', () => {
  const P = (q) => parse(q, { locale: 'bg', cuisines: [] }), m = M(make('бавно', ['пилешко филе'], { m: 45 }), make('по-бавно', ['пилешко филе'], { m: 90 }), make('с гъби', ['пилешко филе', 'печурки'], { m: 20 }), make('леща', ['леща'], { m: 25 }));
  const c = P('пиле до 30 минути без гъби'); assert.deepEqual(ids(m.search(c)), []);
  assert.deepEqual(m.relax(c), [{ key: 'max', kind: 'max', value: 45 }, { key: 'include:chicken', kind: 'drop' }, { key: 'exclude:mushrooms', kind: 'exclude' }]);
  assert.deepEqual(m.relax(P('пиле без гъби за 20 души')), [{ key: 'servings', kind: 'servings', value: 4 }]);
  assert.deepEqual(m.relax(P('пиле без гъби'), { method: 'Печене' }).at(-1), { key: 'filters', kind: 'filters' });
});
