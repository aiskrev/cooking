// Настройки на сайта: валидация, запис във файл до рецептите, права, одит.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'supa': {} } });
const A = await import('../lib/auth.mjs');
const AD = await import('../lib/admins.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'С', password: 'Силна-парола-2026!' });
const owner = adminClient(app);
assert.equal((await owner.login('owner@example.invalid', 'Силна-парола-2026!')).status, 302);
const file = path.join(ctx.config.contentDir, '_site.json');

test('запис, четене, изчистване; HTML и дълги стойности се отказват', async () => {
  assert.equal((await owner.raw('GET', '/admin/site-settings', { json: false })).status, 200);
  assert.ok(!fs.existsSync(file));
  const ok = await owner.req('PUT', '/admin/api/site-settings', { 'bg.name': 'Моята кухня', 'en.tagline': 'Cook well', author: ' Иван   Иванов ' });
  assert.equal(ok.status, 200); assert.deepEqual(ok.data.changed.sort(), ['author', 'bg.name', 'en.tagline']);
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(j.bg.name, 'Моята кухня'); assert.equal(j.en.tagline, 'Cook well'); assert.equal(j.author, 'Иван Иванов');
  assert.equal((await owner.req('PUT', '/admin/api/site-settings', { 'bg.name': '<script>alert(1)</script>' })).status, 422);
  assert.equal((await owner.req('PUT', '/admin/api/site-settings', { 'bg.description': 'x'.repeat(301) })).status, 422);
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).bg.name, 'Моята кухня', 'отказът не променя файла');
  // непосочени полета се запазват; неизвестни ключове се игнорират
  assert.equal((await owner.req('PUT', '/admin/api/site-settings', { 'bg.tagline': 'Подзаглавие', 'evil.key': 'x' })).status, 200);
  const j2 = JSON.parse(fs.readFileSync(file, 'utf8')); assert.equal(j2.bg.name, 'Моята кухня'); assert.equal(j2.bg.tagline, 'Подзаглавие'); assert.ok(!j2.evil);
  const html = await (await owner.raw('GET', '/admin/site-settings', { json: false })).res.text();
  assert.ok(html.includes('Моята кухня'));
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'site.settings'"));
  // изчистване на всичко → файлът се маха
  const all = Object.fromEntries(['bg.name', 'bg.tagline', 'bg.description', 'en.name', 'en.tagline', 'en.description', 'author', 'copyrightHolder.bg', 'copyrightHolder.en'].map((k) => [k, '']));
  assert.equal((await owner.req('PUT', '/admin/api/site-settings', all)).status, 200);
  assert.ok(!fs.existsSync(file));
});

test('права: наблюдателят вижда, но не пише; редакторът няма достъп', async () => {
  for (const [role, ip, getStatus] of [['viewer', '203.0.113.81', 200], ['editor', '203.0.113.82', 403]]) {
    const r = await AD.createAdmin(ctx, { email: `${role}@example.invalid`, name: role, password: 'Силна-парола-2026!', role, createdBy: 1 });
    ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE id = ?', r.id);
    const c = adminClient(app, { ip }); assert.equal((await c.login(`${role}@example.invalid`, 'Силна-парола-2026!')).status, 302);
    assert.equal((await c.raw('GET', '/admin/site-settings', { json: false })).status, getStatus, role);
    assert.equal((await c.req('PUT', '/admin/api/site-settings', { author: 'X' })).status, 403, role);
  }
});
