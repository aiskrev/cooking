// Преименуване на категория: празна не изчезва, настройките и подкатегориите се преместват, сливането запазва целта.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'edna-supa': { category: 'Супи' } } });
const A = await import('../lib/auth.mjs');
const C = await import('../lib/categories.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const b = adminClient(app);
assert.equal((await b.login('owner@example.invalid', PW)).status, 302);
const rename = (from, to) => b.req('POST', '/admin/api/taxonomy/rename', { kind: 'category', from, to });
const byName = () => new Map(C.categoryList(ctx).map((c) => [c.name, c]));

test('празна категория се преименува и остава, с реда и подкатегориите си', async () => {
  assert.equal(C.createCategory(ctx, { bg: 'Напитки проба', en: 'Trial drinks' }).ok, true);
  assert.equal(C.createCategory(ctx, { bg: 'Сокове проба', en: 'Trial juices' }).ok, true);
  C.setCategoryMeta(ctx, 'Напитки проба', { order: 3 });
  C.setCategoryMeta(ctx, 'Сокове проба', { parent: 'Напитки проба' });
  const r = await rename('Напитки проба', 'Питиета проба');
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const m = byName();
  assert.ok(!m.has('Напитки проба'));
  assert.equal(m.get('Питиета проба')?.order, 3);
  assert.equal(m.get('Сокове проба').parent, 'Питиета проба');
});

test('сливане в съществуваща категория: рецептите се преместват, целта пази настройките си', async () => {
  C.setCategoryMeta(ctx, 'Питиета проба', { order: 5 });
  const r = await rename('Супи', 'Питиета проба');
  assert.equal(r.data.changed, 1);
  const m = byName();
  assert.ok(!m.has('Супи'));
  assert.equal(m.get('Питиета проба').count, 1);
  assert.equal(m.get('Питиета проба').order, 5);
});

test('сливане в собствена подкатегория не прави затворен кръг от родители', async () => {
  const fs = await import('node:fs'); const { renameCategory, readMeta } = await import('../lib/categories.mjs');
  const dir = fs.mkdtempSync((await import('node:os')).tmpdir() + '/cat-');
  const ctx = { config: { contentDir: dir, appDir: dir } };
  fs.writeFileSync(`${dir}/_categories.json`, JSON.stringify({ meta: { A: { parent: 'Корен' }, B: { parent: 'A' }, C: { parent: 'B' } } }));
  renameCategory(ctx, 'A', 'C', { merging: true });
  const m = readMeta(ctx);
  assert.equal(m.C.parent, 'Корен');
  assert.equal(m.B.parent, 'C');
});
