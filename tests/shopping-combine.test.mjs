// F03 „Обединен списък за пазаруване“: node --test tests/shopping-combine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ingredientLine, nice } from '../apps/mobile/src/shared/quantities.ts';
import { rows as mobileRows } from '../apps/mobile/src/core/shopping.ts';
import { asText, linesOf, openItems, rowsOf, tick } from '../src/lib/shopping/combine.ts';
import { DEPARTMENTS, departmentOf } from '../src/lib/shopping/departments.ts';
import { canScale, carryOver, itemsByName, itemsOf, makeEntry, withServings } from '../src/lib/shopping/entry.ts';
import { identify, plainName } from '../src/lib/shopping/identity.ts';
import { emptyExtra, extraSince, idOf, mergeExtra, mergeLists, readExtra, sameExtra } from '../src/lib/shopping/merge.ts';
import { revert } from '../src/lib/shopping/undo.ts';
import { parseLine } from '../src/lib/shopping/needs.ts';
import { realRecipes } from './helpers/recipes.mjs';

const f = { line: ingredientLine, nice }, NOW = 1_800_000_000_000, none = new Set();
const UNITS = { 'г': 'g', 'кг': 'kg', 'мл': 'ml', 'л': 'L', 'скилидки': 'clove', 'с. л.': 'tbsp' };
/** Измислена рецепта за проба: [българско име, английско име, количество, мярка, уточнение] */
const recipe = (id, servings, ...ings) => ({ id, servings, titles: { bg: `Проба ${id}`, en: `Test ${id}` }, lines: {
  bg: ings.map(([n, , a, u, o]) => ({ n, a, u, o, s: a !== undefined })), en: ings.map(([, n, a, u, o]) => ({ n, a, u: UNITS[u] ?? u, o: o && `${o} (en)`, s: a !== undefined })) } });
const add = (r, servings = r.servings, more = {}) => makeEntry(r, { servings, ...more }, NOW, f);
const total = (entries, l = 'bg', checked = none, extra = emptyExtra()) => rowsOf(entries, checked, extra, l);
const find = (rows, name) => rows.find((r) => r.name.startsWith(name));
const shown = (rows) => rows.map((r) => [r.name, r.qty].filter(Boolean).join(' '));

test('приемане: 200 г + 0,3 кг = 500 г; 750 мл + 0,5 л = 1,25 л; 3 + 4 яйца = 7', () => {
  const a = add(recipe('a', 4, ['масло', 'butter', 200, 'г'], ['прясно мляко', 'milk', 750, 'мл'], ['яйца', 'eggs', 3]));
  const b = add(recipe('b', 4, ['масло', 'butter', 0.3, 'кг'], ['прясно мляко', 'milk', 0.5, 'л'], ['яйца', 'eggs', 4]));
  assert.deepEqual(shown(total([a, b])), ['масло 500 г', 'прясно мляко 1,25 л', 'яйца 7 бр.']);
  assert.deepEqual(shown(total([a, b], 'en')), ['butter 500 g', 'eggs 7', 'milk 1.25 L']);
});
test('порции 4 → 6 → 4 връщат същото, без натрупано закръгляне, и редовете се смятат от оригинала', () => {
  const r = recipe('a', 4, ['брашно', 'flour', 333, 'г'], ['яйца', 'eggs', 3], ['захар', 'sugar', 1.5, 'с. л.']), e4 = add(r);
  const e6 = withServings(e4, 6, NOW, f), back = withServings(e6, 4, NOW, f);
  assert.deepEqual(back, e4);
  assert.equal(e6.items[0], '500 г брашно'); // в реда на рецептата 499,5 е закръглено
  assert.equal(linesOf(e6)[0].n, 499.5); assert.equal(linesOf(e6)[1].n, 4.5); // а сборът се смята точно
  let e = e4; for (let i = 0; i < 50; i++) for (const n of [7, 3, 11, 4]) e = withServings(e, n, NOW, f);
  assert.deepEqual(e, e4);
  // две рецепти по 333 г × 6/4 са 999 г, а не 2 × 500
  assert.equal(find(total([e6, withServings(add({ ...r, id: 'b' }), 6, NOW, f)]), 'пшенично брашно').qty, '999 г');
});
test('не се смятат заедно: бройки с грамове, обем с тегло, различни мерки и различни продукти', () => {
  const rows = total([add(recipe('a', 1, ['лук', 'onion', 2], ['масло', 'butter', 100, 'г'], ['масло', 'butter', 2, 'с. л.'])), add(recipe('b', 1, ['лук', 'onion', 150, 'г'], ['масло', 'butter', 50, 'мл'], ['фъстъчено масло', 'peanut butter', 30, 'г']))]);
  assert.deepEqual(shown(rows).sort(), ['лук 150 г', 'лук 2 бр.', 'масло 100 г', 'масло 2 с. л.', 'масло 50 мл', 'фъстъчено масло 30 г'].sort());
  const key = (n) => identify(n).key;
  for (const [a, b] of [['лук', 'чесън'], ['масло', 'фъстъчено масло'], ['яйца', 'жълтъка'], ['суха мая', 'прясна мая'], ['домати', 'сушени домати'], ['кориандър', 'пресен кориандър'], ['брашно', 'пшенично брашно тип 00'], ['прясно мляко', 'кокосово мляко'], ['лимон', 'лимонов сок'], ['черен пипер', 'червен пипер'], ['зехтин', 'зехтин екстра върджин'], ['сол', 'сол и черен пипер'], ['агнешки рака по около 600 г', 'агнешки рака по около 300 г']]) assert.notEqual(key(a), key(b), `${a} / ${b}`);
});
test('същият продукт под различни имена се събира', () => {
  const key = (n, bare) => identify(n, bare).key;
  for (const list of [['масло', 'студено масло, на кубчета', 'несолено масло', 'Несолено масло, разтопено и охладено', 'масло (меко)'], ['яйце', 'яйца', 'Големи яйца, приблизително 165 г без черупките'], ['лимон', 'лимона', '2 лимона'.slice(2)], ['брашно', 'пшенично брашно за разточване'], ['прясно смлян черен пипер', 'черен пипер на вкус'], ['корен целина', 'целина (корен), обелена', 'целина, корен'], ['моркови, почистено тегло', 'морков']])
    assert.equal(new Set(list.map((n) => key(n))).size, 1, `${list} → ${list.map((n) => key(n))}`);
  assert.deepEqual([identify('скилидки чесън', true).unit, identify('глави лук', true).unit, identify('клонки мащерка', true).unit], ['clove', undefined, 'sprig']);
  assert.equal(plainName('фино настърган пармезан, 24 месеца'), 'пармезан');
  // „4 скилидки чесън“ с мярката в името и „3 | скилидки | чесън“ са едно
  assert.deepEqual(shown(total([add(recipe('a', 1, ['скилидки чесън', 'garlic cloves', 4])), add(recipe('b', 1, ['чесън', 'garlic', 3, 'скилидки'])), add(recipe('c', 1, ['глава лук', 'onion', 1], ['лук', 'onions', 2]))])).sort(), ['лук 3 бр.', 'чесън 7 скилидки'].sort());
});
test('„на вкус“, диапазони, бележки и частични количества не се губят и не влизат в сбора', () => {
  const rows = total([add(recipe('a', 4, ['сол на вкус', 'salt to taste'], ['2–3 скилидки чесън', '2–3 cloves garlic'], ['магданоз', 'parsley', 0.5, 'връзка', 'само листата'])), add(recipe('b', 4, ['сол', 'salt', 10, 'г'], ['чесън', 'garlic', 2, 'скилидки'], ['магданоз', 'parsley', 1, 'връзка']))]);
  assert.deepEqual(shown(rows).sort(), ['сол на вкус', 'сол 10 г', '2–3 скилидки чесън', 'чесън 2 скилидки', 'магданоз 1½ връзки'].sort());
  assert.deepEqual(find(rows, 'магданоз').parts.map((p) => [p.title, p.text]), [['Проба a', '½ връзка (само листата)'], ['Проба b', '1 връзка']]);
  assert.match(asText('Списък', rows, (d) => d), /2–3 скилидки чесън/);
});
test('произход: всяка рецепта със своя дял; махане на една запазва другите и ръчните редове', () => {
  const a = add(recipe('a', 4, ['масло', 'butter', 200, 'г'], ['ориз', 'rice', 100, 'г'])), b = add(recipe('b', 4, ['масло', 'butter', 0.3, 'кг'])), extra = { ...emptyExtra(), m: { x1: { t: 'Кафе', at: 1 } } };
  assert.deepEqual(find(total([a, b]), 'масло').parts.map((p) => [p.slug, p.text]), [['a', '200 г'], ['b', '300 г']]);
  assert.deepEqual(shown(total([b], 'bg', none, extra)), ['масло 300 г', 'Кафе']);
});
test('отметнати 500 г, после трябват 700: остават 200, и след връщане на порциите редът пак е готов', () => {
  const r = recipe('a', 5, ['масло', 'butter', 500, 'г']); let e = add(r), checked = none;
  ({ entries: [e], checked } = tick([e], checked, true, () => true, NOW));
  assert.equal(total([e], 'bg', checked)[0].done, true);
  const more = withServings(e, 7, NOW, f), row = total([more], 'bg', checked)[0];
  assert.deepEqual([row.done, row.qty, row.got, row.left, row.text], [false, '700 г', '500 г', '200 г', 'масло – 200 г']);
  assert.equal(total([withServings(more, 5, NOW, f)], 'bg', checked)[0].done, true);
  // нова рецепта със същия продукт: купеното от първата се вади от общото
  const two = total([e, add(recipe('b', 1, ['масло', 'butter', 200, 'г']))], 'bg', checked)[0]; assert.deepEqual([two.done, two.left], [false, '200 г']);
  // повторно добавяне от страницата за 7 порции пази купеното
  const again = carryOver(e, add(r, 7), checked); assert.equal(total([again.entry], 'bg', again.checked)[0].left, '200 г');
  const off = tick([more], checked, false, () => true, NOW); assert.equal(total(off.entries, 'bg', off.checked)[0].left, ''); assert.equal(off.checked.size, 0);
});
test('купеното остава при своя продукт, когато изборът на съставки се смени', () => {
  const r = recipe('a', 4, ['ориз', 'rice', 100, 'г'], ['масло', 'butter', 50, 'г'], ['сол на вкус', 'salt to taste']);
  const old = add(r, 4, { items: [1, 2] }), t = tick([old], none, true, () => true, NOW), c = carryOver(t.entries[0], add(r), t.checked), rows = total([c.entry], 'bg', c.checked);
  assert.deepEqual(rows.filter((x) => x.done).map((x) => x.name).sort(), ['масло', 'сол на вкус']);
});
test('втора партида: повторният запис е същата партида, а нарочната се събира отделно', () => {
  const r = recipe('a', 4, ['яйца', 'eggs', 3]), one = add(r), two = add(r, 4, { id: 'a~2' });
  assert.equal(idOf(one), 'a'); assert.equal(one.id, undefined); assert.equal(idOf(two), 'a~2');
  const row = total([one, two])[0]; assert.equal(row.qty, '6 бр.'); assert.deepEqual(row.parts.map((p) => p.again), [undefined, 2]);
  assert.equal(mergeLists([one, two], [one], {}).length, 2);
});
test('стари записи: без raw, с raw и отметки по текст или номер – всичко се вижда', () => {
  const old = { slug: 'tarator', title: 'Таратор', servings: 4, items: ['500 г кисело мляко', '1½ с. л. олио', '2 краставици', 'сол на вкус', '2-3 стръка копър', '200 г масло (студено)'] };
  const checked = new Set(['tarator::500 г кисело мляко', 'tarator::3']), rows = total([old], 'bg', checked);
  assert.deepEqual(shown(rows).sort(), ['кисело мляко 500 г', 'слънчогледово олио 1½ с. л.', 'краставици 2 бр.', 'сол на вкус', '2-3 стръка копър', 'масло (студено) 200 г'].sort());
  assert.deepEqual(rows.filter((r) => r.done).map((r) => r.name).sort(), ['кисело мляко', 'сол на вкус']);
  const mid = { slug: 'b', servings: 6, titles: { bg: 'Б', en: 'B' }, items: ['300 г брашно (пресято)'], itemsByLang: { bg: ['300 г брашно (пресято)'], en: ['300 g flour (sifted)'] }, raw: [{ n: 'брашно', e: 'flour', a: 300, u: 'г' }], at: 5 };
  assert.deepEqual(shown(total([mid], 'en')), ['wheat flour (sifted) 300 g']); assert.equal(canScale(mid), false); assert.deepEqual(withServings(mid, 3, NOW, f), mid);
  const r = recipe('b', 6, ['брашно', 'flour', 300, 'г'], ['сол', 'salt', 5, 'г']); assert.deepEqual(itemsByName(mid, r), [0]);
  const c = carryOver({ ...old, slug: 'c', items: ['300 г брашно'] }, { ...add(recipe('c', 4, ['сол', 'salt', 5, 'г'], ['брашно', 'flour', 400, 'г'])) }, new Set(['c::300 г брашно']));
  assert.equal(find(total([c.entry], 'bg', c.checked), 'пшенично брашно').left, '100 г');
});
test('ред от текст: дроби, диапазони и числа', () => {
  assert.deepEqual(parseLine('1½ ч. л. сода'), { n: 'сода', a: 1.5, u: 'ч. л.' }); assert.deepEqual(parseLine('½ връзка копър'), { n: 'копър', a: 0.5, u: 'връзка' });
  assert.deepEqual(parseLine('2–3 скилидки чесън'), { n: '2–3 скилидки чесън' }); assert.deepEqual(parseLine('2 до 3 лука'), { n: '2 до 3 лука' });
});
test('поправен, скрит и ръчен ред; връщане; текст за копиране', () => {
  const a = add(recipe('a', 4, ['масло', 'butter', 200, 'г'], ['сол', 'salt', 5, 'г'])), key = (n) => find(total([a]), n).key;
  const extra = { v: 1, m: { m1: { t: 'Салфетки', at: 1 }, m2: { t: 'Хляб', d: 1, at: 1 }, m3: { x: 1, at: NOW } }, e: { [key('масло')]: { t: 'Краве масло 2 пакета', at: 1 }, [key('сол')]: { h: 1, at: 1 } } };
  const rows = total([a], 'bg', none, extra);
  assert.deepEqual([find(rows, 'Краве').edited, find(rows, 'Краве').calc, find(rows, 'Краве').qty], [true, 'масло – 200 г', '']);
  assert.equal(find(rows, 'сол').hidden, true); assert.equal(rows.filter((r) => r.manual).length, 2);
  assert.equal(asText('Списък', rows, (d) => `[${d}]`), 'Списък\n\n[dairy]\n• Краве масло 2 пакета\n\n[other]\n• Салфетки');
  assert.equal(total([a], 'bg', none, emptyExtra()).some((r) => r.hidden || r.edited), false);
});
test('ръчни редове: повреден запис, сливане от две устройства, изтрито не се връща', () => {
  assert.deepEqual(readExtra('боклук', NOW), emptyExtra()); assert.deepEqual(readExtra({ m: { a: null, b: { t: 7, at: 'x' }, c: { t: ' Мед\n ', at: 5 } }, e: [] }, NOW).m, { c: { t: 'Мед', at: 5 } });
  const a = { v: 1, m: { x: { t: 'Мед', at: 5 }, y: { t: 'Чай', at: 5 } }, e: {} }, b = { v: 1, m: { x: { x: 1, at: 9 }, z: { t: 'Лед', at: 7 } }, e: {} };
  assert.deepEqual(mergeExtra(a, b), mergeExtra(b, a)); assert.deepEqual(Object.entries(mergeExtra(a, b).m).filter(([, v]) => !v.x).map(([k]) => k), ['y', 'z']);
  assert.ok(sameExtra(a, structuredClone(a)) && !sameExtra(a, b)); assert.deepEqual(Object.keys(extraSince(b, 8).m), ['x']);
  assert.equal(Object.keys(readExtra({ m: Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`k${i}`, { t: 'x', at: i + 1 }])) }, NOW).m).length, 200);
  assert.deepEqual(readExtra({ m: { old: { x: 1, at: NOW - 91 * 864e5 }, fresh: { x: 1, at: NOW - 864e5 } } }, NOW).m, { fresh: { x: 1, at: NOW - 864e5 } });
});
test('замяна на продукт (F08): новият продукт е на мястото на стария, а порциите продължават да работят', () => {
  const r = recipe('a', 4, ['масло', 'butter', 200, 'г'], ['захар', 'sugar', 50, 'г']), e = add(r, 6, { items: [{ i: 0, bg: 'зехтин', en: 'olive oil', a: 160, u: 'мл', eu: 'ml' }, 1] });
  assert.deepEqual(e.items, ['240 мл зехтин', '75 г захар']); assert.deepEqual(e.itemsByLang.en, ['240 ml olive oil', '75 g sugar']);
  assert.deepEqual(shown(total([e])).sort(), ['зехтин 240 мл', 'захар 75 г'].sort()); assert.deepEqual(e.lines[0].was, { bg: 'масло', en: 'butter' });
  assert.deepEqual(makeEntry(r, { servings: 6, items: itemsOf(e) }, NOW, f), e);
});
test('за търсене в магазин: само некупеното и нескритото, с остатъка, и ръчните редове', () => {
  const a = add(recipe('a', 4, ['масло', 'butter', 500, 'г'], ['сол', 'salt', 5, 'г'], ['ориз', 'rice', 100, 'г'])); const t = tick([a], none, true, (x) => x.bg !== 'сол' && x.bg !== 'ориз', NOW);
  const more = [withServings(t.entries[0], 6, NOW, f)], salt = find(total(more), 'сол').key;
  const r = openItems(more, t.checked, { v: 1, m: { m1: { t: '2 л айрян', at: 1 } }, e: { [salt]: { h: 1, at: 1 } } });
  assert.deepEqual(r.items, [{ n: 'масло', e: 'butter', a: 250, u: 'г', slug: 'a' }, { n: 'ориз', e: 'rice', a: 150, u: 'г', slug: 'a' }, { n: 'айрян', a: 2, u: 'л' }]); assert.equal(r.skipped, true);
  // купеното в повече за една рецепта покрива друга
  const less = [withServings(t.entries[0], 2, NOW, f), add(recipe('b', 1, ['масло', 'butter', 300, 'г']))]; assert.deepEqual(openItems(less, t.checked, emptyExtra()).items.filter((x) => x.n === 'масло').map((x) => x.a), [50]);
});
test('„Отмени“ връща само промененото и не пипа добавеното междувременно от друг раздел', () => {
  const a = add(recipe('a', 4, ['масло', 'butter', 200, 'г'])), b = add(recipe('b', 4, ['ориз', 'rice', 100, 'г'])), c = add(recipe('c', 4, ['мед', 'honey', 10, 'г']));
  const before = { entries: [a, b], checked: new Set(['a::0']), extra: { v: 1, m: { x: { t: 'Кафе', at: 1 } }, e: { k: { h: 1, at: 1 } } } }, after = { entries: [b], checked: new Set(), extra: { v: 1, m: { x: { x: 1, at: 2 } }, e: { k: { at: 2 } } } };
  const now = { entries: [b, c], checked: new Set(['c::0']), extra: { v: 1, m: { x: { x: 1, at: 2 }, y: { t: 'Чай', at: 3 } }, e: { k: { at: 2 } } } }, r = revert(now, before, after, 9);
  assert.deepEqual(r.entries.map((e) => [idOf(e), e.at === 9]), [['a', true], ['b', false], ['c', false]]); assert.deepEqual([...r.checked].sort(), ['a::0', 'c::0']);
  assert.deepEqual(r.extra, { v: 1, m: { x: { t: 'Кафе', at: 9 }, y: { t: 'Чай', at: 3 } }, e: { k: { h: 1, at: 9 } } });
  const added = revert({ entries: [a, b], checked: new Set(), extra: emptyExtra() }, { entries: [a], checked: new Set(), extra: emptyExtra() }, { entries: [a, b], checked: new Set(), extra: emptyExtra() }, 9); assert.deepEqual(added.entries.map(idOf), ['a']);
});
test('отдели: познати, непознати и английски ръчни редове', () => {
  const cases = { produce: ['лук', 'лимон', 'гъби шийтаке', 'пресен кориандър', 'зелено грозде без семки'], dairy: ['масло', 'яйца', 'кисело мляко'], meat: ['свинска плешка без кост', 'кайма'], fish: ['сьомга', 'октопод'], dry: ['брашно', 'ориз'], spices: ['сол', 'прясно смлян черен пипер'], oils: ['зехтин', 'рибен сос'], drinks: ['сухо бяло вино', 'кокосова вода'], water: ['ледена вода', 'лед'], other: ['канап', 'За плънката:'] };
  for (const [d, names] of Object.entries(cases)) for (const n of names) assert.equal(departmentOf(n), d, n);
  assert.equal(total([], 'en', none, { v: 1, m: { a: { t: '2 lemons', at: 1 } }, e: {} })[0].dept, 'produce');
});

const real = realRecipes();
test('всички истински рецепти: нищо не липсва, порциите са точни, езиците съвпадат', () => {
  assert.ok(real.length > 30); let lines = 0, other = 0;
  for (const r of real) {
    const e = add(r), rows = total([e]); lines += e.items.length;
    const shownParts = rows.flatMap((x) => x.parts).length, headings = linesOf(e).filter((x) => x.n === undefined && departmentOf(x.bg) === 'other' && /^за .*:\s*$/i.test(x.bg)).length;
    assert.equal(shownParts + headings, e.items.length, r.id); other += rows.filter((x) => x.dept === 'other').length;
    assert.deepEqual(withServings(withServings(e, r.servings + 2, NOW, f), r.servings, NOW, f), e, r.id);
    assert.deepEqual(total([e], 'en').map((x) => x.key).sort(), rows.map((x) => x.key).sort(), r.id);
    for (const x of rows) { assert.ok(DEPARTMENTS.includes(x.dept)); assert.ok(x.name && !/NaN|undefined/.test(x.text), `${r.id}: ${x.text}`); }
  }
  assert.ok(other / lines < 0.03, `без отдел: ${other} от ${lines}`);
});
test('съпоставка с мобилното приложение: каквото то събира, се събира и тук, със същия сбор', () => {
  // същите рецепти два пъти под различен номер: в приложението всеки ред с количество се удвоява
  for (const r of real.slice(0, 200)) {
    const lines = r.lines.bg.map((x) => ({ ...x, ...(x.n ? { k: `${x.n}|${x.o ?? ''}`.toLowerCase() } : {}) })), batch = (id) => ({ id, recipeId: id, servings: r.servings, base: r.servings, portions: 1, titles: r.titles, lines: { bg: lines } });
    const mobile = mobileRows([batch('p'), batch('q')], [], {}, 'bg'), web = total([add({ ...r, id: 'p' }), add({ ...r, id: 'q' })]);
    assert.ok(web.length <= mobile.length + 1, `${r.id}: сайт ${web.length}, приложение ${mobile.length}`);
    for (const x of web.filter((y) => y.qty)) assert.equal(new Set(x.parts.map((p) => p.slug)).size, 2, `${r.id}: ${x.text}`);
  }
});
