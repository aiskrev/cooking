// Вълна 1 от одита на 16.12.2026: заключване на входа (AUD-SEC-04).
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx();
const A = await import('../lib/auth.mjs');
const C = await import('../lib/crypto.mjs');
const { createApp } = await import('../app.mjs');
test.after(cleanup);

const EMAIL = 'owner@example.invalid', PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: EMAIL, password: PW });
const app = createApp(ctx);
const reset = () => ctx.db.run('DELETE FROM login_attempts');
const guess = (ip, n = 1) => Promise.all(Array.from({ length: n }, (_, i) => A.attemptLogin(ctx, { email: EMAIL, password: 'грешна-' + i, ip })));

test('5 грешни опита от чужд адрес не заключват собственика, и от ново устройство', async () => {
  reset();
  const attacker = adminClient(app, { ip: '198.51.100.1' });
  for (let i = 0; i < 5; i++) await attacker.login(EMAIL, 'грешна-парола-' + i);
  assert.equal((await attacker.login(EMAIL, PW)).status, 429, 'чуждият адрес е заключен');
  assert.equal((await adminClient(app, { ip: '203.0.113.5' }).login(EMAIL, PW)).status, 302, 'собственикът влиза');
});

test('опити от много адреси: непознатите устройства спират, познатото влиза; срокът не нараства', async () => {
  reset();
  const owner = adminClient(app, { ip: '203.0.113.5' });
  assert.equal((await owner.login(EMAIL, PW)).status, 302);
  assert.ok(owner.jar.get('rdev'), 'устройството е запомнено');
  for (const round of [1, 2, 3]) {
    ctx.db.run('UPDATE login_attempts SET locked_until = 0');
    for (let i = 0; i < 8; i++) await guess(`198.51.${round}.${i}`, 4); // под прага за адрес, над общия за имейла
    const until = A.lockedUntil(ctx, ['email:' + C.sha256(EMAIL).slice(0, 24)]);
    assert.ok(until && until - Date.now() <= ctx.config.login.baseLockMs, 'заключването по имейл е винаги 15 минути');
  }
  assert.equal((await adminClient(app, { ip: '192.0.2.9' }).login(EMAIL, PW)).status, 429, 'непознато устройство чака');
  owner.jar.delete('rsid');
  assert.equal((await owner.login(EMAIL, PW)).status, 302, 'познатото устройство влиза');
});

test('познатото устройство има свой брояч и влиза и от заключен общ адрес', async () => {
  reset();
  const ip = '203.0.113.77';
  const owner = adminClient(app, { ip });
  await owner.login(EMAIL, PW); owner.jar.delete('rsid');
  await guess(ip, 5);
  assert.equal((await adminClient(app, { ip }).login(EMAIL, PW)).status, 429);
  assert.equal((await owner.login(EMAIL, PW)).status, 302);
  owner.jar.delete('rsid');
  const device = owner.jar.get('rdev');
  for (let i = 0; i < 5; i++) await A.attemptLogin(ctx, { email: EMAIL, password: 'грешна-' + i, ip, device });
  assert.equal((await owner.login(EMAIL, PW)).status, 429, 'откраднато устройство не може да налучква безкрайно');
});

test('кодът за устройство не се подправя, изтича, важи за един човек и пада при нова парола', async () => {
  const user = ctx.db.get('SELECT * FROM admin_users WHERE email = ?', EMAIL);
  const v = A.issueDevice(ctx, user);
  const [id, until, mac] = v.split('.');
  assert.equal(A.deviceId(ctx, user, v), id);
  for (const bad of ['', 'x', `${id}.${Number(until) + 1}.${mac}`, `друг.${until}.${mac}`, `${id}.${until}.`, `${id}.${until}`]) assert.equal(A.deviceId(ctx, user, bad), null, bad);
  assert.equal(A.deviceId(ctx, { ...user, id: user.id + 1 }, v), null);
  assert.equal(A.deviceId(ctx, { ...user, password_hash: 'нов' }, v), null);
  assert.equal(A.deviceId(ctx, null, v), null);
  const days = ctx.config.login.deviceMs;
  ctx.config.login.deviceMs = -1000;
  try { assert.equal(A.deviceId(ctx, user, A.issueDevice(ctx, user)), null, 'изтекъл'); } finally { ctx.config.login.deviceMs = days; }
});

test('устройството се запомня чак след втория фактор', async () => {
  reset();
  const { id } = ctx.db.get('SELECT id FROM admin_users WHERE email = ?', EMAIL);
  const { secret } = A.startTotpSetup(ctx, { id, email: EMAIL });
  const now = Math.floor(Date.now() / 30000);
  assert.equal(A.enableTotp(ctx, id, C.hotp(secret, now - 1)).ok, true);
  try {
    const b = adminClient(app, { ip: '203.0.113.99' });
    assert.match((await b.login(EMAIL, PW)).location, /\/admin\/login\/mfa/);
    assert.equal(b.jar.get('rdev'), undefined, 'само с паролата още не е познато');
    const b2 = adminClient(app, { ip: '203.0.113.99' });
    assert.equal((await b2.login(EMAIL, PW, { code: C.hotp(secret, now) })).location, '/admin');
    assert.ok(b2.jar.get('rdev'));
  } finally { A.disableTotp(ctx, id); }
});
