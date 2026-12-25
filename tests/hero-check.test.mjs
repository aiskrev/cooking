// Проверката преди публикуване: плочките по вид ястие на двата езика (AUD-ADM-01). Пускане: node --test tests/hero-check.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { catalogVersionOf, HERO_MANIFEST_SCHEMA, HERO_ROTATION_INTERVAL_MS, orderIds } from '../src/lib/hero-rotation.ts';

const root = path.join(import.meta.dirname, '..');
const LINK = { bg: '/bg/recepti/', en: '/en/recipes/' };
const entry = (id, type) => ({
  id, type, illustrative: true,
  bg: { title: 'Рецепта', href: `${LINK.bg}${id}/`, alt: 'Снимка' }, en: { title: 'Recipe', href: `${LINK.en}${id}/`, alt: 'Photo' },
  image: { width: 1120, height: 1400, widths: [480], avif: [`/_astro/${id}.h480.avif`], webp: [`/_astro/${id}.h480.webp`] },
});
/** recipes: [адрес, вид, има ли превод]; tiles: плочките на всеки език като [вид, адрес]; featured: „Подбрани рецепти“ на всеки език (по подразбиране – всички). */
function check(recipes, tiles, featured = {}, xmas = {}, dish = {}) { // xmas: рецептите в плочката „Българска коледна трапеза“ на всеки език
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hero-check-'));
  const put = (f, s) => { const p = path.join(dir, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
  try {
    for (const [id, , en] of recipes) {
      put(`content/${id}/index.md`, '---\ntitle: Рецепта\npublication: published\ncover: a.webp\n---\n');
      put(`content/${id}/photos/a.webp`, 'x');
      if (en) put(`content/${id}/index.en.md`, '---\ntitle: Recipe\ntranslation:\n  status: published\n---\n');
    }
    const ready = recipes.filter(([, , en]) => en), list = orderIds(ready.map(([id]) => id)).map((id) => entry(id, ready.find((r) => r[0] === id)[1]));
    put('dist/hero-recipes.json', JSON.stringify({ schemaVersion: HERO_MANIFEST_SCHEMA, catalogVersion: catalogVersionOf(list), generatedAt: '2026-12-17T00:00:00.000Z', intervalMs: HERO_ROTATION_INTERVAL_MS, count: list.length, sizes: '100vw', recipes: list }));
    for (const r of list) { for (const u of [...r.image.avif, ...r.image.webp]) put('dist' + u, 'x'); for (const l of ['bg', 'en']) put(`dist${r[l].href}index.html`, 'x'); }
    const pool = (l) => featured[l] ?? list.map((r) => r.id);
    for (const l of ['bg', 'en']) put(`dist/${l}/featured.json`, JSON.stringify({ labels: ['Вид'], rows: pool(l).map((id) => [id, 'Супи · 1 ч', 'Описание', 0]) }));
    for (const l of ['bg', 'en']) put(`dist/${l}/christmas-tables.json`, JSON.stringify({ bgxmas: (xmas[l] ?? []).map((id) => [id, 'Описание']) }));
    for (const l of ['bg', 'en']) put(`dist/${l}/category-tiles.json`, JSON.stringify(dish[l] ?? { 'dish:soups': list.map((r) => ({ id: r.id, image: r.image })) }));
    for (const l of ['bg', 'en']) put(`dist/${l}/index.html`, (xmas.html ?? '') + `<a href="${LINK[l]}${list[0].id}/" data-hero-card data-hero-rotation data-recipe-id="${list[0].id}">`
      + `<ul data-featured-rotation>${pool(l).slice(0, 6).map((id) => `<li data-recipe-id="${id}"></li>`).join('')}</ul>`
      + tiles[l].map(([type, id]) => `<li class="cat-tile" data-type="${type}" data-recipe-id="${id}"> <a class="cat-recipe" href="${LINK[l]}${id}/">`).join('</li>'));
    const r = spawnSync(process.execPath, [path.join(root, 'scripts/check-hero-rotation.mjs'), path.join(dir, 'dist'), '--content', path.join(dir, 'content')], { cwd: root, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
const two = [['supa-a', 'supi', true], ['supa-b', 'supi', true]];

test('категория само с непреведени рецепти не спира публикуването', () => {
  const r = check([...two, ['torta', 'deserti', false]], { bg: [['supi', 'supa-a'], ['deserti', 'torta']], en: [['supi', 'supa-a']] });
  assert.equal(r.code, 0, r.out);
});
test('истинските разлики пак го спират', () => {
  const bad = (tiles, re) => { const r = check(two, tiles); assert.equal(r.code, 1); assert.match(r.out, re); };
  bad({ bg: [['supi', 'supa-a']], en: [['supi', 'supa-b']] }, /различават на двата езика/);
  bad({ bg: [['supi', 'supa-a']], en: [] }, /различават на двата езика/);
  bad({ bg: [], en: [] }, /няма плочка за вида „supi“/);
});
test('„Подбрани рецепти“: грешен списък спира публикуването', () => {
  const tiles = { bg: [['supi', 'supa-a']], en: [['supi', 'supa-a']] };
  assert.equal(check(two, tiles).code, 0);
  const bad = (featured, re) => { const r = check(two, tiles, featured); assert.equal(r.code, 1); assert.match(r.out, re); };
  bad({ bg: ['supa-a', 'supa-b'], en: ['supa-b', 'supa-a'] }, /„Подбрани рецепти“ се различават/);
  bad({ bg: ['supa-a', 'supa-a'], en: ['supa-a', 'supa-a'] }, /повтарящи се рецепти/);
  bad({ bg: ['nyama'], en: ['nyama'] }, /непълен запис за nyama/);
});
test('„Коледна трапеза“ на началната: липсваща плочка, чужда рецепта или различен ред спира публикуването', () => {
  const tiles = { bg: [['supi', 'supa-a']], en: [['supi', 'supa-a']] }, html = '<ul data-xmas-tile="bgxmas"></ul>', ids = ['supa-a', 'supa-b'];
  assert.equal(check(two, tiles, {}, { bg: ids, en: ids, html }).code, 0);
  const bad = (xmas, re) => { const r = check(two, tiles, {}, xmas); assert.equal(r.code, 1); assert.match(r.out, re); };
  bad({ bg: ids, en: ids }, /липсва коледната плочка/);
  bad({ bg: ids, en: ['supa-b', 'supa-a'], html }, /коледните плочки се различават/);
  bad({ bg: ['nyama'], en: ['nyama'], html }, /непълен запис за nyama/);
});
test('Плочките в „Категории“: липсваща снимка или непубликувана рецепта спира публикуването', () => {
  const tiles = { bg: [['supi', 'supa-a']], en: [['supi', 'supa-a']] };
  const bad = (dish, re) => { const r = check(two, tiles, {}, {}, dish); assert.equal(r.code, 1, r.out); assert.match(r.out, re); };
  bad({ en: { 'dish:soups': [{ id: 'nyama', image: entry('supa-a', 'supi').image }] } }, /nyama не е публикувана/);
  bad({ bg: { 'dish:soups': [{ id: 'supa-a', image: entry('drug-fayl', 'supi').image }] } }, /липсва \/_astro\/drug-fayl/);
});
