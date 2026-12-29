// Кулинарни области (F12) в администрацията: опашка, права, CSRF, проверка на входа, смяна на областта, запис, одит.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { supa: {}, patatnik: { title: 'Родопски пататник' }, chernova: { title: 'Банска чернова', publication: 'draft' } } });
const A = await import('../lib/auth.mjs');
const AD = await import('../lib/admins.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'С', password: PW });
await AD.createAdmin(ctx, { email: 'editor@example.invalid', name: 'Р', role: 'editor', password: PW });
await AD.createAdmin(ctx, { email: 'viewer@example.invalid', name: 'Н', role: 'viewer', password: PW });
ctx.db.run('UPDATE admin_users SET must_change_password = 0');
const editor = adminClient(app), viewer = adminClient(app, { ip: '203.0.113.51' });
assert.equal((await editor.login('editor@example.invalid', PW)).status, 302);
assert.equal((await viewer.login('viewer@example.invalid', PW)).status, 302);
const file = path.join(ctx.config.contentDir, '_regions.json');
const html = async (who) => { const r = await who.raw('GET', '/admin/regions', { json: false }); assert.equal(r.status, 200); return r.res.text(); };
const stored = () => JSON.parse(fs.readFileSync(file, 'utf8')).recipes;
const post = (body, headers) => editor.req('POST', '/admin/api/regions', body, headers);

test('опашката показва предложението с основанието; черновите и неназованите не влизат', async () => {
  const h = await html(editor);
  assert.ok(h.includes('data-region-item="patatnik"') && h.includes('Родопски пататник') && h.includes('заглавие'));
  assert.ok(!h.includes('data-region-item="supa"') && !h.includes('chernova'));
  assert.ok(!fs.existsSync(file));
});

test('права, CSRF и проверка на входа', async () => {
  assert.equal((await viewer.req('POST', '/admin/api/regions', { slug: 'patatnik', region: 'rhodopes', action: 'confirm', kind: 'variant' })).status, 403);
  assert.ok(!(await html(viewer)).includes('>Потвърди</button>'));
  assert.equal((await post({ slug: 'patatnik', region: 'rhodopes', action: 'reject' }, { 'x-csrf-token': 'x'.repeat(10) })).status, 403);
  for (const [body, status] of [[{ slug: 'patatnik', region: 'mars', action: 'reject' }, 422], [{ slug: 'patatnik', region: 'rhodopes', action: 'confirm' }, 422], [{ slug: 'chernova', region: 'pirin', action: 'confirm', kind: 'variant' }, 404], [{ slug: '../x', region: 'pirin', action: 'reject' }, 404], [{ slug: 'supa', region: 'thrace', action: 'confirm', kind: 'variant' }, 422], [{ slug: 'patatnik', region: 'rhodopes', action: 'delete' }, 400]]) assert.equal((await post(body)).status, status, JSON.stringify(body));
  assert.equal((await editor.raw('POST', '/admin/api/regions', { body: ['x'] })).status, 400);
  assert.ok(!fs.existsSync(file), 'отказите не записват');
});

test('потвърждаване, смяна на областта, ръчна връзка с бележка, отхвърляне, връщане и одит', async () => {
  assert.equal((await post({ slug: 'patatnik', region: 'thrace', from: 'rhodopes', action: 'confirm', kind: 'variant', note: 'проба за смяна' })).status, 200);
  assert.deepEqual([stored().patatnik.thrace.state, stored().patatnik.thrace.kind, stored().patatnik.rhodopes.state], ['confirmed', 'variant', 'rejected']);
  assert.match(stored().patatnik.thrace.basis, /editor: проба за смяна/);
  assert.match(stored().patatnik.rhodopes.basis, /title: Родопски пататник/);
  assert.equal((await post({ slug: 'supa', region: 'shopluk', action: 'confirm', kind: 'interpretation', note: 'проба' })).status, 200);
  assert.ok((await html(editor)).includes('data-region-pending>0<'));
  for (const region of ['thrace', 'rhodopes']) assert.equal((await post({ slug: 'patatnik', region, action: 'reset' })).status, 200);
  assert.ok((await html(editor)).includes('data-region-pending>1<'));
  assert.equal((await post({ slug: 'patatnik', region: 'rhodopes', action: 'reject' })).status, 200);
  assert.equal(stored().patatnik.rhodopes.state, 'rejected');
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'regions.update'"));
  for (const [slug, region] of [['patatnik', 'rhodopes'], ['supa', 'shopluk']]) await post({ slug, region, action: 'reset' });
  assert.ok(!fs.existsSync(file), 'без решения файлът изчезва');
});

test('проверка на качеството: липсващ адрес и невалиден запис', async () => {
  const { checks } = await import('../../scripts/quality/extensions/regions.mjs');
  const raw = { version: 1, recipes: { nyama: { pirin: { state: 'confirmed', kind: 'variant' } }, supa: { mars: { state: 'confirmed', kind: 'variant' } } } };
  const found = [];
  checks[0].run({ appDir: path.resolve(import.meta.dirname, '../..'), json: () => raw, published: () => [{ slug: 'supa' }] }, (x) => found.push(`${x.code} ${x.locus}`));
  assert.deepEqual(found, ['region-missing-recipe nyama', 'region-bad-decision supa/mars']);
});
