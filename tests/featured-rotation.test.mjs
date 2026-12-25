// Модулни тестове на смяната на „Подбрани рецепти“. Пускане: node --test tests/featured-rotation.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CHRISTMAS_VISIBLE, christmasOrder, FEATURED_INTERVAL_MS, FEATURED_INTERVAL_MINUTES, FEATURED_VISIBLE, featuredWindow, featuredOrder, LEAD_VISIBLE, TILE_MIN, tilePools, nextFeaturedChange, traditionalPair, typeEntry } from '../src/lib/featured-rotation.ts';
import { pickForTime } from '../src/lib/hero-rotation.ts';

const at = (iso) => Date.parse(iso);
const H = 3_600_000;
const map = JSON.parse(readFileSync(new URL('../src/lib/discovery-map.json', import.meta.url), 'utf8'));

test('сменят се на 1 час, точно в началото на часа', () => {
  assert.equal(FEATURED_INTERVAL_MINUTES, 60);
  assert.deepEqual(featuredWindow(at('2026-12-15T10:00:00Z'), 30), featuredWindow(at('2026-12-15T10:59:59.999Z'), 30));
  assert.notDeepEqual(featuredWindow(at('2026-12-15T10:59:59Z'), 30), featuredWindow(at('2026-12-15T11:00:00Z'), 30));
  assert.equal(nextFeaturedChange(at('2026-12-15T10:17:00Z')), at('2026-12-15T11:00:00Z'));
});

test('винаги шест различни; съседните часове нямат общи карти при поне 12 рецепти', () => {
  for (const n of [12, 13, 29, 30, 31, 100, 413]) for (let h = 0; h < 200; h++) {
    const a = featuredWindow(h * H, n), b = featuredWindow((h + 1) * H, n);
    assert.equal(new Set(a).size, FEATURED_VISIBLE);
    assert.ok(a.every((i) => i >= 0 && i < n));
    assert.equal(a.filter((i) => b.includes(i)).length, 0, `n=${n} h=${h}`);
  }
});

test('всички подбрани се показват (30 рецепти – за 5 часа)', () => {
  const seen = (n, hours) => new Set(Array.from({ length: hours }, (_, h) => featuredWindow(at('2026-12-15T00:00:00Z') + h * H, n)).flat()).size;
  assert.equal(seen(30, 5), 30);
  for (const n of [7, 8, 9, 13, 20, 31]) assert.equal(seen(n, n), n);
  for (const n of [410, 413, 414]) assert.equal(seen(n, Math.ceil(n / 6)), n, 'големият списък минава за близо три денонощия');
});

test('до шест рецепти – без смяна; без рецепти – празно', () => {
  assert.deepEqual(featuredWindow(0, 0), []);
  assert.deepEqual(featuredWindow(5 * H, 4), [0, 1, 2, 3]);
  assert.deepEqual(featuredWindow(5 * H, 6), [0, 1, 2, 3, 4, 5]);
});

test('редът не зависи от подредбата на файловете', () => {
  const ids = ['musaka', 'tarator', 'kapama', 'beef-wellington'];
  assert.deepEqual(featuredOrder(ids), featuredOrder([...ids].reverse()));
});

test('„Коледна трапеза“: една рецепта на час, всички идват наред и съседните часове са различни', () => {
  const start = at('2026-12-15T00:00:00Z');
  for (const n of [2, 4, 5, 45]) {
    const order = Array.from({ length: n }, (_, h) => featuredWindow(start + h * H, n, CHRISTMAS_VISIBLE));
    assert.ok(order.every((w) => w.length === 1));
    assert.equal(new Set(order.flat()).size, n);
    assert.deepEqual(featuredWindow(start + n * H, n, CHRISTMAS_VISIBLE), order[0]);
  }
  assert.deepEqual(featuredWindow(start, 1, CHRISTMAS_VISIBLE), [0]);
  assert.deepEqual(christmasOrder(['b', 'a', 'c']), christmasOrder(['c', 'b', 'a']));
});

test('двете водещи карти в „Категории“: подбраните рецепти съществуват, без повторения и без изключени снимки', () => {
  const { traditional, fine } = map.hourly;
  assert.equal(new Set([...traditional, ...fine]).size, traditional.length + fine.length);
  for (const id of [...traditional, ...fine]) {
    assert.ok(existsSync(new URL(`../src/content/recipes/${id}/index.md`, import.meta.url)), id);
    assert.ok(!map.notOnCategories.includes(id) && !map.sameCover.includes(id), id);
  }
});

test('прегледаните списъци за плочките в „Категории“ сочат съществуващи рецепти, без повторения', () => {
  const { skip, add } = map.tileProducts;
  const lists = [[...map.notOnCategories, ...map.sameCover], ...Object.keys({ ...skip, ...add }).map((k) => [...(skip[k] ?? []), ...(add[k] ?? [])])];
  for (const ids of lists) {
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) assert.ok(existsSync(new URL(`../src/content/recipes/${id}/index.md`, import.meta.url)), id);
  }
});

test('двете водещи карти: всеки час друга снимка, всички идват наред', () => {
  const start = at('2026-12-16T00:00:00Z');
  for (const { length: n } of [map.hourly.traditional, map.hourly.fine]) {
    const order = Array.from({ length: n }, (_, h) => featuredWindow(start + h * H, n, LEAD_VISIBLE));
    assert.ok(order.every((w) => w.length === 1));
    assert.equal(new Set(order.flat()).size, n);
  }
});

test('по вид ястие: на всеки час друга рецепта от същия вид, докато минат всички', () => {
  const recipes = [...Array(7)].map((_, i) => ({ id: `g-${i}`, type: 'garnituri' })).concat([...Array(48)].map((_, i) => ({ id: `d-${i}`, type: 'deserti' })), [{ id: 'bez-vid' }]);
  for (const [type, n] of [['garnituri', 7], ['deserti', 48]]) {
    const seen = [...Array(n)].map((_, h) => typeEntry(recipes, type, h * H));
    assert.ok(seen.every((r) => r.type === type));
    assert.equal(new Set(seen.map((r) => r.id)).size, n, 'без повторение в един цикъл');
    assert.equal(typeEntry(recipes, type, n * H).id, seen[0].id);
  }
  assert.equal(typeEntry(recipes, 'garnituri', at('2026-12-16T10:00:00Z')).id, typeEntry(recipes, 'garnituri', at('2026-12-16T10:59:59Z')).id);
  // редът в списъка няма значение; непознат или липсващ вид не дава рецепта
  assert.equal(typeEntry([...recipes].reverse(), 'deserti', 5 * H).id, typeEntry(recipes, 'deserti', 5 * H).id);
  for (const t of ['', 'nyama-takav']) assert.equal(typeEntry(recipes, t, 0), undefined);
});

test('„Традиционна българска кухня“: основно ястие и ястие от друг вид, нови на всеки час, докато минат всички', () => {
  const main = [...Array(38)].map((_, i) => `osnovno-${i}`), other = [...Array(31)].map((_, i) => `drugo-${i}`);
  const pairs = [...Array(38)].map((_, h) => traditionalPair({ main, other }, h * H));
  assert.ok(pairs.every(([a, b]) => main.includes(a) && other.includes(b)));
  assert.ok(pairs.slice(1).every(([a, b], i) => a !== pairs[i][0] && b !== pairs[i][1]), 'съседните часове нямат обща рецепта');
  assert.equal(new Set(pairs.map((p) => p[0])).size, 38);
  assert.equal(new Set(pairs.map((p) => p[1])).size, 31);
  // постоянен ред, без значение от подредбата; в рамките на часа – без промяна
  assert.deepEqual(traditionalPair({ main: [...main].reverse(), other: [...other].reverse() }, 5 * H), pairs[5]);
  assert.deepEqual(traditionalPair({ main, other }, 5 * H + H - 1), pairs[5]);
  // малък каталог: две различни от единия вид; само една – една; празно – празно
  assert.equal(new Set(traditionalPair({ main: ['a', 'b', 'c'], other: [] }, 7 * H)).size, 2);
  assert.deepEqual(traditionalPair({ main: [], other: ['x'] }, 7 * H), ['x']);
  assert.deepEqual(traditionalPair({ main: [], other: [] }, 0), []);
});

test('Плочките в „Категории“: всяка се сменя всеки час, без еднакви снимки едновременно', () => {
  // 540 рецепти, всяка с вид, продукт и стил, а една трета – и с кухня: както в каталога
  const pick = (list, i, k) => list[Math.floor(((i * k) % 97) / 97 * list.length)];
  const groups = {}, all = [];
  for (let i = 0; i < 540; i++) {
    const id = `r-${i}`; all.push(id);
    const own = [`dish:${i < 5 ? 'salads' : i < 12 ? 'breakfast' : i < 340 ? 'mains' : pick(['soups', 'desserts', 'starters'], i, 31)}`, `ingredient:${pick(['fish', 'pork', 'beef', 'eggs', 'cheese', 'fruit'], i, 17)}`, `style:${i % 3 ? 'fine' : 'home'}`];
    if (i % 3 === 0) own.push(`cuisine:${i < 9 ? 'tiny' : pick(['japanese', 'french', 'italian', 'greek'], i, 53)}`);
    for (const k of own) (groups[k] ??= []).push(id);
  }
  const pools = tilePools(groups), keys = Object.keys(pools);
  assert.deepEqual(keys.sort(), Object.keys(groups).sort());
  assert.deepEqual(Object.values(pools).flat().sort(), [...all].sort(), 'всяка рецепта е точно в една плочка');
  for (const k of keys) { assert.ok(pools[k].every((id) => groups[k].includes(id)), k); assert.ok(pools[k].length >= Math.min(TILE_MIN, groups[k].length) / 3 && pools[k].length >= 2, `${k}: ${pools[k].length}`); }
  assert.ok(pools['dish:mains'].length > 2 * TILE_MIN, 'голямата група пази разнообразието си');
  const now = (h) => keys.map((k) => pickForTime(pools[k], h * H, FEATURED_INTERVAL_MS));
  for (let h = 0; h < 400; h++) {
    const a = now(h), b = now(h + 1);
    assert.equal(new Set(a).size, keys.length, `еднакви в час ${h}`);
    a.forEach((id, i) => assert.notEqual(id, b[i], `без смяна в час ${h}: ${keys[i]}`));
  }
  assert.deepEqual(tilePools(Object.fromEntries(Object.entries(groups).reverse().map(([k, v]) => [k, [...v].reverse()]))), pools, 'редът на данните е без значение');
  assert.deepEqual(tilePools({ a: ['x'], b: ['x'] }), { a: ['x'], b: ['x'] }, 'група, чиито рецепти са все в друга, не остава празна');
  assert.deepEqual(tilePools({ a: [] }), { a: [] });
});
