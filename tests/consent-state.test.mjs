// Логика на съгласието: node --test tests/consent-state.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONSENT_SCHEMA, makeRecord, nameMatches, needsDecision, noticeSeen, noticeValue, readConsent } from '../src/lib/consent/state.ts';

const DAY = 86400e3, NOW = Date.UTC(2026, 11, 16, 12);
const rules = { policy: '1.0', services: 'abc', categories: ['analytics', 'marketing'], maxAgeDays: 180 };
const rec = (method, choices = {}, at = NOW) => makeRecord(method, choices, rules, at);
const read = (r, now = NOW, rl = rules) => readConsent(typeof r === 'string' ? r : JSON.stringify(r), rl, now);

test('без запис: нищо не е разрешено и се пита', () => {
  for (const raw of [null, '']) { const s = readConsent(raw, rules, NOW); assert.equal(s.status, 'unknown'); assert.deepEqual(s.granted, []); assert.ok(needsDecision(s)); }
});
test('приемане, отказ, избор и оттегляне се помнят еднакво дълго', () => {
  const want = { 'accept-all': ['accepted', ['analytics', 'marketing']], 'reject-all': ['rejected', []], custom: ['custom', ['analytics']], withdrawn: ['withdrawn', []] };
  for (const [m, [status, granted]] of Object.entries(want)) {
    const r = rec(m, { analytics: true });
    for (const at of [NOW, NOW + 179 * DAY]) { const s = read(r, at); assert.equal(s.status, status); assert.deepEqual(s.granted, granted); assert.ok(!needsDecision(s)); }
    const late = read(r, NOW + 180 * DAY); assert.equal(late.status, 'expired'); assert.deepEqual(late.granted, []); assert.ok(needsDecision(late));
  }
});
test('избор без отметки е отказ на всичко, не съгласие', () => assert.deepEqual(read(rec('custom')).granted, []));
test('нова версия на политиката или промяна в услугите: пита се отново, нищо не е разрешено', () => {
  for (const c of [{ policy: '2.0' }, { services: 'zzz' }]) { const s = read(rec('accept-all'), NOW, { ...rules, ...c }); assert.equal(s.status, 'policy-changed'); assert.deepEqual(s.granted, []); }
});
test('повреден или подправен запис не разрешава нищо', () => {
  const ok = rec('accept-all');
  const bad = [
    '{', 'null', '[]', '"x"', '1', 'true', 'x'.repeat(5000),
    { ...ok, v: CONSENT_SCHEMA + 1 }, { ...ok, method: 'granted' }, { ...ok, choices: null }, { ...ok, choices: ['analytics'] },
    { ...ok, choices: { analytics: 'true', marketing: true } }, { ...ok, choices: { analytics: 1, marketing: 1 } },
    { ...ok, choices: { analytics: true } }, { ...ok, choices: { ...ok.choices, other: true } },
    { ...ok, at: 'вчера' }, { ...ok, exp: undefined }, { ...ok, exp: new Date(NOW + 3650 * DAY).toISOString() },
    rec('accept-all', {}, NOW + DAY),
    { ...ok, method: 'reject-all' }, { ...ok, method: 'withdrawn' }, { ...rec('reject-all'), method: 'accept-all' },
  ];
  for (const r of bad) { const s = read(r); assert.equal(s.status, 'invalid', JSON.stringify(r)?.slice(0, 80)); assert.deepEqual(s.granted, []); assert.ok(needsDecision(s)); }
});
test('имена от прототипа не минават за категория', () => {
  const s = read(JSON.stringify(rec('accept-all')).replace('"choices":{', '"choices":{"__proto__":{"marketing":true},'));
  assert.deepEqual(s.granted, []);
});
test('записът няма лични данни', () => assert.deepEqual(Object.keys(rec('accept-all')).sort(), ['at', 'choices', 'exp', 'method', 'policy', 'services', 'v']));

test('известието: помни се само датата, важи до срока и не приема чужди стойности', () => {
  assert.equal(noticeValue(NOW), '2026-12-16');
  assert.ok(noticeSeen('2026-12-16', 365, NOW)); assert.ok(noticeSeen('2025-12-18', 365, NOW));
  for (const v of [null, '', 'ok', '2025-12-01', '2027-12-16', '2026-99-99', '{}']) assert.ok(!noticeSeen(v, 365, NOW), String(v));
});
test('видяното известие никога не е съгласие', () => assert.deepEqual(read(noticeValue(NOW)).granted, []));
test('имена със звездичка', () => {
  assert.ok(nameMatches('_ga_*', '_ga_X1')); assert.ok(nameMatches('_ga', '_ga'));
  for (const [p, n] of [['_ga', '_gat'], ['*', 'theme'], ['_ga_*', '_ga']]) assert.ok(!nameMatches(p, n));
});
