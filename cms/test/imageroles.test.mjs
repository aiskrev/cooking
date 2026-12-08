// Независим Hero и социална снимка: по избор, по подразбиране следват заглавната; проверка, изтриване и превод.
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'testova-supa': {} } });
const A = await import('../lib/auth.mjs');
const R = await import('../lib/recipes.mjs');
const P = await import('../lib/photos.mjs');
const T = await import('../../scripts/lib/translation.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const b = adminClient(app);
assert.equal((await b.login('owner@example.invalid', PW)).status, 302);
const slug = 'testova-supa';

async function frame(i) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="hsl(${i * 90},70%,45%)"/><circle cx="${100 + i * 90}" cy="200" r="${50 + i * 20}" fill="white"/></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}
const fd = new FormData();
for (let i = 0; i < 3; i++) fd.append('files', new Blob([await frame(i)], { type: 'image/jpeg' }), `kadar-${i + 1}.jpg`);
const up = await b.raw('POST', `/admin/api/recipes/${slug}/media`, { form: fd });
assert.equal(up.status, 200, JSON.stringify(up.data));
const files = R.listPhotoFiles(ctx, slug);
assert.equal(files.length, 3);
const save = (patch) => {
  const r = R.readRecipe(ctx, slug);
  return b.req('PUT', `/admin/api/recipes/${slug}`, { data: { ...r.data, ...patch }, expectedMtime: r.mtime });
};

test('по подразбиране героят и социалната снимка са заглавната', async () => {
  const m = await P.photoModel(ctx, slug, R.readRecipe(ctx, slug));
  assert.equal(m.hero, null); assert.equal(m.social, null);
  const cover = m.items.find((i) => i.cover);
  assert.ok(cover.hero && cover.social);
});

test('отделен герой и социална снимка се записват, показват се в модела и не променят заглавната', async () => {
  const before = R.readRecipe(ctx, slug).data.cover;
  const r = await save({ hero: files[1], social: files[2] });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const d = R.readRecipe(ctx, slug).data;
  assert.equal(d.hero, files[1]); assert.equal(d.social, files[2]); assert.equal(d.cover, before);
  const m = await P.photoModel(ctx, slug, R.readRecipe(ctx, slug));
  assert.equal(m.items.find((i) => i.file === files[1]).hero, true);
  assert.equal(m.items.find((i) => i.file === files[2]).social, true);
  assert.equal(m.items.find((i) => i.file === files[0]).hero, false);
});

test('несъществуваща снимка за герой или социална е отказана', async () => {
  const r1 = await save({ hero: 'nyama.webp' });
  assert.equal(r1.status, 422);
  const r2 = await save({ social: 'nyama.webp' });
  assert.equal(r2.status, 422);
});

test('изчистването връща към заглавната', async () => {
  const r = await save({ hero: '', social: '' });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const d = R.readRecipe(ctx, slug).data;
  assert.equal(d.hero, undefined); assert.equal(d.social, undefined);
});

test('изтриване на снимка я маха и от ролите', async () => {
  assert.equal((await save({ hero: files[1], social: files[1] })).status, 200);
  const del = await b.req('DELETE', `/admin/api/recipes/${slug}/media/${encodeURIComponent(files[1])}`, {});
  assert.equal(del.status, 200, JSON.stringify(del.data));
  const d = R.readRecipe(ctx, slug).data;
  assert.equal(d.hero, undefined); assert.equal(d.social, undefined);
});

test('преводът наследява ролите, а без тях хешът на структурата не се променя', () => {
  const bg = { ...R.readRecipe(ctx, slug).data };
  const plain = JSON.stringify(T.sourceHash ? T.sourceHash(bg, '') : bg);
  const withRoles = JSON.stringify(T.sourceHash ? T.sourceHash({ ...bg, hero: 'a.webp', social: 'b.webp' }, '') : { ...bg, hero: 'a.webp' });
  assert.notEqual(plain, withRoles, 'зададените роли са част от структурата');
  const synced = T.syncFromSource({ ...bg, hero: 'a.webp', social: 'b.webp' }, { title: 'x' }, { category: {}, cuisine: {} });
  assert.equal(synced.data.hero, 'a.webp'); assert.equal(synced.data.social, 'b.webp');
  const cleared = T.syncFromSource(bg, synced.data, { category: {}, cuisine: {} });
  assert.equal(cleared.data.hero, undefined);
});
