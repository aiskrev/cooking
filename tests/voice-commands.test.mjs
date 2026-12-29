// F10: разбор на гласовите команди и филтърът пред тях. Проверява само ТЕКСТ – не доказва, че браузърът разпознава гласа (F10.12).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCommand, parseDuration, normalize } from '../src/lib/voice/commands.ts';
import { createGate } from '../src/lib/voice/gate.ts';
import { pickVoice, chunks } from '../src/lib/voice/speech.ts';

const is = (lang, text, want, conf) => assert.deepEqual(parseCommand(text, lang, conf), want, `${lang}: ${text}`);

test('български команди', () => {
  for (const [t, a] of [['Следваща стъпка.', 'next'], ['следващата', 'next'], ['напред', 'next'], ['моля, следваща стъпка', 'next'], ['предишна стъпка', 'prev'], ['назад', 'prev'], ['върни се', 'prev'],
    ['повтори', 'repeat'], ['още веднъж', 'repeat'], ['прочети', 'read'], ['прочети ми стъпката', 'read'], ['покажи продуктите', 'ingredients'], ['съставки', 'ingredients'], ['скрий продуктите', 'ingredients-hide'],
    ['пусни таймера', 'timer-start'], ['стартирай таймер', 'timer-start'], ['продължи таймера', 'timer-start'], ['пауза', 'timer-pause'], ['сложи таймера на пауза', 'timer-pause'],
    ['отмени таймера', 'timer-reset'], ['нулирай таймера', 'timer-reset'], ['да', 'yes'], ['не', 'no']]) is('bg', t, { action: a });
});
test('английски команди', () => {
  for (const [t, a] of [['Next step', 'next'], ['next', 'next'], ['go to the next step', 'next'], ['previous step', 'prev'], ['go back', 'prev'], ['repeat', 'repeat'], ['say that again', 'repeat'],
    ['read the step', 'read'], ['read it aloud', 'read'], ['show me the ingredients', 'ingredients'], ['hide ingredients', 'ingredients-hide'], ['start the timer', 'timer-start'], ['resume timer', 'timer-start'],
    ['pause the timer', 'timer-pause'], ['cancel the timer', 'timer-reset'], ['yes', 'yes'], ['no', 'no']]) is('en', t, { action: a });
});
test('минути с цифри и с думи', () => {
  for (const [t, m] of [['10 минути', 10], ['10 мин.', 10], ['десет минути', 10], ['двайсет и пет минути', 25], ['двадесет и пет минути', 25], ['половин час', 30], ['час и половина', 90], ['един час и половина', 90],
    ['два часа и половина', 150], ['1,5 часа', 90], ['четвърт час', 15], ['един час и двайсет минути', 80], ['1 час и 20 минути', 80], ['минута и половина', 1.5], ['30 секунди', 0.5], ['сто и двайсет минути', 120], ['час', 60]])
    assert.deepEqual(parseDuration(t, 'bg'), { minutes: m, unit: true }, t);
  for (const [t, m] of [['10 minutes', 10], ['ten minutes', 10], ['twenty five minutes', 25], ['twenty-five minutes', 25], ['half an hour', 30], ['a half hour', 30], ['an hour and a half', 90], ['one and a half hours', 90],
    ['1.5 hours', 90], ['a quarter of an hour', 15], ['one hour and twenty minutes', 80], ['1 hour 20 minutes', 80], ['90 seconds', 1.5], ['one hundred and twenty minutes', 120], ['45mins', 45]])
    assert.deepEqual(parseDuration(t, 'en'), { minutes: m, unit: true }, t);
  is('bg', 'пусни таймер за двайсет и пет минути', { action: 'timer-start', minutes: 25 });
  is('bg', 'таймер 10 минути', { action: 'timer-start', minutes: 10 });
  is('bg', 'засечи половин час', { action: 'timer-start', minutes: 30 });
  is('en', 'set a timer for twenty five minutes', { action: 'timer-start', minutes: 25 });
  is('en', 'half an hour timer', { action: 'timer-start', minutes: 30 });
  is('en', 'start timer for an hour and a half', { action: 'timer-start', minutes: 90 });
});
test('невъзможно време не е команда', () => {
  for (const t of ['0 минути', '2000 минути', 'десет години', 'минути десет пет', 'пет шест']) assert.equal(parseDuration(t, 'bg'), null, t);
  is('bg', 'пусни таймер за 5000 часа', null);
});
test('двусмислено или несигурно → потвърждение', () => {
  is('bg', 'спри таймера', { action: 'timer-pause', confirm: true });
  is('bg', 'стоп', { action: 'timer-pause', confirm: true });
  is('bg', 'продължи', { action: 'next', confirm: true });
  is('bg', 'таймер', { action: 'timer-start', confirm: true });
  is('bg', 'пусни таймер за десет', { action: 'timer-start', minutes: 10, confirm: true });
  is('bg', 'виж следваща стъпка', { action: 'next', confirm: true });
  is('bg', 'следваща стъпка', { action: 'next', confirm: true }, 0.3);
  is('bg', 'следваща стъпка', { action: 'next' }, 0.9);
  is('en', 'stop', { action: 'timer-pause', confirm: true });
  is('en', 'um next step then', { action: 'next', confirm: true });
  is('en', 'next step', { action: 'next', confirm: true }, 0.4);
});
test('шум, обикновен разговор, отрицание и чужд език не изпълняват нищо', () => {
  for (const t of ['', '   ', 'аааа', 'мамо къде е солта', 'следващата седмица ще готвя пак това с децата', 'не искам следваща стъпка', 'без таймер сега', 'пусни музиката', 'пусни', 'next step', 'start the timer', 'weiter bitte'])
    is('bg', t, null);
  for (const t of ['hmm', 'what a lovely day', "don't go to the next step", 'start', 'the next week we will cook this again with friends', 'следваща стъпка', 'пусни таймера', 'siguiente paso']) is('en', t, null);
});
test('нормализиране', () => assert.equal(normalize('  Таймер, 1,5 ЧАСА! '), 'таймер 1.5 часа'));
test('повторен резултат се приема веднъж; след пауза – пак', () => {
  const g = createGate();
  assert.equal(g.accept('Следваща стъпка', 1000), true);
  assert.equal(g.accept('следваща стъпка.', 1200), false);
  assert.equal(g.accept('следваща стъпка', 2900), false, 'поредица от повторения не минава');
  assert.equal(g.accept('следваща стъпка', 6000), true);
  assert.equal(g.accept('назад', 6100), true);
  g.reset();
  assert.equal(g.accept('назад', 6200), true);
});
test('докато сайтът чете и кратко след това нищо не минава', () => {
  const g = createGate();
  g.speaking(true, 0);
  assert.equal(g.accept('следваща стъпка', 500), false);
  g.speaking(false, 1000);
  assert.equal(g.accept('следваща стъпка', 1500), false);
  assert.equal(g.accept('следваща стъпка', 1900), true);
});

test('гласът за четене: само на езика на страницата, първо този на устройството', () => {
  const v = [{ lang: 'en-US', localService: false }, { lang: 'bg-BG', localService: false, name: 'r' }, { lang: 'bg_BG', localService: true, name: 'l' }, { lang: 'de-DE', localService: true }];
  assert.equal(pickVoice(v, 'bg').name, 'l');
  assert.equal(pickVoice(v, 'en').lang, 'en-US');
  assert.equal(pickVoice([{ lang: 'ru-RU' }], 'bg'), null);
  assert.equal(pickVoice([], 'en'), null);
});
test('дълъг текст се чете на части без загуба на думи', () => {
  const text = 'Първо изречение. Второ! ' + 'дума '.repeat(100) + '\nНов ред';
  const parts = chunks(text, 80);
  assert.ok(parts.every((p) => p.length <= 80));
  assert.equal(parts.join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '));
  assert.deepEqual(chunks('  '), []);
});

test('текстовете на гласа имат едни и същи ключове на двата езика', () => {
  const src = readFileSync(new URL('../src/i18n/features/voice.ts', import.meta.url), 'utf8').replace(/\r/g, '');
  const keys = (from, to) => [...src.slice(from, to).matchAll(/(?:^\s+|, )'([a-z][a-zA-Z.\-]*)':/gm)].map((m) => m[1]).sort();
  const bg = src.indexOf('  bg: {'), en = src.indexOf('  en: {');
  assert.ok(keys(bg, en).length > 40);
  assert.deepEqual(keys(en, src.length), keys(bg, en));
});
