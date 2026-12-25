import { fold, foldExact, fromLatin } from '../src/core/text.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ingredientLine } from '../src/shared/quantities.ts';
import { rows, asText, type Batch } from '../src/core/shopping.ts';
import * as T from '../src/core/timers.ts';
import { parseLink } from '../src/core/links.ts';
import { ftsQuery, haveMatch, matches, pantry, searchText, toggle } from '../src/core/search.ts';
import { homeAt, onlyAvailable } from '../src/core/home.ts';
import { parseDetail, parseIndex, parseManifest, type Ingredient, type Summary } from '../src/core/contract.ts';

const flour: Ingredient = { a: 500, u: 'г', n: 'брашно', s: true, k: 'брашно' };
const batch = (id: string, items: Ingredient[], servings = 4, base = 4, portions = 1, en?: Ingredient[]): Batch =>
  ({ id, recipeId: id, servings, base, portions, titles: { bg: id, en: `${id}-en` }, lines: { bg: items, ...(en ? { en } : {}) } });
const texts = (b: Batch[], l: 'bg' | 'en' = 'bg') => rows(b, [], {}, l).map((r) => r.text);

test('порции: 4 → 6 → 2 → 4 връща точно оригинала', () => {
  const i: Ingredient = { a: 333, u: 'г', n: 'сирене', s: true };
  const at = (n: number) => ingredientLine('bg', i, n / 4);
  assert.equal(at(4), '333 г сирене');
  assert.equal(at(6), '500 г сирене');
  assert.equal(at(2), '170 г сирене');
  assert.equal(at(4), '333 г сирене');
  assert.equal(ingredientLine('bg', { n: 'сол', o: 'на вкус', s: false }, 3), 'сол (на вкус)');
  assert.equal(ingredientLine('bg', { a: 50, u: 'мл', n: 'олио', s: false }, 3), '50 мл олио');
  assert.equal(ingredientLine('en', { a: 1, u: 'clove', n: 'garlic', s: true }, 2), '2 cloves garlic');
});

test('списък: 500 г + 0,5 кг = 1 кг, но не г с мл и не различни продукти', () => {
  assert.deepEqual(texts([batch('a', [flour]), batch('b', [{ ...flour, a: 0.5, u: 'кг' }])]), ['1 кг брашно']);
  assert.deepEqual(texts([batch('a', [flour]), batch('b', [{ ...flour, a: 250, u: 'мл' }])]), ['500 г брашно', '250 мл брашно']);
  assert.deepEqual(texts([batch('a', [flour]), batch('b', [{ ...flour, n: 'брашно', o: 'пълнозърнесто', k: 'брашно (пълнозърнесто)' }])]), ['500 г брашно', '500 г брашно (пълнозърнесто)']);
  assert.deepEqual(texts([batch('a', [{ a: 2, n: 'яйца', s: true, k: 'яйца' }]), batch('b', [{ a: 3, n: 'жълтъци', s: true, k: 'жълтъци' }])]), ['2 яйца', '3 жълтъци']);
  assert.deepEqual(texts([batch('a', [flour]), batch('b', [{ ...flour, a: 750 }])]), ['1,25 кг брашно']);
});
test('списък: без количество или ключ редовете остават отделни; махната рецепта маха само своя принос', () => {
  const salt: Ingredient = { n: 'сол', s: false, k: 'сол' };
  assert.equal(texts([batch('a', [salt]), batch('b', [salt])]).length, 2);
  const a = batch('a', [flour]), b = batch('b', [{ ...flour, a: 200 }]);
  assert.deepEqual(texts([a, b]), ['700 г брашно']);
  assert.deepEqual(texts([b]), ['200 г брашно']);
  assert.deepEqual(texts([batch('a', [flour], 6, 4, 2)]), ['1,5 кг брашно'].map((x) => x.replace('1,5', '1½')));
});
test('списък: един продукт на двата езика е един ред с един ключ; редакцията остава', () => {
  const en: Ingredient = { a: 500, u: 'g', n: 'flour', s: true, k: 'брашно' };
  const two = [batch('a', [flour], 4, 4, 1, [en]), batch('b', [flour], 4, 4, 1, [en])];
  assert.deepEqual(texts(two, 'en'), ['1 kg flour']);
  assert.equal(rows(two, [], {}, 'en')[0].key, rows(two, [], {}, 'bg')[0].key);
  const key = rows(two, [], {}, 'bg')[0].key;
  const r = rows([{ ...two[0], servings: 8 }, two[1]], [{ id: '1', text: 'хляб' }], { [key]: { text: 'брашно тип 500' } }, 'bg');
  assert.deepEqual(r.map((x) => x.text), ['брашно тип 500', 'хляб']);
  assert.equal(asText('Списък', r, new Set(['m:1'])), 'Списък\n\n• брашно тип 500');
});

test('таймери: остатъкът идва от крайния момент; пауза, рестарт и еднократно изтичане', () => {
  const t = T.start({ id: '1', label: 'x', durationMs: 600_000 }, 0);
  assert.equal(T.remaining(t, 240_000), 360_000);
  const p = T.pause(t, 240_000);
  assert.equal(T.remaining(p, 9e9), 360_000);
  const r = T.resume(p, 1_000_000);
  assert.equal(r.endsAt, 1_360_000);
  const saved = JSON.parse(JSON.stringify([r, T.start({ id: '2', label: 'y', durationMs: 5000 }, 1_000_000)]));
  const once = T.settle(saved, 1_100_000);
  assert.deepEqual(once.finished.map((x) => x.id), ['2']);
  assert.equal(T.settle(once.timers, 1_200_000).finished.length, 0);
  assert.equal(T.remaining(t, -50_000), 600_000, 'часовникът върнат назад не удължава таймера');
  assert.equal(T.clock(3_661_000), '1:01:01');
});

test('край на таймер пред очите: звук веднага, но без повторение на вече показано известие', () => {
  const t = T.start({ id: '1', label: 'x', durationMs: 60_000 }, 0);
  const n = { ...t, notificationId: 'a' };
  assert.deepEqual(T.alertFor(n, 60_400, true), { show: true, sound: true }, 'системата още бави известието');
  assert.deepEqual(T.alertFor(n, 60_400, false), { show: true, sound: false }, 'точното известие вече е прозвучало');
  assert.deepEqual(T.alertFor(n, 300_000, false), { show: false, sound: false }, 'връщане по-късно: вече е съобщено');
  assert.deepEqual(T.alertFor(n, 90_000, true), { show: true, sound: true }, 'връщане преди забавеното известие');
  assert.deepEqual(T.alertFor(t, 300_000, false), { show: true, sound: true }, 'без разрешение за известия');
});

test('връзки: само нашият сайт, валиден адрес и стъпка', () => {
  const h = ['recipes.ai-commercestudio.com'], b = 'https://recipes.ai-commercestudio.com';
  assert.deepEqual(parseLink(`${b}/bg/recepti/banitsa-sas-sirene/#stapka-3`, h), { locale: 'bg', id: 'banitsa-sas-sirene', step: 3 });
  assert.deepEqual(parseLink(`${b}/en/recipes/tikvenik/`, h), { locale: 'en', id: 'tikvenik' });
  for (const bad of ['http://recipes.ai-commercestudio.com/bg/recepti/a/', 'https://evil.com/bg/recepti/a/', `${b}/bg/recepti/../x/`, `${b}/bg/kategorii/a/`, `${b}@evil.com/bg/recepti/a/`]) assert.equal(parseLink(bad, h), null, bad);
  assert.equal(parseLink(`${b}/bg/recepti/a/#stapka-0`, h)?.step, undefined);
});

const sum = (id: string, over: Partial<Summary> = {}): Summary => ({
  id, title: id, description: 'd', url: `/bg/recepti/${id}/`, category: 'Супи', type: 'supi', collection: 'traditional', minutes: 30, servings: 4, date: '2026-01-01',
  tags: [], facets: { dish: ['soup'] }, ingredients: ['картофи', 'лук', 'сол'], steps: 1, photos: 0,
  detail: { url: `/mobile/v1/bg/recipes/${id}.${'a'.repeat(16)}.json`, bytes: 10, sha256: 'a'.repeat(64) }, ...over });

test('търсене: представки, кавички, синоними и безопасна заявка', () => {
  assert.equal(ftsQuery('  „Баница“  СЪС-сирене '), '"баница"* AND "със"* AND "сирене"*');
  assert.equal(ftsQuery('" OR 1'), '"or"* AND "1"*');
  assert.equal(ftsQuery('  - '), null);
  assert.equal(ftsQuery('домат', [['домат', 'tomato']]), '("домат"* OR "tomato"*)');
  assert.match(searchText(sum('banitsa-sas-sirene')).rest, /banitsa sas sirene/);
  const f = toggle(toggle({}, 'dish', 'soup'), 'time', 't1');
  assert.equal(matches(sum('a'), f), false);
  assert.equal(matches(sum('a', { facets: { dish: ['soup'], time: ['t1'] } }), f), true);
});
test('какво имам вкъщи: частичното съвпадение не се брои за намерено', () => {
  assert.equal(haveMatch('картофи', 'картофи'), 'yes');
  assert.equal(haveMatch('кокосово мляко', 'мляко'), 'maybe');
  assert.equal(haveMatch('лукова супа', 'лук'), 'no');
  const [p] = pantry([sum('a', { ingredients: ['картофи', 'кокосово мляко', 'лук', 'сол'] })], ['картофи', 'мляко']);
  assert.deepEqual([p.found, p.unsure, p.missing], [['картофи'], ['кокосово мляко'], ['лук']]);
  // празен избор, нулев резултат, главни букви, няколко думи и смяна на езика
  assert.deepEqual(pantry([sum('a')], []), []);
  assert.deepEqual(pantry([sum('a')], ['ананас']), []);
  assert.deepEqual(pantry([sum('a', { ingredients: ['Кисело мляко'] })], ['КИСЕЛО  мляко'])[0].found, ['Кисело мляко']);
  const same = [['яйце', 'яйца', 'egg', 'eggs'], ['телешко', 'говеждо', 'beef', 'veal']];
  const en = sum('a', { ingredients: ['eggs', 'flour'] });
  assert.deepEqual(pantry([en], ['яйца']), [], 'без синоними друг език не се познава');
  assert.deepEqual([pantry([en], ['яйца'], same)[0].unsure, pantry([en], ['eggs'], same)[0].found], [['eggs'], ['eggs']]);
  assert.deepEqual(pantry([sum('a', { ingredients: ['телешко филе'] })], ['говеждо'], same)[0].unsure, ['телешко филе'], 'сродно, но не същото');
});

const home = { hero: ['a', 'b', 'c'], featured: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], traditional: { main: ['a', 'b'], other: ['c', 'd'] }, traditionalGrid: [], fine: [], latest: [], christmas: { intlxmas: ['e', 'f'], bgxmas: ['g', 'h'] }, types: ['supi', 'deserti', 'garnituri'] };
test('начален екран: смяна точно на границите 12:30 и 13:00 UTC', () => {
  const list = 'abcdefgh'.split('').map((x) => sum(x));
  const at = (s: string) => homeAt(home, list, Date.parse(`2026-12-24T${s}Z`));
  const [x, y] = [at('12:29:59.999'), at('12:30:00')];
  assert.notEqual(x.hero, y.hero); assert.notDeepEqual(x.christmas, y.christmas); assert.deepEqual(x.featured, y.featured);
  const [z, w] = [at('12:59:59.999'), at('13:00:00')];
  assert.notDeepEqual(z.featured, w.featured); assert.deepEqual(y, z);
  assert.ok(w.christmas.find((c) => c.key === 'bgxmas' && ['g', 'h'].includes(c.id)));
  assert.deepEqual(onlyAvailable(['a', 'b'], (id) => id !== 'b', ['a', 'b', 'c']), ['a', 'c']);
  // плочките по вид ястие: редът на сайта; вид без рецепта за началния екран се пропуска
  const typed = list.map((r, i) => ({ ...r, type: i === 0 ? 'deserti' : 'supi' }));
  assert.deepEqual(homeAt(home, typed, Date.parse('2026-12-24T12:00:00Z')).types.map((x) => x.type), ['supi', 'deserti']);
});

test('договор: грешен отпечатък, чужд адрес, повторен или липсващ идентификатор се отхвърлят', () => {
  const ref = (l: string) => ({ url: `/mobile/v1/${l}/index.${'b'.repeat(16)}.json`, bytes: 5, sha256: 'b'.repeat(64) });
  const m = { schemaVersion: 1, minSchemaVersion: 1, releaseId: 'x', generatedAt: '2026-12-24T10:00:00.000Z', locales: { bg: { count: 1, index: ref('bg') }, en: { count: 1, index: ref('en') } } };
  assert.equal(parseManifest(m).locales.bg.count, 1);
  assert.throws(() => parseManifest({ ...m, minSchemaVersion: 2 }), /unsupported-schema/);
  for (const generatedAt of ['y', '', '9999', '2026-13-45T10:00:00Z', null, undefined]) assert.throws(() => parseManifest({ ...m, generatedAt }), /дата/, String(generatedAt));
  assert.throws(() => parseManifest({ ...m, locales: { ...m.locales, en: { count: 1, index: { ...ref('en'), url: 'https://evil.com/x' } } } }), /адрес/);
  const none = { hero: [], featured: [], traditional: { main: [], other: [] }, traditionalGrid: [], fine: [], latest: [], christmas: {}, types: [] };
  const ix = (recipes: Summary[], h: unknown = none) => ({ schemaVersion: 1, locale: 'bg', facets: [], aliases: [], home: h, recipes });
  assert.equal(parseIndex(ix([sum('a')]), 'bg', 1).recipes.length, 1);
  assert.throws(() => parseIndex(ix([sum('a'), sum('a')]), 'bg', 2), /повторен/);
  assert.throws(() => parseIndex(ix([sum('a')]), 'bg', 2), /вместо 2/);
  assert.throws(() => parseIndex(ix([sum('a')], { ...none, hero: ['z'] }), 'bg', 1), /непозната/);
  assert.throws(() => parseIndex(ix([sum('a', { image: ['/_astro/../x.webp', 1, 1] })]), 'bg', 1), /снимка/);
  assert.throws(() => parseDetail({ id: 'a', locale: 'bg', schemaVersion: 1, title: 'a', servings: 4, time: { prep: 1, cook: 1, rest: 0 }, photos: [], ingredients: [], steps: [{ n: 2, text: 'x' }] }, 'a', 'bg'), /номер/);
});

test('текст: бързото сравняване дава същото като точното', () => {
  for (const s of ['', '  Баница — със СИРЕНЕ! ', '„Луда вода“ (аква пацца)', 'Ѝ и ѝ', 'Crème FRAÎCHE & co', 'и\u0300', '1½ ч.л.\u00a0сол', 'Pâté-en-croûte', 'Ñoquis', 'Żurek', "l'été", '½ - ¼', 'a\u2009b', '180 °C'])
    assert.equal(fold(s), foldExact(s), JSON.stringify(s));
});

test('какво имам вкъщи: латиница става кирилица, друг текст не се пипа', () => {
  assert.equal(fromLatin('tikva'), 'тиква'); assert.equal(fromLatin('Kiselo zele'), 'кисело зеле'); assert.equal(fromLatin('cheren drob'), 'черен дроб');
  assert.equal(fromLatin('тиква'), 'тиква'); assert.equal(fromLatin('crème'), 'crème');
});
