// F15: задачи от стъпките, обратно планиране, ресурси, цикли, ход на готвенето
import test from 'node:test';
import assert from 'node:assert/strict';
import { kindOf, tasksOf, textMinutes, shortBy } from '../src/lib/plan/tasks.ts';
import { backward, findCycle, forward, longestChain, problems } from '../src/lib/plan/schedule.ts';
import { edit, emptyState, finish, late, moveTask, readState, readyAt, replan, schedule, start, undone } from '../src/lib/plan/state.ts';

const recipe = (id, steps, o = {}) => ({ id, servings: 4, prep: 0, cook: 0, rest: 0, titles: {}, urls: {}, steps: { bg: steps }, ...o });
const SALAD = recipe('salad', [{ text: 'Нарежете доматите и краставиците.', time: 15 }, { text: 'Овкусете и сервирайте.', time: 5 }]);
const MAIN = recipe('main', [{ text: 'Овкусете месото.', time: 15 }, { text: 'Печете във фурна на 200° за 60 минути.' }, { text: 'Оставете месото да почине 10 минути.' }]);
const DESSERT = recipe('dessert', [{ text: 'Разбийте яйцата със захарта.', time: 15 }, { text: 'Печете на 160° във фурната 40 минути.' }, { text: 'Охладете в хладилник за 2 часа.' }]);
const DAY = 20_000 * 1440, SERVE = DAY + 19 * 60, NOON = DAY + 8 * 60;
const state = (ovens = 1, recipes = [SALAD, MAIN, DESSERT]) => ({ ...emptyState(), serve: SERVE, res: { cooks: 1, ovens, burners: 4, vessels: 8 }, dishes: recipes.map((r) => ({ id: r.id, recipe: r.id, portions: 4 })), tasks: recipes.flatMap((r) => tasksOf(r)) });
const ok = (x) => { assert.ok(x.ok, JSON.stringify(x)); return x; };
const span = (s, id) => [s.starts[id], s.starts[id] + s.tasks.find((t) => t.id === id).minutes];

test('видът и времето идват от стъпката и се казва откъде', () => {
  assert.equal(kindOf('Загрейте фурната на 180°.'), 'preheat');
  assert.equal(kindOf('Печете във фурна на 180° до зачервяване.'), 'oven');
  assert.equal(kindOf('Оставете тестото да втаса.'), 'rest');
  assert.equal(kindOf('Оставете в хладилник за една нощ.'), 'chill');
  assert.equal(kindOf('Варете на тих огън.'), 'simmer');
  assert.equal(kindOf('Запържете лука.'), 'stove');
  assert.equal(kindOf('Нарежете магданоза.'), 'active');
  assert.equal(textMinutes('за 2–3 часа'), 180);
  assert.equal(textMinutes('оставете за една нощ'), 480);
  const m = tasksOf(MAIN);
  assert.deepEqual(m.map((t) => [t.kind, t.minutes, t.src]), [['active', 15, 'step'], ['preheat', 15, 'guess'], ['oven', 60, 'text'], ['rest', 10, 'text']]);
  assert.equal(m[2].temp, 200);
  assert.deepEqual(m.map((t) => t.after), [[], [m[0].id], [m[1].id], [m[2].id]]);
  // таймерът на стъпката е по-кратък от казаното: не се скъсява
  assert.equal(tasksOf(recipe('x', [{ text: 'Мариновайте в хладилник поне 3 часа.', time: 10 }]))[0].minutes, 180);
  // без данни – оценка; почивка по рецептата не се губи
  const bare = tasksOf(recipe('y', [{ text: 'Смесете.' }, { text: 'Сервирайте.' }], { rest: 30 }));
  assert.deepEqual(bare.map((t) => [t.kind, t.minutes, t.src]), [['active', 10, 'guess'], ['rest', 30, 'recipe'], ['active', 10, 'guess']]);
  assert.deepEqual(shortBy(recipe('z', [], { prep: 60, cook: 60 }), bare), { tasks: 50, recipe: 120 });
});
test('съставно време: часовете и минутите се събират', () => {
  for (const [s, n] of [['Печете 1 час и 30 минути.', 90], ['4 часа и 30 минути', 270], ['2 часа и 30 минути до 3 часа', 180], ['3 часа и 30 минути до 4 часа и 15 минути', 255], ['1 ч. 15 мин', 75], ['1 ч 20 мин.', 80], ['1 час и 10–15 минути', 75], ['около час и половина', 90], ['2 часа и половина', 150], ['половин час', 30], ['два часа', 120], ['3–3,5 часа', 210], ['за 2 часа, после 30 минути', 120], ['след 40 минути и 2 яйца', 40], ['20 минути', 20], ['24 часа', 1440], ['няма време', 0]])
    assert.equal(textMinutes(s), n, s);
});
test('печене, казано в две изречения, заема фурната; условното и подготовката – не', () => {
  const T = (text, o) => tasksOf(recipe('q', [{ text }], o)).map((t) => [t.kind, t.minutes, t.src, t.temp]);
  assert.deepEqual(T('Загрейте фурната на 150 °C. Поставете затворения съд във фурната. Гответе приблизително 4 часа и 30 минути. Не отваряйте през първите 3 часа и 30 минути. Оставете месото да почине.'), [['preheat', 15, 'guess', 150], ['active', 10, 'guess', undefined], ['oven', 270, 'text', 150]]);
  assert.deepEqual(T('Гответе 10–12 минути при разбъркване. Покрийте и поставете във фурна на 155 °C за 2 часа. Продължете още 30–45 минути без капак.').slice(1), [['active', 12, 'text', undefined], ['oven', 165, 'text', 155]]);
  for (const s of ['Извадете пуйката от хладилника 30 минути преди поставянето във фурната.', 'Изберете съд, подходящ за готвене във фурна.', 'За повторно затопляне поставете филиите във фурна при 150 °C за 8 минути.', 'Ако е бледа, върнете във фурната за 5 минути.', 'Извадете тавата от фурната и оставете 20 минути.', 'Поставете празна тава в средната част на фурната.'])
    assert.notEqual(kindOf(s), 'oven', s);
});
test('дългото печене, варене и чакане не държи готвача, а изминалото време не се брои два пъти', () => {
  const K = (text, time) => tasksOf(recipe('q', [{ text, time }])).map((t) => [t.kind, t.minutes]).at(-1);
  assert.deepEqual(K('Гответе приблизително 75–90 минути. Обръщайте внимателно.'), ['simmer', 90]);
  assert.deepEqual(K('Гответе 45–65 минути. След това оставете да почине 10 минути.'), ['simmer', 65]);
  assert.deepEqual(K('Печете на 200 °C във фурната 10 минути. Намалете и печете още 15–18 минути.'), ['oven', 28]);
  assert.deepEqual(K('Поставете целината в тава и печете 90–120 минути.'), ['oven', 120]);
  assert.deepEqual(K('Залейте боба с вода и го оставете да кисне през нощта.'), ['rest', 480]);
  assert.deepEqual(K('Пасирайте черешите и замразете.', 180), ['chill', 180]);
  assert.deepEqual(K('Поставете рулото върху решетка. Съхранявайте непокрито в хладилник при 0–4 °C за 12–18 часа.'), ['chill', 1080]);
  assert.deepEqual(K('Нарежете месото. То трябва да запази формата си и след пет часа готвене.'), ['active', 10]);
  assert.deepEqual(K('Разтворете 1 ч. л. захар и 1,5 ч. л. сол.'), ['active', 10], 'чаената лъжица не е час');
  const run = tasksOf(recipe('g', [{ text: 'Поставете гъската във фурната при 165 °C. Печете 60 минути.' }, { text: 'След 75 минути проверете тавата. Месото все още може да е твърдо.' }, { text: 'След приблизително 60 минути проверете цвета.' }, { text: 'Продължете печенето още 15–25 минути.' }, { text: 'Продължете до готовност. Общото време е 2–3 часа.' }]));
  assert.deepEqual(run.map((t) => [t.step, t.kind, t.minutes]), [[-1, 'preheat', 15], [0, 'oven', 60], [1, 'oven', 15], [2, 'active', 10], [3, 'oven', 25], [4, 'oven', 80]]);
});
test('повторният одит: още/общо, печене и после тенджера, размразяване, шиш, „3½ часа“, една поставка във фурната', () => {
  const T = (...steps) => tasksOf(recipe('q', steps.map((text) => ({ text })))).filter((t) => t.kind !== 'preheat').map((t) => [t.kind, t.minutes]);
  assert.equal(textMinutes('3½ часа'), 210);
  assert.deepEqual(T('Гответе 2 часа. Продължете още 30 минути, общо 2 часа и 30 минути.'), [['simmer', 150]]);
  assert.deepEqual(T('Печете във фурна на 200° 40 минути. Прехвърлете в тенджера и гответе 30 минути.'), [['oven', 40], ['simmer', 30]]);
  assert.deepEqual(T('Печете във фурна на 180° 30 минути. Извадете тавата от фурната и оставете 1 час да изстине.'), [['oven', 30], ['rest', 60]]);
  // „метален шиш“ за проба не значи печене на жар: дългото готвене не държи готвача
  assert.deepEqual(T('Гответе 90 минути, докато метален шиш влиза лесно.').at(-1), ['simmer', 90]);
  assert.deepEqual(T('Размразете тестото в хладилник за една нощ.').at(-1), ['chill', 480]);
  assert.deepEqual(T('Омесете тестото. Ако е замразено, първо го размразете.').map(([k]) => k), ['active']);
  assert.deepEqual(T('Поставете съда във фурната.', 'Печете на 180° 45 минути.').filter(([k]) => k === 'oven'), [['oven', 45]]);
});
test('срок за безопасност не е време; „след 5 минути … и варете още“ се брои; затворената фурна – не', () => {
  assert.equal(textMinutes('Охлаждайте 20–30 минути. Приберете в рамките на 2 часа след приключване на готвенето.'), 30);
  const T = (text) => tasksOf(recipe('q', [{ text }])).filter((t) => t.kind !== 'preheat').map((t) => t.minutes).at(-1);
  assert.equal(T('Върнете бульона на тих огън. След 5 минути сложете картофите и варете още 15–20 минути.'), 20);
  assert.equal(T('Печете 15 минути на 200 °C, след това 25–30 минути на 180 °C. Не отваряйте фурната през първите 25 минути.'), 45);
});
test('времето на рецептата не се дава на всяка стъпка, а съхранението не е изчакване', () => {
  const t = tasksOf(recipe('w', [{ text: 'Оставете да престои покрито.' }, { text: 'Охладете в хладилник.' }, { text: 'Нарежете. Съхранявайте в хладилник до 3 дни.' }], { rest: 300 }));
  assert.deepEqual(t.map((x) => [x.kind, x.minutes, x.src]), [['rest', 30, 'guess'], ['chill', 270, 'recipe'], ['active', 10, 'guess']]);
  assert.equal(tasksOf(recipe('v', [{ text: 'Печете на 180° във фурната.' }], { cook: 45 })).at(-1).minutes, 45);
});
test('салата, основно и десерт за 19:00 с една фурна: двете температури не се застъпват', () => {
  const r = ok(schedule(state(1), NOON)), s = r.state;
  assert.equal(r.late, undefined);
  assert.equal(readyAt(s), SERVE);
  const [a0, a1] = span(s, 'main:1h'), [, a2] = span(s, 'main:1'), [b0] = span(s, 'dessert:1h'), [, b2] = span(s, 'dessert:1');
  assert.ok(b2 <= a0 || a2 <= b0, `${[a0, a1, a2, b0, b2].map((v) => v - DAY)}`);
  assert.deepEqual(problems(s.tasks, s.starts, s.res), []);
  // един готвач: ръчните задачи не се припокриват
  const hands = s.tasks.filter((t) => t.kind === 'active').map((t) => span(s, t.id)).sort((x, y) => x[0] - y[0]);
  hands.forEach((h, i) => assert.ok(!i || hands[i - 1][1] <= h[0]));
  for (const t of s.tasks) for (const p of t.after) assert.ok(span(s, p)[1] <= s.starts[t.id]);
});
test('конфликт на температури: с две фурни печенето е по-късно', () => {
  const one = ok(schedule({ ...state(1, [MAIN, recipe('b', [{ text: 'Печете на 160° във фурната 60 минути.' }])]) }, NOON));
  assert.ok(one.waits.some((w) => w.res === 'oven'));
  const two = ok(schedule({ ...state(2, [MAIN, recipe('b', [{ text: 'Печете на 160° във фурната 60 минути.' }])]) }, NOON));
  assert.ok(!two.waits.some((w) => w.res === 'oven'));
  assert.ok(two.state.starts['b:0'] > one.state.starts['b:0'] || two.state.starts['main:1'] > one.state.starts['main:1']);
  // еднаква температура дели една фурна
  const same = ok(schedule(state(1, [MAIN, recipe('c', [{ text: 'Печете на 200° във фурната 60 минути.' }])]), NOON));
  assert.ok(!same.waits.some((w) => w.res === 'oven' && w.id === 'c:0'));
});
test('невъзможен час: най-ранният постижим и причината; 0 фурни; цикъл', () => {
  const r = ok(schedule(state(1), SERVE - 60));
  assert.ok(r.late.earliest > SERVE);
  assert.equal(r.late.reason.kind, 'chain');
  assert.ok(r.late.reason.minutes >= 150);
  assert.ok(Math.min(...Object.values(r.state.starts)) >= SERVE - 60);
  assert.deepEqual(schedule(state(0), NOON), { ok: false, missing: 'oven' });
  const s = state(1, [SALAD]), c = edit(s, 'salad:0', { after: 'salad:1' }, NOON);
  assert.deepEqual([...findCycle(c.tasks)].sort(), ['salad:0', 'salad:1']);
  assert.equal(schedule(c, NOON).ok, false);
});
test('дългото изчакване води до начало предния ден', () => {
  const s = ok(schedule({ ...state(1, [recipe('n', [{ text: 'Мариновайте в хладилник 24 часа.' }, { text: 'Изпечете във фурна на 180° 30 минути.' }])]) }, DAY - 2 * 1440)).state;
  assert.ok(s.starts['n:0'] < DAY);
  assert.equal(readyAt(s), SERVE);
});
test('„Готово“, „Закъснявам“, преместване: променя се само оставащото', () => {
  let s = ok(schedule(state(1), NOON)).state;
  const order = [...s.tasks].sort((a, b) => s.starts[a.id] - s.starts[b.id]), first = order[0];
  s = start(s, first.id, s.starts[first.id]);
  const at = s.started[first.id];
  s = finish(s, first.id, at + first.minutes);
  const before = { ...s.starts }, oven = 'main:1';
  const l = late(s, at + first.minutes);
  assert.equal(l.starts[first.id], before[first.id]);
  for (const t of l.tasks) if (!(t.id in l.done)) assert.ok(l.starts[t.id] >= before[t.id] + 10, t.id);
  assert.equal(readyAt(l), SERVE + 10);
  assert.equal(l.tasks.find((t) => t.id === oven).minutes, s.tasks.find((t) => t.id === oven).minutes);
  // ръчна задача в ход се удължава, печенето – не
  let r = start(l, oven, l.starts[oven]);
  const r2 = late(r, r.started[oven] + 1);
  assert.equal(r2.tasks.find((t) => t.id === oven).minutes, 60);
  // приключено по-рано не дърпа останалото
  const early = finish(s, order[1].id, s.starts[order[1].id]);
  assert.equal(early.starts[order.at(-1).id], before[order.at(-1).id]);
  assert.equal(undone(early, order[1].id, NOON).done[order[1].id], undefined);
  const moved = moveTask(s, order.at(-1).id, -30, NOON);
  assert.ok(problems(moved.tasks, moved.starts, moved.res, new Map(Object.entries(moved.done))).length);
  assert.ok(s.log.some((e) => e.e === 'done') && l.log.at(-1).e === 'late');
});
test('промяна след започване: приключеното остава, останалото се подрежда наново', () => {
  let s = ok(schedule(state(1), NOON)).state;
  const first = [...s.tasks].sort((a, b) => s.starts[a.id] - s.starts[b.id])[0];
  s = finish(s, first.id, s.starts[first.id] + first.minutes);
  const now = s.done[first.id];
  const r = ok(replan(edit(s, 'main:1', { minutes: 90 }, now), now));
  assert.equal(r.state.done[first.id], now);
  assert.equal(r.state.starts[first.id], s.starts[first.id]);
  assert.equal(r.state.tasks.find((t) => t.id === 'main:1').src, 'user');
  for (const t of r.state.tasks) if (!(t.id in r.state.done)) assert.ok(r.state.starts[t.id] >= now);
  assert.deepEqual(problems(r.state.tasks, r.state.starts, r.state.res, new Map(Object.entries(r.state.done))), []);
});
test('запис и повреден запис', () => {
  const s = ok(schedule(state(1), NOON)).state;
  assert.deepEqual(readState(JSON.parse(JSON.stringify(s))).state, s);
  assert.equal(readState(null).damaged, true);
  assert.equal(readState(undefined).damaged, false);
  const bad = readState({ ...s, tasks: [...s.tasks, { id: '<x>', dish: 'main' }] });
  assert.equal(bad.damaged, true);
  assert.equal(bad.state.tasks.length, s.tasks.length);
});
test('planner: forward спазва заетите и release', () => {
  const t = [{ id: 'a', dish: 'd', step: 0, kind: 'active', minutes: 10, src: 'guess', after: [] }, { id: 'b', dish: 'd', step: 1, kind: 'active', minutes: 10, src: 'guess', after: [] }];
  const res = { cooks: 1, ovens: 1, burners: 1, vessels: 1 };
  assert.deepEqual(forward(t, res, { from: 0 }).starts, { a: 0, b: 10 });
  assert.deepEqual(Object.values(backward(t, 100, res).starts).sort(), [80, 90]);
  assert.equal(longestChain(t).minutes, 10);
});
