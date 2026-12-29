// F19: клиентската логика на синхронизацията – чакащи промени, повторение на същия пакет, конфликти, изтрито, пълно сравнение, меню, последна стъпка.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as S from '../src/lib/sync/core.ts';
import { emptyMenu } from '../src/lib/menu/model.ts';
import { fit } from '../src/lib/cook/session.ts';
import { tSync } from '../src/i18n/features/sync.ts';

let n = 0;
const key = () => `k${++n}`;
const slot = (r, people = 2) => ({ r, n: people });
const ok = (s, ver = 10) => S.settle(s, s.send.map((o, i) => ({ key: o.key, status: 'ok', ver: ver + i })), 1).state;
const known = (objs) => ({ ...S.emptyState(), seq: 50, cursor: 'e.50', objs });

test('промяна: версията се помни от първата редакция, връщането към потвърденото не праща нищо', () => {
  let s = known({ 'note/a': { ver: 5, at: 1, data: { note: 'стара' } } });
  s = S.change(s, 'note', 'a', { note: 'моя' }, 100);
  s = S.absorb(s, [{ kind: 'note', id: 'a', ver: 9, at: 90, data: { note: 'чужда' } }]); // дойде чужда версия, докато моята чака
  s = S.change(s, 'note', 'a', { note: 'моя, още' }, 100);
  assert.deepEqual(s.mine['note/a'], { data: { note: 'моя, още' }, at: 101, base: 5 });
  assert.equal(S.view(s, 'note').a.note, 'моя, още');
  let m = known({ 'menu/x': { ver: 3, at: 1, data: slot('a') } });
  m = S.change(m, 'menu', 'x', slot('b'), 5); m = S.change(m, 'menu', 'x', slot('a'), 6);
  assert.equal(S.pending(m), 0); assert.equal(S.change(m, 'menu', 'x', { n: 2, r: 'a' }, 7), m, 'друга подредба на полетата не е промяна');
});

test('пакетът се повтаря със същите ключове, докато няма отговор; промененото междувременно остава чакащо', () => {
  let s = S.change(S.emptyState(), 'menu', '2027-01-01.dinner', slot('a'), 100);
  s = S.nextBatch(s, key, 0); const first = s.send;
  s = S.change(s, 'menu', '2027-01-01.dinner', slot('b'), 200);
  assert.equal(S.nextBatch(s, key, 0).send, first);
  s = ok(s, 7);
  assert.equal(s.mine['menu/2027-01-01.dinner'].base, 7); assert.equal(s.send.length, 0); assert.deepEqual(S.view(s, 'menu')['2027-01-01.dinner'], slot('b'));
  const next = S.nextBatch(s, key, 0).send; assert.notEqual(next[0].key, first[0].key); assert.equal(next[0].base, 7);
  assert.equal(S.pending(ok(S.nextBatch(s, key, 0))), 0);
});

test('връщане към старото, докато промяната е на път, пак се праща', () => {
  let s = known({ 'menu/x': { ver: 3, at: 1, data: slot('a') } });
  s = S.nextBatch(S.change(s, 'menu', 'x', slot('b'), 5), key, 0); s = S.change(s, 'menu', 'x', slot('a'), 6);
  s = ok(s, 8); assert.equal(S.pending(s), 1); assert.deepEqual(S.nextBatch(s, key, 0).send[0].data, slot('a'));
});

test('ред и размер: готвенето преди бележката, най-много 40 наведнъж; часовникът се поправя; праща се само промененото', () => {
  let s = { ...S.emptyState(), skew: 1000 };
  s = S.change(s, 'note', 'a', { note: 'x' }, 5); for (let i = 0; i < 60; i++) s = S.change(s, 'menu', `m${i}`, slot('a'), 5); s = S.change(s, 'diary', 'a', { recipe: 'r', rating: 1 }, 5);
  const b = S.nextBatch(s, key, 0).send; assert.equal(b.length, S.MAX_OPS); assert.deepEqual(b.slice(0, 2).map((o) => o.kind), ['diary', 'note']); assert.equal(b[0].at, 1005);
  let d = known({ 'diary/a': { ver: 4, at: 1, data: { recipe: 'r', rating: 1, date: 'd' } } });
  d = S.nextBatch(S.change(d, 'diary', 'a', { recipe: 'r', rating: 5, date: 'd' }, 9), key, 0);
  assert.deepEqual(d.send[0].data, { rating: 5 }); assert.deepEqual(S.view(ok(d), 'diary').a, { recipe: 'r', rating: 5, date: 'd' });
});

test('отговори на профила: по-нова версия, втора версия на бележка, изтрито, отказано', () => {
  const run = (kind, r, data = { note: 'моя' }) => { let s = known({ [`${kind}/a`]: { ver: 5, at: 1, data: { note: 'стара' } } }); s = S.nextBatch(S.change(s, kind, 'a', data, 9), key, 0); return S.settle(s, [{ key: s.send[0].key, ...r }], 1000); };
  const copied = run('note', { status: 'copied', current: { ver: 9, at: 1, data: { note: 'чужда' } } }).state;
  assert.equal(S.pending(copied), 0); assert.equal(S.view(copied, 'note').a.note, 'чужда');
  const gone = run('diary', { status: 'deleted', current: { ver: 9, at: 1, deleted: true } }).state;
  assert.deepEqual(S.view(gone, 'diary'), {}); assert.equal(gone.objs['diary/a'].data, null);
  const lim = run('menu', { status: 'limit' }); assert.equal(lim.problem, 'limit'); assert.equal(S.pending(lim.state), 1);
  assert.equal(S.nextBatch(lim.state, key, 2000).send.length, 0); assert.equal(S.nextBatch(lim.state, key, 1000 + 3600e3 + 1).send.length, 1);
  const inv = run('menu', { status: 'invalid', code: 'invalid' }); assert.equal(S.nextBatch(inv.state, key, 1e13).send.length, 0); assert.equal(S.nextBatch(S.change(inv.state, 'menu', 'a', slot('z'), 5), key, 1e13).send.length, 1);
  assert.equal(S.pending(run('favorite', { status: 'invalid', code: 'recipe' }).state), 0);
  assert.equal(S.pending(run('menu', { status: 'retry' }).state), 1);
});

test('изтрито: базата е докъдето е видял човекът; връщане само с изрична отмяна', () => {
  let s = known({ 'diary/a': { ver: 5, at: 1, data: { recipe: 'r' } } });
  s = S.nextBatch(S.change(s, 'diary', 'a', null, 9), key, 0); assert.deepEqual([s.send[0].op, s.send[0].base], ['delete', 50]);
  s = ok(s, 60); assert.deepEqual(S.view(s, 'diary'), {});
  assert.equal(S.change(s, 'diary', 'a', { recipe: 'r' }, 10, true).mine['diary/a'].base, 60);
  assert.equal(S.change(s, 'diary', 'a', { recipe: 'r' }, 10).mine['diary/a'].base, 0); // форма, останала отворена: профилът ще откаже
  const never = S.change(S.emptyState(), 'menu', 'x', null, 1); assert.equal(S.pending(never), 0);
});

test('пълно сравнение: каквото профилът вече няма, се маха; моята чакаща промяна остава за решение', () => {
  let s = known({ 'menu/a': { ver: 1, at: 1, data: slot('a') }, 'menu/b': { ver: 2, at: 1, data: slot('b') } });
  s = S.change(s, 'menu', 'b', slot('c'), 5); s = S.finishFull(S.absorb(s, [{ kind: 'menu', id: 'd', ver: 70, at: 1, data: slot('d') }]), new Set(['menu/d']));
  assert.deepEqual(Object.keys(S.view(s, 'menu')).sort(), ['b', 'd']); assert.equal(s.mine['menu/b'].base, 2);
});

test('меню: сравнение по места, минали дни не се трият, нищо не се губи при пренасяне', () => {
  const menu = { ...emptyMenu(), start: 0, slots: { '2027-01-04.dinner': slot('a'), '2027-01-05.lunch': { r: 'b', n: 3, lock: 1, from: '2027-01-04.dinner' } }, sent: { '2027-01-04': 'dinner:a:5' } };
  assert.deepEqual(S.menuFrom(S.menuObjects(menu)), menu);
  let s = S.diff(S.emptyState(), 'menu', S.menuObjects(menu), () => 5); s = ok(S.nextBatch(s, key, 0));
  const { '2027-01-04.dinner': _, ...left } = menu.slots;
  s = S.diff(s, 'menu', S.menuObjects({ ...menu, slots: left, sent: {} }), () => 6, (id) => id !== 'settings' && S.menuDay(id) < '2027-01-05');
  assert.equal(S.pending(s), 0, 'дните извън обхвата на браузъра не се изтриват в профила');
  s = S.diff(s, 'menu', S.menuObjects({ ...menu, slots: left }), () => 6); assert.deepEqual(Object.entries(s.mine).map(([k, m]) => [k, m.data]), [['menu/2027-01-04.dinner', null]]);
});

test('последна стъпка: таймерите не тръгват към профила и не идват от него; местните остават', () => {
  const c = { v: 1, id: 'r', lang: 'bg', titles: { bg: 'Р' }, rev: 'x', keys: ['a', 'b'], step: 1, servings: 2, base: 2, checks: [0], timers: { 1: { total: 60, left: 60, end: 99 } }, started: 1, at: 2, photo: 'p' };
  const d = S.lastOf(c); assert.ok(!('timers' in d) && !('at' in d)); assert.deepEqual(S.sessionFrom('r', d, 9, null).timers, {});
  assert.deepEqual(S.sessionFrom('r', { ...d, step: 0 }, 9, c).timers, c.timers); assert.deepEqual(S.sessionFrom('r', { ...d, rev: 'y' }, 9, c).timers, {});
  assert.ok(S.running(c.timers, 98)); assert.ok(!S.running(c.timers, 100));
  assert.deepEqual(fit({ ...c, rev: '' }, { id: 'r', rev: 'x', keys: ['a', 'b'] }), { kind: 'same', step: 1 }); assert.equal(fit({ ...c, rev: '' }, { id: 'r', rev: 'x', keys: ['a', 'c'] }).kind, 'changed');
});

test('повредено състояние, категории, повторения и преглед', () => {
  for (const bad of [null, 5, {}, { v: 2 }, { v: 1, objs: [], mine: {}, send: [] }]) assert.deepEqual(S.readState(bad), S.emptyState());
  assert.deepEqual(S.readState({ ...S.emptyState(), objs: { 'menu/a': 7, x: { data: {} }, 'menu/b': { ver: 1, at: 1, data: { r: 'b' } } } }).objs, { 'menu/b': { ver: 1, at: 1, data: { r: 'b' } } });
  assert.deepEqual(S.kindsOf(['menu', 'favorites']), ['favorite', 'menu']); assert.ok(!S.kindsOf(['diary', 'notes']).includes('photo'));
  let s = S.change(S.change(S.emptyState(), 'note', 'a', { note: 'x' }, 1), 'menu', 'b', slot('b'), 1); s = S.keepKinds(s, ['menu']); assert.deepEqual(Object.keys(s.mine), ['menu/b']);
  const waits = Array.from({ length: 8 }, (_, i) => S.waitFor(i + 1)); assert.deepEqual(waits.slice(5), [null, null, null]); assert.ok(waits.slice(0, 5).every((w, i, a) => !i || w > a[i - 1]));
  assert.deepEqual(S.compare({ a: 1, b: 2, c: 3 }, { b: 2, c: 4, d: 5 }), { here: 3, there: 3, same: 1, differ: 1 });
});

test('личните записи не са в публичните файлове: каталогът на приложението, картата на сайта и споделените правила не ги споменават', () => {
  const root = path.resolve(import.meta.dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  for (const f of ['scripts/mobile/export-catalog.mjs', 'scripts/mobile/check-export.mjs']) assert.ok(!/account\/sync|cook_events|sync_objects|users|sqlite/i.test(read(f)), f);
  const pub = fs.existsSync(path.join(root, 'public')) ? fs.readdirSync(path.join(root, 'public'), { recursive: true }).map(String) : [];
  assert.ok(!pub.some((f) => /sync|diary|profile/i.test(f)), 'public/');
  assert.match(read('astro.config.mjs'), /const PRIVATE = .*profil\|account.*dnevnik\|cooking-diary/);
  assert.deepEqual(Object.keys(tSync.dict.bg).sort(), Object.keys(tSync.dict.en).sort());
});

test('кодът на синхронизацията не влиза в обикновените страници: само малката проверка и зареждане при нужда', () => {
  const dir = path.resolve(import.meta.dirname, '../src'), files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => /\.(ts|astro)$/.test(f));
  const heavy = /^\s*import (?!type)[^;]*['"][^'"]*\/(sync-run|sync-panel|sync-diary)(\.ts)?['"]/m;
  for (const f of files) if (!/sync-(run|panel|diary)\.ts$/.test(f)) assert.ok(!heavy.test(fs.readFileSync(path.join(dir, f), 'utf8')), `${f} внася направо кода на синхронизацията`);
});

test('празен отговор от профила: различава се „изтрито другаде“ от „нищо не се знае“', () => {
  assert.equal(S.heard(S.emptyState(), 'menu'), false);
  assert.equal(S.heard(known({ 'menu/a': { ver: 3, at: 1, data: null } }), 'menu'), true);
  assert.equal(S.heard(known({ 'last/a': { ver: 3, at: 1, data: null } }), 'menu'), false);
});
