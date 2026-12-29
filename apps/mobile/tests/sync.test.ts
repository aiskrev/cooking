import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from '../src/core/personal.ts';
import { MIGRATIONS } from '../src/core/schema.ts';
import { failOf } from '../src/core/sync-engine.ts';
import { collectList, cookFrom, dayOf, emptyList, keysFor, lastOf, mergeInto, shelfFrom, type Cook, type Shelf } from '../src/core/sync-map.ts';
import * as St from '../src/core/sync-store.ts';
import type { Entry } from '../src/shared/list-merge.ts';
import { detail, makePhone, openDb } from './phone.ts';

test('миграция върху стара база с данни: нищо не се губи, всяко сготвено става едно готвене с постоянен номер', () => {
  const { raw, q } = openDb(1), t = Date.parse('2026-12-20T18:30:00Z');
  const rows: Record<string, unknown[][]> = {
    meta: [['settings', '{"locale":"bg"}'], ['sync', '{"state":"ok"}']], favorite: [['supa', 5]], cooked: [['supa', t, 3], ['hlyab', t + 1, 1]], viewed: [['supa', 7]], collection: [['k1', 'Празници', 8]], collection_item: [['k1', 'supa', 9]],
    batch: [['b1', 'supa', '{"id":"b1"}', 10]], manual: [['m1', 'сол', 11]], edit: [['x|g', '{"text":"y"}']], checked: [['x|g']], session: [['supa', '{"step":1}', 12]], timer: [['t', '{}', 13]], offline: [['supa', '[]', 1, 14]], detail: [['bg', 'supa', 'x', '{}']], recipe: [['bg', 'supa', 0, '{}']],
  };
  for (const [table, list] of Object.entries(rows)) for (const r of list) q.run(`INSERT INTO ${table} VALUES (${r.map(() => '?').join()})`, ...(r as string[]));
  const dump = () => Object.fromEntries(Object.keys(rows).map((x) => [x, q.all(`SELECT * FROM ${x}`)])), before = dump();
  raw.exec(MIGRATIONS[1]);
  assert.deepEqual(dump(), before);
  const list = P.cookings(q); assert.equal(list.length, 2);
  for (const c of list) assert.match(c.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(list[0].id, list[1].id);
  assert.deepEqual(list.map((c) => [c.recipe, c.date, c.servings, c.note]), [['hlyab', dayOf(t + 1), null, ''], ['supa', dayOf(t), null, '']]);
  assert.equal(St.account(q), null); assert.equal(P.showsNotes(q), false); assert.deepEqual(St.pendingOf(q), { waiting: 0, held: 0, copies: 0 });
  assert.equal(q.all<{ n: number }>("SELECT COUNT(*) AS n FROM meta WHERE k LIKE 'profile%'")[0].n, 0, 'състоянието на каталога („sync“) е друго нещо');
});
test('първата стъпка на базата е същата, с която приложението вече е пуснато', () => {
  assert.equal(MIGRATIONS.length, 2);
  for (const t of ['meta', 'recipe', 'detail', 'favorite', 'cooked', 'viewed', 'collection', 'collection_item', 'batch', 'manual', 'edit', 'checked', 'session', 'timer', 'offline']) assert.match(MIGRATIONS[0], new RegExp(`CREATE TABLE ${t} `));
  assert.ok(!/DROP|DELETE|ALTER|UPDATE/i.test(MIGRATIONS[1]), 'само добавяне');
});

test('без вход: броят на сготвеното, изчистването на историята и личните данни работят както досега', () => {
  const p = makePhone(['supa']);
  p.cook('supa'); const k = p.cook('supa'); assert.deepEqual(p.q.all('SELECT id, times FROM cooked'), [{ id: 'supa', times: 2 }]);
  p.uncook(k); assert.deepEqual(p.q.all('SELECT id, times FROM cooked'), [{ id: 'supa', times: 1 }]);
  p.tx(() => P.clearHistory(p.q)); assert.deepEqual([p.see().cooked, p.see().cookings], [[], []]);
  p.leave({ wipe: true, keepLeft: true }); p.fav('supa'); assert.deepEqual(p.see().favorites, ['supa']);
});

const list = (over: Partial<Shelf> = {}): Shelf => ({ batches: [], manual: [], edits: {}, checked: new Set(), ...over });
const flat = (id: string, l: 'bg' | 'en') => detail(id, l).ingredients.flatMap((g) => g.items);
const batch = (id: string, over = {}) => ({ id: `b-${id}`, recipeId: id, servings: 4, base: 4, portions: 1, titles: { bg: id }, lines: { bg: flat(id, 'bg'), en: flat(id, 'en') }, ...over });
test('списък: три партиди са три записа; махнат ред не става неотметнат; без промяна нищо не се сменя', () => {
  const s = list({ batches: [batch('supa', { portions: 3 })], checked: new Set(['yog|g']) }), a = collectList(emptyList(), s, 100);
  assert.deepEqual(a.entries.map((e) => [e.id, e.checked, e.at]), [[undefined, [0], 100], ['supa~2', [0], 100], ['supa~3', [0], 100]]);
  assert.deepEqual(a.entries[0].itemsByLang, { bg: ['500 г кисело мляко', 'сол за supa'], en: ['500 g yoghurt', 'salt for supa'] });
  assert.equal(collectList(a, s, 200), a);
  assert.equal(collectList(a, list({ ...s, edits: { 'yog|g': { hidden: true } }, checked: new Set() }), 200), a, 'махнатото от списъка тук си остава купено в профила');
  const two = collectList(a, list({ ...s, batches: [batch('supa', { portions: 2 })] }), 300); assert.equal(two.entries.length, 2); assert.equal(two.entries[0], a.entries[0]);
  const back = shelfFrom(a, list(), () => ({ titles: {}, sha: {} }), () => 'n'); assert.equal(back.batches.length, 1); assert.equal(back.batches[0].portions, 3);
  assert.deepEqual(collectList(a, back, 400), a, 'полученото и върнатото са едно и също, и без рецептата в каталога');
});
test('списък: ред, купен наполовина, не е отметнат и не губи отметката си', () => {
  const e = (slug: string, checked?: number[]): Entry => ({ slug, servings: 4, titles: { bg: slug }, items: ['500 г кисело мляко', `сол за ${slug}`], at: 5, ...(checked ? { checked } : {}) });
  const l = mergeInto(emptyList(), { ver: 3, entries: [e('supa', [0]), e('hlyab')], extra: { v: 1, m: {}, e: {} } });
  const s = shelfFrom(l, list(), (id) => ({ titles: { bg: id }, bg: detail(id), sha: {} }), () => String(Math.random()));
  assert.deepEqual([...s.checked], []); assert.equal(collectList(l, s, 9), l);
  const all = collectList(l, { ...s, checked: new Set(['yog|g']) }, 9); assert.deepEqual(all.entries.map((x) => [x.checked, x.at]), [[[0], 5], [[0], 9]]);
});

test('последна стъпка: само с българския текст; повторена или липсваща стъпка не се отваря; таймер не идва', () => {
  const bg = detail('supa'), en = detail('supa', 'en'), book = { titles: { bg: 'С', en: 'S' }, bg, en, sha: { bg: 'a', en: 'b' } };
  const s: Cook = { recipeId: 'supa', locale: 'en', sha: 'b', servings: 4, step: 1, ticked: [1], done: [0], detail: en, startedAt: 5 };
  const d = lastOf(s, book)!; assert.deepEqual(d.keys, keysFor(bg, bg)); assert.equal(d.lang, 'en'); assert.equal(d.rev, '');
  assert.equal(lastOf(s, { titles: {}, sha: {} }), null, 'без българския текст не се праща нищо'); assert.equal(lastOf({ ...s, servings: 60 }, book), null);
  assert.deepEqual(Object.keys(cookFrom('supa', d, book, null)!).sort(), ['detail', 'done', 'keys', 'locale', 'recipeId', 'servings', 'sha', 'startedAt', 'step', 'ticked']);
  const twice = { ...bg, steps: [bg.steps[0], bg.steps[1], { ...bg.steps[1], n: 3 }, bg.steps[2]] }; assert.equal(cookFrom('supa', d, { titles: {}, bg: twice, sha: {} }, null), null);
  assert.equal(cookFrom('supa', d, { titles: {}, sha: {} }, null), null);
});

test('грешките не носят текст от сървъра, адрес или код', () => {
  const e = failOf({ status: 401, body: { error: 'mkd_secret chovek@example.invalid', code: 'auth' } });
  assert.deepEqual([e.code, e.message], ['auth', 'sync:auth']); assert.ok(!JSON.stringify(e).includes('secret'));
  assert.deepEqual([failOf({ status: 429, body: null, after: 30 }).after, failOf({ status: 503, body: null }).code, failOf({ status: 404, body: null }).code, failOf({ status: 400, body: null }).code], [30, 'server', 'missing', 'refused']);
});
test('кодът за вход се пази само в защитеното хранилище', () => {
  const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  for (const f of ['src/core/schema.ts', 'src/core/sync-store.ts', 'src/core/sync-map.ts', 'src/core/sync-engine.ts', 'src/core/personal.ts', 'src/data/db.ts', 'src/data/library.ts']) assert.ok(!/\btoken\b|mkd_|Bearer/i.test(read(f)), f);
  const p = read('src/data/profile.ts'); assert.ok(!/console\.|setMeta|\brun\(/.test(p), 'нито журнал, нито запис в базата с кода');
  assert.match(read('app.config.ts'), /allowBackup: false/); assert.match(read('app.config.ts'), /'expo-secure-store'/);
});
