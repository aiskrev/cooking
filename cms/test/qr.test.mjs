// QR код за двустепенната защита: генерира се локално (SVG), без външни услуги и без изпълним код.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx();
const A = await import('../lib/auth.mjs');
const { qrSvg } = await import('../lib/qr.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });

test('qrSvg: валиден вграден SVG без скриптове и външни препратки', () => {
  const uri = 'otpauth://totp/Moderna%20kuhnya:owner%40example.invalid?secret=JBSWY3DPEHPK3PXP&issuer=Moderna%20kuhnya';
  const s = qrSvg(uri);
  assert.match(s, /^<svg [^>]*viewBox="0 0 (\d+) \1"/);
  assert.ok(s.endsWith('</svg>'));
  for (const bad of ['<script', 'href', 'onload', 'http://' + 'evil', '<image', 'foreignObject']) assert.ok(!s.includes(bad), bad);
  assert.equal(s, qrSvg(uri), 'детерминиран');
  assert.notEqual(s, qrSvg(uri + 'x'), 'зависи от съдържанието');
  assert.ok(s.length > 1500, 'има модули');
});

test('POST /admin/api/mfa/setup връща ключ, адрес и QR код; кодът води до същия адрес', async () => {
  const b = adminClient(app);
  assert.equal((await b.login('owner@example.invalid', PW)).status, 302);
  const r = await b.req('POST', '/admin/api/mfa/setup', {});
  assert.equal(r.status, 200, JSON.stringify(r.data).slice(0, 200));
  assert.match(r.data.uri, /^otpauth:\/\/totp\//);
  assert.ok(r.data.uri.includes(r.data.secret));
  assert.ok(r.data.qr.startsWith('<svg'));
  assert.equal(r.data.qr, qrSvg(r.data.uri));
});
