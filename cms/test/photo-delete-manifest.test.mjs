// Изтриване на снимка през администрацията: регистърът на произхода (manifest.json) и английската версия не остават да сочат
// липсващ файл (това спираше публикуването на сайта с „манифестът сочи липсващ файл“), а връщането от кошчето е пълно.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';

const slug = 'banitsa-test';
const { ctx, cleanup, rec } = await makeCtx({ recipes: { [slug]: {} } });
const A = await import('../lib/auth.mjs');
const T = await import('../lib/translations.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const b = adminClient(app);
assert.equal((await b.login('owner@example.invalid', PW)).status, 302);

const dir = path.join(ctx.config.contentDir, slug);
const pdir = path.join(dir, 'photos');
const FILES = ['01-banitsa-stapka-1.webp', '02-banitsa-stapka-2.webp', '03-banitsa-stapka-3.webp'];
const validateAll = () => { const p = spawnSync('node', ['scripts/validate-recipes.mjs', ctx.config.contentDir], { cwd: process.env.APP_DIR, encoding: 'utf8' }); return { code: p.status, out: p.stdout + p.stderr }; };
const man = () => JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));

test('подготовка: рецепта с три снимки, регистър на произхода и английска версия (като внесените рецепти)', async () => {
  fs.mkdirSync(pdir, { recursive: true });
  for (const [i, f] of FILES.entries()) await sharp({ create: { width: 64, height: 48, channels: 3, background: { r: i * 80, g: 40, b: 200 - i * 60 } } }).webp().toFile(path.join(pdir, f));
  const r = rec.readRecipe(ctx, slug);
  const photos = Object.fromEntries(FILES.map((f, i) => [f, { alt: `Описание на кадър ${i + 1} за тест`, caption: `Подпис ${i + 1}`, order: i + 1 }]));
  const data = { ...r.data, photos, cover: FILES[1], steps: [{ text: 'Сварете водата.', photo: FILES[1] }] };
  rec.writeRecipe(ctx, slug, data, r.body);
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ slug, photos: Object.fromEntries(FILES.map((f, i) => [f, { sourceName: `src-${i}.webp`, sourceSha256: String(i).repeat(64), role: 'step' }])) }, null, 2));
  T.writeTranslation(ctx, slug, { ...data, title: 'Test banitsa', photos: Object.fromEntries(FILES.map((f, i) => [f, { alt: `English alt ${i + 1}`, order: i + 1 }])) }, '');
});

let trashName;
test('изтриване през администрацията: записът в регистъра и в английската версия изчезва; няма висящи препратки', async () => {
  const r = await b.req('DELETE', `/admin/api/recipes/${slug}/media/${FILES[1]}`, {});
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(Object.keys(man().photos).sort(), [FILES[0], FILES[2]], 'регистърът не сочи изтрития файл');
  const en = T.readTranslation(ctx, slug);
  assert.equal(en.data.photos[FILES[1]], undefined, 'английската версия не сочи изтрития файл');
  const bg = rec.readRecipe(ctx, slug).data;
  assert.equal(bg.photos[FILES[1]], undefined);
  assert.equal(bg.steps[0].photo ?? '', '', 'стъпката е освободена');
  trashName = fs.readdirSync(path.join(ctx.paths.trash, slug)).find((n) => n.endsWith('-' + FILES[1]));
  assert.ok(trashName, 'файлът е в кошчето');
  assert.ok(fs.existsSync(path.join(ctx.paths.trash, slug, '.meta', trashName + '.json')), 'бележката с описанията е до файла в кошчето');
});

test('проверката преди публикуване (validate-recipes) минава след изтриване през администрацията', () => {
  const { code, out } = validateAll(); assert.equal(code, 0, out);
  assert.match(out, /грешки: 0/);
});

test('остарял запис в регистъра (от изтриване преди поправката) е предупреждение, а не грешка, която спира публикуването', () => {
  const m = man(); m.photos['99-iztrita-predi.webp'] = { sourceName: 'x.webp', sourceSha256: 'f'.repeat(64) };
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(m, null, 2));
  const { code, out } = validateAll(); assert.equal(code, 0, out);
  assert.match(out, /грешки: 0/);
  assert.match(out, /липсващ файл 99-iztrita-predi\.webp/);
  delete m.photos['99-iztrita-predi.webp']; fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(m, null, 2));
});

test('връщане от кошчето: старото място, описанията (BG и EN), заглавната роля, стъпката и записът в регистъра се връщат', async () => {
  const r = await b.req('POST', '/admin/api/media/trash/restore', { slug, name: trashName });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.position, 2);
  const bg = rec.readRecipe(ctx, slug).data;
  assert.deepEqual(FILES.map((f) => bg.photos[f].order), [1, 2, 3], 'на старото място');
  assert.equal(bg.photos[FILES[1]].alt, 'Описание на кадър 2 за тест');
  assert.equal(bg.photos[FILES[1]].caption, 'Подпис 2');
  assert.equal(bg.cover, FILES[1], 'заглавната е върната (никоя друга не я е заела)');
  assert.equal(bg.steps[0].photo, FILES[1], 'стъпката е върната');
  assert.equal(T.readTranslation(ctx, slug).data.photos[FILES[1]].alt, 'English alt 2');
  assert.deepEqual(Object.keys(man().photos).sort(), [...FILES].sort());
  assert.equal(fs.existsSync(path.join(ctx.paths.trash, slug, '.meta', trashName + '.json')), false, 'бележката е махната');
});

test('кошчето не показва бележките като снимки', async () => {
  await b.req('DELETE', `/admin/api/recipes/${slug}/media/${FILES[0]}`, {});
  const L = await import('../lib/library.mjs');
  const items = L.listTrash(ctx).filter((i) => i.slug === slug);
  assert.equal(items.length, 1);
  assert.equal(items[0].file, FILES[0]);
});
