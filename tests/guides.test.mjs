// Страници за продукти и техники (F18): постоянни адреси, праг, смятане само от рецептите, дословни редове.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { factsFor, middle, MIN, usesOf } from '../src/lib/guides/facts.ts';
import { PRODUCTS, TECHNIQUES } from '../src/lib/guides/registry.ts';
import { productOf } from '../src/lib/shopping/needs.ts';

const base = (o) => ({ title: 'Проба', category: 'Супи', method: ['Варене'], servings: 4, prepTime: 10, cookTime: 20, restTime: 0, ingredients: [], steps: [], tips: [], mistakes: [], substitutions: [], ...o });
const garlic = PRODUCTS.find((p) => p.key === 'garlic');
const row = (i, o = {}, en = {}) => { const bg = base({ ingredients: [{ items: [{ name: 'чесън', amount: 4, unit: 'скилидки' }, { name: 'морков', amount: 200, unit: 'г' }, { name: 'лук', amount: 1, unit: 'бр.' }, { name: 'праз', amount: 1, unit: 'стрък' }, { name: 'сол' }] }], tips: [`Измислен съвет ${i}: счукайте чесъна със сол преди готвене.`], steps: [{ text: `Измислена стъпка ${i}: задушете чесъна на тих огън за минута.` }], ...o }); return { id: `r${i}`, bg, data: { ...bg, ...en } }; };
const run = (rows, s = garlic, kind = 'product') => factsFor(s, kind, rows, new Map(rows.map((r) => [r.id, usesOf(r.bg)])), new Set(['salt']));

test('адресите са постоянни, уникални и на двата езика', () => {
  // Публикуван адрес не се сменя. Нов продукт се добавя с нов ред и тук; промяна на стар ред иска пренасочване.
  const line = (l) => l.map((x) => `${x.bg}=${x.en}`).join(' ');
  assert.equal(line(PRODUCTS), 'chesan=garlic luk=onions shalot=shallots zelen-luk=spring-onions praz=leeks krave-maslo=butter zehtin=olive-oil yaytsa=eggs pryasno-mlyako=milk kiselo-mlyako=yogurt smetana=cream byalo-sirene=white-brined-cheese parmezan=parmesan brashno=flour maya=yeast oriz=rice kartofi=potatoes morkovi=carrots tselina=celeriac tsveklo=beetroot domati=tomatoes cherveni-chushki=red-peppers patladzhan=aubergines krastavitsi=cucumbers zele=cabbage kiselo-zele=sauerkraut spanak=spinach pechurki=mushrooms svinska-pleshka=pork-shoulder svinski-gardi=pork-belly kayma=minced-meat limoni=lemons laym=limes portokali=oranges yabalki=apples krushi=pears bademi=almonds orehi=walnuts leshnitsi=hazelnuts med=honey dzhindzhifil=ginger magdanoz=parsley kopar=dill menta=mint mashterka=thyme bosilek=basil rozmarin=rosemary kokosovo-mlyako=coconut-milk');
  assert.equal(line(TECHNIQUES), 'pechene=baking-and-roasting zapichane=oven-finishing varene=boiling kakrene=simmering zadushavane=braising bavno-gotvene=slow-cooking parzhene=frying grilovane=grilling marinovane=marinating osolyavane=salt-curing suvid=sous-vide');
  for (const l of [PRODUCTS, TECHNIQUES]) for (const k of ['key', 'bg', 'en']) assert.equal(new Set(l.map((x) => x[k])).size, l.length, k);
});

test('под прага няма страница: малко рецепти или нищо за казване', () => {
  assert.equal(run([1, 2, 3, 4].map((i) => row(i))), null); assert.ok(run([1, 2, 3, 4, 5].map((i) => row(i))));
  assert.equal(run([1, 2, 3, 4, 5, 6].map((i) => row(i, { ingredients: [{ items: ['чесън'] }], tips: [], steps: [] }))), null);
  assert.equal(MIN.recipes, 5);
});

test('количество на порция: средната половина, само в една и съща единица; „на вкус“ не се брои', () => {
  const amounts = [4, 4, 8, 8, 400], rows = amounts.map((n, i) => row(i, { ingredients: [{ items: [{ name: 'чесън', amount: n, unit: 'скилидки' }, { name: 'морков', amount: 1, unit: 'кг' }] }] }));
  assert.deepEqual(run(rows).perServing, { unit: 'clove', from: 1, to: 2 }); assert.deepEqual(middle([1, 2, 3, 4, 100]), { from: 2, to: 4 });
  const u = usesOf(base({ ingredients: [{ items: [{ name: 'чесън', amount: 2, unit: 'скилидки' }, { name: 'морков', amount: 1, unit: 'кг' }, { name: 'моркови', amount: 200, unit: 'г' }, { name: 'лук', amount: 1, unit: 'бр.', scale: false }, 'вода'] }, { items: [{ name: 'чесън' }] }] }));
  assert.deepEqual(u, [{ key: 'garlic' }, { key: 'carrot', qty: { unit: 'g', n: 1200 } }, { key: 'onion' }]);
});

test('съчетания, техники и време са от рецептите; основните подправки не влизат', () => {
  const f = run([0, 1, 2, 3, 4, 5].map((i) => row(i, i > 1 ? { method: ['Варене', 'Печене'], cookTime: 80 } : {}))); assert.deepEqual(f.products, ['carrot', 'leek', 'onion']); assert.deepEqual(f.methods, ['Варене', 'Печене']); assert.deepEqual(f.minutes, { from: 45, to: 90 });
});

test('редовете са дословни, на езика на страницата, по един от рецепта, без повторения', () => {
  const same = { tips: ['Счукайте чесъна със сол преди готвене – така.'] }, en = { tips: ['Crush the garlic with salt before cooking, please.'], steps: [{ text: 'A made-up English step about gently sweating garlic.' }] };
  const f = run([0, 1, 2, 3, 4, 5].map((i) => row(i, i < 3 ? same : {}, i < 3 ? en : {}))); const all = Object.values(f.quotes).flat();
  for (const l of Object.values(f.quotes)) assert.equal(new Set(l.map((q) => q.id)).size, l.length); for (const r of f.rows) assert.ok(all.filter((q) => q.id === r.id).length <= 2); assert.equal(new Set(all.map((q) => q.text)).size, all.length); assert.ok(f.quotes.tips.some((q) => q.text === en.tips[0]));
  const t = run([1, 2, 3, 4, 5].map((i) => row(i, { method: ['Задушаване'], mistakes: [`Измислена грешка ${i}: не задушавайте на силен огън.`] })), TECHNIQUES.find((x) => x.key === 'Задушаване'), 'technique'); assert.equal(t.quotes.steps.length, 5); assert.equal(t.perServing, undefined); assert.deepEqual(t.quotes.swaps, []);
});

test('върху истинския каталог: ключовете съществуват, прагът минава и числата са смислени', { skip: !fs.existsSync(process.env.CONTENT_DIR ?? 'src/content/recipes') && 'няма съдържание' }, () => {
  const C = process.env.CONTENT_DIR ?? 'src/content/recipes', read = (f) => (fs.existsSync(f) ? YAML.parse(/^---\n([\s\S]*?)\n---/.exec(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'))[1]) : null), full = (d) => base({ cookTime: 0, prepTime: 0, ...d });
  const rows = fs.readdirSync(C).filter((s) => fs.existsSync(path.join(C, s, 'index.md'))).map((id) => { const bg = full(read(path.join(C, id, 'index.md'))), en = read(path.join(C, id, 'index.en.md')); return { id, bg, data: en ? full(en) : bg }; });
  const uses = new Map(rows.map((r) => [r.id, usesOf(r.bg)])), known = new Set([...uses.values()].flat().map((u) => u.key)), pantry = new Set(rows.flatMap((r) => r.bg.ingredients.flatMap((g) => g.items.map((i) => productOf(typeof i === 'string' ? i : i.name)))).filter((p) => p?.pantry).map((p) => p.key));
  const out = [...PRODUCTS.map((s) => [s, 'product']), ...TECHNIQUES.map((s) => [s, 'technique'])].map(([s, k]) => [s, factsFor(s, k, rows, uses, pantry)]);
  if (process.env.GUIDES_DUMP) fs.writeFileSync(process.env.GUIDES_DUMP, out.map(([s, f]) => `## ${s.key} ${f ? `${f.rows.length} р. ${JSON.stringify(f.perServing)} ${JSON.stringify(f.minutes)} | ${f.products} | ${f.methods}\n${Object.entries(f.quotes).map(([k, l]) => l.map((q) => `  ${k}: ${q.text}`).join('\n')).filter(Boolean).join('\n')}` : 'НЯМА'}`).join('\n'));
  if (rows.length < 300) return; // малкият набор за проби
  for (const s of PRODUCTS) assert.ok(known.has(s.key), `няма такъв продукт: ${s.key}`);
  assert.deepEqual(out.filter(([, f]) => !f).map(([s]) => s.key), ['Сувид']);
  for (const [s, f] of out) if (f?.perServing) { assert.ok(f.perServing.from > 0 && f.perServing.to >= f.perServing.from, s.key); if (['g', 'ml'].includes(f.perServing.unit)) assert.ok(f.perServing.to <= 500, `${s.key}: ${f.perServing.to}`); }
});
