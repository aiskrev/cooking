// Вътрешен одит, вълна 3: грешен вид тяло, опити със сегашната парола, среда на сглобяването, остатъчни временни файлове, проверка срещу ботове.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { supa: { title: 'Супа за тест' } } });
const A = await import('../lib/auth.mjs');
const M = await import('../lib/members.mjs');
const { hashPassword } = A;
const { buildEnv } = await import('../lib/publish.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'Собственик', password: 'Силна-парола-2026!' });

test('AUD-SEC-08: низ, число или списък като тяло дават 400, не грешка на сървъра', async () => {
  const b = adminClient(app, { ip: '203.0.113.21' }); assert.equal((await b.login('owner@example.invalid', 'Силна-парола-2026!')).status, 302);
  for (const body of ['x', 5, [1], null]) {
    const r = await b.raw('POST', '/admin/api/recipes/supa/photos/roles', { body });
    assert.equal(r.status, 400, JSON.stringify(body));
  }
});

test('AUD-SEC-08: сегашната парола не може да се налучква безкрайно', async () => {
  const t = Date.now();
  const id = ctx.db.run("INSERT INTO users (email, password_hash, display_name, role, status, locale, created_at, updated_at, email_verified_at) VALUES (?, ?, ?, 'user', 'active', 'bg', ?, ?, ?)",
    'member@example.invalid', await hashPassword('Член-парола-2026!'), 'Член', t, t, t).id;
  const user = { id };
  for (let i = 0; i < 10; i++) assert.equal((await M.changePassword(ctx, user, { current: 'грешна-' + i, next: 'Нова-парола-2026!x' })).status, 400);
  // и вярната парола вече чака: опитите са изчерпани и за изтриването на профила
  assert.equal((await M.changePassword(ctx, user, { current: 'Член-парола-2026!', next: 'Нова-парола-2026!x' })).status, 429);
  assert.equal((await M.deleteAccount(ctx, user, { password: 'Член-парола-2026!' })).status, 429);
  assert.ok(ctx.db.get('SELECT id FROM users WHERE id = ?', id), 'профилът е непокътнат');
});

test('AUD-SEC-08: сглобяването не получава тайните на сървъра', () => {
  const env = buildEnv({ SITE_URL: 'https://example.test', ASTRO_OUT_DIR: '/tmp/x' }, {
    PATH: '/usr/bin', HOME: '/home/node', NODE_ENV: 'production', TZ: 'UTC', ENABLE_EBAG_SYNC: '1',
    SMTP_PASSWORD: 'тайна', CMS_SECRET: 'тайна', EBAG_CLIENT_SECRET: 'тайна', CMS_ADMIN_PASSWORD: 'тайна', BACKUP_PASSPHRASE: 'тайна', DATA_DIR: '/data',
  });
  assert.deepEqual(Object.keys(env).sort(), ['ASTRO_OUT_DIR', 'ENABLE_EBAG_SYNC', 'FORCE_COLOR', 'HOME', 'NODE_ENV', 'PATH', 'SITE_URL', 'TZ']);
});

test('AUD-SEC-08: неуспешен запис на рецепта не оставя временен файл', (t) => {
  const dir = path.join(ctx.config.contentDir, 'supa'), before = fs.readFileSync(path.join(dir, 'index.md'), 'utf8');
  const real = fs.renameSync;
  t.mock.method(fs, 'renameSync', (...a) => { if (String(a[0]).includes('.tmp-')) throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); return real(...a); });
  assert.throws(() => rec.writeRecipe(ctx, 'supa', { ...rec.readRecipe(ctx, 'supa').data, title: 'Друго' }, ''), /ENOSPC/);
  t.mock.restoreAll();
  assert.deepEqual(fs.readdirSync(dir).filter((f) => f.includes('.tmp-')), []);
  assert.equal(fs.readFileSync(path.join(dir, 'index.md'), 'utf8'), before);
});

test('AUD-SEC-07: настройките не обещават проверка срещу ботове, която не съществува', async () => {
  const b = adminClient(app, { ip: '203.0.113.22' }); await b.login('owner@example.invalid', 'Силна-парола-2026!');
  const html = await (await b.raw('GET', '/admin/settings', { json: false })).res.text();
  assert.doesNotMatch(html, /Turnstile/);
  assert.equal('verifyTurnstile' in (await import('../lib/community.mjs')), false);
});
