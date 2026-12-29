// F05 „Хранителна стойност“: контролни примери, пресметнати на ръка, правилата за липсващи данни, замени и проверка на данните.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { compute, KEYS } from '../src/lib/nutrition/engine.ts';
import { approx, rounded } from '../src/lib/nutrition/format.ts';
import { matchLine } from '../src/lib/nutrition/match.ts';
import { applySwaps } from '../src/lib/nutrition/swapped.ts';
import { report } from '../scripts/nutrition/report.mjs';

const load = (f) => JSON.parse(fs.readFileSync(new URL(`../src/lib/nutrition/${f}`, import.meta.url), 'utf8'));
const map = load('map.json'), data = load('foods.json');
const foods = Object.fromEntries(Object.entries(data.foods).map(([k, v]) => [k, v.n]));
const near = (a, b, m, e = 0.02) => assert.ok(a !== null && Math.abs(a - b) <= e, `${m}: ${a} вместо ${b}`);
const lines = (rows, portions = 4, steps = '') => rows.flatMap(([n, a, u, more], i) => matchLine(map, data, { i, n, a, u, ...more }, n, { portions, steps }) ?? []);
const calc = (rows, portions = 4, factor = 1, steps = '') => compute(lines(rows, portions, steps), foods, factor, portions * factor);

test('използваните записи са точно тези в извадката (стойности на 100 г, ръчно преписани от USDA SR Legacy)', () => {
  assert.deepEqual(foods[169761], [364, 10.3, 76.3, 0.98, 2.7, 2]); // бяло брашно
  assert.deepEqual(foods[173430], [717, 0.85, 0.06, 81.1, 0, 11]); // краве масло без сол
  assert.deepEqual(foods[169655], [387, 0, 100, 0, 0, 1]); // захар
});

test('контролен пример 1: брашно 500 г, масло 100 г, захар 50 г, 4 порции', () => {
  const r = calc([['брашно', 500, 'г'], ['масло', 100, 'г'], ['захар', 50, 'г']]);
  assert.equal(r.status, 'ok');
  // kcal: 5×364 = 1820; 1×717 = 717; 0,5×387 = 193,5 → 2730,5
  near(r.total.kcal, 2730.5, 'kcal'); near(r.portion.kcal, 2730.5 / 4, 'kcal/порция');
  near(r.total.protein, 5 * 10.3 + 0.85, 'белтъчини'); // 52,35
  near(r.total.carbs, 5 * 76.3 + 0.06 + 50, 'въглехидрати'); // 431,56
  near(r.total.fat, 5 * 0.98 + 81.1, 'мазнини'); // 86,0
  near(r.total.fibre, 13.5, 'фибри');
  // натрий: 5×2 + 11 + 0,5 = 21,5 мг → сол 21,5×2,5/1000 = 0,05375 г
  near(r.total.sodium, 21.5, 'натрий'); near(r.salt.total, 0.05375, 'сол', 1e-6); assert.equal(r.salt.state, 'full');
});

test('контролен пример 2: мерки в брой, мл, ч. л. и с. л. идват от порциите на USDA', () => {
  const r = calc([['яйца', 2, ''], ['прясно мляко', 250, 'мл'], ['сол', 1, 'ч. л.'], ['олио', 2, 'с. л.']], 2);
  // яйца 2 × „large“ 50 г = 100 г; мляко: чаша 236,588 мл = 244 г → 250 мл = 257,83 г; сол 1 tsp = 6 г; олио 2 × 13,6 = 27,2 г
  const milk = (250 * 244) / 236.588;
  assert.equal(r.status, 'ok');
  near(r.total.kcal, 143 + (61 * milk) / 100 + (884 * 27.2) / 100, 'kcal'); // ≈ 540,7
  near(r.total.kcal, 540.72, 'kcal число', 0.1);
  near(r.total.sodium, 142 + (43 * milk) / 100 + (38800 * 6) / 100, 'натрий', 0.1); // ≈ 2580,9 мг
  near(r.salt.total, 6.452, 'сол', 0.001); near(r.salt.portion, 3.226, 'сол/порция', 0.001);
});

test('контролен пример 3: чесън в скилидки, зехтин и лимонов сок в мл', () => {
  const r = calc([['скилидки чесън', 2, ''], ['зехтин', 30, 'мл'], ['лимонов сок', 40, 'мл']], 4);
  // чесън 2 × 3 г = 6 г × 149 = 8,94; зехтин 30 мл × 216/236,588 = 27,39 г × 884 = 242,12; сок 40 × 244/236,588 = 41,25 г × 22 = 9,08
  assert.equal(r.status, 'ok'); near(r.total.kcal, 260.14, 'kcal', 0.05); near(r.total.fat, 6 * 0.005 + (30 * 216) / 236.588 + 0.41253 * 0.24, 'мазнини', 0.05);
});

test('двойна рецепта и двойни порции: общото се удвоява, порцията остава', () => {
  const rows = [['брашно', 500, 'г'], ['масло', 100, 'г'], ['сол', 10, 'г']];
  const one = calc(rows, 4, 1), two = calc(rows, 4, 2);
  for (const k of KEYS) { near(two.total[k], one.total[k] * 2, k, 1e-9); near(two.portion[k], one.portion[k], `${k}/порция`, 1e-9); }
  near(two.salt.total, one.salt.total * 2, 'сол', 1e-9); near(two.salt.portion, one.salt.portion, 'сол/порция', 1e-9);
});

test('липсващо не е нула: съществен продукт без данни спира числата и се назовава', () => {
  const r = calc([['брашно', 500, 'г'], ['бяло саламурено сирене', 300, 'г']]);
  assert.equal(r.status, 'unreliable'); assert.equal(r.total.kcal, null); assert.equal(r.salt.total, null);
  assert.deepEqual(r.missing, [{ n: 'бяло саламурено сирене', why: 'nofood', key: true }]);
  // непозната бройка без тегло също е съществена, а без нито един съпоставен ред няма оценка
  assert.equal(calc([['брашно', 500, 'г'], ['патешки гърди', 2, 'бр.']]).status, 'unreliable');
  assert.equal(calc([['непозната съставка', 2, '']]).status, 'none');
});

test('малко количество без данни не спира оценката, но се изброява; праговете са 10 г на порция и 5 % общо', () => {
  const small = calc([['брашно', 500, 'г'], ['непозната паста', 10, 'г']]);
  assert.equal(small.status, 'ok'); assert.deepEqual(small.missing, [{ n: 'непозната паста', why: 'nofood', key: false }]);
  assert.equal(calc([['брашно', 500, 'г'], ['непозната паста', 45, 'г']]).status, 'unreliable', 'над 5 %');
  assert.equal(calc([['брашно', 2000, 'г'], ['непозната паста', 45, 'г']]).status, 'unreliable', 'над 10 г на порция');
});

test('„на вкус“: подправките се изброяват; солта без количество прави стойността за сол непълна, а не нулева', () => {
  const r = calc([['брашно', 500, 'г'], ['сол на вкус'], ['черен пипер']]);
  assert.equal(r.status, 'ok'); assert.equal(r.salt.state, 'taste'); assert.equal(r.missing.length, 2); assert.ok(r.missing.every((m) => !m.key));
  // съществен продукт без количество спира оценката, освен ако е само за поднасяне
  assert.equal(calc([['брашно', 500, 'г'], ['кисело мляко']]).status, 'unreliable');
  assert.equal(calc([['брашно', 500, 'г'], ['кисело мляко за сервиране']]).status, 'ok');
});

test('саламура, пържене, марината, кости, бульон и вино са отбелязани', () => {
  const brine = calc([['свинско бон филе', 600, 'г'], ['сол', 100, 'г', { group: 'За саламурата' }]]);
  assert.equal(brine.salt.state, 'brine'); assert.equal(brine.salt.total, null); near(brine.total.sodium, (6 * foods[168249][5]), 'натрият без солта от саламурата', 0.5);
  const fry = calc([['брашно', 500, 'г'], ['олио за пържене', 500, 'мл']]);
  assert.equal(fry.status, 'unreliable'); assert.deepEqual(fry.frying, ['олио за пържене']); assert.equal(fry.total.kcal, null);
  assert.equal(calc([['брашно', 500, 'г'], ['олио', 500, 'мл']], 4, 1, 'Пържете в сгорещеното олио.').status, 'unreliable');
  const little = calc([['брашно', 500, 'г'], ['олио за пържене', 30, 'мл']]);
  assert.equal(little.status, 'ok'); assert.ok(little.flags.includes('frying'));
  assert.deepEqual(calc([['бяло вино', 200, 'мл', { group: 'За марината' }]]).flags.sort(), ['alcohol', 'marinade']);
  assert.ok(calc([['пилешки бульон', 500, 'мл']]).flags.includes('stock'));
  const bones = calc([['брашно', 500, 'г'], ['телешки кости', 50, 'г']]);
  assert.equal(bones.status, 'unreliable'); assert.ok(bones.flags.includes('bones'));
  assert.ok(!lines([['свинска плешка без кост', 500, 'г']])[0].flags);
});

test('съпоставката е само по изброени имена и състояние', () => {
  const [a] = lines([['брашно', 100, 'г']]); assert.equal(a.f, 169761);
  for (const n of ['царевично брашно', 'бадемово брашно', 'пълнозърнесто брашно', 'сметана', 'нахут, сварен', 'смлян джинджифил', 'солено масло', 'свинска плешка', 'бяло саламурено сирене']) assert.equal(lines([[n, 100, 'г']])[0].why, 'nofood', n);
  assert.equal(lines([['течна сметана 35%', 100, 'мл']])[0].f, 170859);
  assert.equal(lines([['свинска плешка без кост', 100, 'г']])[0].f, 167843);
  assert.equal(lines([['шалот', 2, '']])[0].why, 'nounit', 'USDA не дава тегло за един шалот');
  assert.deepEqual(lines([['вода', 1, 'л'], ['ледена вода', 100, 'мл'], ['За соса:']]), [], 'водата и подзаглавията не са продукти');
  assert.equal(lines([['serrano chiles, по около 15 г', 4, '']])[0].g, 4 * 6.1, 'порцията на USDA има предимство пред теглото в реда');
});

test('редове, които не са нов продукт, и другата възможност в уточнението', () => {
  assert.deepEqual(lines([['питейна вода за варене', 1500, 'мл'], ['до 100 мл допълнителна питейна вода'], ['хартия за печене'], ['M памучен кухненски канап', 1.5, ''], ['прецедена течност от печенето', 300, 'мл'], ['до обезмаслени и прецедени сокове от печенето'], ['сокът от печенето']]), []);
  for (const n of ['лимонов сок', 'водорасли', 'вода от портокалов цвят', 'ябълков сок', 'бульон от задушаването']) assert.equal(lines([[n, 100, 'мл']]).length, 1, `${n} остава ред от рецептата`);
  // „3 домата, или 300 г консервирани“ – смятат се домати, не консервата; консервираните сами по себе си не са сурови домати
  assert.equal(lines([['домата', 3, '', { o: 'или 300 г консервирани' }]])[0].g, 3 * 123);
  assert.equal(lines([['домати', 400, 'г', { o: 'консервирани' }]])[0].why, 'nofood');
});

test('цитруси: сокът се смята по изцедения плод, само кората е като подправка, без уточнение – целият плод', () => {
  const [juice, zest, both, whole] = lines([['лимон', 1, '', { o: 'сокът' }], ['лимон', 1, '', { o: 'настърганата кора' }], ['лимон', 1, '', { o: 'кора и сок' }], ['лимон', 1, '']]);
  assert.deepEqual([juice.f, juice.g], [167747, 48]); assert.deepEqual([both.f, both.g], [167747, 48]); assert.equal(whole.f, 167746);
  assert.deepEqual([zest.g, zest.minor], [null, 1]);
  assert.equal(calc([['брашно', 500, 'г'], ['лимон', 1, '', { o: 'настърганата кора' }]]).status, 'ok');
});

test('тегло, посочено за единствения брой, и мазнина за намазване', () => {
  assert.equal(lines([['октопод', 1, '', { o: 'около 1,8 кг, почистен' }]])[0].g, 1800);
  assert.equal(lines([['октопод', 2, '', { o: 'около 1,8 кг, почистени' }]])[0].why, 'nounit', 'при два броя не е ясно дали теглото е общо');
  const r = calc([['брашно', 500, 'г'], ['олио за намазване на тавата']]);
  assert.equal(r.status, 'ok'); assert.deepEqual(r.missing.map((m) => [m.n, m.key]), [['олио за намазване на тавата', false]], 'казва се, че не е включено');
});

test('солта от водата за паста и зехтинът, в който се пържи и се отцежда, не влизат в порцията като число', () => {
  const pasta = calc([['сухи spaghetti', 360, 'г'], ['морска сол', 20, 'г']], 4, 1, 'Кипнете 4 l вода и добавете 20 g сол.');
  assert.equal(pasta.status, 'ok'); assert.equal(pasta.salt.state, 'brine'); assert.deepEqual([pasta.salt.total, pasta.salt.portion], [null, null]);
  assert.equal(calc([['ориз', 360, 'г'], ['морска сол', 4, 'г']], 4, 1, 'Добавете 100 ml вода и останалите 2 g сол.').salt.state, 'full', 'малко вода остава в ястието');
  assert.equal(calc([['картофи', 1000, 'г'], ['зехтин', 600, 'мл']], 6, 1, 'Загрейте зехтина, гответе картофите и ги оставете да се отцеждат.').status, 'unreliable');
  assert.equal(calc([['картофи', 1000, 'г'], ['зехтин', 150, 'мл']], 6, 1, 'Запържете картофите.').status, 'ok');
});

test('бульон с неизвестна сол: енергията се смята, солта и натрият са „няма данни“, а не число', () => {
  const r = calc([['ориз', 300, 'г'], ['зеленчуков бульон', 1000, 'мл']]);
  assert.equal(r.status, 'ok'); assert.ok(r.total.kcal > 1000); assert.equal(r.total.sodium, null); assert.deepEqual([r.salt.total, r.salt.portion, r.flags], [null, null, ['broth']]);
  assert.ok(calc([['ориз', 300, 'г'], ['пилешки бульон', 1000, 'мл']]).salt.total > 0, 'за пилешкия има данни за домашен');
});

test('смес от кайма, шоколад и брашно се смятат само при достатъчно уточнение', () => {
  const why = (n, o) => lines([[n, 100, 'г', { o }]])[0].why;
  assert.equal(why('кайма', 'смес от свинско и телешко'), undefined); assert.equal(why('кайма'), 'nofood'); assert.equal(why('кайма', 'смес с агнешко'), 'nofood');
  assert.equal(why('тъмен шоколад', 'около 55 % какао'), undefined); assert.equal(why('тъмен шоколад'), 'nofood');
  assert.equal(why('агнешко бутче с кост'), 'nofood'); assert.equal(why('боб', 'сварен'), 'nofood');
});

test('замени: с количество стойностите се сменят, без количество се казва, че не може, връщането дава точно първоначалните', () => {
  const rows = [['брашно', 500, 'г'], ['масло', 100, 'г']], l = lines(rows);
  const alt = { '1|олио': matchLine(map, data, { i: 1, n: 'олио', a: 80, u: 'мл' }, 'олио', { portions: 4 }), '1|непознат заместител': matchLine(map, data, { i: 1, n: 'непознат заместител' }, 'непознат заместител', { portions: 4 }) };
  const run = (picked) => compute(applySwaps(l, alt, picked), foods, 1, 4);
  const before = run([]), oil = run([{ i: 1, to: { bg: 'олио' }, a: 80, label: 'олио' }]);
  near(oil.total.kcal, 1820 + (884 * 80 * 218) / 236.588 / 100, 'с олио', 0.05); assert.notEqual(oil.total.kcal, before.total.kcal);
  const none = run([{ i: 1, to: { bg: 'непознат заместител' }, label: 'непознат заместител' }]);
  assert.equal(none.status, 'unreliable'); assert.deepEqual(none.missing, [{ n: 'непознат заместител', why: 'swap', key: true }]);
  const half = run([{ i: 1, to: { bg: 'олио' }, a: 40, rest: 0.5, label: 'олио' }]);
  near(half.total.kcal, 1820 + 358.5 + (884 * 80 * 218) / 236.588 / 100, 'половината', 0.05);
  assert.deepEqual(run([]), before);
});

test('закръгляне: приблизително, а малкото не става нула', () => {
  assert.deepEqual([rounded('kcal', 682.6), rounded('gram', 52.35), rounded('gram', 4.93), rounded('salt', 6.452), rounded('sodium', 2580.9)], [680, 52, 4.9, 6.5, 2580]);
  assert.equal(approx('bg', 'gram', 4.93), '≈ 4,9'); assert.equal(approx('en', 'gram', 4.93), '≈ 4.9'); assert.equal(approx('bg', 'salt', 0.02), '< 0,1'); assert.equal(approx('bg', 'gram', 0), '≈ 0');
});

test('данните: лиценз и издание, всеки запис и порция съществуват, мерките са в очакваните единици, непотвърдени по подразбиране', () => {
  assert.equal(data.sources.length, 2);
  for (const s of data.sources) { assert.match(s.license, /CC0/); assert.match(s.version, /^\d{4}-\d{2}/); assert.match(s.retrieved, /^\d{4}-\d{2}-\d{2}$/); assert.match(s.sha256, /^[0-9a-f]{64}$/); }
  const used = new Set();
  for (const e of map.foods) {
    const f = data.foods[e.fdc]; assert.ok(f, `липсва запис ${e.fdc}`); used.add(String(e.fdc));
    assert.ok(e.names.length && e.key && ['raw', 'dry', 'canned', 'as-sold'].includes(e.state), e.key);
    for (const [unit, portion] of Object.entries(e.units ?? {})) assert.ok(f.p[portion] > 0, `${e.fdc} ${unit}: няма порция „${portion}“`);
    assert.ok(e.checked === false || (e.checked.by && /^\d{4}-\d{2}-\d{2}$/.test(e.checked.on)), `checked: ${e.key}`);
  }
  assert.deepEqual(Object.keys(data.foods).filter((k) => !used.has(k)), [], 'в извадката има само ползвани записи');
  for (const [id, f] of Object.entries(data.foods)) { assert.equal(f.n.length, 6, id); for (const v of f.n) assert.ok(v === null || (Number.isFinite(v) && v >= 0), `${id}: ${v}`); assert.ok(f.n[1] === null || f.n[1] <= 100, id); }
});

test('отчетът за покритието дава числител и знаменател по истинските рецепти', () => {
  const r = report();
  assert.equal(r.status.ok + r.status.unreliable + r.status.none, r.recipes); assert.ok(r.matched > 0 && r.matched < r.lines); assert.equal(r.confirmed, 0);
});
