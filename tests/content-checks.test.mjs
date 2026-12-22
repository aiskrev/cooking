// Проверките на рецептите хващат вкарани повреди (AUD-CNT-03, AUD-CNT-04). Всяка повреда е във временно копие на една рецепта.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { coreTempNeed, coreTempGiven } from '../src/lib/food-safety.mjs';
import { degrees, minutes } from '../scripts/lib/translation.mjs';

const SRC = new URL('../src/content/recipes/tarator/', import.meta.url);
const ROOT = new URL('../', import.meta.url);
function withCopy(change) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-')), r = path.join(dir, 'tarator');
  fs.cpSync(SRC, r, { recursive: true });
  for (const [file, fn] of Object.entries(change)) { const p = path.join(r, file); fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'))); }
  const run = (args) => { const x = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' }); return { rc: x.status, out: x.stdout + x.stderr }; };
  const out = { validate: run(['scripts/validate-recipes.mjs', dir]), translations: run(['scripts/translations.mjs', 'check', '--content', dir]) };
  fs.rmSync(dir, { recursive: true, force: true });
  return out;
}
const firstStepText = (s, fn) => s.replace(/(\nsteps:\n\s+- (?:title: [^\n]*\n\s+)?text: )([^\n]*)/, (_, a, t) => a + fn(t));

test('без повреда: и двете проверки минават', () => {
  const r = withCopy({});
  assert.equal(r.validate.rc, 0, r.validate.out); assert.equal(r.translations.rc, 0, r.translations.out);
});

test('отрицателно или дробно време е грешка', () => {
  for (const v of ['-5', '2.5', '"двадесет"']) {
    const r = withCopy({ 'index.md': (s) => s.replace(/^prepTime: .*$/m, `prepTime: ${v}`), 'index.en.md': (s) => s.replace(/^prepTime: .*$/m, `prepTime: ${v}`) });
    assert.equal(r.validate.rc, 1, v); assert.match(r.validate.out, /невалидно време „prepTime“/);
  }
});

test('кирилица в английското заглавие е грешка', () => {
  const r = withCopy({ 'index.en.md': (s) => s.replace(/^title: (.*)$/m, 'title: $1 Таратор') });
  assert.equal(r.translations.rc, 1); assert.match(r.translations.out, /кирилица в английското заглавие/);
});

test('друга температура или други минути в английската стъпка се отбелязват', () => {
  const r = withCopy({ 'index.md': (s) => firstStepText(s, (t) => t.replace(/"?$/, (q) => ` Фурната е на 180 °C за 12 минути.${q}`)), 'index.en.md': (s) => firstStepText(s, (t) => t.replace(/"?$/, (q) => ` The oven is at 200 °C for 15 minutes.${q}`)) });
  assert.match(r.translations.out, /°C се различават \(bg: 180; en: 200\)/);
  assert.match(r.translations.out, /минути се различават \(bg: 12; en: 15\)/);
});

test('числа от текста: диапазони, поредни и двата езика', () => {
  assert.equal(degrees('Загрейте на 170–180 °C, после 200°C.'), '170, 180, 200');
  assert.equal(minutes('след 16–18 минути, на 10-ата минута', 'bg'), '10, 16, 18');
  assert.equal(minutes('after 10 minutes, then 16 to 18 mins', 'en'), '10, 16, 18');
  assert.equal(degrees('при 180 °F'), '');
});

test('птиче и кайма: нужда от вътрешна температура и признаци за нея', () => {
  const r = (items, text) => ({ ingredients: [{ items: items.map((name) => ({ name })) }], steps: [{ text }] });
  assert.equal(coreTempNeed(r(['пилешки бутчета', 'сол'], '')), 'птиче месо');
  assert.equal(coreTempNeed(r(['телешка кайма'], '')), 'кайма');
  assert.equal(coreTempNeed(r(['патешки гърди'], '')), '', 'патешките гърди се сервират и розови');
  assert.equal(coreTempNeed(r(['пилешки бульон', 'ориз'], '')), '');
  assert.equal(coreTempGiven(r(['пиле'], 'Печете, докато достигне 75 °C в най-дебелата част.')), true);
  assert.equal(coreTempGiven(r(['пиле'], 'Печете при 200 °C във фурна 40 минути.')), false, 'температурата на фурната не стига');
  assert.equal(coreTempGiven(r(['пиле'], 'Готово е, когато сокът е бистър.')), true);
});
