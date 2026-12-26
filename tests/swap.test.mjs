// F08 „Заместители“: справочникът, изборът по техника, личният избор и списъкът за пазаруване. Измислените записи са само тук.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { choose, forShopping, readSaved, refuse, stillValid, undo, withSwaps } from '../src/lib/swap/index.ts';
import { badGeneralSwap, badRecipeSwap, mentionOf, optionsFor, stemOf, stepsWith, usesOf } from '../src/lib/swap/rules.ts';
import { carryOver, itemsOf, makeEntry, withServings } from '../src/lib/shopping/entry.ts';
import { rowsOf } from '../src/lib/shopping/combine.ts';
import { tSwap } from '../src/i18n/features/swap.ts';
import { ids, input, swaps } from '../tools/c20/swap-lib.mjs';

const data = swaps(), of = (id) => optionsFor(data, input(id));
const row = (list, re) => list.find((r) => re.test(r.from.bg)), to = (r) => r.opts.map((o) => o.to.bg);
const fmt = { line: (l, i, k) => [i.a === undefined ? '' : i.s ? i.a * k : i.a, i.u, i.n].filter((x) => x !== '' && x !== undefined).join(' '), nice: (v) => v };

test('справочникът: всеки запис е пълен; без измислени проверки и без число без източник', () => {
  for (const x of data.recipes) assert.deepEqual(badRecipeSwap(x), [], x.recipe);
  for (const x of data.suggestions) assert.deepEqual(badGeneralSwap(x, data.words), [], x.from);
  assert.ok(data.recipes.length > 150 && data.suggestions.length > 40);
  const known = new Set(ids());
  for (const x of data.suggestions) { assert.ok(x.state !== 'checked' || (x.checked && x.source)); assert.ok(!x.source || known.has(x.source), x.source); assert.equal(x.ratio, null); }
  const keys = data.suggestions.map((x) => `${x.from}>${x.to.bg}`); assert.equal(new Set(keys).size, keys.length, 'повторен запис');
});
test('проверката на записите лови липсите', () => {
  const ok = { from: 'butter', to: { bg: 'ТЕСТ мазнина', en: 'TEST fat' }, fits: ['saute'], ratio: null, state: 'suggestion', source: null, checked: null }, bad = (p) => badGeneralSwap({ ...ok, ...p }, data.words, '2026-12-26');
  assert.deepEqual(bad({}), []);
  for (const p of [{ from: '' }, { from: 'няма-такъв' }, { to: { bg: 'а', en: 'кирилица' } }, { fits: [] }, { fits: ['летене'] }, { not: [{ use: 'saute', bg: 'а', en: 'a' }] }, { not: [{ use: 'dough', bg: 'а' }] }, { ratio: { a: 0, u: 'г', eu: 'g' } },
    { ratio: { a: 5, u: 'г', eu: 'g' } }, { state: 'checked' }, { state: 'checked', checked: '2027-01-01', source: 'mekitsi' }, { state: 'checked', checked: '2026-02-31', source: 'mekitsi' }, { checked: '2026-01-01' }, { taste: { bg: 'само БГ' } }, { to: { bg: 'краве масло', en: 'butter' } }]) assert.ok(bad(p).length, JSON.stringify(p));
  assert.deepEqual(bad({ state: 'checked', checked: '2026-12-01', source: 'mekitsi', ratio: { a: 5, u: 'г', eu: 'g' } }), []);
  for (const x of [{}, { recipe: 'a', text: 'б', from: [], to: [{ bg: 'в', en: 'c' }] }, { recipe: 'a', text: 'б', from: ['г'], to: [{ bg: 'в', en: 'c', share: 1 }] }, { recipe: 'a', text: 'б', from: ['г'], to: [] }]) assert.ok(badRecipeSwap(x).length);
});
test('записите от рецептите сочат истински ред и истински продукт', () => {
  let stale = 0;
  for (const x of data.recipes) { const r = input(x.recipe); if (!r.substitutions.bg.includes(x.text) || !x.from.every((f) => r.rows.some((q) => q.bg === f))) stale++; }
  assert.ok(stale <= data.recipes.length * 0.05, `${stale} остарели записа – обновете src/lib/swap/swaps.json`);
});
test('една и съща мазнина: олио вместо масло става за запържване в супа, но не и за тесто и крем', () => {
  assert.ok(to(row(of('supa-topcheta'), /^масло/)).includes('олио'));
  const k = row(of('kozunak'), /^масло/); assert.deepEqual(k.opts, []); assert.ok(k.not.some((n) => n.to.bg === 'олио' && /тест/i.test(n.why.bg) && /dough/i.test(n.why.en)));
  const cake = row(of('orehova-torta-s-karamel'), /^масло/); assert.ok(!to(cake).includes('олио'));
  assert.ok(to(row(of('tikvenik'), /^масло/)).includes('олио'), 'когато самата рецепта го казва, важи нейният текст');
});
test('техниката идва от групата, иначе от изреченията с продукта; неясното не се предлага', () => {
  const rows = [{ i: 0, bg: 'масло', en: 'butter', group: 'За тестото' }, { i: 1, bg: 'масло', en: 'butter' }], m = mentionOf('butter', rows[1], data.words, 'bg');
  assert.deepEqual([...usesOf(rows[0], rows, [], m)], ['dough']);
  assert.deepEqual([...usesOf(rows[1], rows, [{ text: 'Запържете лука в маслото. Изпечете месото.' }], m)], ['saute']);
  const r = optionsFor(data, { id: 'няма', rows: [rows[1]], steps: { bg: [{ text: 'Извадете маслото.' }], en: [] }, substitutions: { bg: [], en: [] } })[0]; assert.deepEqual([r.opts, r.not], [[], []]);
});
test('без надежден заместител: ясно празно, а не догадка; вода и заглавия не са продукти', () => {
  const r = of('mekitsi'); assert.deepEqual(row(r, /^сол$/).opts, []); assert.ok(!r.some((x) => /^вода/.test(x.from.bg)));
});
test('променен текст или ред в рецептата: старата замяна отпада сама', () => {
  const r = input('mekitsi'); assert.ok(row(optionsFor(data, r), /мая/).opts.some((o) => o.state === 'recipe'));
  r.substitutions.bg = ['друг текст']; assert.ok(!row(optionsFor(data, r), /мая/).opts.length);
});
test('алергени: новият продукт ги носи; растителното мляко не се брои за млечно', () => {
  assert.deepEqual(row(of('kartofeno-pyure-po-frenski'), /картофи/).opts[0].al, ['Целина']);
  const milk = row(of('palachinki-s-orehi-i-med'), /прясно мляко/).opts[0]; assert.deepEqual([milk.to.bg, milk.al], ['растително мляко', []]);
  for (const id of ids()) for (const p of of(id)) for (const o of p.opts) if (/бадем|лешни|кашу|орех/.test(o.to.bg)) assert.ok(o.al.includes('Ядки'), `${id}: ${o.to.bg}`);
});
test('стъпките, които още споменават стария продукт – на двата езика и в членувана форма', () => {
  const r = row(of('mekitsi'), /мая/); assert.deepEqual(r.steps.bg, [1, 2]); assert.deepEqual(r.steps.en, [1, 2]);
  const has = (key, n, l, t) => stepsWith(mentionOf(key, n, data.words, l), [{ text: t }]).length === 1;
  for (const t of ['лука', 'Лукът', 'лук,']) assert.ok(has('onion', { bg: 'лук', en: 'onion' }, 'bg', `Добавете ${t} сега`), t);
  assert.ok(!has('onion', { bg: 'лук', en: 'onion' }, 'bg', 'Нарежете луканката')); assert.ok(!has('honey', { bg: 'мед', en: 'honey' }, 'bg', 'междувременно'));
  assert.equal(stemOf('филета от сьомга по около 170 г, с кожа', 'bg'), 'сьомг'); assert.equal(stemOf('salmon fillets with skin', 'en'), 'salmon'); assert.equal(stemOf('пуешки гърди без кожа', 'bg'), 'гърд');
});

const soup = of('supa-topcheta'), butter = row(soup, /^масло/), oil = butter.opts.find((o) => o.to.key === 'oil'), lemon = row(soup, /^лимон/), vinegar = lemon.opts.find((o) => o.state === 'recipe');
test('избор, смяна, връщане; кръгови замени се отказват', () => {
  let l = choose([], butter, oil, 4); assert.equal(l.length, 1); assert.equal(refuse(l, butter, oil), 'same');
  const olive = butter.opts.find((o) => o.to.key === 'olive-oil'); l = choose(l, butter, olive, 4); assert.deepEqual(l.map((x) => x.to.key), ['olive-oil'], 'смяната е спрямо оригинала, не спрямо предишната замяна');
  const A = { i: 7, from: { key: 'oil', bg: 'олио', en: 'oil' }, opts: [], not: [], al: [], steps: {} }, back = { id: 'oil>butter', to: { key: 'butter', bg: 'масло', en: 'butter' }, al: [], maybe: [], notes: {}, state: 'suggestion' };
  l = choose([], butter, oil, 4); assert.equal(refuse(l, A, back), 'cycle'); assert.deepEqual(choose(l, A, back, 4), l); assert.equal(refuse(undo(l, butter.i), A, back), null);
  assert.deepEqual(undo(choose(l, lemon, vinegar, 4), lemon.i), l); assert.deepEqual(undo(l), []);
});
test('запис: повредени и чужди стойности се пропускат, останалото се чете; отпаднала възможност не се прилага', () => {
  const l = choose(choose([], butter, oil, 4), lemon, vinegar, 4), good = JSON.parse(JSON.stringify({ v: 1, at: 1, items: l })); assert.deepEqual(readSaved(good), l);
  for (const v of [undefined, null, 5, 'x', [], { v: 2, items: l }, { v: 1, items: 'x' }]) assert.deepEqual(readSaved(v), []);
  for (const p of [{ i: -1 }, { i: 1.5 }, { id: '' }, { to: null }, { to: { key: 'a', bg: 'а', en: 'б' } }, { base: 0 }, { a: -1 }, { rest: 2 }]) assert.deepEqual(readSaved({ v: 1, items: [{ ...l[0], ...p }, l[1]] }).map((x) => x.i), [l[1].i], JSON.stringify(p));
  assert.equal(readSaved({ v: 1, items: [l[0], l[0]] }).length, 1);
  assert.deepEqual(stillValid(l, soup), { ok: l, gone: [] }); assert.deepEqual(stillValid([{ ...l[0], from: { ...l[0].from, bg: 'друго масло' } }], soup).gone.length, 1);
});

const recipe = (id) => { const r = input(id), items = r.data.ingredients.flatMap((g) => g.items), ing = (l) => r.rows.map((q, i) => ({ n: q[l], ...(typeof items[i] === 'object' && items[i].amount ? { a: items[i].amount, u: items[i].unit } : {}), s: typeof items[i] === 'object' && !!items[i].amount && items[i].scale !== false })); return { id, servings: r.data.servings, titles: { bg: r.data.title }, lines: { bg: ing('bg'), en: ing('en') } }; };
const put = (rec, list, servings, old) => { const sw = new Map(forShopping(list, rec.servings).map((x) => [x.i, x])), e = makeEntry(rec, { servings, items: rec.lines.bg.map((_, i) => sw.get(i) ?? i) }, 1, fmt); return old ? carryOver(old, e, new Set()).entry : e; };
const extra = { v: 1, m: {}, e: {} }, total = (e, re) => rowsOf([e], new Set(), extra, 'bg').filter((r) => re.test(JSON.stringify(r)));
test('списък за пазаруване: новият продукт влиза, старият не; порциите и връщането са точни', () => {
  const rec = recipe('supa-topcheta'), plain = put(rec, [], rec.servings), l = choose([], lemon, vinegar, rec.servings), e = put(rec, l, rec.servings);
  const at = e.lines.findIndex((x) => x.i === lemon.i); assert.deepEqual([e.raw[at].n, e.raw[at].a, e.raw[at].u, e.lines[at].was.bg], ['оцет', 1, 'ч. л.', rec.lines.bg[lemon.i].n]); assert.ok(!e.raw.some((x) => /^лимон/.test(x.n)));
  const twice = withServings(e, rec.servings * 2, 1, fmt); assert.equal(twice.raw[at].a, 2); assert.deepEqual(withServings(twice, rec.servings, 1, fmt).raw, e.raw); assert.deepEqual(put(rec, l, rec.servings * 2).raw, twice.raw);
  const restored = put(rec, undo(l, lemon.i), rec.servings, e); assert.deepEqual([restored.raw, restored.items], [plain.raw, plain.items]);
  assert.deepEqual(itemsOf(e).map((x) => (typeof x === 'number' ? x : x.i)), rec.lines.bg.map((_, i) => i));
});
test('половината продукт: в „Общо“ остава половината от стария и новият до него', () => {
  const rec = recipe('kartofeno-pyure-po-frenski'), p = row(of(rec.id), /картофи/), whole = rec.lines.bg[p.i], e = put(rec, choose([], p, p.opts[0], rec.servings), rec.servings), mine = e.lines.map((x, k) => [x.i, e.raw[k].n, e.raw[k].a]).filter((x) => x[0] === p.i);
  assert.deepEqual(mine, [[p.i, whole.n, whole.a / 2], [p.i, 'корен от целина', undefined]]); assert.ok(total(e, /целина/).length);
  assert.deepEqual(put(rec, [], rec.servings, e).raw, put(rec, [], rec.servings).raw);
});
test('без количество от източника няма измислено число; в „Общо“ продуктът се събира със същия от другите редове', () => {
  const rec = recipe('supa-topcheta'), e = put(rec, choose([], butter, oil, rec.servings), rec.servings), k = e.lines.findIndex((x) => x.i === butter.i); assert.equal(e.raw[k].a, undefined); assert.equal(e.raw[k].n, 'олио');
  const two = { id: 'x', servings: 4, titles: { bg: 'x' }, lines: { bg: [{ n: 'масло', a: 50, u: 'г', s: true }, { n: 'олио', a: 100, u: 'мл', s: true }] } };
  const r = rowsOf([makeEntry(two, { servings: 4, items: [{ i: 0, bg: 'олио', a: 40, u: 'мл', s: true }, 1] }, 1, fmt)], new Set(), extra, 'bg'); assert.equal(r.length, 1); assert.match(JSON.stringify(r[0]), /140/);
});
test('„Какво имам“: липсва новият продукт, а старият вече не; при частична замяна трябват и двата; индексът не се променя', () => {
  const ix = { names: ['масло', 'олио', 'лук'], ids: [0, 1, 2], recipes: [{ i: 'a', k: [0, 2] }, { i: 'b', k: [0] }] }, copy = JSON.stringify(ix), s = (to, rest) => [{ i: 0, id: 'x', from: { key: 'butter', bg: 'масло', en: 'butter' }, to: { key: 'k', bg: to, en: to, al: [] }, base: 4, ...(rest ? { rest } : {}) }];
  assert.deepEqual(withSwaps(ix, 'bg', (id) => (id === 'a' ? s('олио') : [])).recipes.map((r) => r.k), [[1, 2], [0]]);
  const n = withSwaps(ix, 'bg', (id) => (id === 'a' ? s('ТЕСТ') : [])); assert.deepEqual([n.names[3], n.ids[3], n.recipes[0].k], ['тест', 3, [3, 2]]);
  // рецептата е променена и на мястото вече е друг продукт: замяната не се прилага към чуждия ред
  assert.equal(withSwaps(ix, 'bg', (id) => (id === 'a' ? [{ ...s('олио')[0], i: 1 }] : [])), ix); assert.deepEqual(forShopping(s('олио'), 4, [{ n: 'лук' }]), []); assert.equal(forShopping(s('олио'), 4, [{ n: 'масло' }]).length, 1);
  assert.equal(withSwaps(ix, 'bg', (id) => (id === 'a' ? s('олио', 0.5) : [])), ix); assert.equal(JSON.stringify(ix), copy);
});
test('текстове: английските са без кирилица, без удебеляване и обещания; предложението е ясно отделено от проверената замяна', () => {
  assert.doesNotMatch(JSON.stringify(tSwap.dict.en), /[а-я]/i); assert.notEqual(tSwap('bg', 'state.suggestion'), tSwap('bg', 'state.checked')); assert.match(tSwap('bg', 'state.suggestion'), /чака редактор/);
  for (const l of ['bg', 'en']) assert.doesNotMatch(JSON.stringify(tSwap.dict[l]), /гарант|безопасн|guarante|allergen-free/i);
});
test('рецептата, мобилният експорт и CMS не знаят за личните замени', () => {
  for (const f of ['src/pages/mobile', 'cms/lib', 'cms/routes']) if (fs.existsSync(f)) for (const x of fs.readdirSync(f, { recursive: true })) { const p = `${f}/${x}`; if (fs.statSync(p).isFile()) assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /recipe-swaps|swap-store|swaps\.json/, p); }
});
