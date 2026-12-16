// Модулни тестове: кои рецепти влизат в „Коледна трапеза“. Пускане: node --test tests/christmas.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { isChristmas } from '../src/lib/christmas.ts';

const r = (title, ...tags) => ({ title, tags });

test('етикет „Коледа“, без значение от главни букви', () => {
  for (const tag of ['Коледа', 'коледа', 'КОЛЕДА', ' коледа ', 'коледно']) assert.ok(isChristmas(r('Печена патица', tag)), tag);
});

test('без етикет: коледна дума в името', () => {
  for (const t of ['Коледна пуйка с кестени', 'Скандинавска коледна патица', 'Коледен фазан', 'Коледни курабии', 'Коледно руло', 'Пуйка за Коледа', 'Щолен („Коледен хляб“)', 'Коледните сладки'])
    assert.ok(isChristmas(r(t, 'зима')), t);
});

test('останалите рецепти не влизат', () => {
  for (const x of [r('Печена пуйка', 'празнично', 'зима'), r('Козунак', 'Великден'), r('Хляб на коледаря'), r('Агнешко по гергьовски', 'Гергьовден')]) assert.ok(!isChristmas(x), x.title);
});
