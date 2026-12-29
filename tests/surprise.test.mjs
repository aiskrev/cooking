// F14 „Изненадай ме“: определенията, изключените продукти и редът на предложенията, с управляема случайност; накрая – върху истинските рецепти.
import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog, full } from './helpers/catalog.mjs';
import { buildIndex } from '../src/lib/search/index-core.ts';
import { makeMatcher } from '../src/lib/search/match.ts';
import { parse } from '../src/lib/search/parse.ts';
import { MOODS, RECENT, cleanRecent, newest, pick, pool, remember } from '../src/lib/search/surprise.ts';

const f = { dish: ['mains'], cuisine: [], ingredient: [], style: [], technique: [], diet: [], season: [], occasion: [], difficulty: [], time: [] };
const make = (i, o = {}) => ({ i, n: i, c: 'x', s: 4, m: 60, d: '2026-01-01', x: [], lines: ['лук'], ...o, f: { ...f, ...o.f } });
const M = (list) => makeMatcher(buildIndex('bg', list.map((r) => ({ id: r.i, bg: r.lines, en: r.lines.map(() => ''), names: r.lines, title: [r.n, ''], tags: [], methods: [], category: 'x' })), []), list);
const ids = (p) => p.sure.map((h) => h.r.i).sort(), seq = (...v) => () => v.shift() ?? 0;
const hits = (n) => Array.from({ length: n }, (_, k) => ({ r: { i: String(k) }, v: {} }));

test('определенията са по реални полета и се комбинират', () => {
  const l = [make('20', { m: 20 }), make('21', { m: 21 }), make('без време', { m: 0 }), make('трад', { f: { style: ['traditional'] } }), make('десерт', { m: 15, f: { dish: ['desserts'] } }), make('шест', { s: 6 }), make('пет', { s: 5 }), make('гарнитура', { s: 8, f: { dish: ['sides'] } })];
  const p = (...m) => ids(pool(M(l), l, m));
  assert.deepEqual(p('quick'), ['20', 'десерт']); assert.deepEqual(p('traditional'), ['трад']); assert.deepEqual(p('dessert'), ['десерт']); assert.deepEqual(p('guests'), ['шест']);
  assert.deepEqual(p('quick', 'dessert'), ['десерт']); assert.deepEqual(p('traditional', 'dessert'), []); assert.equal(p().length, l.length);
});
test('„Нещо ново“ е най-новата четвърт, но не повече от 60', () => {
  const l = Array.from({ length: 8 }, (_, k) => make(`r${k}`, { d: `2026-01-0${k + 1}` })); assert.deepEqual([...newest(l)], ['r7', 'r6']);
  assert.equal(newest(Array.from({ length: 1000 }, (_, k) => make(String(k)))).size, 60); assert.equal(newest([]).size, 0); assert.equal(newest([make('1')]).size, 1);
});
test('изключените продукти не се заобикалят – нито при една рецепта, нито когато не е сигурно', () => {
  const l = [make('гъби', { lines: ['печурки'], m: 10 }), make('може би', { lines: ['печурки (по желание)'], m: 10 }), make('чиста', { lines: ['сол'], m: 90 })];
  const c = parse('без гъби', { locale: 'bg' }), a = pool(M(l), l, [], c), b = pool(M(l), l, ['quick'], c);
  assert.deepEqual([ids(a), a.doubtful], [['чиста'], 1]); assert.deepEqual([ids(b), b.doubtful], [[], 1]); assert.equal(pick(b.sure, [], Math.random), undefined);
});
test('избор: управляема случайност, без наскоро показаните', () => {
  const h = hits(4), id = (x) => x.hit.r.i;
  assert.equal(id(pick(h, [], seq(0))), '0'); assert.equal(id(pick(h, [], seq(0.99))), '3'); assert.equal(id(pick(h, [], seq(1))), '3'); // rng, който връща 1, не излиза извън списъка
  assert.equal(id(pick(h, ['0', '1'], seq(0))), '2');
});
test('празно, една рецепта, изчерпване', () => {
  assert.equal(pick([], ['1'], Math.random), undefined);
  assert.deepEqual([pick(hits(1), [], seq(0)), pick(hits(1), ['0'], seq(0))].map((x) => [x.only, x.again]), [[true, false], [true, true]]);
  for (let k = 0; k < 20; k++) { const x = pick(hits(3), ['1', '0', '2'], () => k / 20); assert.equal(x.again, true); assert.notEqual(x.hit.r.i, '1'); }
  // обиколка: всяка рецепта точно веднъж, преди да започне отначало
  let recent = [], shown = []; for (let k = 0; k < 7; k++) { const x = pick(hits(3), recent, Math.random); recent = remember(recent, x.hit.r.i, x.again ? ['0', '1', '2'] : []); shown.push(x.hit.r.i); }
  assert.deepEqual([shown.slice(0, 3).sort(), shown.slice(3, 6).sort()], [['0', '1', '2'], ['0', '1', '2']]); assert.ok(shown.every((x, k) => x !== shown[k - 1]));
});
test('паметта е ограничена и понася повреден запис', () => {
  let r = []; for (let k = 0; k < 100; k++) r = remember(r, String(k)); assert.equal(r.length, RECENT); assert.equal(r[0], '99'); assert.deepEqual(remember(['a', 'b'], 'b'), ['b', 'a']);
  for (const bad of [undefined, null, 5, 'x', {}]) assert.deepEqual(cleanRecent(bad), []); assert.deepEqual(cleanRecent(['a', 1, null, 'b']), ['a', 'b']);
});
if (full) for (const l of ['bg', 'en']) test(`${l}: върху истинските рецепти всеки избор има предложения и никое не нарушава условията`, () => {
  const { kitchen, index, raw } = catalog(l), m = makeMatcher(index, kitchen), published = new Set(kitchen.map((r) => r.i));
  for (const mood of MOODS) assert.ok(pool(m, kitchen, [mood]).sure.length > 1, mood);
  const c = parse(l === 'bg' ? 'без гъби, лук и яйца' : 'without mushrooms, onions and eggs', { locale: l, cuisines: index.cuisines, mode: 'smart' }); assert.equal(c.exclude.length, 3);
  const bad = /гъб[аи]|печурк|манатарк|смръчкул|(?<![а-я])лук(?![а-я])|шалот|яйц|жълтъ[кц]|белтъ[кц]/i, like = /праз лук|див лук|лук резанка|зелен лук резанка/gi;
  for (const mood of MOODS) for (const h of pool(m, kitchen, [mood], c).sure) { const x = raw.get(h.r.i); assert.ok(published.has(h.r.i)); for (const s of x.lines[0]) assert.ok(!bad.test(s.replace(like, '')), `${h.r.n}: ${s}`); if (mood === 'quick') assert.ok(x.bg.prepTime + x.bg.cookTime + x.bg.restTime <= 20); if (mood === 'guests') assert.ok(x.bg.servings >= 6); if (mood === 'dessert') assert.equal(x.bg.category, 'Десерти'); if (mood === 'traditional') assert.equal(x.bg.collection, 'traditional'); }
});
