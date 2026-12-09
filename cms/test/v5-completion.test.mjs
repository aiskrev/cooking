// Довършване на v5 (раздел 41 на одита): §19 връщане от кошчето в друга рецепта, §23 режим „разказ“,
// §26 естествен ред/без презаписване, §29 библиотеката (филтри, подредба, изглед, групови действия).
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'iztochnik-a': {}, 'tsel-b': {} } });
const A = await import('../lib/auth.mjs');
const L = await import('../lib/library.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const b = adminClient(app);
assert.equal((await b.login('owner@example.invalid', PW)).status, 302);

const frame = (i) => sharp({ create: { width: 210 + i * 9, height: 150, channels: 3, background: { r: (i * 53) % 255, g: (i * 97) % 255, b: (i * 31) % 255 } } }).jpeg().toBuffer();
let seed = 0;
async function upload(slug, names) {
  const fd = new FormData();
  for (const n of names) fd.append('files', new Blob([await frame(++seed)], { type: 'image/jpeg' }), n);
  const r = await b.raw('POST', `/admin/api/recipes/${slug}/media`, { form: fd });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return r.data;
}
const model = async (slug) => (await b.raw('GET', `/admin/api/recipes/${slug}/photos`)).data;
const files = async (slug) => (await model(slug)).items.map((i) => i.file);

test('§26: качването пази реда, в който са изпратени файловете', async () => {
  const up = await upload('iztochnik-a', ['10.jpg', '02.jpg', '01.jpg']);
  assert.deepEqual(up.results.map((r) => r.ok), [true, true, true]);
  const f = await files('iztochnik-a');
  assert.equal(f.length, 3);
  assert.deepEqual(f, up.results.map((r) => r.file), 'редът в галерията = редът на изпращане (подреден от собственика преди качване)');
});

test('§19: връщане от кошчето в ДРУГА рецепта – последна в галерията, без роли, без презаписване', async () => {
  const src = await files('iztochnik-a');
  await upload('tsel-b', ['x.jpg']);
  const tFiles = await files('tsel-b');
  // в целевата рецепта има файл със същото име като този, който ще върнем → трябва да получи ново име
  const victim = src[1];
  const m = await model('iztochnik-a');
  const tr = await b.req('POST', '/admin/api/recipes/iztochnik-a/photos/trash', { files: [victim], expectedMtime: m.mtime });
  assert.equal(tr.status, 200, JSON.stringify(tr.data));
  const name = tr.data.trashed[0].name;
  const fs = await import('node:fs'); const path = await import('node:path');
  const dst = path.join(ctx.config.contentDir, 'tsel-b', 'photos', victim);
  fs.copyFileSync(path.join(ctx.config.contentDir, 'tsel-b', 'photos', tFiles[0]), dst); // същото име, ДРУГО съдържание
  const before = fs.readFileSync(dst);
  const r = await b.req('POST', '/admin/api/media/trash/restore', { slug: 'iztochnik-a', name, target: 'tsel-b' });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.slug, 'tsel-b');
  assert.equal(r.data.renamed, true);
  assert.notEqual(r.data.file, victim);
  assert.deepEqual(fs.readFileSync(dst), before, 'съществуващата снимка със същото име не е презаписана');
  const after = await files('tsel-b');
  assert.equal(after.at(-1), r.data.file, 'върнатата снимка е последна');
  assert.ok(!(await files('iztochnik-a')).includes(victim), 'не е върната в старата рецепта');
  const d = rec.readRecipe(ctx, 'tsel-b').data;
  assert.notEqual(d.cover, r.data.file, 'ролята „заглавна“ не се пренася');
  assert.ok(!L.listTrash(ctx).some((t) => t.name === name), 'излиза от кошчето');
});

test('§19: груповото връщане в друга рецепта и защита от невалидна цел', async () => {
  const m = await model('iztochnik-a');
  const f = m.items.map((i) => i.file);
  const tr = await b.req('POST', '/admin/api/recipes/iztochnik-a/photos/trash', { files: [f[0]], expectedMtime: m.mtime });
  const name = tr.data.trashed[0].name;
  assert.equal((await b.req('POST', '/admin/api/media/trash/restore-bulk', { items: [{ slug: 'iztochnik-a', name }], target: 'nyama-takava' })).data.results[0].ok, false);
  assert.equal((await b.req('POST', '/admin/api/media/trash/restore-bulk', { items: [{ slug: 'iztochnik-a', name }], target: '../x' })).data.results[0].ok, false);
  const page = await (await b.raw('GET', '/admin/media/trash', { json: false })).res.text();
  assert.match(page, /id="trash-target"/);
  assert.match(page, /Върни в тази рецепта/);
  assert.match(page, /<option value="tsel-b">/);
  const r = await b.req('POST', '/admin/api/media/trash/restore-bulk', { items: [{ slug: 'iztochnik-a', name }], target: 'tsel-b' });
  assert.equal(r.data.restored, 1);
});

test('§23: разказът записва етап, подписи и стъпка, без да пипа текста на стъпките', async () => {
  const before = rec.readRecipe(ctx, 'tsel-b').data;
  const s = (await b.raw('GET', '/admin/api/recipes/tsel-b/photos/story')).data;
  assert.ok(s.items.length >= 2);
  assert.equal(s.items[0].n, 1);
  const items = s.items.map((it, i) => ({ file: it.file, stage: i === 0 ? 'Продукти' : '', caption: i === 0 ? 'Всичко нужно' : '', alt: i === 0 ? 'Продуктите на дъската' : '', step: i === 0 ? 1 : '' }));
  const r = await b.req('PUT', '/admin/api/recipes/tsel-b/photos/story', { items, expectedMtime: s.mtime });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const d = rec.readRecipe(ctx, 'tsel-b').data;
  assert.equal(d.photos[s.items[0].file].stage, 'Продукти');
  assert.equal(d.photos[s.items[0].file].caption, 'Всичко нужно');
  assert.equal(d.photos[s.items[0].file].alt, 'Продуктите на дъската');
  assert.equal(d.steps[0].photo, s.items[0].file);
  assert.equal(d.steps[0].text, before.steps[0].text, 'текстът на стъпката не е променен');
  // остаряло mtime → 409; твърде кратко alt → 422; несъществуваща стъпка → 422
  assert.equal((await b.req('PUT', '/admin/api/recipes/tsel-b/photos/story', { items, expectedMtime: s.mtime })).status, 409);
  const fresh = (await b.raw('GET', '/admin/api/recipes/tsel-b/photos/story')).data;
  assert.equal((await b.req('PUT', '/admin/api/recipes/tsel-b/photos/story', { items: [{ file: fresh.items[0].file, alt: 'аб' }], expectedMtime: fresh.mtime })).status, 422);
  assert.equal((await b.req('PUT', '/admin/api/recipes/tsel-b/photos/story', { items: [{ file: fresh.items[0].file, step: 99 }], expectedMtime: fresh.mtime })).status, 422);
  // махане на връзката със стъпка
  assert.equal((await b.req('PUT', '/admin/api/recipes/tsel-b/photos/story', { items: [{ file: fresh.items[0].file, step: '' }], expectedMtime: fresh.mtime })).status, 200);
  assert.equal(rec.readRecipe(ctx, 'tsel-b').data.steps[0].photo, undefined);
  const page = await (await b.raw('GET', '/admin/recipes/tsel-b/story', { json: false })).res.text();
  assert.match(page, /Разказ в снимки/);
});

test('§29: библиотеката – изглед, подредба, нови филтри, групова лента, технически данни', async () => {
  const items = L.libraryItems(ctx);
  assert.ok(items.every((i) => 'bytes' in i && 'mtime' in i && 'orphan' in i && Array.isArray(i.alsoIn)));
  const byName = L.sortLibrary(items, 'name').map((i) => i.file);
  assert.deepEqual(byName, byName.slice().sort(new Intl.Collator('bg', { numeric: true }).compare));
  assert.equal(L.filterLibrary(items, { flag: 'archived' }).length, 0);
  assert.equal(L.filterLibrary(items, { since: '7' }).length, items.length, 'всичко е качено днес');
  for (const q of ['', '?view=list', '?size=l&sort=newest', '?flag=orphan', '?flag=dup', '?cuisine=bulgarian&since=30']) {
    const r = await b.raw('GET', '/admin/media/library' + q, { json: false });
    assert.equal(r.status, 200, q);
    const html = await r.res.text();
    if (q === '?view=list') assert.match(html, /<table class="lib-table"/);
    if (q === '') { assert.match(html, /class="lib-grid/); assert.match(html, /id="lib-move"/); assert.match(html, /<summary>Технически данни<\/summary>/); assert.match(html, /Изтрити \(кошче: \d+\)/); }
  }
});

test('freeName никога не връща заето име', () => {
  assert.equal(L.freeName(new Set(['a.jpg']), 'b.jpg'), 'b.jpg');
  assert.equal(L.freeName(new Set(['a.jpg', 'a-2.jpg']), 'a.jpg'), 'a-3.jpg');
});
