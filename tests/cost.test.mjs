// F09 „Себестойност и бюджет“. Цените тук са измислени и служат само за проверка.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addUp, estimate, packIn, parseMoney, parseQty, readStore, mergeStore, unitsFor, validDate } from '../src/lib/cost/index.ts';
import { needsOf } from '../src/lib/cost/needs.ts';
import { makeEntry } from '../src/lib/shopping/entry.ts';

const TODAY = '2026-12-26';
const price = (over = {}) => ({ qty: 500_000, unit: 'g', cents: 200, cur: 'EUR', date: '2026-12-01', ...over });
const store = (prices, have = {}) => ({ v: 1, prices, have });
const need = (g, key = 'flour|g') => ({ key, name: 'брашно', unit: key.split('|')[1], milli: g * 1000 });
const format = { line: (l, i, k) => `${i.a ? i.a * (i.s ? k : 1) : ''} ${i.u ?? ''} ${i.n}`, nice: (v) => v };
const recipe = (id, lines) => ({ id, servings: 4, titles: { bg: id }, lines: { bg: lines } });
const entry = (r, servings = 4) => makeEntry(r, { servings }, 1, format);

test('контролен пример: 600 г от пакет 500 г за 2,00 → 2,40 използвано и 4,00 за покупка', () => {
  const r = estimate([need(600)], store({ 'flour|g': price() }), TODAY, 4);
  assert.deepEqual([r.lines[0].used, r.lines[0].packs, r.lines[0].buy], [240, 2, 400]);
  assert.deepEqual(r.sums, [{ cur: 'EUR', used: 240, buy: 400, count: 1 }]); assert.equal(r.perPortion, 60); assert.equal(r.complete, true);
});

test('2 × 200 г от същия пакет: нуждите се събират преди закръгляне → 1 пакет, не 2', () => {
  const s = store({ 'flour|g': price() });
  const two = estimate([need(200), need(200)], s, TODAY);
  assert.equal(two.lines.length, 1); assert.deepEqual([two.lines[0].used, two.lines[0].packs, two.lines[0].buy], [160, 1, 200]);
  // същото с две рецепти от списъка (това ще ползва и седмичното меню)
  const week = needsOf([entry(recipe('a', [{ n: 'брашно', a: 200, u: 'г', s: true }])), entry(recipe('b', [{ n: 'пшенично брашно', a: 0.2, u: 'кг', s: true }]))], 'bg');
  assert.equal(week.length, 2); assert.equal(addUp(week).length, 1);
  assert.deepEqual(estimate(week, s, TODAY).sums, [{ cur: 'EUR', used: 160, buy: 200, count: 1 }]);
  // за много рецепти: 7 × 200 г = 1400 г → 3 пакета, 5,60 използвано
  const seven = estimate(Array.from({ length: 7 }, () => need(200)), s, TODAY);
  assert.deepEqual([seven.sums[0].used, seven.sums[0].buy], [560, 600]);
});

test('смяна на порциите: 4 → 6 → 4 дава същото, а 6 порции – 1,5 пъти повече', () => {
  const r = recipe('a', [{ n: 'брашно', a: 400, u: 'г', s: true }]), s = store({ 'flour|g': price() });
  const at = (n) => estimate(needsOf([entry(r, n)], 'bg'), s, TODAY, n);
  assert.deepEqual([at(4).sums[0].used, at(4).sums[0].buy, at(4).perPortion], [160, 200, 40]);
  assert.deepEqual([at(6).sums[0].used, at(6).sums[0].buy, at(6).perPortion], [240, 400, 40]);
});

test('промоция с изтекла дата не се ползва; до последния ден включително – да', () => {
  const s = store({ 'flour|g': price({ cents: 100, until: '2026-12-25' }) });
  const r = estimate([need(600)], s, TODAY);
  assert.equal(r.lines[0].status, 'expired'); assert.deepEqual(r.sums, []); assert.equal(r.complete, false); assert.equal(r.missing.length, 1);
  assert.equal(estimate([need(600)], s, '2026-12-25').lines[0].used, 120);
});

test('ръчна корекция: новата цена замества старата; налично количество се приспада само от покупката', () => {
  const s = mergeStore(store({ 'flour|g': price() }), store({ 'flour|g': price({ cents: 250 }) }));
  assert.equal(estimate([need(600)], s, TODAY).lines[0].used, 300);
  const have = (g) => estimate([need(600)], store({ 'flour|g': price() }, g ? { 'flour|g': g * 1000 } : {}), TODAY).lines[0];
  assert.deepEqual([have(100).packs, have(100).buy, have(100).used], [1, 200, 240]);
  assert.deepEqual([have(600).packs, have(600).buy], [0, 0]); assert.equal(have(900).packs, 0);
});

test('непълна кошница: известна междинна сума и липсващи позиции', () => {
  const r = estimate([need(600), { key: 'butter|g', name: 'масло', unit: 'g', milli: 100_000 }, { key: 'salt|?', name: 'сол', unit: '?' }, { key: 'eggs|pcs', name: 'яйца', unit: 'pcs', milli: 2000 }],
    store({ 'flour|g': price(), 'eggs|pcs': price({ qty: 500_000, unit: 'g' }) }), TODAY, 4);
  assert.equal(r.complete, false); assert.equal(r.sums[0].used, 240);
  assert.deepEqual(r.missing.map((l) => [l.key, l.status]), [['butter|g', 'noprice'], ['salt|?', 'noamount'], ['eggs|pcs', 'unit']]);
});

test('две валути не се събират', () => {
  const r = estimate([need(600), need(100, 'butter|g')], store({ 'flour|g': price(), 'butter|g': price({ cur: 'BGN', cents: 500, qty: 200_000 }) }), TODAY, 4);
  assert.deepEqual(r.sums.map((s) => [s.cur, s.used]), [['EUR', 240], ['BGN', 250]]); assert.equal(r.complete, false); assert.equal(r.perPortion, undefined);
});

test('пари в цели стотни: четене, закръгляне половинка нагоре, без плаваща запетая', () => {
  assert.deepEqual(['2', '2,5', '2.05', '0,01', ' 1 200,00 '].map(parseMoney), [200, 250, 205, 1, 120000]);
  for (const bad of ['', '0', '-1', '1,234', '2,00 лв', 'abc', '1e3']) assert.equal(parseMoney(bad), null, bad);
  assert.equal(parseQty('0,75'), 750); assert.equal(parseQty('1,2345'), null);
  // 1 г от пакет 2000 г за 10,00 = 0,5 ст → 1 ст; 0,9 ст → 1; 0,4 → 0
  const at = (g) => estimate([need(g)], store({ 'flour|g': price({ qty: 2_000_000, cents: 1000 }) }), TODAY).lines[0].used;
  assert.deepEqual([at(1), at(0.8), at(3)], [1, 0, 2]);
  // 0,1 + 0,2 г не дава 0,30000000000000004
  assert.equal(addUp([need(0.1), need(0.2)])[0].milli, 300);
});

test('мерки: кг↔г, л↔мл, лъжици към мл; г с мл и брой с грамове не се сравняват', () => {
  assert.deepEqual(packIn('g', { qty: 1500, unit: 'kg' }), { num: 1_500_000, den: 1 });
  assert.deepEqual(packIn('tbsp', { qty: 750_000, unit: 'ml' }), { num: 750_000, den: 15 });
  assert.equal(packIn('g', { qty: 1000, unit: 'ml' }), null); assert.equal(packIn('pcs', { qty: 1000, unit: 'g' }), null);
  const oil = estimate([{ key: 'oil|tbsp', name: 'олио', unit: 'tbsp', milli: 2000 }], store({ 'oil|tbsp': price({ unit: 'l', qty: 1000, cents: 300 }) }), TODAY).lines[0];
  assert.deepEqual([oil.used, oil.packs, oil.buy], [9, 1, 300]);
  assert.deepEqual([unitsFor('g'), unitsFor('tsp'), unitsFor('pcs'), unitsFor('u:ч. ч.')], [['g', 'kg'], ['tsp', 'ml', 'l'], ['pcs'], ['pcs']]);
});

test('повреден запис и внесен файл: изправното остава, останалото се пропуска; без прототипни ключове', () => {
  const ok = price({ shop: 'Пазар', until: '2026-12-31' });
  const raw = JSON.parse(`{"v":1,"prices":{"flour|g":${JSON.stringify(ok)},"__proto__":{"a":1},"x|g":{"qty":-1},"y|g":${JSON.stringify(price({ date: '2026-02-30' }))}},"have":{"flour|g":100,"z|g":1.5}}`);
  const { store: s, dropped } = readStore(raw);
  assert.deepEqual(Object.keys(s.prices), ['flour|g']); assert.deepEqual(s.have, { 'flour|g': 100 }); assert.equal(dropped, 4); assert.equal({}.a, undefined);
  for (const v of [null, 5, 'x', [], { v: 2 }]) assert.deepEqual(readStore(v).store, { v: 1, prices: {}, have: {} });
  assert.equal(validDate('2026-12-26'), true); assert.equal(validDate('26.12.2026'), false);
});

test('скритите редове не се броят, ръчните са позиции без цена, водата и подзаглавията – не са продукти', () => {
  const e = entry(recipe('a', [{ n: 'За тестото:', s: false }, { n: 'брашно', a: 100, u: 'г', s: true }, { n: 'вода', a: 100, u: 'мл', s: true }, { n: 'захар', a: 50, u: 'г', s: true }]));
  const needs = needsOf([e], 'bg', { v: 1, m: { a1: { t: 'салфетки', at: 1 } }, e: { 'sugar|g': { h: 1, at: 1 } } });
  // името е общото за продукта, както в „Общо“
  assert.deepEqual(needs.map((n) => [n.name, n.unit, n.milli]), [['пшенично брашно', 'g', 100000], ['салфетки', '?', undefined]]);
});
