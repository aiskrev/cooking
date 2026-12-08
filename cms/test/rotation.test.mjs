// Завъртане на снимка: нов размер, изрязване спрямо завъртяната снимка, нулиране, права, одит.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'supa': {} } });
const A = await import('../lib/auth.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'С', password: 'Силна-парола-2026!' });
const b = adminClient(app);
assert.equal((await b.login('owner@example.invalid', 'Силна-парола-2026!')).status, 302);
const dims = async (f) => { const m = await sharp(path.join(ctx.config.contentDir, 'supa/photos', f)).metadata(); return [m.width, m.height]; };

test('завъртане на 90° разменя размерите; 180° ги връща; 0° връща оригинала; невалидно – 422', async () => {
  const jpg = await sharp({ create: { width: 800, height: 400, channels: 3, background: '#a33' } }).jpeg().toBuffer();
  const fd = new FormData(); fd.append('files', new Blob([jpg], { type: 'image/jpeg' }), 'x.jpg');
  const up = await b.raw('POST', '/admin/api/recipes/supa/media', { form: fd });
  assert.equal(up.status, 200, JSON.stringify(up.data)); const f = up.data.results?.[0]?.file ?? up.data.files?.[0]?.file;
  assert.ok(f);
  const d0 = await dims(f); assert.deepEqual(d0, [800, 400]);
  const r90 = await b.req('POST', `/admin/api/recipes/supa/media/${f}/rotate`, { rotation: 90 });
  assert.equal(r90.status, 200); assert.deepEqual(await dims(f), [400, 800]);
  assert.equal(ctx.db.get('SELECT rotation FROM media_assets WHERE file = ?', f).rotation, 90);
  // изрязване след завъртане е спрямо завъртяната снимка (400×800): горната половина = 400×400
  const cr = await b.req('POST', `/admin/api/recipes/supa/media/${f}/crop`, { crop: { x: 0, y: 0, w: 1, h: 0.5 } });
  assert.equal(cr.status, 200); assert.deepEqual(await dims(f), [400, 400]);
  assert.equal((await b.req('POST', `/admin/api/recipes/supa/media/${f}/rotate`, { rotation: 180 })).status, 200);
  assert.deepEqual(await dims(f), [800, 400]);
  assert.equal(ctx.db.get('SELECT crop FROM media_assets WHERE file = ?', f).crop, null, 'изрязването се нулира при завъртане');
  assert.equal((await b.req('POST', `/admin/api/recipes/supa/media/${f}/rotate`, { rotation: 0 })).status, 200);
  assert.deepEqual(await dims(f), [800, 400]);
  assert.equal((await b.req('POST', `/admin/api/recipes/supa/media/${f}/rotate`, { rotation: 45 })).status, 422);
  assert.equal((await b.req('POST', `/admin/api/recipes/supa/media/nqma.webp/rotate`, { rotation: 90 })).status, 404);
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'media.rotate'"));
  // оригиналът не е променен
  const row = ctx.db.get('SELECT original_path FROM media_assets WHERE file = ?', f);
  const om = await sharp(row.original_path).metadata(); assert.deepEqual([om.width, om.height], [800, 400]);
});

test('права: преводач и наблюдател не могат да въртят', async () => {
  const AD = await import('../lib/admins.mjs');
  const oid = ctx.db.get("SELECT id FROM admin_users LIMIT 1").id;
  for (const role of ['translator', 'viewer']) {
    const r = await AD.createAdmin(ctx, { email: `${role}@example.invalid`, name: role, password: 'Силна-парола-2026!', role, createdBy: oid });
    ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE id = ?', r.id);
    const c = adminClient(app, { ip: `203.0.113.${role === 'viewer' ? 61 : 62}` }); assert.equal((await c.login(`${role}@example.invalid`, 'Силна-парола-2026!')).status, 302);
    assert.equal((await c.req('POST', '/admin/api/recipes/supa/media/x.webp/rotate', { rotation: 90 })).status, 403);
  }
});
