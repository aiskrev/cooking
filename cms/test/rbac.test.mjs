// Роли и права: матрица, налагане на сървъра при всеки маршрут, управление на потребителите, сесии, миграция, Cloudflare Access.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'testova-supa': {}, 'chernova': { publication: 'draft' } } });
const A = await import('../lib/auth.mjs');
const R = await import('../lib/rbac.mjs');
const AD = await import('../lib/admins.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);

const PW = 'Силна-парола-2026!';
let ipN = 10;
const client = () => adminClient(app, { ip: `203.0.113.${++ipN}` });
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'Собственик', password: PW });
const ownerId = ctx.db.get("SELECT id FROM admin_users WHERE email = 'owner@example.invalid'").id;

/** Създава потребител с роля и го прави „готов“ (без принудителна смяна на паролата). */
let mkN = 0;
async function mk(role, { canPublish = false } = {}) {
  const email = `${role}${canPublish ? '-pub' : ''}${++mkN}@example.invalid`;
  const r = await AD.createAdmin(ctx, { email, name: role, password: PW, role, canPublish, createdBy: ownerId });
  assert.equal(r.ok, true, r.error);
  ctx.db.run('UPDATE admin_users SET must_change_password = 0, can_publish = ? WHERE id = ?', canPublish ? 1 : 0, r.id);
  const b = client();
  const l = await b.login(email, PW);
  assert.equal(l.status, 302, `вход на ${role}`);
  assert.ok(b.csrf, `CSRF токен за ${role}`);
  return b;
}
const owner = client();
assert.equal((await owner.login('owner@example.invalid', PW)).status, 302);

test('матрица: собственикът има всичко; администраторът – без потребители и възстановяване; наблюдателят не пише', () => {
  const all = R.ROLE_PERMISSIONS.owner;
  assert.ok(all.includes('users.manage') && all.includes('backup.restore'));
  assert.ok(!R.ROLE_PERMISSIONS.admin.includes('users.manage') && !R.ROLE_PERMISSIONS.admin.includes('backup.restore'));
  for (const p of R.ROLE_PERMISSIONS.viewer) assert.ok(/\.read$/.test(p), `наблюдател: ${p}`);
  assert.ok(!R.ROLE_PERMISSIONS.moderator.includes('recipes.read'), 'модераторът не вижда чернови');
  assert.ok(!R.ROLE_PERMISSIONS.editor.includes('recipes.publish'));
  assert.ok(R.permissionsOf({ role: 'editor', can_publish: 1 }).has('site.publish'), 'публикуването се дава поотделно');
  assert.equal(R.permissionsOf({ role: 'owner', status: 'disabled' }).size, 0, 'изключен акаунт няма права');
});

test('всеки регистриран маршрут на /admin има запис в таблицата на правата (отказ по подразбиране)', () => {
  const missing = [];
  for (const r of app.routes) {
    if (!r.path.startsWith('/admin') || r.method === 'ALL') continue;
    if (/^\/admin\/(login|logout)/.test(r.path)) continue;
    const probe = r.path.replace(/:[a-zA-Z]+/g, 'x').replace(/\*/g, 'x');
    if (R.requiredPermission(r.method, probe) === undefined) missing.push(`${r.method} ${r.path}`);
  }
  assert.deepEqual(missing, [], 'маршрути без правило');
  assert.equal(R.requiredPermission('GET', '/admin/няма-такъв'), undefined);
  assert.equal(R.requiredPermission('POST', '/admin/api/recipes/x/state'), 'recipes.publish');
});

test('без вход: страниците пренасочват, API връща 401', async () => {
  const b = client();
  assert.equal((await b.raw('GET', '/admin/recipes', { json: false })).status, 302);
  assert.equal((await b.raw('GET', '/admin/api/recipes/testova-supa')).status, 401);
  assert.equal((await b.raw('POST', '/admin/api/recipes', { body: {} })).status, 401);
});

test('наблюдател: чете, но не променя нищо', async () => {
  const v = await mk('viewer');
  assert.equal((await v.raw('GET', '/admin/recipes', { json: false })).status, 200);
  assert.equal((await v.raw('GET', '/admin/api/recipes/testova-supa')).status, 200);
  assert.equal((await v.raw('GET', '/admin/audit', { json: false })).status, 200);
  for (const [m, p, body] of [['PUT', '/admin/api/recipes/testova-supa', { data: {} }], ['POST', '/admin/api/recipes', { data: {} }], ['POST', '/admin/api/publish', {}],
    ['POST', '/admin/api/backup', {}], ['POST', '/admin/api/users', {}], ['POST', '/admin/api/recipes/testova-supa/media', {}], ['POST', '/admin/api/taxonomy/rename', {}],
    ['POST', '/admin/api/recipes/testova-supa/state', { publication: 'draft' }], ['DELETE', '/admin/api/recipes/chernova', { confirm: 'chernova' }]]) {
    assert.equal((await v.req(m, p, body)).status, 403, `${m} ${p}`);
  }
  assert.equal((await v.raw('GET', '/admin/users', { json: false })).status, 403);
  assert.equal((await v.raw('GET', '/admin/comments', { json: false })).status, 403);
});

test('модератор: само коментари; без чернови и рецепти', async () => {
  const m = await mk('moderator');
  assert.equal((await m.raw('GET', '/admin/comments', { json: false })).status, 200);
  assert.equal((await m.raw('GET', '/admin/recipes', { json: false })).status, 403);
  assert.equal((await m.raw('GET', '/admin/api/recipes/chernova')).status, 403);
  const dash = await (await m.raw('GET', '/admin', { json: false })).res.text();
  assert.ok(!dash.includes('Рецепта chernova'), 'таблото не показва чернови');
  assert.equal((await m.req('POST', '/admin/api/publish', {})).status, 403);
});

test('редактор: пише, но не публикува; с право за публикуване – може', async () => {
  const e = await mk('editor');
  const put = await e.req('PUT', '/admin/api/recipes/chernova', { data: { ...ctx && {}, title: 'Рецепта chernova', description: 'Описание на тестова рецепта, достатъчно дълго.', category: 'Основни ястия', servings: 4, prepTime: 10, cookTime: 20, ingredients: [{ items: [{ name: 'вода', amount: 1, unit: 'л' }] }], steps: [{ text: 'Сварете водата.' }] } });
  assert.equal(put.status, 200, JSON.stringify(put.data));
  assert.equal((await e.req('POST', '/admin/api/recipes/chernova/state', { publication: 'published' })).status, 403, 'смяна на състояние – без право');
  assert.equal((await e.req('POST', '/admin/api/publish', {})).status, 403, 'публикуване на сайта – без право');
  assert.equal((await e.req('DELETE', '/admin/api/recipes/chernova', { confirm: 'chernova' })).status, 403);
  assert.equal((await e.req('POST', '/admin/api/users', {})).status, 403);
  assert.equal((await e.raw('GET', '/admin/users', { json: false })).status, 403);
  const p = await mk('editor', { canPublish: true });
  assert.notEqual((await p.req('POST', '/admin/api/recipes/chernova/state', { publication: 'draft' })).status, 403);
  assert.ok(R.permissionsOf({ role: 'editor', can_publish: 1 }).has('recipes.publish'));
});

test('преводач: превод – да; рецепта, снимки, таксономия – не', async () => {
  const t = await mk('translator');
  assert.equal((await t.raw('GET', '/admin/api/recipes/testova-supa/translation')).status, 200);
  assert.notEqual((await t.req('POST', '/admin/api/recipes/testova-supa/translation', {})).status, 403);
  assert.equal((await t.req('PUT', '/admin/api/recipes/testova-supa', { data: {} })).status, 403);
  assert.equal((await t.req('POST', '/admin/api/recipes/testova-supa/media', {})).status, 403);
  assert.equal((await t.req('POST', '/admin/api/taxonomy/rename', { kind: 'tag', from: 'a', to: 'b' })).status, 403);
  assert.equal((await t.req('POST', '/admin/api/recipes/testova-supa/media/x.webp/crop', {})).status, 403);
});

test('администратор: съдържание – да; потребители – не', async () => {
  const a = await mk('admin');
  assert.equal((await a.raw('GET', '/admin/api/recipes/testova-supa')).status, 200);
  assert.equal((await a.raw('GET', '/admin/users', { json: false })).status, 403);
  assert.equal((await a.req('POST', '/admin/api/users', { email: 'x@example.invalid', role: 'editor', password: PW })).status, 403);
  assert.equal((await a.req('POST', `/admin/api/users/${ownerId}`, { role: 'viewer' })).status, 403);
  assert.equal((await a.req('POST', '/admin/api/backup', {})).status, 200);
});

test('отказаните опити се записват в журнала', () => {
  assert.ok(ctx.db.get("SELECT COUNT(*) n FROM audit_events WHERE action = 'authz.denied'").n >= 10);
});

test('собственикът създава потребител; първият вход изисква смяна на парола', async () => {
  const r = await owner.req('POST', '/admin/api/users', { email: 'Nov@Example.Invalid', name: 'Нов', role: 'editor', password: PW });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal((await owner.req('POST', '/admin/api/users', { email: 'nov@example.invalid', role: 'editor', password: PW })).status, 409, 'дублиран имейл');
  assert.equal((await owner.req('POST', '/admin/api/users', { email: 'o2@example.invalid', role: 'owner', password: PW })).status, 422, 'собственик не се дава от интерфейса');
  assert.equal((await owner.req('POST', '/admin/api/users', { email: 'o3@example.invalid', role: 'editor', password: 'къса' })).status, 422);
  const b = client();
  assert.equal((await b.login('nov@example.invalid', PW)).status, 302);
  assert.equal((await b.raw('GET', '/admin/recipes', { json: false })).location, '/admin/settings', 'принудително към настройките');
  assert.equal((await b.raw('GET', '/admin/api/recipes/testova-supa')).status, 403);
  const ch = await b.req('POST', '/admin/api/password', { current: PW, next: 'Съвсем-нова-парола-77' });
  assert.equal(ch.status, 200, JSON.stringify(ch.data));
  const b2 = client();
  await b2.login('nov@example.invalid', 'Съвсем-нова-парола-77');
  assert.equal((await b2.raw('GET', '/admin/recipes', { json: false })).status, 200);
});

test('последният собственик не може да бъде понижен или изключен; не може да се променя собственият акаунт', async () => {
  assert.equal(AD.updateAdmin(ctx, ownerId, { role: 'admin' }, 999).status, 409);
  assert.equal(AD.updateAdmin(ctx, ownerId, { status: 'disabled' }, 999).status, 409);
  assert.equal(AD.updateAdmin(ctx, ownerId, { status: 'disabled' }, ownerId).status, 409);
  assert.equal(AD.updateAdmin(ctx, ownerId, { role: 'owner' }, 999).ok, true);
});

test('изключен акаунт: сесиите се прекратяват веднага и входът е отказан', async () => {
  const e = await mk('editor');
  const id = ctx.db.get("SELECT id FROM admin_users WHERE email LIKE 'editor%' ORDER BY id DESC LIMIT 1").id;
  assert.equal((await e.raw('GET', '/admin/api/recipes/testova-supa')).status, 200);
  assert.equal((await owner.req('POST', `/admin/api/users/${id}`, { status: 'disabled' })).status, 200);
  assert.equal((await e.raw('GET', '/admin/api/recipes/testova-supa')).status, 401, 'старата сесия не важи');
  const again = client();
  assert.equal((await again.login(ctx.db.get("SELECT email FROM admin_users WHERE id = ?", id).email, PW)).status, 401, 'вход е отказан със същото съобщение като при грешна парола');
  await owner.req('POST', `/admin/api/users/${id}`, { status: 'active' });
});

test('смяна на роля прекратява сесиите; нова парола от собственика изисква смяна', async () => {
  const t = await mk('viewer');
  const id = ctx.db.get("SELECT id FROM admin_users WHERE email LIKE 'viewer%' ORDER BY id DESC LIMIT 1").id;
  assert.equal((await owner.req('POST', `/admin/api/users/${id}`, { role: 'translator' })).status, 200);
  assert.equal((await t.raw('GET', '/admin/api/recipes/testova-supa')).status, 401);
  assert.equal((await owner.req('POST', `/admin/api/users/${id}/password`, { password: 'Друга-силна-парола-9' })).status, 200);
  assert.equal(ctx.db.get('SELECT must_change_password m FROM admin_users WHERE id = ?', id).m, 1);
  assert.equal((await owner.req('POST', `/admin/api/users/${ownerId}/password`, { password: PW })).status, 409, 'своята парола – от „Настройки“');
});

test('сесии: списък, прекратяване на отделна и на всички други; чужда сесия не се докосва', async () => {
  const a = client(), b = client();
  await a.login('owner@example.invalid', PW); await b.login('owner@example.invalid', PW);
  const list = (await a.raw('GET', '/admin/api/sessions')).data.sessions;
  assert.ok(list.length >= 2 && list.filter((s) => s.current).length === 1);
  assert.equal(list.find((s) => !s.current && s.handle !== undefined) !== undefined, true);
  const other = list.find((s) => !s.current);
  assert.equal((await a.req('POST', '/admin/api/sessions/revoke', { handle: other.handle })).status, 200);
  assert.equal((await a.req('POST', '/admin/api/sessions/revoke', { handle: 'zzzzzzzzzzzzzzzz' })).status, 404);
  const e = await mk('editor');
  const ed = (await e.raw('GET', '/admin/api/sessions')).data.sessions[0];
  assert.equal((await a.req('POST', '/admin/api/sessions/revoke', { handle: ed.handle })).status, 404, 'сесия на друг потребител');
  const n = await a.req('POST', '/admin/api/sessions/revoke-others', {});
  assert.equal(n.status, 200);
  assert.equal((await a.raw('GET', '/admin/api/sessions')).data.sessions.length, 1);
});

test('журналът е достъпен само с право и се филтрира', async () => {
  const o = client(); await o.login('owner@example.invalid', PW);
  const r = await o.raw('GET', '/admin/api/audit?action=login');
  assert.equal(r.status, 200);
  assert.ok(r.data.rows.every((x) => x.action.startsWith('login')));
  const m = await mk('moderator');
  assert.equal((await m.raw('GET', '/admin/api/audit')).status, 403);
});

test('миграция 003: данните, сесиите и кодовете за възстановяване се запазват', async () => {
  const { openDb, migrate } = await import('../lib/db.mjs');
  const fs = await import('node:fs'); const path = await import('node:path'); const os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mig-'));
  const db = openDb(path.join(dir, 'x.sqlite'));
  const mdir = path.join(process.cwd(), 'cms/migrations');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mig-sql-'));
  for (const f of ['001_init.sql', '002_accounts.sql']) fs.copyFileSync(path.join(mdir, f), path.join(tmp, f));
  migrate(db, tmp);
  db.run("INSERT INTO admin_users (id, email, display_name, password_hash, created_at) VALUES (7, 'old@example.invalid', 'Стар', 'h', 1)");
  db.run("INSERT INTO admin_sessions (id, user_id, csrf_token, created_at, last_seen_at, expires_at) VALUES ('s1', 7, 'c', 1, 1, 9999999999999)");
  db.run("INSERT INTO recovery_codes (user_id, code_hash) VALUES (7, 'x')");
  db.run("INSERT INTO recipe_revisions (slug, rev, action, snapshot, author_id, created_at) VALUES ('a', 1, 'save', '{}', 7, 1)");
  // всички следващи файлове, по ред; новите миграции не искат промяна тук
  const next = fs.readdirSync(mdir).filter((f) => f.endsWith('.sql')).sort().slice(2), done = migrate(db, mdir);
  assert.deepEqual(done.slice(0, 5), ["003_rbac.sql", "004_ops.sql", "005_rotation.sql", "006_workflow.sql", "007_ebag.sql"]); assert.deepEqual(done, next);
  const u = db.get('SELECT * FROM admin_users WHERE id = 7');
  assert.deepEqual([u.role, u.status, u.can_publish, u.email], ['owner', 'active', 1, 'old@example.invalid'], 'съществуващият администратор остава собственик');
  assert.equal(db.get('SELECT COUNT(*) n FROM admin_sessions').n, 1);
  assert.equal(db.get('SELECT COUNT(*) n FROM recovery_codes').n, 1);
  assert.equal(db.get('SELECT author_id a FROM recipe_revisions').a, 7);
  assert.equal(db.all('PRAGMA foreign_key_check').length, 0);
  assert.equal(db.get('PRAGMA foreign_keys').foreign_keys, 1, 'външните ключове са включени отново');
  db.close();
});

// ---------- Cloudflare Access ----------
const { verifyCfJwt, cfAccessSettings, resetCfKeyCache } = await import('../lib/cfaccess.mjs');
const kp = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...kp.publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };
const settings = { issuer: 'https://team.cloudflareaccess.com', certsUrl: 'https://team.cloudflareaccess.com/cdn-cgi/access/certs', aud: 'AUD123' };
const fetchKeys = async () => ({ keys: [jwk] });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function sign(payload, { alg = 'RS256', kid = 'k1', key = kp.privateKey } = {}) {
  const head = b64({ alg, typ: 'JWT', kid }), body = b64(payload);
  const sig = crypto.sign('RSA-SHA256', Buffer.from(`${head}.${body}`), key).toString('base64url');
  return `${head}.${body}.${sig}`;
}
const good = (over = {}) => ({ iss: settings.issuer, aud: [settings.aud], exp: Math.floor(Date.now() / 1000) + 600, email: 'Owner@Example.Invalid', sub: 's', ...over });

test('Cloudflare Access: валиден токен се приема; грешен подпис, издател, аудитория, срок, алгоритъм – не', async () => {
  resetCfKeyCache();
  const ok = await verifyCfJwt(sign(good()), settings, { fetchKeys });
  assert.deepEqual([ok.ok, ok.email], [true, 'owner@example.invalid']);
  const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  assert.equal((await verifyCfJwt(sign(good(), { key: other.privateKey }), settings, { fetchKeys })).reason, 'signature');
  assert.equal((await verifyCfJwt(sign(good({ iss: 'https://evil.example' })), settings, { fetchKeys })).reason, 'issuer');
  assert.equal((await verifyCfJwt(sign(good({ aud: ['други'] })), settings, { fetchKeys })).reason, 'audience');
  assert.equal((await verifyCfJwt(sign(good({ exp: 1 })), settings, { fetchKeys })).reason, 'expired');
  assert.equal((await verifyCfJwt(sign(good(), { alg: 'HS256' }), settings, { fetchKeys })).reason, 'alg');
  assert.equal((await verifyCfJwt(sign(good(), { alg: 'none' }), settings, { fetchKeys })).reason, 'alg');
  assert.equal((await verifyCfJwt('a.b', settings, { fetchKeys })).ok, false);
  assert.equal((await verifyCfJwt(undefined, settings, { fetchKeys })).ok, false);
  assert.equal((await verifyCfJwt(sign(good(), { kid: 'неизвестен' }), settings, { fetchKeys })).reason, 'kid');
  assert.equal(cfAccessSettings({ cfAccess: { teamDomain: 'team', aud: '' } }), null, 'без AUD проверката е изключена');
  assert.equal(cfAccessSettings({ cfAccess: { teamDomain: 'team', aud: 'x' } }).certsUrl, 'https://team.cloudflareaccess.com/cdn-cgi/access/certs');
});

test('Cloudflare Access включен: заявка без токен (директна към произхода) е отказана, със токен и съвпадащ имейл – влиза', async () => {
  const { config } = ctx;
  const saved = { ...config.cfAccess };
  Object.assign(config.cfAccess, { teamDomain: 'team', aud: 'AUD123', bindEmail: true });
  resetCfKeyCache();
  ctx.cfFetchKeys = fetchKeys;
  const app2 = createApp(ctx);
  try {
    const direct = adminClient(app2, { ip: '203.0.113.200' });
    assert.equal((await direct.raw('GET', '/admin/login', { json: false })).status, 403, 'страницата за вход без токен');
    assert.equal((await direct.raw('GET', '/admin/api/recipes/testova-supa')).status, 403);
    assert.equal((await direct.raw('GET', '/admin/assets/admin.css', { json: false })).status, 200, 'статичните стилове не са тайна');
    assert.equal((await direct.raw('GET', '/api/health')).status, 200, 'публичният API не се засяга');
    const hdr = { 'cf-access-jwt-assertion': sign(good()) };
    const b = adminClient(app2, { ip: '203.0.113.201', extraHeaders: hdr });
    assert.equal((await b.login('owner@example.invalid', PW, { formHeaders: hdr })).status, 302);
    assert.equal((await b.raw('GET', '/admin/api/recipes/testova-supa')).status, 200);
    // идентичност на друг човек в Cloudflare ≠ акаунта в приложението
    const hdr2 = { 'cf-access-jwt-assertion': sign(good({ email: 'drug@example.invalid' })) };
    const c2 = adminClient(app2, { ip: '203.0.113.202', extraHeaders: hdr2 });
    const l = await c2.login('owner@example.invalid', PW, { formHeaders: hdr2 });
    assert.equal(l.status, 401, 'вход с чужда идентичност от Cloudflare');
    assert.ok(ctx.db.get("SELECT COUNT(*) n FROM audit_events WHERE action IN ('login.identity_mismatch','access.denied')").n >= 2);
  } finally { Object.assign(config.cfAccess, saved); delete ctx.cfFetchKeys; }
});

test('CMS_REQUIRE_MFA: администратор без втори фактор е насочен към настройките', async () => {
  ctx.config.requireMfa = true;
  try {
    const e = await mk('admin');
    const r = await e.raw('GET', '/admin/recipes', { json: false });
    assert.equal(r.status, 302); assert.equal(r.location, '/admin/settings');
    assert.equal((await e.raw('GET', '/admin/settings', { json: false })).status, 200);
    assert.equal((await e.raw('GET', '/admin/api/recipes/testova-supa')).status, 403);
  } finally { ctx.config.requireMfa = false; }
});

// Регресия D-001: действие върху несъществуващ коментар е 404, не 500.
test('D-001: „отхвърляне на сигнали“ за несъществуващ коментар → 404 с разбираемо съобщение', async () => {
  const owner = adminClient(app, { ip: '203.0.113.201' });
  assert.equal((await owner.login('owner@example.invalid', PW)).status, 302);
  const r = await owner.req('POST', '/admin/api/comments/987654/dismiss', {});
  assert.equal(r.status, 404);
  assert.match(r.data.error, /не е намерен/);
});
