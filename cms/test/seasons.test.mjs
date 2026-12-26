// Сезонен календар в администрацията: преглед към дата, права, CSRF, проверка на входа, запис във файл, одит.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { supa: {} } });
const A = await import('../lib/auth.mjs');
const AD = await import('../lib/admins.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'С', password: PW });
await AD.createAdmin(ctx, { email: 'viewer@example.invalid', name: 'Н', role: 'viewer', password: PW });
ctx.db.run('UPDATE admin_users SET must_change_password = 0');
const owner = adminClient(app), viewer = adminClient(app, { ip: '203.0.113.51' });
assert.equal((await owner.login('owner@example.invalid', PW)).status, 302);
assert.equal((await viewer.login('viewer@example.invalid', PW)).status, 302);
// Показват се само рецепти със снимка
fs.mkdirSync(path.join(ctx.config.contentDir, 'supa/photos'), { recursive: true }); fs.writeFileSync(path.join(ctx.config.contentDir, 'supa/photos/a.webp'), 'проба');
const file = path.join(ctx.config.contentDir, '_seasons.json');
const html = async (who, url) => { const r = await who.raw('GET', url, { json: false }); assert.equal(r.status, 200, url); return r.res.text(); };
const shown = (h) => /data-season-preview="([a-z]*)"/.exec(h)?.[1];

test('преглед към избрана дата, без запис и без пипане на часовника', async () => {
  for (const [date, id] of [['2027-02-05', 'trifon'], ['2027-05-02', 'easter'], ['2027-05-06', 'georgi'], ['2026-12-24', 'eve'], ['2027-01-01', 'christmas'], ['2028-02-29', 'winter']]) assert.equal(shown(await html(owner, `/admin/seasons?date=${date}`)), id, date);
  assert.ok((await html(owner, '/admin/seasons?date=2027-02-30')).includes('Невалидна дата'));
  assert.ok(!(await html(owner, '/admin/seasons?date=%3Cscript%3E')).includes('<script>'));
  assert.ok(!fs.existsSync(file));
});

test('права, CSRF и проверка на входа', async () => {
  assert.equal((await viewer.req('POST', '/admin/api/seasons/trifon', { off: 'on' })).status, 403);
  assert.ok(!(await html(viewer, '/admin/seasons')).includes('>Запази</button>'), 'без право няма бутон за запис');
  assert.equal((await owner.req('POST', '/admin/api/seasons/trifon', { off: 'on' }, { 'x-csrf-token': 'грешен'.replace(/./g, 'x') })).status, 403);
  assert.equal((await owner.req('POST', '/admin/api/seasons/nope', {})).status, 404);
  for (const bad of [{ start: '02-01' }, { start: '2-1', end: '02-02' }, { add: 'nyama-takava' }, { add: '<img src=x>' }]) assert.equal((await owner.req('POST', '/admin/api/seasons/trifon', bad)).status, 422, JSON.stringify(bad));
  assert.equal((await owner.raw('POST', '/admin/api/seasons/trifon', { body: ['x'] })).status, 400);
  assert.ok(!fs.existsSync(file), 'отказите не записват');
});

test('запис, преглед с корекцията, одит и връщане към календара', async () => {
  assert.equal((await owner.req('POST', '/admin/api/seasons/trifon', { off: 'on' })).status, 200);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { version: 1, periods: { trifon: { off: true } } });
  assert.equal(shown(await html(owner, '/admin/seasons?date=2027-02-05')), 'winter');
  assert.equal((await owner.req('POST', '/admin/api/seasons/winter', { start: '12-15', end: '01-31', add: 'supa', remove: '' })).status, 200);
  assert.equal(shown(await html(owner, '/admin/seasons?date=2026-12-05')), '');
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'seasons.update'"));
  for (const id of ['trifon', 'winter']) assert.equal((await owner.req('POST', `/admin/api/seasons/${id}`, { start: '', end: '', add: '', remove: '' })).status, 200);
  assert.ok(!fs.existsSync(file));
});
