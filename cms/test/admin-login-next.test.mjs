// Изтекла сесия: след входа се отваря същата страница с филтрите; чужд адрес не се приема.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'edna-supa': {} } });
const A = await import('../lib/auth.mjs');
const { createApp } = await import('../app.mjs');
test.after(cleanup);
const app = createApp(ctx), PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
ctx.db.run('UPDATE admin_users SET must_change_password = 0');

test('защитена страница без сесия пази пътя и филтрите до входа и след него', async () => {
  const page = '/admin/comments?status=approved&slug=edna-supa&q=' + encodeURIComponent('вкусно & лесно');
  const r = await adminClient(app).raw('GET', page, { json: false });
  assert.equal(r.status, 302);
  const to = new URL(r.res.headers.get('location'), 'http://x');
  assert.equal(to.pathname, '/admin/login');
  assert.equal(to.searchParams.get('next'), page);
  const back = await adminClient(app).login('owner@example.invalid', PW, { next: page });
  assert.equal(back.status, 302);
  assert.equal(back.res.headers.get('location'), page);
});

test('чужд адрес в next води към началото на администрацията', async () => {
  for (const next of ['https://evil.example/', '//evil.example', '/\\evil.example', '/admin\r\nX: 1']) {
    const r = await adminClient(app).login('owner@example.invalid', PW, { next });
    assert.equal(r.res.headers.get('location'), '/admin', next);
  }
});
