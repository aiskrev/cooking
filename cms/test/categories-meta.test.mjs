// Категории: ред, родител, корица, архив – проверки, права, запазване при други записи.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'supa-edno': { category: 'Супи' } } });
const A = await import('../lib/auth.mjs');
const AD = await import('../lib/admins.mjs');
const C = await import('../lib/categories.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'С', password: 'Силна-парола-2026!' });
const owner = adminClient(app);
assert.equal((await owner.login('owner@example.invalid', 'Силна-парола-2026!')).status, 302);
const put = (b) => owner.req('PUT', '/admin/api/categories/meta', b);
const file = () => JSON.parse(fs.readFileSync(path.join(ctx.config.contentDir, '_categories.json'), 'utf8'));

test('ред, родител, корица, архив; проверки и цикли', async () => {
  assert.equal((await owner.req('POST', '/admin/api/categories', { bg: 'Тестова А', en: 'Test A' })).status, 201);
  assert.equal((await owner.req('POST', '/admin/api/categories', { bg: 'Тестова Б', en: 'Test B' })).status, 201);
  assert.equal((await put({ name: 'Тестова А', order: 3 })).status, 200);
  assert.equal(file().meta['Тестова А'].order, 3);
  assert.equal((await put({ name: 'Тестова А', order: -1 })).status, 422);
  assert.equal((await put({ name: 'Тестова А', order: 'abc' })).status, 422);
  assert.equal((await put({ name: 'Няма такава', order: 1 })).status, 404);
  assert.equal((await put({ name: 'Тестова Б', parent: 'Тестова А' })).status, 200);
  assert.equal((await put({ name: 'Тестова А', parent: 'Тестова Б' })).status, 422, 'цикъл');
  assert.equal((await put({ name: 'Тестова А', parent: 'Тестова А' })).status, 422);
  assert.equal((await put({ name: 'Тестова Б', parent: 'Няма' })).status, 422);
  // корица: само съществуваща снимка
  fs.mkdirSync(path.join(ctx.config.contentDir, 'supa-edno/photos'), { recursive: true }); fs.writeFileSync(path.join(ctx.config.contentDir, 'supa-edno/photos/a.webp'), 'x');
  assert.equal((await put({ name: 'Тестова А', cover: 'supa-edno/a.webp' })).status, 200);
  assert.equal((await put({ name: 'Тестова А', cover: 'supa-edno/nqma.webp' })).status, 422);
  // архив: не с рецепти, не с неархивирани деца
  assert.equal((await put({ name: 'Супи', archived: true })).status, 409);
  assert.equal((await put({ name: 'Тестова А', archived: true })).status, 409, 'има подкатегория');
  assert.equal((await put({ name: 'Тестова Б', archived: true })).status, 200);
  assert.equal((await put({ name: 'Тестова А', archived: true })).status, 200);
  const list = C.categoryList(ctx);
  assert.equal(list.find((x) => x.name === 'Тестова А').archived, true);
  assert.equal(list.find((x) => x.name === 'Тестова Б').parent, 'Тестова А');
  // ред: подредените първи
  assert.equal(list[0].name, 'Тестова А');
  // мета се запазва при създаване/изтриване на друга категория
  assert.equal((await owner.req('POST', '/admin/api/categories', { bg: 'Тестова В', en: 'Test C' })).status, 201);
  assert.equal(file().meta['Тестова А'].order, 3);
  assert.equal((await owner.req('DELETE', `/admin/api/categories/${encodeURIComponent('Тестова В')}`)).status, 200);
  assert.equal(file().meta['Тестова А'].order, 3);
  // нулиране изчиства записа
  assert.equal((await put({ name: 'Тестова Б', parent: null, archived: false })).status, 200);
  assert.equal(file().meta['Тестова Б'], undefined);
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'category.meta'"));
});

test('страницата показва контролите; наблюдателят не може да пише', async () => {
  const html = await (await owner.raw('GET', '/admin/categories', { json: false })).res.text();
  assert.ok(html.includes('data-cat-save') && html.includes('Тестова А'));
  const r = await AD.createAdmin(ctx, { email: 'v@example.invalid', name: 'v', password: 'Силна-парола-2026!', role: 'viewer', createdBy: 1 });
  ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE id = ?', r.id);
  const v = adminClient(app, { ip: '203.0.113.99' }); assert.equal((await v.login('v@example.invalid', 'Силна-парола-2026!')).status, 302);
  assert.equal((await v.req('PUT', '/admin/api/categories/meta', { name: 'Супи', order: 1 })).status, 403);
  const vh = await (await v.raw('GET', '/admin/categories', { json: false })).res.text();
  assert.ok(!vh.includes('data-cat-save'));
});
