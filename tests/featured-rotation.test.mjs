// Модулни тестове на смяната на „Подбрани рецепти“. Пускане: node --test tests/featured-rotation.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CHRISTMAS_VISIBLE, christmasOrder, dishPools, FEATURED_INTERVAL_MS, FEATURED_INTERVAL_MINUTES, FEATURED_VISIBLE, featuredWindow, featuredOrder, LEAD_VISIBLE, nextFeaturedChange, traditionalPair, typeEntry } from '../src/lib/featured-rotation.ts';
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
    assert.ok(!map.notOnCategories.includes(id), id);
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

test('„Вид ястие“ в „Категории“: всяка плочка се сменя всеки час, без еднакви снимки едновременно', () => {
  const ids = (p, n) => Array.from({ length: n }, (_, i) => `${p}-${i}`);
  const salads = ids('salata', 5), breakfast = ids('zakuska', 7), mains = [...ids('osnovno', 332), ...breakfast.slice(0, 3)], starters = [...ids('meze', 72), ...salads];
  const pools = dishPools({ mains, starters, salads, breakfast });
  const now = (h) => Object.values(pools).map((p) => pickForTime(p, h * H, FEATURED_INTERVAL_MS));
  for (let h = 0; h < 400; h++) {
    const a = now(h), b = now(h + 1);
    assert.equal(new Set(a).size, 4, `еднакви в час ${h}`);
    a.forEach((id, i) => assert.notEqual(id, b[i], `без смяна в час ${h}`));
  }
  assert.deepEqual([...pools.salads].sort(), salads, 'малкият вид пази всичките си рецепти');
  assert.equal(pools.starters.length, 72);
  assert.deepEqual(new Set(Object.values(pools).flat()), new Set([...mains, ...starters, ...breakfast]), 'никоя рецепта не отпада');
  assert.deepEqual(dishPools({ salads: ['a'], soups: ['a'] }), { salads: ['a'], soups: ['a'] }, 'вид, чиито рецепти са все в друг, не остава празен');
});
