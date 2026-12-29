// F06: от свободен текст към условия. Очакванията са в tests/fixtures/search-queries.json. Пускане: bash tools/c20/unit.sh tests/search-parse.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { distance, MAX_QUERY, parse, without } from '../src/lib/search/parse.ts';
import { CONCEPTS, expand } from '../src/lib/search/concepts.ts';
import { makeVocab, stem } from '../src/lib/search/vocab.ts';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/search-queries.json', import.meta.url), 'utf8'));
const cuisines = [['bulgarian', 'Българска', 'Bulgarian'], ['italian', 'Италианска', 'Italian'], ['japanese', 'Японска', 'Japanese'], ['mexican', 'Мексиканска', 'Mexican'], ['asian', 'Азиатска (всички)', 'Asian (all)'], ['costa-rican', 'Костариканска', 'Costa Rican']].map(([id, bg, en]) => ({ id, bg, en }));
// Малък речник вместо истинските рецепти; с тях същите заявки минават в tests/search-real.test.mjs
const lines = { bg: ['ягоди', 'тиква на кубчета', 'рибен сос', 'зеленчуков бульон', 'каперси', 'червен лук', 'бяло вино'], en: ['strawberries', 'pumpkin, diced', 'fish sauce', 'vegetable stock', 'capers', 'red onion'] };
const vocab = { bg: makeVocab({ l: lines.bg.map((x) => [x, 0]), t: [['мусака']] }, ['ягоди', 'тиква', 'каперси'], ['Баница със сирене', 'Сос холандез']), en: makeVocab({ l: lines.en.map((x) => [x, 0]), t: [] }, ['strawberries', 'pumpkin', 'capers'], ['Beef Wellington', 'Chocolate cake', 'Banitsa']) };
const P = (locale, q, o = {}) => parse(q, { locale, cuisines, vocab: vocab[locale], ...o });
const name = (t) => (t.id.startsWith('w:') ? t.label : t.id);
const seen = (p) => {
  const o = { text: p.text, plain: p.plain, include: p.include.map((g) => (g.length > 1 ? g.map(name) : name(g[0]))), exclude: p.exclude.map(name), cuisine: p.cuisine, difficulty: p.difficulty, method: p.method, notMethod: p.notMethod, dish: p.dish };
  for (const k of ['maxMinutes', 'minMinutes', 'strict', 'servings', 'diet']) if (p[k] !== undefined) o[k] = p[k];
  return o;
};
const want = ({ q, uncertain, ...e }) => ({ text: '', plain: false, include: [], exclude: [], cuisine: [], difficulty: [], method: [], notMethod: [], dish: [], ...e });

test('наборът: поне 30 български и 30 английски заявки, без повторения', () => {
  for (const l of ['bg', 'en']) { const q = fixture[l].map((x) => x.q); assert.ok(q.length >= 30, l); assert.equal(new Set(q).size, q.length); }
  for (const q of ['пиле до 30 минути без гъби', 'вечеря за 6 души', 'постно без орехи']) assert.ok(fixture.bg.some((x) => x.q === q), q);
  assert.ok(fixture.en.some((x) => x.q === 'chicken under 30 minutes without mushrooms'));
});
for (const l of ['bg', 'en']) for (const x of fixture[l]) test(`${l}: ${x.q}`, () => {
  const p = P(l, x.q);
  assert.deepEqual(seen(p), want(x));
  assert.deepEqual(p.uncertain.map((u) => u.kind).sort(), [...(x.uncertain ?? [])].sort());
});
test('махането на етикет маха само него', () => {
  for (const l of ['bg', 'en']) for (const x of fixture[l]) {
    const p = P(l, x.q);
    assert.equal(new Set(p.chips.map((c) => c.key)).size, p.chips.length, x.q);
    for (const c of p.chips) {
      const left = P(l, without(p, c.key), { mode: 'smart' }), rest = (y) => y.chips.map((k) => k.key).sort();
      // останалото може да е само име и тогава е обикновен текст – затова се чете с „smart“
      if (!left.q) { assert.equal(p.chips.length, 1, `${x.q} − ${c.key}`); continue; }
      const got = left.plain ? [`text:${left.text}`] : rest(left), exp = p.chips.filter((k) => k.key !== c.key).map((k) => k.key).sort();
      assert.deepEqual(got.map((k) => k.replace(/^text:.*/, 'text')), exp, `${x.q} − ${c.key} → „${left.q}“`);
    }
  }
});
test('„под“, „до“ и „над“ са различни', () => {
  const t = (q) => { const { maxMinutes: a, minMinutes: b, strict: c } = P('bg', q); return [a, b, c]; };
  assert.deepEqual(t('под 30 минути'), [30, undefined, true]); assert.deepEqual(t('до 30 минути'), [30, undefined, undefined]);
  assert.deepEqual(t('над 30 минути'), [undefined, 30, true]); assert.deepEqual(t('поне 30 минути'), [undefined, 30, undefined]);
  for (const [q, m] of [['за двадесет и пет минути', 25], ['до 1,5 часа', 90], ['до 1½ часа', 90], ['за 1 ч 20 мин', 80], ['за час', 60], ['до два часа и половина', 150], ['за 30мин', 30]]) assert.equal(P('bg', q).maxMinutes, m, q);
  for (const [q, m] of [['in forty-five minutes', 45], ['within 1.5 hours', 90], ['one and a half hours max', 90], ['under an hour', 60], ['up to 1 hour and 15 minutes', 75]]) assert.equal(P('en', q).maxMinutes, m, q);
  assert.deepEqual(P('en', 'chicken under 30 minutes').chips.map((c) => c.kind).sort(), ['include', 'max']);
});
test('отрицанията не се губят: непозната дума след „без“ остава изключена и това се казва', () => {
  const p = P('bg', 'супа без ксилитол'); assert.deepEqual(p.exclude, [{ id: 'w:ксилитол', label: 'ксилитол' }]); assert.deepEqual(p.uncertain, [{ kind: 'unknown', word: 'ксилитол' }]);
  assert.deepEqual(P('bg', 'супа без каперси').exclude, [{ id: 'w:каперси', label: 'каперси' }]); assert.deepEqual(P('bg', 'супа без каперси').uncertain, []);
  for (const q of ['без гъби', 'пиле, но без гъби', 'пиле без никакви гъби', 'пиле да няма гъби', 'пиле -гъби', 'не искам гъби, пиле', 'пиле освен с гъби', 'пиле без  ГЪБИ', 'гъбите ги махни; без гъби']) assert.ok(P('bg', q).exclude.some((t) => t.id === 'mushrooms'), q);
  for (const q of ['no mushrooms', 'mushroom-free', 'mushroom‑free chicken', 'chicken but no mushrooms', 'free of mushrooms', 'without any mushrooms', 'I don’t want mushrooms', 'chicken, hold the mushrooms']) assert.ok(P('en', q).exclude.some((t) => t.id === 'mushrooms'), q);
});
test('изключеното никога не става и включено', () => {
  for (const l of ['bg', 'en']) for (const x of fixture[l]) { const p = P(l, x.q), inc = p.include.flat().map((t) => t.id); for (const t of p.exclude) assert.ok(!inc.includes(t.id), x.q); }
});
test('уточненията предлагат готова заявка', () => {
  const alt = (l, q, k) => P(l, q).uncertain.find((u) => u.kind === k)?.alt;
  assert.equal(alt('bg', 'постно без орехи', 'walnuts'), 'постно без ядки'); assert.equal(alt('en', 'lenten without walnuts', 'walnuts'), 'lenten without nuts');
  assert.equal(alt('bg', 'телешко без лук и чесън', 'list'), 'телешко без лук с чесън'); assert.equal(alt('bg', 'супа без месо за трима', 'meat'), 'супа без месо и риба за трима');
  assert.deepEqual(P('bg', 'супа без месо и риба за трима').exclude.map((t) => t.id), ['meat', 'fish']);
  assert.equal(P('bg', 'пилле до 30 минути без гьби').fixed, 'пиле до 30 минути без гъби');
});
test('режими: точно думите и само условия', () => {
  const w = P('bg', 'пиле до 30 минути без гъби', { mode: 'words' }); assert.equal(w.plain, true); assert.equal(w.text, 'пиле до 30 минути без гъби'); assert.deepEqual(w.chips, []);
  const a = P('bg', 'супа с гъби'); assert.equal(a.plain, true); assert.equal(a.soft, true);
  const s = P('bg', 'супа с гъби', { mode: 'smart' }); assert.equal(s.plain, false); assert.deepEqual([s.dish, s.include.flat().map((t) => t.id)], [['soups'], ['mushrooms']]);
  assert.equal(P('bg', 'с пиле и ориз').plain, false); assert.equal(P('bg', 'италиански десерт').plain, false); assert.equal(P('bg', 'мусака', { mode: 'smart' }).plain, true);
});
test('„без“ + определение + продукт: продуктът никога не става „с“; изключва се целият и това се казва', () => {
  const ex = (l, q) => { const p = P(l, q); return [p.exclude.map((t) => t.id), p.include.flat().map((t) => t.id), p.uncertain.map((a) => a.kind)]; };
  for (const [l, q, id] of [['bg', 'без сурови яйца', 'eggs'], ['bg', 'десерт без варени яйца', 'eggs'], ['bg', 'без топено сирене', 'cheese'], ['bg', 'без топено краве сирене', 'cheese'], ['bg', 'супа без краве мляко', 'dairy'], ['en', "without cow's milk", 'dairy'], ['en', 'without raw eggs', 'eggs'], ['en', 'no hard cheese', 'cheese'], ['en', 'without boiled eggs', 'eggs'], ['en', 'without peanut butter', 'peanuts']])
    assert.deepEqual(ex(l, q), [[id], [], ['broader']], q);
  assert.deepEqual(ex('bg', 'без лук и сурови яйца').slice(0, 2), [['onion', 'eggs'], []]);
  for (const [q, id] of [['без бадемово мляко', 'almonds'], ['без фъстъчено масло', 'peanuts'], ['без варени картофи', 'potato'], ['без пържени картофи', 'potato']]) assert.deepEqual(ex('bg', q), [[id], [], ['broader']], q);
  assert.deepEqual(ex('bg', 'без слънчогледово масло'), [['w:слънчогледово масло'], [], ['nophrase']], 'растителното масло не е краве масло');
  assert.deepEqual(ex('bg', 'без телешки кокал и лук').slice(0, 2), [['beef', 'onion'], []]);
  // и обратното: съществителното след „без“ не поглъща следващия продукт
  assert.deepEqual(ex('bg', 'без каперси пиле'), [['w:каперси'], ['chicken'], []]); assert.deepEqual(ex('bg', 'без гъби пиле'), [['mushrooms'], ['chicken'], []]);
  assert.deepEqual(P('bg', 'пиле без пържене').notMethod, ['parzhene']); assert.deepEqual(P('en', 'no hard recipes').difficulty, ['easy', 'medium']);
});

test('гранични: празно, само знаци, много дълго, числа без смисъл, HTML', () => {
  for (const q of ['', '   ', '???', '- - -', '„“', 'без', 'за', 'до', '30', '0 минути', 'за 0 души']) { const p = P('bg', q); assert.deepEqual(p.exclude, [], q); assert.equal(p.servings, undefined, q); assert.equal(p.maxMinutes, undefined, q); }
  assert.ok(P('bg', 'гъби '.repeat(500)).q.length <= MAX_QUERY);
  assert.equal(P('bg', '<img src=x onerror=alert(1)>').plain, true);
  const t = Date.now(); P('bg', 'абракадабра шлюмпфове калибрация експеримент '.repeat(4)); assert.ok(Date.now() - t < 1500);
});
test('помощници: разстояние, основа, разгъване; няма две понятия с една и съща дума', () => {
  assert.equal(distance('гьби', 'гъби', 1), 1); assert.equal(distance('mushrom', 'mushroom', 1), 1); assert.equal(distance('ab', 'ba', 1), 1); assert.equal(distance('пиле', 'шоколад', 2), 3);
  for (const g of [['тиква', 'тикви', 'тиквата', 'тиквите'], ['домат', 'домати', 'доматите'], ['паста', 'пастата'], ['лешник', 'лешници'], ['berry', 'berries'], ['tomato', 'tomatoes'], ['leaf', 'leaves']]) assert.equal(new Set(g.map(stem)).size, 1, g.join());
  assert.deepEqual(expand('гъб(а|и)|a (b|)'), ['гъба', 'гъби', 'a b', 'a']);
  const all = CONCEPTS.flatMap((c) => expand(c.q)); assert.deepEqual(all.filter((w, i) => all.indexOf(w) !== i), []);
});
