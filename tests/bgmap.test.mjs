// „Кулинарна карта на България“ (F12): данните за областите, предложенията от текста, решенията на редактора.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BASIS_FIELDS, confirmed, detect, hasRegion, parseDecisions, pathOf, project } from '../src/lib/bulgaria/core.ts';

const read = (p) => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const { regions, sources } = read('src/lib/bulgaria/regions.json'), outline = read('src/lib/worldmap/bulgaria-outline.json');
const ids = regions.map((r) => r.id);
const found = (data) => detect(regions, data).map((p) => p.region);

test('осемте области от заданието, без повторени идентификатори, на двата езика и с източници', () => {
  assert.deepEqual(ids, ['rhodopes', 'thrace', 'shopluk', 'dobrudzha', 'pirin', 'strandzha', 'northwest', 'black-sea']);
  for (const r of regions) {
    for (const x of [r, r.summary, r.products, r.techniques]) assert.ok(x.bg?.length && x.en?.length, r.id);
    assert.equal(r.products.bg.length, r.products.en.length, r.id); assert.equal(r.techniques.bg.length, r.techniques.en.length, r.id);
    assert.ok(!/[а-я]/i.test(JSON.stringify([r.en, r.summary.en, r.products.en, r.techniques.en, r.dishes.map((d) => d.en), r.note?.en ?? ''])), `${r.id}: кирилица в английския текст`);
    assert.ok(r.dishes.length && r.dishes.every((d) => d.sources.length && d.sources.every((s) => r.sources.includes(s))), `${r.id}: всяко ястие има източник`);
    for (const s of r.sources) assert.ok(sources[s], `${r.id}: ${s}`);
  }
  for (const [id, s] of Object.entries(sources)) assert.ok(/^https:\/\//.test(s.url) && /^\d{4}-\d\d-\d\d$/.test(s.checked) && s.bg && s.en, id);
});

test('формите и надписите са върху картата на страната', () => {
  for (const r of regions) {
    const [x, y] = project(outline, r.label);
    assert.ok(x > 0 && x < outline.width && y > 0 && y < outline.height, r.id);
    assert.match(pathOf(outline, r.shape), /^M[-\d. L]+Z$/);
  }
});

test('предложение само при изрично назоваване; сервиране и продукти не са основание', () => {
  assert.deepEqual(found({ title: 'Родопски пататник' }), ['rhodopes']);
  assert.deepEqual(found({ description: 'Банската капама от Банско и Пиринския регион' }), ['pirin']);
  assert.deepEqual(found({ tags: ['черноморска кухня', 'родопска кухня'] }), ['rhodopes', 'black-sea'], 'повече от една област');
  assert.deepEqual(found({ title: 'Албанска питка', description: 'Шопите' }), [], '„албанска“ не е „банска“');
  assert.deepEqual(found({ title: 'Мусака', serving: 'с шопска салата', substitutions: ['родопско сирене'] }), []);
  assert.deepEqual(BASIS_FIELDS, ['title', 'tags', 'description', 'intro', 'context']);
  const [p] = detect(regions, { intro: `${'а '.repeat(100)}родопска кухня ${'б '.repeat(100)}` });
  assert.ok(p.basis[0].field === 'intro' && p.basis[0].quote.includes('родопска') && p.basis[0].quote.length < 130);
});

test('публично се брои само потвърденото, от вида, който редакторът е избрал; непубликуваните отпадат', () => {
  const file = { version: 1, recipes: {
    a: { rhodopes: { state: 'confirmed', kind: 'traditional', on: '2026-12-26', basis: 'x' }, thrace: { state: 'rejected', on: '2026-12-26' } },
    b: { rhodopes: { state: 'confirmed', kind: 'variant' } }, draft: { rhodopes: { state: 'confirmed', kind: 'interpretation' } },
    c: { rhodopes: { state: 'confirmed' }, mars: { state: 'confirmed', kind: 'variant' } }, d: { rhodopes: { state: 'suggested', kind: 'variant' } },
  } };
  const d = parseDecisions(file, ids);
  assert.deepEqual(confirmed(d, 'rhodopes', ['a', 'b', 'c', 'd', 'a']), { traditional: ['a'], variant: ['b'], interpretation: [] });
  assert.deepEqual(confirmed(d, 'thrace', ['a']), { traditional: [], variant: [], interpretation: [] });
  assert.equal(hasRegion(d, 'a'), true); assert.equal(hasRegion(d, 'c'), false); assert.equal(hasRegion(d, 'zzz'), false);
  for (const bad of [null, [], { version: 2 }, { version: 1, recipes: [] }, 'x']) assert.deepEqual(parseDecisions(bad, ids), {});
});
