// „Върни реда“ от ревизия, в която снимките нямат записан номер: връща показвания тогава ред, а не мълчаливо сегашния.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'edna-supa': {} } });
const { applyLayout, layoutFromRevision, orderedFiles } = await import('../lib/photos.mjs');
const { photoDir, readRecipe, writeRecipe, recordRevision } = await import('../lib/recipes.mjs');
const { default: sharp } = await import('sharp');
const { default: fs } = await import('node:fs');
const { default: path } = await import('node:path');
test.after(cleanup);

test('редът се връща и когато ревизията е без номера', async () => {
  const slug = 'edna-supa', dir = photoDir(ctx, slug); fs.mkdirSync(dir, { recursive: true });
  for (const n of fs.readdirSync(dir)) fs.rmSync(path.join(dir, n));
  const names = ['1.webp', '2.webp', '10.webp'];
  for (const [i, n] of names.entries()) await sharp({ create: { width: 900, height: 600, channels: 3, background: { r: 40 * i, g: 90, b: 20 } } }).webp().toFile(path.join(dir, n));
  const r = readRecipe(ctx, slug);
  const data = { ...r.data, cover: '1.webp', photos: Object.fromEntries(names.map((n) => [n, { alt: `Описание на снимка ${n}` }])) };
  delete data.hero; delete data.social;
  writeRecipe(ctx, slug, data, r.body);
  const rev = recordRevision(ctx, slug, 'seed', data, r.body, null);
  assert.deepEqual(orderedFiles(ctx, slug, data), names);
  const moved = applyLayout(ctx, slug, { order: ['10.webp', '1.webp', '2.webp'] }, null);
  assert.equal(moved.ok, true, JSON.stringify(moved));
  const back = layoutFromRevision(ctx, slug, rev ?? 1, {}, null);
  assert.equal(back.ok, true, JSON.stringify(back));
  assert.deepEqual(back.order, names);
});
