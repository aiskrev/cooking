// „Запази“, натиснато докато още се качват снимки: качването не бива да върне текста отпреди него.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'edna-supa': {} } });
const A = await import('../lib/auth.mjs');
const { readRecipe } = await import('../lib/recipes.mjs');
const { createApp } = await import('../app.mjs');
const { default: sharp } = await import('sharp');
test.after(cleanup);
const app = createApp(ctx), PW = 'Силна-парола-2026!', U = '/admin/api/recipes/edna-supa';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const owner = adminClient(app, { ip: '198.51.100.1' }); await owner.login('owner@example.invalid', PW);
const photo = (n) => sharp({ create: { width: 1600, height: 1200, channels: 3, noise: { type: 'gaussian', mean: 60 + 40 * n, sigma: 30 } } }).jpeg().toBuffer();

test('запис по време на качване: текстът и снимките остават, а версията не прави лъжлив конфликт', async () => {
  const r = readRecipe(ctx, 'edna-supa'), fd = new FormData();
  for (const n of [1, 2, 3]) fd.append('files', new Blob([await photo(n)], { type: 'image/jpeg' }), `p${n}.jpg`);
  let uploaded = false;
  const up = owner.raw('POST', `${U}/media`, { form: fd }).then((x) => { uploaded = true; return x; });
  await new Promise((ok) => setTimeout(ok, 40));
  const saved = await owner.req('PUT', U, { data: { ...r.data, intro: 'Записано по време на качването.' }, body: r.body, expectedMtime: r.mtime });
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  assert.equal(uploaded, false, 'записът трябва да е станал преди края на качването');
  const u = await up; assert.equal(u.status, 200, JSON.stringify(u.data));
  const now = readRecipe(ctx, 'edna-supa');
  assert.equal(now.data.intro, 'Записано по време на качването.');
  const orders = u.data.results.map((x) => { assert.ok(x.ok, x.error); return now.data.photos[x.file].order; });
  assert.deepEqual(orders, [...orders].sort((a, b) => a - b)); assert.equal(new Set(orders).size, 3);
  assert.ok(Math.abs(u.data.prevMtime - saved.data.mtime) <= 1, 'prevMtime е версията на записа');
  const again = await owner.req('PUT', U, { data: { ...now.data, intro: 'Втори запис.' }, body: now.body, expectedMtime: u.data.mtime });
  assert.equal(again.status, 200);
});

test('рецепта, изтрита по време на качване, може да се върне от кошчето', async () => {
  const fd = new FormData(); for (const n of [4, 5, 6]) fd.append('files', new Blob([await photo(n)], { type: 'image/jpeg' }), `t${n}.jpg`);
  const up = owner.raw('POST', `${U}/media`, { form: fd }); await new Promise((ok) => setTimeout(ok, 40));
  const gone = await owner.req('POST', `${U}/trash`, {}); assert.equal(gone.status, 200, JSON.stringify(gone.data));
  assert.equal((await up).status, 409); assert.equal(readRecipe(ctx, 'edna-supa'), null);
  const { listTrashedRecipes, restoreRecipe } = await import('../lib/lifecycle.mjs');
  const back = restoreRecipe(ctx, listTrashedRecipes(ctx)[0].id, {}); assert.ok(back.ok, JSON.stringify(back));
  assert.equal(readRecipe(ctx, 'edna-supa').data.intro, 'Втори запис.');
});
