// Съставки → нужди за пазаруване: node --test tests/shopping-needs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNeeds, cleanName, needIn, parseLine, productOf } from '../src/lib/shopping/needs.ts';

const one = (n, a, u) => buildNeeds([{ n, a, u }])[0];
test('разпознаване: еднакъв продукт под различни имена', () => {
  const cases = { butter: ['масло', 'студено масло, на кубчета', 'несолено масло'], garlic: ['скилидки чесън', 'чесън, на паста'], onion: ['лук', '½ глава лук', 'бял лук'], lemon: ['лимон', 'лимонов сок', 'кората на 2 ароматни лимона'],
    'olive-oil': ['зехтин', 'extra-virgin olive oil'], oil: ['неутрално олио за пържене', 'растително масло'], salt: ['едра морска сол'], 'black-pepper': ['прясно смлян черен пипер', 'black pepper'], celeriac: ['корен целина', 'целина, корен', 'целина (корен), обелена'], celery: ['стъбла целина'],
    eggs: ['яйца', 'жълтъка', 'яйчни жълтъка, около 55 g'], potato: ['картофи за пюре', 'картофи с високо съдържание на нишесте'], 'red-wine': ['сухо червено бургундско вино'], 'cilantro-fresh': ['свеж кориандър'], coriander: ['смлян кориандър'] };
  for (const [k, names] of Object.entries(cases)) for (const n of names) assert.equal(one(n, 1).key, k, n);
});
test('имена, в които познатата дума значи друго', () => {
  const cases = { 'puff-pastry': 'маслено бутер тесто с минимум 25% масло', anchovy: 'филе аншоа в зехтин', tuna: 'качествена риба тон в зехтин, добре отцедена', sunchoke: 'йерусалимски артишок / земна ябълка', sauerkraut: 'кисело зеле', chives: 'ситно нарязан див лук', 'coconut-cream': 'кокосова сметана', 'rice-vinegar': 'ориз оцет', 'rice-wine': 'оризово вино', 'potato-starch': 'картофено нишесте' };
  for (const [k, n] of Object.entries(cases)) assert.equal(one(n, 1).key, k, n);
});
test('непознат продукт: търси се изчистеното име', () => {
  const x = one('прясно нарязани патешки гърди, около 800 г', 2, 'бр.');
  assert.match(x.key, /^x:/); assert.equal(x.q, 'патешки гърди');
  assert.equal(cleanName('едро смлян сусам (препечен), по желание'), 'сусам');
});
test('един продукт от няколко рецепти се събира', () => {
  const n = buildNeeds([{ n: 'масло', a: 200, u: 'г', slug: 'a' }, { n: 'несолено масло', a: 2, u: 'с. л.', slug: 'b' }, { n: 'масло', slug: 'b' }]);
  assert.equal(n.length, 1); assert.ok(Math.abs(n[0].g - 228.5) < 0.1); assert.equal(n[0].vague, true); assert.equal(n[0].approx, true); assert.deepEqual(n[0].from, ['a', 'b']);
  const m = buildNeeds([{ n: 'мляко', a: 1, u: 'л' }, { n: 'мляко', a: 103, u: 'г' }])[0]; assert.ok(Math.abs(m.g - 1133) < 0.1); assert.equal(m.ml, undefined);
});
test('мерки: лъжици, бройки, скилидки, връзки, сок, парчета с тегло', () => {
  assert.ok(Math.abs(one('брашно', 2, 'с. л.').g - 15.9) < 0.01);
  assert.equal(one('скилидки чесън', 4).g, 20); assert.equal(one('чесън', 4, 'скилидки').g, 20); assert.equal(one('чесън', 2, 'глави').g, 100);
  assert.equal(one('магданоз', 1, 'връзка').g, 50);
  assert.equal(one('сок от лимон', 80, 'мл').pcs, 2); assert.equal(one('лимони', 3).pcs, 3);
  assert.equal(one('агнешки рака по около 600 г', 2).g, 1200);
  assert.equal(one('сол на вкус').vague, true);
});
test('вода, лед и заглавия не се купуват; „сол и черен пипер“ са два продукта', () => {
  assert.deepEqual(buildNeeds([{ n: 'вода', a: 1, u: 'л' }, { n: 'ледена вода', a: 100, u: 'мл' }, { n: 'лед' }, { n: 'за канелената захар:' }, { n: '  ' }]), []);
  assert.deepEqual(buildNeeds([{ n: 'сол и черен пипер на вкус' }]).map((x) => x.key), ['salt', 'black-pepper']);
});
test('превръщане към мярката на опаковката', () => {
  assert.equal(needIn({ pcs: 2, perPc: 150 }, 'g'), 300); assert.equal(needIn({ g: 300, perPc: 150 }, 'pcs'), 2);
  assert.ok(Math.abs(needIn({ ml: 100, perMl: 0.91 }, 'g') - 91) < 1e-9); assert.equal(needIn({ ml: 100 }, 'ml'), 100);
  assert.equal(needIn({ ml: 100 }, 'g'), null); assert.equal(needIn({ pcs: 2 }, 'g'), null); assert.equal(needIn({}, 'g'), null);
});
test('стари записи като текст', () => {
  assert.deepEqual(parseLine('200 г масло (меко)'), { n: 'масло (меко)', a: 200, u: 'г' });
  assert.deepEqual(parseLine('1,5 с. л. захар'), { n: 'захар', a: 1.5, u: 'с. л.' });
  assert.deepEqual(parseLine('2 глави лук'), { n: 'лук', a: 2, u: 'глави' });
  assert.deepEqual(parseLine('3 яйца'), { n: 'яйца', a: 3 }); assert.deepEqual(parseLine('сол на вкус'), { n: 'сол на вкус' });
});
test('английски имена: за познатите продукти и от превода на рецептата', () => {
  const l = buildNeeds([{ n: 'дафинов лист', e: 'bay leaves', a: 2 }, { n: 'студено масло, на кубчета', e: 'cold butter, cubed', a: 100, u: 'г' }, { n: 'прясно филе от треска (без кожа)', e: 'fresh cod fillet (skinless), portioned', a: 400, u: 'г' }, { n: 'нещо непреведено' }]);
  assert.deepEqual(l.map((n) => n.labelEn).sort(), ['bay leaf', 'butter', 'fresh cod fillet', 'нещо непреведено'].sort());
  assert.ok(l.every((n) => !/[a-z]/i.test(n.q)), 'търси се на български');
});
test('десетична запетая и уточнение пред името не губят продукта', () => {
  assert.equal(productOf('1,2–1,5 кг лук')?.key, productOf('лук')?.key); assert.equal(buildNeeds([{ n: '1,2–1,5 кг лук' }])[0]?.key, 'onion');
  const f = productOf('Качествен, напълно сготвен foie gras de canard, подходящ за нарязване и студено сервиране'); assert.match(f?.key ?? '', /foie/); assert.equal(buildNeeds([{ n: 'Качествен, напълно сготвен foie gras de canard, подходящ за нарязване' }]).length, 1);
  assert.equal(productOf('около 2 кг кисело зеле')?.key, 'sauerkraut');
  assert.equal(productOf('кокосова вода')?.key, 'x:кокосова вода'); // продукт, а не вода от чешмата
  for (const n of ['вода', 'Топла вода, приблизително 60 °C', 'топла вода, от 70 до 90 ml', '1 мл вода', 'За плънката:', 'лед']) assert.equal(productOf(n), null, n);
});
