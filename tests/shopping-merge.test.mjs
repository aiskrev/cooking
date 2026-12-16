// Сливане на списъка за пазаруване с профила: node --test tests/shopping-merge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { baseOf, mergeLists, notYetSaved } from '../src/lib/shopping/merge.ts';

const e = (slug, at, more = {}) => ({ slug, servings: 4, items: ['сол'], at, ...more });
const slugs = (l) => l.map((x) => x.slug);

test('първо влизане: рецептите от двете места се събират, без повторения', () => {
  assert.deepEqual(slugs(mergeLists([e('b', 2), e('c', 3)], [e('a', 1), e('b', 1)], {})), ['a', 'b', 'c']);
});
test('последната промяна на една рецепта печели, и двете посоки', () => {
  assert.equal(mergeLists([e('a', 5, { servings: 8 })], [e('a', 3)], {})[0].servings, 8);
  assert.equal(mergeLists([e('a', 3)], [e('a', 5, { servings: 8 })], {})[0].servings, 8);
});
test('изтритото не се връща, от която и страна да е махнато', () => {
  const base = { a: 1, b: 1 };
  assert.deepEqual(slugs(mergeLists([e('a', 1)], [e('a', 1), e('b', 1)], base)), ['a']);
  assert.deepEqual(slugs(mergeLists([e('a', 1), e('b', 1)], [e('a', 1)], base)), ['a']);
});
test('изтрито на едното и променено на другото: промяната остава', () => {
  assert.deepEqual(slugs(mergeLists([], [e('a', 9)], { a: 1 })), ['a']);
  assert.deepEqual(slugs(mergeLists([e('a', 9)], [], { a: 1 })), ['a']);
});
test('стари записи без час се сливат и после могат да се изтрият', () => {
  const old = { slug: 'a', title: 'А', servings: 4, items: ['сол'] };
  const merged = mergeLists([old], [], {});
  assert.deepEqual(slugs(merged), ['a']);
  assert.deepEqual(mergeLists([], merged, baseOf(merged)), []);
});
test('повторно сливане без промени не променя нищо', () => {
  const l = [e('a', 1), e('b', 2)];
  assert.deepEqual(mergeLists(l, l, baseOf(l)), l);
});
test('друг профил в същия браузър получава само рецептите, които предишният няма', () => {
  assert.deepEqual(slugs(notYetSaved([e('a', 1), e('b', 5), e('c', 1)], { a: 1, b: 2 })), ['b', 'c']);
});
test('имена като „constructor“ не се бъркат с вградени полета', () => {
  assert.deepEqual(slugs(mergeLists([e('constructor', 1)], [], {})), ['constructor']);
});
