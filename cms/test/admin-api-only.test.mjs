// Маршрути без бутон в интерфейса (само за външни извиквания): всеки прави това, което обещава, и отказва на роля без право.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'edna-supa': {} } });
const A = await import('../lib/auth.mjs');
const AD = await import('../lib/admins.mjs');
const { readRegistry } = await import('../lib/cuisine-store.mjs');
const { createApp } = await import('../app.mjs');
test.after(cleanup);
const app = createApp(ctx), PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
await AD.createAdmin(ctx, { email: 'viewer@example.invalid', password: PW, role: 'viewer' });
ctx.db.run('UPDATE admin_users SET must_change_password = 0');
const owner = adminClient(app, { ip: '198.51.100.1' }), viewer = adminClient(app, { ip: '198.51.100.2' });
await owner.login('owner@example.invalid', PW); await viewer.login('viewer@example.invalid', PW);
const recipe = async () => (await owner.req('GET', '/admin/api/recipes/edna-supa')).data.data;
const U = '/admin/api/recipes/edna-supa';

test('категория и кухня на една рецепта', async () => {
  const cats = (await owner.req('GET', '/admin/api/taxonomy')).data;
  assert.ok(cats);
  const before = await recipe();
  assert.equal((await owner.req('POST', `${U}/category`, { category: 'Няма такава категория' })).status, 422);
  assert.equal((await recipe()).category, before.category);
  assert.equal((await viewer.req('POST', `${U}/category`, { category: before.category })).status, 403);
  assert.equal((await owner.req('POST', `${U}/category`, { category: before.category })).data.unchanged, true);
  assert.equal((await owner.req('POST', `${U}/cuisine`, { cuisine: 'няма' })).status, 422);
  assert.equal((await viewer.req('POST', `${U}/cuisine`, { cuisine: 'italian' })).status, 403);
  assert.equal((await owner.req('POST', `${U}/cuisine`, { cuisine: 'italian' })).status, 200);
  assert.deepEqual(readRegistry(ctx).assignments['edna-supa'], ['italian']);
  assert.equal((await owner.req('POST', `${U}/cuisine`, { cuisine: 'japanese', add: true })).status, 200);
  assert.deepEqual(readRegistry(ctx).assignments['edna-supa'], ['italian', 'japanese']);
});

test('статус на превода: непознат статус и липсващ превод се отказват', async () => {
  assert.ok([400, 404, 409, 422].includes((await owner.req('POST', `${U}/translation/status`, { status: 'published' })).status), 'без превод');
  assert.equal((await owner.req('POST', `${U}/translation`, {})).status, 201);
  assert.ok([400, 422].includes((await owner.req('POST', `${U}/translation/status`, { status: 'измислен' })).status));
  assert.equal((await owner.req('POST', `${U}/translation/status`, { status: 'published' })).status, 422, 'празен превод не се публикува');
  assert.equal((await owner.req('POST', `${U}/translation/status`, { status: 'needs-review' })).status, 200);
  assert.equal((await viewer.req('POST', `${U}/translation/status`, { status: 'draft' })).status, 403);
});

test('масовите действия проверяват правото за всяко действие', async () => {
  for (const action of ['trash', 'archive', 'unpublish', 'publish', 'category', 'cuisine', 'cuisine-add']) {
    assert.equal((await viewer.req('POST', '/admin/api/recipes/bulk', { action, slugs: ['edna-supa'], category: 'Супи', cuisine: 'italian' })).status, 403, action);
  }
});
