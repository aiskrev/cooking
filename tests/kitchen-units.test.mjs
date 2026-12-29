// Мерни единици и общ продуктов ключ: node --test tests/kitchen-units.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { canonUnit, formatQty } from '../src/lib/kitchen/units.ts';
import { productOf } from '../src/lib/shopping/needs.ts';

test('кг и л са точни кратни; лъжици и бройки остават отделни', () => {
  assert.deepEqual(canonUnit('кг'), ['g', 1000]); assert.deepEqual(canonUnit('L'), ['ml', 1000]); assert.deepEqual(canonUnit(undefined), ['pcs', 1]);
  assert.deepEqual(canonUnit('скилидки'), canonUnit('clove')); assert.equal(canonUnit('чаша на око'), undefined);
});
test('изписване на двата езика', () => {
  assert.equal(formatQty('bg', 500, 'g'), '500 г'); assert.equal(formatQty('bg', 1250, 'ml'), '1,25 л'); assert.equal(formatQty('en', 1250, 'ml'), '1.25 L');
  assert.equal(formatQty('bg', 7, 'pcs'), '7'); assert.equal(formatQty('bg', 1.5, 'tsp'), '1½ ч. л.'); assert.equal(formatQty('en', 1, 'clove'), '1 clove'); assert.equal(formatQty('en', 2, 'clove'), '2 cloves');
  assert.equal(formatQty('bg', 0.5, 'pcs'), '½'); assert.equal(formatQty('bg', 999.6, 'g'), '1 кг'); assert.equal(formatQty('bg', 0.4, 'g'), '0,4 г');
});
test('продуктът е един и същ на двата езика и различните не се смесват', () => {
  assert.equal(productOf('студено масло, на кубчета').key, 'butter'); assert.equal(productOf('фъстъчено масло').key, 'peanut-butter'); assert.notEqual(productOf('лук').key, productOf('чесън').key);
  assert.equal(productOf('ледена вода'), null); assert.equal(productOf('тиква', 'pumpkin').en, 'pumpkin'); assert.equal(productOf('сол').pantry, true);
});
