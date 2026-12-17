// Вълна 0 от самооценката (16.12.2026): AUD-SEC-01, AUD-SEC-02, AUD-BAK-01 и AUD-BAK-02.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, root, cleanup } = await makeCtx({ recipes: { 'supa-a': {}, 'supa-b': {} } });
const A = await import('../lib/auth.mjs');
const C = await import('../lib/crypto.mjs');
const B = await import('../lib/backup.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const EMAIL = 'owner@example.invalid';
const PW = 'Силна-парола-2026!';
const ownerId = await A.createOwner(ctx, { email: EMAIL, password: PW });
const code = (secret, shift = 0) => C.hotp(secret, Math.floor(Date.now() / 30000) + shift);
/** Следващият валиден код: вече приетите стъпки не важат втори път. */
const fresh = (secret) => { ctx.db.run('UPDATE admin_users SET totp_last_step = 0 WHERE id = ?', ownerId); return code(secret); };

// ---------- AUD-SEC-01 ----------
let oldSecret;
test('първо включване: ключът не се записва, преди да е потвърден с код', async () => {
  const b = adminClient(app);
  await b.login(EMAIL, PW);
  const r = await b.req('POST', '/admin/api/mfa/setup', {});
  assert.equal(r.status, 200);
  assert.equal(ctx.db.get('SELECT totp_secret FROM admin_users').totp_secret, null);
  assert.equal((await b.req('POST', '/admin/api/mfa/enable', { code: '000000' })).status, 422);
  assert.equal((await b.req('POST', '/admin/api/mfa/enable', { code: code(r.data.secret) })).status, 200);
  oldSecret = r.data.secret;
  assert.equal(ctx.db.get('SELECT totp_enabled FROM admin_users').totp_enabled, 1);
});

test('отворена сесия без парола и код не може да смени втория фактор; старият остава в сила', async () => {
  const b = adminClient(app, { ip: '203.0.113.60' });
  assert.equal((await b.login(EMAIL, PW, { code: fresh(oldSecret) })).status, 302);
  for (const body of [{}, { password: PW }, { password: 'друга-парола-1', code: code(oldSecret) }]) {
    const r = await b.req('POST', '/admin/api/mfa/setup', body);
    assert.equal(r.status, 422);
    assert.equal(r.data.secret, undefined);
  }
  assert.equal((await b.req('POST', '/admin/api/mfa/enable', { code: '123456' })).status, 422, 'няма започната настройка');
  assert.equal(ctx.db.get('SELECT totp_enabled FROM admin_users').totp_enabled, 1);
  assert.equal(A.checkSecondFactor(ctx, ownerId, fresh(oldSecret)), true);
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'mfa.reauth_failed'"));
  ctx.db.run('DELETE FROM login_attempts');
});

test('смяна с парола и стар код: старият важи до потвърждението, после другите сесии падат', async () => {
  const other = adminClient(app, { ip: '203.0.113.61' });
  await other.login(EMAIL, PW, { code: fresh(oldSecret) });
  const b = adminClient(app, { ip: '203.0.113.62' });
  await b.login(EMAIL, PW, { code: fresh(oldSecret) });
  const r = await b.req('POST', '/admin/api/mfa/setup', { password: PW, code: fresh(oldSecret) });
  assert.equal(r.status, 200);
  assert.equal(A.checkSecondFactor(ctx, ownerId, code(r.data.secret)), false, 'новият още не важи');
  assert.equal(A.checkSecondFactor(ctx, ownerId, fresh(oldSecret)), true, 'старият още важи');
  assert.equal((await b.req('POST', '/admin/api/mfa/enable', { code: code(r.data.secret) })).status, 200);
  assert.equal(A.checkSecondFactor(ctx, ownerId, fresh(oldSecret)), false, 'старият вече не важи');
  assert.equal(A.checkSecondFactor(ctx, ownerId, fresh(r.data.secret)), true);
  assert.equal((await other.req('GET', '/admin/api/sessions')).status, 401, 'другата сесия е прекратена');
  assert.equal((await b.req('GET', '/admin/api/sessions')).status, 200);
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'mfa.enabled' AND target = 'replace'"));
  oldSecret = r.data.secret;
});

test('налучкването на паролата при смяна и изключване се спира, без да заключва входа', async () => {
  const b = adminClient(app, { ip: '203.0.113.63' });
  await b.login(EMAIL, PW, { code: fresh(oldSecret) });
  for (let i = 0; i < 5; i++) await b.req('POST', '/admin/api/mfa/disable', { password: 'грешна-парола-' + i, code: '000000' });
  assert.equal((await b.req('POST', '/admin/api/mfa/disable', { password: PW, code: fresh(oldSecret) })).status, 429);
  assert.equal((await b.req('POST', '/admin/api/mfa/setup', { password: PW, code: fresh(oldSecret) })).status, 429);
  assert.equal((await adminClient(app, { ip: '203.0.113.64' }).login(EMAIL, PW, { code: fresh(oldSecret) })).status, 302);
  ctx.db.run('DELETE FROM login_attempts');
});

test('настройка, която не е потвърдена 10 минути, изтича', (t) => {
  const s = A.startTotpSetup(ctx, { id: ownerId, email: EMAIL });
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 11 * 60e3 });
  assert.deepEqual(A.enableTotp(ctx, ownerId, code(s.secret)), { ok: false, expired: true });
});

// ---------- AUD-SEC-02 ----------
test('голямо тяло преди вход се отказва с 413, без да се чете докрай', async () => {
  for (const p of ['/admin/login', '/admin/login/mfa', '/admin/logout']) {
    const withLength = await app.request(p, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'content-length': String(1024 ** 3) }, body: 'a=1' });
    assert.equal(withLength.status, 413, p);
    let read = 0; // поток без обявена дължина
    const body = new ReadableStream({ pull(c) { read += 8192; if (read > 1024 ** 2) c.close(); else c.enqueue(new Uint8Array(8192).fill(97)); } });
    const chunked = await app.request(p, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body, duplex: 'half' });
    assert.equal(chunked.status, 413, p);
    assert.ok(read <= 64 * 1024, `${p}: прочетени ${read}`);
  }
});

test('и влязъл администратор има граница за форма и за JSON', async () => {
  const b = adminClient(app, { ip: '203.0.113.65' });
  await b.login(EMAIL, PW, { code: fresh(oldSecret) });
  const form = await b.raw('POST', '/admin/api/password', { form: { x: 'а'.repeat(70 * 1024) }, headers: { 'x-csrf-token': '' } });
  assert.equal(form.status, 413);
  assert.equal((await b.req('POST', '/admin/api/password', { current: 'x'.repeat(7 * 1024 * 1024) })).status, 413);
  assert.equal((await b.req('POST', '/admin/api/password', { current: 'x', next: 'y' })).status, 422, 'обикновената заявка минава');
});

// ---------- AUD-BAK-02 ----------
const cli = (data, ...args) => spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'cms/cli.mjs', ...args], { env: { ...process.env, DATA_DIR: data }, encoding: 'utf8' });
/** Отделна папка с данни, получена от копие на сегашната база. */
function dataDir(name) {
  const d = path.join(root, name);
  fs.mkdirSync(path.join(d, 'backups'), { recursive: true });
  ctx.db.snapshot(path.join(d, 'cms.sqlite'));
  fs.copyFileSync(ctx.paths.secret, path.join(d, 'secret.key'));
  return d;
}
const bytes = (d) => fs.readFileSync(path.join(d, 'cms.sqlite'));

test('повредено копие: код 1 и непроменена база', () => {
  const d = dataDir('r1');
  const before = bytes(d);
  const garbage = path.join(root, 'bad1'); fs.mkdirSync(garbage);
  fs.writeFileSync(path.join(garbage, 'cms.sqlite'), Buffer.alloc(4096, 7));
  const { dir: broken } = B.createBackup(ctx, { stamp: 'W1' });
  fs.appendFileSync(path.join(broken, 'cms.sqlite'), 'x');
  const { dir: noContent } = B.createBackup(ctx, { stamp: 'W2' });
  for (const args of [[garbage, '--force'], [garbage, '--force', '--no-manifest'], [broken, '--force'], [noContent, '--force', '--with-content']]) {
    const r = cli(d, 'restore', ...args);
    assert.equal(r.status, 1, args.join(' ') + r.stdout);
    assert.ok(before.equals(bytes(d)), 'базата е същата');
    assert.ok(!/Възстановено/.test(r.stdout));
  }
  assert.deepEqual(fs.readdirSync(d).filter((f) => f.includes('restoring')), []);
});

test('здраво копие: връща се, а предишната база и ключът остават в recovery-…', () => {
  const d = dataDir('r2');
  const before = bytes(d);
  fs.writeFileSync(path.join(d, 'secret.key'), 'стар ключ');
  const { dir } = B.createBackup(ctx, { stamp: 'W3' });
  const r = cli(d, 'restore', dir, '--force');
  assert.equal(r.status, 0, r.stderr);
  const rec = path.join(d, 'backups', fs.readdirSync(path.join(d, 'backups')).find((f) => f.startsWith('recovery-')));
  assert.ok(before.equals(fs.readFileSync(path.join(rec, 'cms.sqlite'))));
  assert.equal(fs.readFileSync(path.join(rec, 'secret.key'), 'utf8'), 'стар ключ');
  assert.deepEqual(B.checkDb(path.join(d, 'cms.sqlite')), []);
  assert.ok(fs.readFileSync(path.join(d, 'secret.key')).equals(fs.readFileSync(ctx.paths.secret)));
});

test('възстановява и когато сегашната база е повредена или липсва', () => {
  const { dir } = B.createBackup(ctx, { stamp: 'W4' });
  const d = dataDir('r3');
  fs.writeFileSync(path.join(d, 'cms.sqlite'), 'не е база');
  assert.equal(cli(d, 'restore', dir, '--force').status, 0);
  assert.match(cli(d, 'status').stdout, /Администратори: 1/);
  const empty = path.join(root, 'r4');
  assert.equal(cli(empty, 'restore', dir, '--force').status, 0);
  assert.match(cli(empty, 'status').stdout, /Администратори: 1/);
});

test('връщане от recovery-… с незатворена база взима и промените от WAL', async () => {
  const d = dataDir('r7');
  const rec = path.join(root, 'rec7'); fs.mkdirSync(rec);
  const { openDb } = await import('../lib/db.mjs');
  const live = openDb(path.join(d, 'cms.sqlite'));
  live.run("UPDATE admin_users SET display_name = 'от WAL'");
  for (const x of ['', '-wal']) fs.copyFileSync(path.join(d, 'cms.sqlite' + x), path.join(rec, 'cms.sqlite' + x));
  live.close();
  ctx.db.snapshot(path.join(d, 'cms.sqlite')); // сегашната база е без промяната
  assert.equal(cli(d, 'restore', rec, '--force').status, 1, 'без манифест – само с изричен флаг');
  assert.equal(cli(d, 'restore', rec, '--force', '--no-manifest').status, 0);
  const back = openDb(path.join(d, 'cms.sqlite'));
  assert.equal(back.get('SELECT display_name FROM admin_users').display_name, 'от WAL');
  back.close();
});

test('грешка по средата връща предишната база на място', () => {
  const d = dataDir('r5');
  const before = bytes(d);
  const { dir } = B.createBackup(ctx, { stamp: 'W5' });
  // папката за възстановителното копие не може да се създаде: на нейно място има файл
  fs.writeFileSync(path.join(d, 'backups', 'recovery-1'), '');
  const paths = { db: path.join(d, 'cms.sqlite'), secret: path.join(d, 'secret.key'), backups: path.join(d, 'backups') };
  assert.throws(() => B.restoreDatabase({ paths }, dir, { recoveryStamp: 'recovery-1' }), /на мястото си/);
  assert.ok(before.equals(bytes(d)));
  assert.deepEqual(fs.readdirSync(d).filter((f) => f.includes('restoring')), []);
});

// ---------- AUD-BAK-01 ----------
test('изнасяне: снимка се праща веднъж, а копието се сглобява цяло', () => {
  const photos = path.join(ctx.config.contentDir, 'supa-a/photos');
  fs.mkdirSync(photos, { recursive: true });
  fs.writeFileSync(path.join(photos, '1.webp'), 'снимка 1');
  fs.writeFileSync(path.join(photos, '1-kopie.webp'), 'снимка 1'); // еднакво съдържание – един път
  const off = path.join(ctx.config.dataDir, 'offsite');
  const packs = path.join(root, 'packs'); fs.mkdirSync(packs);
  const send = (n) => { // каквото прави infra/backup/recipes-backup: tar -C / -T new-files и tar на stage
    for (const f of fs.readFileSync(path.join(off, 'new-files'), 'utf8').split('\n').filter(Boolean)) fs.cpSync('/' + f, path.join(packs, 'p' + n, f));
    fs.cpSync(path.join(off, 'stage'), path.join(root, 'day' + n), { recursive: true });
    B.offsiteDone(ctx);
  };
  assert.equal(B.createOffsite(ctx).fresh, 1);
  assert.ok(!fs.existsSync(path.join(off, 'stage/content/supa-a/photos')), 'снимките не са в дневния пакет');
  send(1);
  assert.ok(!fs.existsSync(path.join(off, 'stage')), 'работната папка с ключа е изтрита');
  fs.writeFileSync(path.join(photos, '2.webp'), 'снимка 2');
  assert.equal(B.createOffsite(ctx).fresh, 1, 'само новата');
  assert.equal(B.createOffsite(ctx).fresh, 1, 'без offsiteDone остава за следващия път');
  send(2);
  fs.rmSync(path.join(photos, '1.webp'));
  assert.equal(B.createOffsite(ctx).fresh, 0);
  send(3);

  const v = B.assembleOffsite(path.join(root, 'day2'), packs, path.join(root, 'copy2'));
  assert.deepEqual(v.problems, []);
  assert.equal(v.manifest.recipes, 2);
  for (const f of ['1.webp', '1-kopie.webp', '2.webp']) assert.ok(fs.existsSync(path.join(root, 'copy2/content/supa-a/photos', f)), f);
  const v3 = B.assembleOffsite(path.join(root, 'day3'), packs, path.join(root, 'copy3'));
  assert.equal(v3.ok, true);
  assert.ok(!fs.existsSync(path.join(root, 'copy3/content/supa-a/photos/1.webp')), 'изтритата снимка не се връща');
  const empty = path.join(root, 'nopacks'); fs.mkdirSync(empty);
  const bad = B.assembleOffsite(path.join(root, 'day2'), empty, path.join(root, 'copy4'));
  assert.match(bad.problems.join(), /липсва: content\/supa-a\/photos/);
  assert.equal(cli(path.join(root, 'r6'), 'restore', path.join(root, 'copy2'), '--force').status, 0);
});
