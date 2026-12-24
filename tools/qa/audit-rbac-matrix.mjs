// Независим одит на правата: за ВСЕКИ регистриран маршрут на /admin и ВСЯКА роля праща истинска заявка и записва кода на отговора.
// Очакването се изчислява от ТАБЛИЦАТА ROLE_PERMISSIONS + ROUTES; аномалия = отказана заявка, която е трябвало да мине, или минала, която е трябвало да бъде отказана.
// Пуска се в контейнер: node tools/qa/audit-rbac-matrix.mjs /out
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient } from '../../cms/test/helpers.mjs';

const out = process.argv[2] || '/tmp';
const { ctx, cleanup } = await makeCtx({ recipes: { 'proba-recepta': {} } });
const A = await import('../../cms/lib/auth.mjs');
const AD = await import('../../cms/lib/admins.mjs');
const { createApp } = await import('../../cms/app.mjs');
const R = await import('../../cms/lib/rbac.mjs');
const app = createApp(ctx);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const clients = {};
let ipn = 10;
// и двете роли с отделното право за публикуване (can_publish)
const VARIANTS = [...Object.keys(R.ROLES).map((k) => [k, k, 0]), ['editorpub', 'editor', 1], ['translatorpub', 'translator', 1]];
for (const [role, base, pub] of VARIANTS) {
  if (role !== 'owner') { const r = await AD.createAdmin(ctx, { email: `${role}@example.invalid`, password: PW, role: base }); ctx.db.run('UPDATE admin_users SET must_change_password = 0, can_publish = ? WHERE id = ?', pub, r.id); }
  const c = adminClient(app, { ip: `198.51.100.${ipn++}` });
  const lr = await c.login(`${role}@example.invalid`, PW);
  if (lr.status !== 302) throw new Error('вход ' + role + ' ' + lr.status);
  clients[role] = c;
}
const anon = adminClient(app, { ip: '198.51.100.99' });
const sub = (p) => p.replace(':slug', 'proba-recepta').replace(':file', 'x.webp').replace(':id', '1').replace(':rev', '1').replace(':name', 'x').replace(/:[a-z]+/g, '1');
const SKIP_WHEN_ALLOWED = [/^\/admin\/api\/publish(\/rollback)?$/]; // стартира истинско сглобяване – само проверка на отказа
const routes = [...new Map(app.routes.filter((r) => r.path.startsWith('/admin') && r.method !== 'ALL').map((r) => [r.method + ' ' + r.path, r])).values()];
const rows = [['method', 'route', 'required_permission', 'role', 'expected', 'observed_status', 'result']];
let anomalies = 0, total = 0;
for (const r of routes) {
  const p = sub(r.path); if (p.startsWith('/admin/assets') || ['/admin/login', '/admin/login/mfa', '/admin/logout'].includes(p)) continue;
  const need = R.requiredPermission(r.method === 'HEAD' ? 'GET' : r.method, p);
  for (const [role, base, pub] of VARIANTS) {
    const user = { role: base, status: 'active', can_publish: pub };
    const has = need === null ? true : need === undefined ? false : R.permissionsOf(user).has(need);
    if (has && SKIP_WHEN_ALLOWED.some((x) => x.test(p))) { rows.push([r.method, r.path, need, role, 'ALLOW', 'skipped', 'SKIPPED']); continue; }
    const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method) ? {} : undefined;
    const res = await clients[role].raw(r.method, p, { body, json: false });
    total++;
    const denied = res.status === 403 || res.status === 401;
    const ok = has ? !denied : denied;
    if (!ok) anomalies++;
    rows.push([r.method, r.path, need ?? (need === undefined ? 'NO-RULE' : 'session-only'), role, has ? 'ALLOW' : 'DENY', res.status, ok ? 'OK' : 'ANOMALY']);
  }
  // без вход: никога 200
  const u = await anon.raw(r.method, p, { body: ['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method) ? {} : undefined, json: false });
  total++;
  const uok = u.status === 302 || u.status === 401;
  if (!uok) anomalies++;
  rows.push([r.method, r.path, need ?? 'NO-RULE', 'ANONYMOUS', 'DENY', u.status, uok ? 'OK' : 'ANOMALY']);
}
// CSRF: промяна без токен
const noCsrf = [];
for (const [m, p] of [['POST', '/admin/api/recipes'], ['PUT', '/admin/api/recipes/proba-recepta/photos/layout'], ['POST', '/admin/api/categories'], ['POST', '/admin/api/users']]) {
  const c = clients.owner; const keep = c.csrf; c.csrf = null;
  const res = await c.raw(m, p, { body: {}, json: false }); c.csrf = keep;
  noCsrf.push([m + ' ' + p, res.status]);
}
fs.writeFileSync(path.join(out, 'rbac-matrix.csv'), rows.map((r) => r.join(',')).join('\n'));
fs.writeFileSync(path.join(out, 'rbac-summary.json'), JSON.stringify({ routes: routes.length, requests: total, anomalies, noCsrf }, null, 1));
console.log(JSON.stringify({ routes: routes.length, requests: total, anomalies, noCsrf }));
for (const r of rows) if (r[6] === 'ANOMALY') console.log('ANOMALY', r.join(' | '));
cleanup();
