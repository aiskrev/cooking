// Регресия: името на съставката не повтаря количеството/мерната единица, които вече са в amount/unit.
// Преди поправката 91 английски рецепти показваха на живо „2 tbsp 2 tbsp mustard“ и „2 cloves 2 garlic cloves“.
// Тестът чете src/content/recipes и не променя нищо. Той ПАДА при повтаряне (виж негативния тест в края).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const ROOT = path.resolve(process.env.RECIPES_DIR || 'src/content/recipes');
const FR = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
const LEAD = /^(\d+\s+\d+\/\d+|\d+\s*[½¼¾]|\d+\/\d+|[½¼¾⅓⅔]|\d+(?:[.,]\d+)?)\s+\S/;

const value = (t) => {
  t = t.trim();
  if (FR[t] !== undefined) return FR[t];
  let m = t.match(/^(\d+)\s+(\d+)\/(\d+)$/); if (m) return +m[1] + +m[2] / +m[3];
  m = t.match(/^(\d+)\/(\d+)$/); if (m) return +m[1] / +m[2];
  m = t.match(/^(\d+)\s*([½¼¾])$/); if (m) return +m[1] + FR[m[2]];
  return parseFloat(t.replace(',', '.'));
};

/** Връща описание на проблема или null. Само за съставки с числово количество в amount. */
export function displayProblem(item) {
  if (item.amount === undefined || item.amount === null) return null; // количеството е само в името – няма повторение
  const name = String(item.name);
  const m = name.match(LEAD);
  if (m && Math.abs(value(m[1]) - Number(item.amount)) < 1e-9) return `името започва с количеството „${m[1]}“, което е и в amount=${item.amount}`;
  if (item.unit === 'clove' && /^garlic cloves?\b/i.test(name)) return 'името повтаря мерната единица clove („garlic cloves“)';
  return null;
}

const front = (file) => YAML.parse(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)[1]);
const slugs = fs.existsSync(ROOT) ? fs.readdirSync(ROOT).filter((s) => fs.statSync(path.join(ROOT, s)).isDirectory()).sort() : [];

test('няма рецепти за проверка → тестът не е валиден', () => assert.ok(slugs.length > 0));

for (const [lang, file] of [['bg', 'index.md'], ['en', 'index.en.md']]) {
  test(`${lang}: имената на съставките не повтарят количеството и единицата`, () => {
    const bad = [];
    for (const s of slugs) {
      const r = front(path.join(ROOT, s, file));
      for (const g of r.ingredients || []) for (const i of g.items || []) { const p = displayProblem(i); if (p) bad.push(`${s}: „${i.name}“ – ${p}`); }
    }
    assert.deepEqual(bad, [], `${bad.length} проблема:\n${bad.slice(0, 15).join('\n')}`);
  });
}

/** Количество само в името на БГ („500 мл олио за пържене“) трябва да има и в EN („500 ml oil for frying“). */
export function lostQuantity(bgItem, enItem) {
  if (bgItem.amount !== undefined && bgItem.amount !== null) return null;
  const bgLead = String(bgItem.name).match(LEAD);
  if (!bgLead || !enItem) return null;
  const enLead = String(enItem.name).match(LEAD);
  if (enLead && Math.abs(value(enLead[1]) - value(bgLead[1])) < 1e-9) return null;
  return `БГ „${bgItem.name}“ има количество в името, EN „${enItem.name}“ – не`;
}

test('en: количеството, записано в името на БГ съставка, не се губи в превода', () => {
  const bad = [];
  for (const s of slugs) {
    const items = (r) => (r.ingredients || []).flatMap((g) => g.items || []);
    const bg = items(front(path.join(ROOT, s, 'index.md')));
    const en = items(front(path.join(ROOT, s, 'index.en.md')));
    bg.forEach((b, i) => { const p = lostQuantity(b, en[i]); if (p) bad.push(`${s}: ${p}`); });
  }
  assert.deepEqual(bad, [], `${bad.length} проблема:\n${bad.slice(0, 15).join('\n')}`);
});

test('негативна проверка: детекторът за загубено количество', () => {
  assert.ok(lostQuantity({ name: '500 мл олио за пържене' }, { name: 'frying oil' }));
  assert.ok(lostQuantity({ name: '3 с. л. пудра захар' }, { name: '2 tbsp icing sugar' }));
  assert.equal(lostQuantity({ name: '500 мл олио за пържене' }, { name: '500 ml oil for frying' }), null);
  assert.equal(lostQuantity({ name: 'олио', amount: 500, unit: 'мл' }, { name: 'oil' }), null);
});

test('негативна проверка: детекторът улавя предишните дефекти', () => {
  assert.ok(displayProblem({ name: '2 tbsp mustard', amount: 2, unit: 'tbsp' }));
  assert.ok(displayProblem({ name: '1 rack of lamb', amount: 1 }));
  assert.ok(displayProblem({ name: '1 1/2 tsp salt', amount: 1.5, unit: 'tsp' }));
  assert.ok(displayProblem({ name: 'garlic cloves, lightly crushed', amount: 4, unit: 'clove' }));
  assert.equal(displayProblem({ name: '00 flour', amount: 300, unit: 'g' }), null);
  assert.equal(displayProblem({ name: '200 g yogurt, for serving' }), null);
  assert.equal(displayProblem({ name: 'mustard', amount: 2, unit: 'tbsp' }), null);
});
