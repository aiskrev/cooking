// F02: дати, промени по менюто, подбор и изпращане към списъка
import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, isoWeek, today, weekDays, weekStart, weekday } from '../src/lib/menu/dates.ts';
import { MEALS, changedSinceSent, cookings, copy, emptyMenu, isLeftover, keyOf, leftover, move, prune, put, readMenu, remove, setPeople, swap, toggleLock } from '../src/lib/menu/model.ts';
import { generate, candidates, mergeFilled, MEAL_DISH } from '../src/lib/menu/generate.ts';
import { batchId, batches, markSent } from '../src/lib/menu/send.ts';

const WEEK = weekDays('2027-01-04');
const ok = (c) => { assert.ok(c.ok, c.reason); return c.menu; };
const full = () => WEEK.reduce((m, d, i) => ok(put(ok(put(m, keyOf(d, 'lunch'), `r${i}a`, 2)), keyOf(d, 'dinner'), `r${i}b`, 4)), emptyMenu());

test('седмицата започва в понеделник, а началният ден може да се избере', () => {
  assert.equal(weekday('2027-01-04'), 1);
  assert.equal(weekStart('2027-01-10'), '2027-01-04');
  assert.equal(weekStart('2027-01-04'), '2027-01-04');
  assert.equal(weekStart('2027-01-10', 0), '2027-01-10');
  assert.equal(weekStart('2027-01-09', 6), '2027-01-09');
});
test('смяна на месец и година, високосен ден', () => {
  assert.deepEqual(weekDays('2026-12-28'), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
});
test('ISO седмици 52, 53 и 1', () => {
  assert.equal(isoWeek('2027-01-03'), '2026-W53');
  assert.equal(isoWeek('2026-12-28'), '2026-W53');
  assert.equal(isoWeek('2027-01-04'), '2027-W01');
  assert.equal(isoWeek('2025-12-29'), '2026-W01');
  assert.equal(isoWeek('2027-12-31'), '2027-W52');
});
test('днешният ден е местният, а лятното време не мести дати', () => {
  const tz = process.env.TZ;
  process.env.TZ = 'Europe/Sofia';
  try {
    assert.equal(today(new Date('2027-03-27T22:30:00Z')), '2027-03-28'); // 00:30 в София
    assert.equal(today(new Date('2027-10-30T22:30:00Z')), '2027-10-31');
    assert.equal(weekDays('2027-03-25').at(-1), '2027-03-31');
    assert.equal(addDays('2027-10-30', 2), '2027-11-01');
  } finally { if (tz === undefined) delete process.env.TZ; else process.env.TZ = tz; }
});

test('7 дни с 14 хранения, различни порции в два дни', () => {
  const m = full();
  assert.equal(Object.keys(m.slots).length, 14);
  const two = ok(setPeople(m, keyOf(WEEK[1], 'dinner'), 6));
  assert.deepEqual(cookings(two, [WEEK[0], WEEK[1]]).map((c) => c.portions), [2, 4, 2, 6]);
});
test('преместване, копиране, размяна, премахване и отказите', () => {
  const a = keyOf(WEEK[0], 'lunch'), b = keyOf(WEEK[1], 'lunch'), c = keyOf(WEEK[2], 'breakfast');
  const m = ok(put(ok(put(emptyMenu(), a, 'soup', 3)), b, 'cake'));
  assert.equal(move(m, a, b).reason, 'occupied');
  assert.equal(move(m, a, a).reason, 'same');
  assert.equal(put(m, b, 'x').reason, 'occupied');
  assert.equal(ok(put(m, b, 'x', 5, true)).slots[b].n, 5);
  assert.deepEqual(Object.keys(ok(move(m, a, c)).slots).sort(), [b, c]);
  assert.equal(ok(copy(m, a, c)).slots[c].r, 'soup');
  const s = ok(swap(m, a, b));
  assert.deepEqual([s.slots[a].r, s.slots[b].r], ['cake', 'soup']);
  assert.equal(ok(swap(m, a, c)).slots[c].r, 'soup');
  assert.equal(ok(remove(m, a)).slots[a], undefined);
});
test('заключената позиция не се мести, заменя, разменя или маха', () => {
  const a = keyOf(WEEK[0], 'lunch'), b = keyOf(WEEK[1], 'lunch');
  const m = ok(toggleLock(ok(put(ok(put(emptyMenu(), a, 'soup')), b, 'cake')), a));
  for (const c of [move(m, a, keyOf(WEEK[3], 'lunch')), swap(m, a, b), swap(m, b, a), remove(m, a), put(m, a, 'x', 2, true), setPeople(m, a, 5), move(m, b, a)]) assert.equal(c.reason, 'locked');
  assert.equal(ok(copy(m, a, keyOf(WEEK[3], 'lunch'))).slots[keyOf(WEEK[3], 'lunch')].lock, undefined);
  assert.equal(ok(remove(ok(toggleLock(m, a)), a)).slots[a], undefined);
});
test('остатъци: не се готвят отделно, порциите се добавят към приготвянето', () => {
  const a = keyOf(WEEK[0], 'dinner'), b = keyOf(WEEK[1], 'lunch');
  let m = ok(put(emptyMenu(), a, 'stew', 4));
  assert.equal(leftover(m, a, keyOf(WEEK[0], 'lunch')).reason, 'later');
  m = ok(leftover(m, a, b));
  assert.ok(isLeftover(m, b));
  assert.deepEqual(cookings(m, WEEK).map((c) => [c.key, c.portions]), [[a, 6]]);
  assert.equal(leftover(m, b, keyOf(WEEK[2], 'lunch')).reason, 'leftover');
  const moved = ok(move(m, a, keyOf(WEEK[0], 'breakfast')));
  assert.equal(moved.slots[b].from, keyOf(WEEK[0], 'breakfast'));
  const orphan = ok(remove(m, a));
  assert.ok(!isLeftover(orphan, b));
  assert.deepEqual(cookings(orphan, WEEK).map((c) => [c.key, c.portions]), [[b, 2]]);
});
test('повреден запис: здравото остава', () => {
  assert.equal(readMenu(undefined).damaged, false);
  assert.equal(readMenu(null).damaged, true);
  assert.equal(readMenu({ v: 9 }).damaged, true);
  const r = readMenu({ v: 1, start: 9, slots: { '2027-01-04.lunch': { r: 'ok', n: 900 }, '2027-02-30.lunch': { r: 'x', n: 1 }, '2027-01-04.brunch': { r: 'x', n: 1 }, '2027-01-05.lunch': { r: '<img>', n: 1 } } });
  assert.equal(r.damaged, true);
  assert.deepEqual(r.menu.slots, { '2027-01-04.lunch': { r: 'ok', n: 2 } });
  assert.equal(r.menu.start, 1);
  assert.deepEqual(Object.keys(prune(full(), '2027-06-01').slots), []);
});

const R = (id, dish, minutes = 30) => ({ id, dish: [dish], minutes });
const RECIPES = [...Array.from({ length: 20 }, (_, i) => R(`m${i}`, i % 2 ? 'mains' : 'soups', 20 + i * 5)), R('b1', 'breakfast'), R('d1', 'desserts')];
const meals = ['lunch', 'dinner'];
test('подборът пълни само празните, пази заключените, не повтаря и е възпроизводим', async () => {
  const a = keyOf(WEEK[0], 'lunch'), b = keyOf(WEEK[3], 'dinner');
  const m = ok(toggleLock(ok(put(ok(put(emptyMenu(), a, 'm1', 3)), b, 'm2', 5)), b));
  const one = await generate(m, WEEK, meals, 'desserts', { recipes: RECIPES }, 7), two = await generate(m, WEEK, meals, 'desserts', { recipes: RECIPES }, 7);
  assert.deepEqual(one, two);
  assert.equal(one.filled.length, 12);
  assert.deepEqual(one.menu.slots[a], m.slots[a]);
  assert.deepEqual(one.menu.slots[b], m.slots[b]);
  const used = Object.values(one.menu.slots).map((s) => s.r);
  assert.equal(new Set(used).size, used.length);
  assert.notDeepEqual((await generate(m, WEEK, meals, 'desserts', { recipes: RECIPES }, 8)).menu.slots, one.menu.slots);
});
test('казва кое условие ограничава и не разхлабва изключенията', () => {
  const stage = (rules, dish = MEAL_DISH.lunch, used = new Set()) => candidates({ recipes: RECIPES, ...rules }, dish, used).stage;
  assert.equal(stage({ recipes: RECIPES.filter((r) => !r.dish.includes('breakfast')) }, MEAL_DISH.breakfast), 'type');
  assert.equal(stage({ safe: new Set() }), 'exclude');
  assert.equal(stage({ safe: new Set(['m1']), wanted: new Set(['m2']) }), 'conditions');
  assert.equal(stage({ maxMinutes: 10 }), 'time');
  assert.equal(stage({ pantry: new Set(['d1']) }), 'pantry');
  assert.equal(stage({ safe: new Set(['m1']) }, MEAL_DISH.lunch, new Set(['m1'])), 'repeat');
});
test('при малко сигурни рецепти останалото остава празно; бюджетът отсява', async () => {
  const r = await generate(emptyMenu(), WEEK, ['lunch'], 'desserts', { recipes: RECIPES, safe: new Set(['m1', 'm2']) }, 1);
  assert.equal(r.filled.length, 2);
  assert.ok(r.failed.every((f) => f.stage === 'repeat'));
  const b = await generate(emptyMenu(), WEEK.slice(0, 3), ['lunch'], 'desserts', { recipes: RECIPES, fits: async (id, n, chosen) => chosen.length < 1 }, 1);
  assert.equal(b.filled.length, 1);
  assert.deepEqual(b.failed.map((f) => f.stage), ['budget', 'budget']);
});

test('изпращане: стабилни партиди по ISO седмици, повторно без нови, промяна след изпращане', () => {
  let m = full();
  const ids = (mm, listed = new Set()) => batches(mm, WEEK, listed).flatMap((b) => b.items.map((c) => batchId(c.key)));
  assert.equal(new Set(ids(m)).size, 14);
  assert.deepEqual(ids(m), ids(m, new Set(ids(m))));
  m = markSent(m, WEEK);
  assert.ok(!changedSinceSent(m, WEEK));
  assert.ok(changedSinceSent(ok(setPeople(m, keyOf(WEEK[0], 'lunch'), 5)), WEEK));
  assert.ok(changedSinceSent(ok(remove(m, keyOf(WEEK[6], 'dinner'))), WEEK));
  // седмица от неделя: засяга две ISO седмици; ден от тях извън изгледа, вече в списъка, остава
  const sun = weekDays('2027-01-10'), out = keyOf('2027-01-05', 'lunch');
  const two = ok(put(ok(put(m, keyOf('2027-01-10', 'extra'), 'a')), keyOf('2027-01-11', 'extra'), 'b'));
  const plan = batches(two, sun, new Set([batchId(out)]));
  assert.deepEqual(plan.map((p) => p.week), ['2027-W01', '2027-W02']);
  assert.ok(plan[0].items.some((c) => c.key === out));
  assert.ok(!plan[0].items.some((c) => c.key === keyOf('2027-01-06', 'lunch')));
});

test('промяна, докато подборът тече, не се губи: махнатото не се връща, добавеното не се презаписва, без повторение', async () => {
  const a = keyOf(WEEK[0], 'lunch'), b = keyOf(WEEK[1], 'lunch'), was = ok(put(emptyMenu(), a, 'staro', 2));
  const result = await generate(was, WEEK, ['lunch'], 'desserts', { recipes: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'].map((id) => ({ id, dish: ['mains'], minutes: 10 })) }, 7);
  assert.equal(result.filled.length, 6);
  const taken = result.menu.slots[keyOf(WEEK[2], 'lunch')].r; // същото ястие човекът сам слага другаде
  const now = ok(put(ok(remove(was, a)), b, taken, 5)), got = mergeFilled(now, result, WEEK);
  assert.equal(got.menu.slots[a], undefined); assert.deepEqual(got.menu.slots[b], now.slots[b]);
  assert.equal(got.filled.length, 4); assert.equal(new Set(Object.values(got.menu.slots).map((v) => v.r)).size, Object.keys(got.menu.slots).length);
  assert.deepEqual(mergeFilled(was, result, WEEK).menu.slots, result.menu.slots);
});
