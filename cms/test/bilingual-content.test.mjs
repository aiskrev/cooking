// Двуезична цялост на съдържанието: всяка рецепта има пълен български и английски вариант,
// езиците не са размесени, а мерните единици са по правилата на езика.
// Тестът само чете src/content/recipes (нищо не променя) и не измисля данни.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const ROOT = path.resolve(process.env.RECIPES_DIR || 'src/content/recipes');
const CYR = /[Ѐ-ӿ]/;
const LATIN_MEASURE = /^(g|kg|ml|l|L|cl|tbsp|tsp|oz|lb)$/;   // не са позволени в BG
const CYR_MEASURE = /[Ѐ-ӿ]/;                          // кирилица не е позволена в единиците на EN

const front = (file) => {
  const t = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = t.match(/^---\n([\s\S]*?)\n---/);
  assert.ok(m, `${file}: няма frontmatter`);
  return YAML.parse(m[1]);
};
const txt = (v) => (typeof v === 'string' ? v : v?.text ?? '');
const items = (r) => (r.ingredients || []).flatMap((g) => g.items || []);

const slugs = fs.existsSync(ROOT)
  ? fs.readdirSync(ROOT).filter((s) => fs.statSync(path.join(ROOT, s)).isDirectory()).sort()
  : [];

test('съдържанието е налично', () => {
  assert.ok(slugs.length > 0, `няма рецепти в ${ROOT}`);
});

test('всяка рецепта има пълни български и английски полета', () => {
  const bad = [];
  for (const s of slugs) {
    const bgFile = path.join(ROOT, s, 'index.md');
    const enFile = path.join(ROOT, s, 'index.en.md');
    if (!fs.existsSync(bgFile) || !fs.existsSync(enFile)) { bad.push(`${s}: липсва файл за език`); continue; }
    const bg = front(bgFile), en = front(enFile);
    for (const k of ['title', 'description', 'intro']) {
      if (!String(bg[k] || '').trim()) bad.push(`${s}: BG ${k} е празно`);
      if (!String(en[k] || '').trim()) bad.push(`${s}: EN ${k} е празно`);
    }
    if (!(bg.steps || []).length) bad.push(`${s}: BG без стъпки`);
    if (!(en.steps || []).length) bad.push(`${s}: EN без стъпки`);
    if (items(bg).length !== items(en).length) bad.push(`${s}: различен брой съставки BG ${items(bg).length} / EN ${items(en).length}`);
    if ((bg.steps || []).length !== (en.steps || []).length) bad.push(`${s}: различен брой стъпки`);
    if ((bg.tips || []).length !== (en.tips || []).length) bad.push(`${s}: различен брой съвети`);
  }
  assert.deepEqual(bad, [], bad.slice(0, 15).join('\n'));
});

test('английският вариант няма кирилица, а българският е на български', () => {
  const bad = [];
  for (const s of slugs) {
    const bg = front(path.join(ROOT, s, 'index.md')), en = front(path.join(ROOT, s, 'index.en.md'));
    const enParts = { title: en.title, description: en.description, intro: en.intro,
      steps: (en.steps || []).map((x) => `${x.title || ''} ${x.text || ''}`).join(' '),
      tips: (en.tips || []).map(txt).join(' ') };
    for (const [k, v] of Object.entries(enParts)) if (CYR.test(String(v))) bad.push(`${s}: кирилица в EN ${k}`);
    if (!CYR.test(String(bg.description))) bad.push(`${s}: BG описанието не е на български`);
    if (!(bg.steps || []).every((x) => CYR.test(`${x.title || ''}${x.text || ''}`))) bad.push(`${s}: BG стъпка без кирилица`);
  }
  assert.deepEqual(bad, [], bad.slice(0, 15).join('\n'));
});

test('мерните единици са по правилата на езика (г/мл/с. л. и g/ml/tbsp)', () => {
  const bad = [];
  for (const s of slugs) {
    const bg = front(path.join(ROOT, s, 'index.md')), en = front(path.join(ROOT, s, 'index.en.md'));
    for (const i of items(bg)) if (i.unit && LATIN_MEASURE.test(i.unit)) bad.push(`${s}: BG единица „${i.unit}“ (трябва г, мл, с. л., ч. л.)`);
    for (const i of items(en)) if (i.unit && CYR_MEASURE.test(i.unit)) bad.push(`${s}: EN единица „${i.unit}“ на кирилица`);
    const pairs = items(bg).map((b, n) => [b, items(en)[n]]);
    for (const [b, e] of pairs) if (e && b.amount !== undefined && Number(b.amount) !== Number(e.amount)) bad.push(`${s}: количеството се различава (${b.name}: ${b.amount} / ${e.amount})`);
  }
  assert.deepEqual(bad, [], bad.slice(0, 15).join('\n'));
});
