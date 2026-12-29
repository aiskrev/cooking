// F13 „Сезонен кулинарен календар“: дати, Великден, ден в София, припокриване, колекции, резервна селекция, корекции, скриптът на страницата.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { applyOverrides, collect, dayNumber, isoOf, occurrence, orthodoxEaster, parseIso, parseOverride, periodOn, periodsOn, readOverrides, schedule, sofiaToday, windowFor } from '../src/lib/seasons/core.ts';
import { SEASON_SCRIPT } from '../src/lib/seasons/switch-script.mjs';

const DATA = JSON.parse(fs.readFileSync(new URL('../src/lib/seasons/periods.json', import.meta.url), 'utf8'));
const P = DATA.periods, by = Object.fromEntries(P.map((p) => [p.id, p]));
const on = (iso, periods = P) => periodOn(periods, parseIso(iso))?.id ?? null;

test('всички периоди от заданието, с приоритет, колекция, резервна селекция и датиран източник', () => {
  assert.deepEqual(P.map((p) => p.id), ['winter', 'trifon', 'spring', 'easter', 'georgi', 'summer', 'autumn', 'eve', 'christmas']);
  for (const p of P) {
    assert.ok(p.priority > 0 && p.slugs.length >= 3 && p.fallback.length >= 2 && p.sources.length, p.id);
    for (const s of p.sources) assert.match(DATA.sources[s]?.url ?? '', /^https:\/\//, s), assert.match(DATA.sources[s].checked, /^\d{4}-\d\d-\d\d$/);
  }
});

test('Великден: сверени години (timeanddate.com, officeholidays.com, проверени на 2026-12-26)', () => {
  const known = { 2021: '05-02', 2022: '04-24', 2023: '04-16', 2024: '05-05', 2025: '04-20', 2026: '04-12', 2027: '05-02', 2028: '04-16', 2029: '04-08', 2030: '04-28', 2031: '04-13' };
  for (const [y, md] of Object.entries(known)) assert.equal(isoOf(orthodoxEaster(+y)), `${y}-${md}`);
  assert.deepEqual(windowFor(by.easter, 2027).map(isoOf), ['2027-04-26', '2027-05-04']);
});

test('денят е в София, независимо от часовата зона: зимно и лятно часово време, полунощ, смяна на часа', () => {
  assert.equal(sofiaToday(Date.parse('2026-12-24T21:59:59Z')), '2026-12-24');
  assert.equal(sofiaToday(Date.parse('2026-12-24T22:00:00Z')), '2026-12-25'); // UTC+2
  assert.equal(sofiaToday(Date.parse('2027-05-31T20:59:59Z')), '2027-05-31');
  assert.equal(sofiaToday(Date.parse('2027-05-31T21:00:00Z')), '2027-06-01'); // UTC+3
  assert.equal(sofiaToday(Date.parse('2027-03-27T22:00:00Z')), '2027-03-28'); // нощта на преминаване към лятно време
  assert.equal(sofiaToday(Date.parse('2027-10-30T21:00:00Z')), '2027-10-31');
});

test('високосна година и смяна на годината', () => {
  assert.equal(on('2028-02-29'), 'winter'); assert.equal(on('2028-03-01'), 'spring');
  assert.equal(on('2027-02-28'), 'winter'); assert.equal(on('2027-03-01'), 'spring');
  assert.equal(on('2026-12-31'), 'christmas'); assert.equal(on('2027-01-01'), 'christmas'); assert.equal(on('2027-01-02'), 'winter');
  assert.deepEqual(windowFor(by.winter, 2027).map(isoOf), ['2027-12-01', '2028-02-29']);
  assert.deepEqual(occurrence(by.christmas, parseIso('2027-01-01')).map(isoOf), ['2026-12-25', '2027-01-01']);
  assert.equal(parseIso('2027-02-29'), null);
});

test('припокриване по приоритет и граници', () => {
  assert.equal(on('2027-01-31'), 'winter'); assert.equal(on('2027-02-01'), 'trifon'); assert.equal(on('2027-02-14'), 'trifon'); assert.equal(on('2027-02-15'), 'winter');
  assert.equal(on('2026-12-19'), 'winter'); assert.equal(on('2026-12-20'), 'eve'); assert.equal(on('2026-12-24'), 'eve'); assert.equal(on('2026-12-25'), 'christmas');
  assert.equal(on('2027-04-25'), 'spring'); assert.equal(on('2027-04-26'), 'easter'); assert.equal(on('2027-05-04'), 'easter');
  assert.equal(on('2027-05-05'), 'georgi'); assert.equal(on('2027-05-07'), 'spring');
  // 2024: Великден е 5 май – Гергьовден (6 май) е с по-висок приоритет от великденския период
  assert.deepEqual(periodsOn(P, parseIso('2024-05-06')).map((p) => p.id), ['georgi', 'easter', 'spring']);
  assert.equal(on('2024-05-07'), 'easter'); assert.equal(on('2027-09-01'), 'autumn');
});

test('всеки ден от 2026 до 2035 има период; разписанието съвпада с пресмятането ден по ден', () => {
  const list = schedule(P, 2026, 2035).split(',').map((x) => x.split(':'));
  let i = 0;
  for (let d = dayNumber(2026, 1, 1); d <= dayNumber(2035, 12, 31); d++) {
    while (list[i + 1] && list[i + 1][0] <= isoOf(d)) i++;
    const want = periodOn(P, d)?.id;
    assert.ok(want, isoOf(d)); assert.equal(list[i][1], want, isoOf(d));
  }
});

test('ръчна корекция: изключване, други дати, други рецепти; непълни дати се пренебрегват', () => {
  assert.equal(on('2027-02-05', applyOverrides(P, { trifon: { off: true } })), 'winter');
  const moved = applyOverrides(P, { trifon: { start: '02-10', end: '02-15' } });
  assert.equal(on('2027-02-05', moved), 'winter'); assert.equal(on('2027-02-15', moved), 'trifon');
  assert.equal(on('2027-02-05', applyOverrides(P, { trifon: { start: '02-10' } })), 'trifon');
  const items = ['a', 'b', 'c', 'd', 'e'].map((slug) => ({ slug, tags: slug === 'e' ? ['Зима', 'Коледа'] : ['зима'] }));
  const p = { ...by.winter, slugs: ['c'], fallback: [] };
  assert.deepEqual(collect(p, items).slugs, ['c', 'a', 'b', 'd']);
  assert.deepEqual(collect(p, items, { add: ['e'], remove: ['c'] }).slugs, ['e', 'a', 'b', 'd']);
  assert.equal(on('2027-07-01', P.map((x) => ({ ...x, off: true }))), null);
  assert.match(schedule(P.map((x) => ({ ...x, off: true })), 2027, 2027), /^2027-01-01:$/);
});

test('липсваща или празна колекция → резервна селекция; несъществуващ адрес не се показва', () => {
  const p = { ...by.easter, tags: ['няма такъв'], slugs: ['lipsva'], fallback: ['x', 'y'] };
  assert.deepEqual(collect(p, [{ slug: 'x', tags: [] }, { slug: 'y', tags: [] }]), { slugs: ['x', 'y'], fallback: true });
  assert.deepEqual(collect(p, []), { slugs: [], fallback: false });
});

test('проверка на входа на корекцията и повреден файл', () => {
  const known = new Set(['a', 'b']);
  assert.deepEqual(parseOverride({ off: 'on', start: '12-01', end: '01-05', add: 'a\n b, a', remove: '' }, known), { value: { off: true, start: '12-01', end: '01-05', add: ['a', 'b'] } });
  assert.deepEqual(parseOverride({}, known), { value: {} });
  for (const bad of [{ start: '12-01' }, { start: '13-01', end: '01-05' }, { start: '02-30', end: '03-01' }, { start: '1-1', end: '2-2' }]) assert.equal(parseOverride(bad, known).error, 'dates');
  assert.deepEqual(parseOverride({ add: '<script>' }, known), { error: 'slug', detail: '<script>' });
  assert.equal(parseOverride({ add: Array.from({ length: 41 }, (_, i) => `s${i}`) }, known).error, 'many');
  for (const bad of [null, 'x', { version: 2, periods: {} }, { version: 1 }]) assert.deepEqual(readOverrides(bad, ['winter']), {});
  assert.deepEqual(Object.keys(readOverrides({ version: 1, periods: { winter: { add: 5 }, nope: {} } }, ['winter'])), ['winter']);
});

// Скриптът на страницата, изпълнен с подменени часовник и DOM
function run(nowIso, scheduleText) {
  let now = Date.parse(nowIso), pending = null; const listeners = {};
  const mk = (attr, v) => ({ hidden: true, attrs: { [attr]: v }, getAttribute(k) { return this.attrs[k] ?? null; }, setAttribute(k, x) { this.attrs[k] = x; }, removeAttribute(k) { delete this.attrs[k]; } });
  const panels = ['eve', 'christmas', 'winter'].map((id) => mk('data-season-for', id));
  const root = { ...mk('data-season-schedule', scheduleText), hasAttribute: () => true, querySelectorAll: (s) => (s === '[data-season-for]' ? panels : []) };
  const document = { currentScript: { parentElement: root }, hidden: false, addEventListener: (n, f) => { listeners[n] = f; } };
  const Clock = class extends Date { static now() { return now; } };
  vm.runInNewContext(SEASON_SCRIPT, { document, Intl, Date: Clock, Math, addEventListener: () => {}, clearTimeout: () => {}, setTimeout: (f, ms) => { pending = { f, ms }; return 1; } });
  const shown = () => panels.filter((p) => !p.hidden).map((p) => p.attrs['data-season-for']);
  return { shown, root, get wait() { return pending.ms; }, tick() { now += pending.ms; pending.f(); }, sleep(ms) { now += ms; listeners.visibilitychange(); } };
}
test('скриптът: денят в София, смяна в полунощ без презареждане, събуждане, ден без период', () => {
  const list = schedule(P, 2026, 2028);
  const r = run('2026-12-24T21:59:00Z', list);
  assert.deepEqual(r.shown(), ['eve']); assert.equal(r.wait, 61_000);
  r.tick(); assert.deepEqual(r.shown(), ['christmas']); assert.ok(r.wait <= 3_600_000);
  r.sleep(9 * 86_400_000); assert.deepEqual(r.shown(), ['winter']);
  const none = run('2027-05-05T10:00:00Z', '2027-01-01:'); assert.equal(none.root.hidden, true); assert.deepEqual(none.shown(), []);
});
test('скриптът в нощта на лятното часово време стига точно до следващата полунощ', () => {
  const r = run('2027-03-27T21:30:00Z', '2027-03-27:eve,2027-03-29:christmas'); // 23:30 на 27 март; 28 март е 23 часа
  for (let i = 0; i < 60 && !r.shown().includes('christmas'); i++) r.tick();
  assert.equal(sofiaToday(Date.parse('2027-03-28T21:00:00Z')), '2027-03-29');
  assert.deepEqual(r.shown(), ['christmas']);
});

// Съдържанието: адресите в periods.json съществуват, колекциите не са празни, постната трапеза остава постна
const DIR = new URL('../src/content/recipes/', import.meta.url);
const ITEMS = fs.readdirSync(DIR).flatMap((slug) => {
  const f = new URL(`${slug}/index.md`, DIR); if (!fs.existsSync(f)) return [];
  const text = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), head = text.split('\n---')[0];
  if (/^publication:\s*"?(draft|archived)/m.test(head)) return [];
  const tags = (/^tags:\s*(\[.*\]|(?:\n\s+-.*)+)/m.exec(head)?.[1] ?? '').split(/\n|,/).map((s) => s.replace(/^\s*-\s*|[\[\]"']/g, '').trim()).filter(Boolean);
  return [{ slug, tags, ingredients: text.split('\ningredients:')[1]?.split('\nsteps:')[0] ?? '' }];
});
test('съдържание: всеки адрес съществува и всеки период има поне 3 рецепти без резервна селекция', () => {
  const known = new Set(ITEMS.map((i) => i.slug));
  for (const p of P) {
    assert.deepEqual([...p.slugs, ...p.fallback].filter((s) => !known.has(s)), [], p.id);
    const c = collect(p, ITEMS); assert.ok(c.slugs.length >= 3 && !c.fallback, p.id);
  }
});
test('Бъдни вечер: само постни ястия (без месо, риба, яйца и млечни)', () => {
  const animal = /name:\s*"?[^"\n,}]*(свинск|телешк|говежд|агнешк|пилешк|пиле |кокош|пуйк|патиц|кайма|бекон|шунка|наденица|суджук|риба|сьомга|скарид|яйц|жълтък|белтък|прясно мляко|кисело мляко|сирене|кашкавал|краве|сметана)/i;
  for (const p of [...by.eve.slugs, ...by.eve.fallback]) assert.doesNotMatch(ITEMS.find((i) => i.slug === p).ingredients, animal, p);
});
