// Модулни тестове: „Българска коледна трапеза“ – кои рецепти влизат и коя е водещата (смяна на 30 минути).
// Пускане: node --test tests/bulgarian-christmas.test.mjs
// Това е симулация с подменено време (t в секунди от началото на Unix времето), не наблюдение на живия сайт.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BG_XMAS_INTERVAL_MS, bgXmasIndex, bgXmasOrder, intlXmasOrder, isBulgarianChristmas, isInternationalChristmas, nextBgXmasChange } from '../src/lib/bulgarian-christmas.ts';

const s = (sec) => sec * 1000;

test('интервалът е 30 минути', () => assert.equal(BG_XMAS_INTERVAL_MS, 1_800_000));

test('границите: t=0, 1799, 1800, 3599, 3600 (floor(t/1800) mod N)', () => {
  const N = 38;
  assert.equal(bgXmasIndex(s(0), N), 0);
  assert.equal(bgXmasIndex(s(1799), N), 0);
  assert.equal(bgXmasIndex(s(1800), N), 1);
  assert.equal(bgXmasIndex(s(3599), N), 1);
  assert.equal(bgXmasIndex(s(3600), N), 2);
  // последната секунда преди границата и самата граница
  assert.equal(bgXmasIndex(s(1800) - 1, N), 0);
});

test('след N интервала редът започва отначало', () => {
  const N = 5;
  for (let k = 0; k < 3 * N; k++) assert.equal(bgXmasIndex(s(1800 * k + 900), N), k % N);
});

test('същата формула като floor(unix/1800) mod N за реално време', () => {
  const t = Date.UTC(2026, 11, 24, 18, 29, 59) / 1000; // Бъдни вечер 18:29:59 UTC
  for (const N of [1, 2, 7, 38]) assert.equal(bgXmasIndex(t * 1000, N), Math.floor(t / 1800) % N);
});

test('празна секция: няма водеща рецепта', () => {
  assert.equal(bgXmasIndex(s(0), 0), -1);
  assert.equal(bgXmasIndex(s(123456), 0), -1);
  assert.deepEqual(bgXmasOrder([]), []);
});

test('една рецепта: винаги тя', () => {
  for (const t of [0, 1799, 1800, 3599, 3600, 999_999]) assert.equal(bgXmasIndex(s(t), 1), 0);
});

test('следващата смяна е на 00 или 30 минута', () => {
  assert.equal(nextBgXmasChange(s(0)), s(1800));
  assert.equal(nextBgXmasChange(s(1799)), s(1800));
  assert.equal(nextBgXmasChange(s(1800)), s(3600));
  assert.equal(nextBgXmasChange(s(3599)), s(3600));
});

test('постоянен ред: не зависи от подредбата на входа, без повторения', () => {
  const ids = ['badna-pogacha', 'medeni-orehovki', 'pechen-bob-v-garne', 'svinski-gardi-s-praz', 'koledarski-kravaycheta'];
  const a = bgXmasOrder(ids), b = bgXmasOrder([...ids].reverse()), c = bgXmasOrder([...ids, ids[0]]);
  assert.deepEqual(a, b);
  assert.deepEqual(a, c);
  assert.equal(new Set(a).size, ids.length);
});

test('влизат само рецептите с етикета (без значение от главни букви)', () => {
  assert.ok(isBulgarianChristmas({ tags: ['Коледа', 'Българска коледна трапеза'] }));
  assert.ok(isBulgarianChristmas({ tags: [' българска коледна трапеза '] }));
  assert.ok(!isBulgarianChristmas({ tags: ['Коледа', 'празнично'] }));
  assert.ok(!isBulgarianChristmas({ tags: [] }));
});

test('международната трапеза: коледните рецепти без българските – всяка коледна е в точно една от двете', () => {
  const cases = [
    { title: 'Коледна патица с портокалов сос', tags: ['Коледа'] },
    { title: 'Щолен', tags: ['коледа', 'празнично'] },
    { title: 'Бъдни вечер: постни сарми', tags: ['Коледа', 'българска коледна трапеза'] },
    { title: 'Мусака', tags: ['основни'] },
  ];
  assert.deepEqual(cases.map(isInternationalChristmas), [true, true, false, false]);
  for (const r of cases.slice(0, 3)) assert.equal(Number(isInternationalChristmas(r)) + Number(isBulgarianChristmas(r)), 1);
});

test('международната трапеза има свой постоянен ред', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  assert.deepEqual(intlXmasOrder(ids), intlXmasOrder([...ids].reverse()));
  assert.equal(new Set(intlXmasOrder(ids)).size, ids.length);
});
