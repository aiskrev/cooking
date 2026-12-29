// Започнато готвене (F04): node --test tests/cook-session.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { fit, mergeTabs, moveTo, newTimer, parseSession, pauseTimer, recipeMarks, runTimer, secondsLeft, settle, SESSION_DAYS } from '../src/lib/cook/session.ts';

const NOW = Date.UTC(2026, 11, 25, 18);
const recipe = (texts, extra = {}) => ({ servings: 4, ingredients: [{ items: [{ name: 'лук', amount: 2 }] }], steps: texts.map((text) => ({ text })), ...extra });
const marks = (r) => ({ id: 'x', ...recipeMarks(r) });
const session = (r, step = 2, patch = {}) => ({ v: 1, id: 'x', lang: 'bg', titles: { bg: 'Х' }, ...recipeMarks(r), step, servings: 6, base: 4, checks: [0], timers: {}, started: NOW - 1e6, at: NOW - 1000, ...patch });

test('таймер: краят е абсолютен, паузата пази остатъка', () => {
  const t = runTimer(newTimer(10), NOW);
  assert.equal(secondsLeft(t, NOW), 600); assert.equal(secondsLeft(t, NOW + 61_000), 539); assert.equal(secondsLeft(t, NOW + 9e6), 0);
  const p = pauseTimer(t, NOW + 100_000);
  assert.equal(p.end, undefined); assert.equal(secondsLeft(p, NOW + 9e6), 500);
  assert.equal(secondsLeft(runTimer(p, NOW + 200_000), NOW + 200_000), 500);
  assert.equal(runTimer({ total: 60, left: 0, up: true }, NOW).end, undefined);
  assert.equal(secondsLeft(t, NOW - 9e6), 600, 'върнат назад часовник не дава повече от цялото време');
});
test('изтеклият таймер се съобщава точно веднъж, паузираният не', () => {
  const timers = { 1: runTimer(newTimer(1), NOW), 2: pauseTimer(runTimer(newTimer(1), NOW), NOW + 1000), 3: runTimer(newTimer(5), NOW) };
  const a = settle(timers, NOW + 60_000);
  assert.deepEqual(a.ended, ['1']); assert.equal(a.timers[1].up, true); assert.equal(a.timers[2].left, 59);
  assert.deepEqual(settle(a.timers, NOW + 61_000).ended, []);
});
test('запис → четене → същото', () => {
  const s = session(recipe(['а', 'б', 'в']), 2, { timers: { 1: runTimer(newTimer(3), NOW), 2: pauseTimer(runTimer(newTimer(2), NOW), NOW + 5000) }, photo: 'p.webp' });
  assert.deepEqual(parseSession(JSON.parse(JSON.stringify(s)), 'x', NOW), s);
});
test('повреден, чужд, стар или невъзможен запис не се приема', () => {
  const s = session(recipe(['а', 'б', 'в']));
  for (const bad of [null, 5, 'x', [], {}, { ...s, v: 2 }, { ...s, id: 'y' }, { ...s, step: 3 }, { ...s, step: -1 }, { ...s, step: 1.5 }, { ...s, servings: 0 }, { ...s, servings: 'шест' }, { ...s, keys: [] }, { ...s, keys: null }, { ...s, at: 'вчера' }, { ...s, at: NOW - (SESSION_DAYS + 1) * 864e5 }])
    assert.equal(parseSession(bad, 'x', NOW), null, JSON.stringify(bad)?.slice(0, 80));
  const half = parseSession({ ...s, checks: [0, 'а', -1, 0, 2], timers: { 0: { total: 'x' }, 1: { total: 60, left: 90 }, 2: { total: 60, left: 30 }, 9: { total: 60, left: 30 }, z: {} } }, 'x', NOW);
  assert.deepEqual(half.checks, [0, 2]); assert.deepEqual(Object.keys(half.timers), ['2']);
});
test('непроменена рецепта: същата стъпка; отпечатъкът не зависи от съвети и снимки', () => {
  const r = recipe(['а', 'б', 'в']), s = session(r);
  assert.deepEqual(fit(s, marks(r)), { kind: 'same', step: 2 });
  assert.equal(marks({ ...r, tips: ['нов'], steps: r.steps.map((x) => ({ ...x, photo: 'n.webp', why: 'z' })) }).rev, marks(r).rev);
});
test('променена рецепта: стъпката се намира по текст или се отказва', () => {
  const s = session(recipe(['а', 'б', 'в']), 2, { checks: [0], timers: { 0: newTimer(1), 2: newTimer(2) } });
  const inserted = marks(recipe(['нова', 'б', 'х', 'в']));
  assert.deepEqual(fit(s, inserted), { kind: 'changed', step: 3 });
  const m = moveTo(s, inserted, 3); assert.equal(m.step, 3); assert.deepEqual(m.checks, []); assert.deepEqual(Object.keys(m.timers), ['3']); assert.equal(m.rev, inserted.rev);
  assert.deepEqual(fit(s, marks(recipe(['а', 'б', 'друго']))), { kind: 'changed', step: null });
  assert.deepEqual(fit(s, marks(recipe(['в', 'б', 'в']))), { kind: 'changed', step: null }, 'две еднакви стъпки: не се познава коя е');
  assert.equal(fit(s, marks(recipe(['а', 'б', 'в'], { servings: 8 }))).kind, 'changed', 'друго количество е промяна');
});
test('два раздела: по-новият запис дава таймерите, отворената стъпка остава', () => {
  const r = recipe(['а', 'б', 'в']), mine = session(r, 0, { at: NOW }), other = session(r, 2, { at: NOW + 5, servings: 8, timers: { 1: newTimer(1) } });
  const m = mergeTabs(mine, other); assert.equal(m.step, 0); assert.equal(m.servings, 8); assert.ok(m.timers[1]);
  assert.equal(mergeTabs(other, mine), other);
});
