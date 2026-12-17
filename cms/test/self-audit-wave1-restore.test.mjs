// Вълна 1 от одита на 16.12.2026: връщане на рецептите без загуба при грешка или прекъсване (AUD-BAK-03) и проверка на тайния ключ (AUD-BAK-04).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { makeCtx } from './helpers.mjs';

const { ctx, root, cleanup } = await makeCtx({ recipes: { 'supa-a': {}, 'supa-b': {}, 'supa-v': {} } });
const B = await import('../lib/backup.mjs');
const A = await import('../lib/auth.mjs');
const C = await import('../lib/crypto.mjs');
test.after(cleanup);

const live = ctx.config.contentDir;
const tree = () => fs.readdirSync(live, { recursive: true }).filter((f) => fs.statSync(path.join(live, f)).isFile()).sort().map((f) => f + ' ' + C.sha256(fs.readFileSync(path.join(live, f)))).join('\n');
const recoveries = () => fs.readdirSync(ctx.paths.backups).filter((n) => n.startsWith('recovery-'));
fs.writeFileSync(path.join(live, '_cuisines.json'), '{"cuisines":[]}');
const { dir } = B.createBackup(ctx, { withContent: true, stamp: '20261217000001' });
const saved = tree();
// сегашното състояние се различава: променена, махната и нова рецепта
fs.appendFileSync(path.join(live, 'supa-a/index.md'), '\nнов ред');
fs.rmSync(path.join(live, 'supa-b'), { recursive: true });
fs.cpSync(path.join(live, 'supa-v'), path.join(live, 'supa-nova'), { recursive: true });
const now = tree();
assert.notEqual(now, saved);

/** Пуска fn с подменена функция на fs и я връща след това. */
const patched = (name, make, fn) => { const real = fs[name]; fs[name] = make(real); try { return fn(); } finally { fs[name] = real; } };

test('грешка при всяко копиране или преместване оставя рецептите каквито са били', () => {
  let points = 0;
  for (const name of ['cpSync', 'renameSync', 'writeFileSync']) {
    for (let stopAt = 1; ; stopAt++) {
      let calls = 0, failed = false;
      patched(name, (real) => (...a) => { if (++calls === stopAt) { failed = true; throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' }); } return real(...a); }, () => {
        if (stopAt > 40) throw new Error('безкраен цикъл');
        try { B.restoreContent(ctx, dir, { recoveryStamp: 'recovery-1' }); } catch (e) { assert.match(e.message, /рецептите са каквито бяха: ENOSPC/); }
      });
      if (!failed) break; // няма толкова извиквания: възстановяването е минало докрай
      points++;
      assert.equal(tree(), now, `${name} №${stopAt}`);
      assert.deepEqual(recoveries(), [], 'непълно възстановително копие не остава');
    }
    // връщаме изходното положение за следващата функция
    assert.equal(tree(), saved);
    B.restoreContent(ctx, (() => { const d = path.join(ctx.paths.backups, 'recovery-1'); const m = path.join(ctx.paths.backups, '20261217000002'); fs.rmSync(m, { recursive: true, force: true }); fs.cpSync(dir, m, { recursive: true }); fs.rmSync(path.join(m, 'content'), { recursive: true }); fs.cpSync(path.join(d, 'content'), path.join(m, 'content'), { recursive: true });
      const mf = JSON.parse(fs.readFileSync(path.join(m, 'manifest.json'), 'utf8')); mf.files = { 'cms.sqlite': mf.files['cms.sqlite'] }; fs.writeFileSync(path.join(m, 'manifest.json'), JSON.stringify(mf)); return m; })(), { recoveryStamp: 'recovery-2' });
    assert.equal(tree(), now);
    for (const r of recoveries()) fs.rmSync(path.join(ctx.paths.backups, r), { recursive: true });
  }
  assert.ok(points >= 10, `проверени са само ${points} точки`);
});

test('спиране на услугата по средата: при следващото стартиране рецептите са или старите, или новите, но винаги всички', () => {
  const script = path.join(root, 'kill.mjs');
  fs.writeFileSync(script, `import fs from 'node:fs';
const B = await import(${JSON.stringify(path.resolve(import.meta.dirname, '../lib/backup.mjs'))});
const { config, paths } = await import(${JSON.stringify(path.resolve(import.meta.dirname, '../lib/config.mjs'))});
let n = 0; const real = fs.renameSync; fs.renameSync = (...a) => { if (++n === Number(process.argv[2])) process.kill(process.pid, 'SIGKILL'); return real(...a); };
B.restoreContent({ config, paths }, process.argv[3], { recoveryStamp: 'recovery-9' });`);
  const seen = new Set();
  for (let n = 1; n < 40; n++) {
    const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', script, String(n), dir], { encoding: 'utf8', env: process.env });
    if (r.status === 0) break;
    assert.equal(r.signal, 'SIGKILL', r.stderr);
    assert.throws(() => B.createBackup(ctx, { withContent: true, stamp: '20261217000003' }), /не е приключило/, 'не се копира смесено съдържание');
    const how = B.recoverRestore(ctx); seen.add(how);
    assert.equal(tree(), how === 'finished' ? saved : now, `спиране №${n}: ${how}`);
    assert.equal(B.recoverRestore(ctx), null);
    if (how === 'finished') { // обратно към изходното положение
      fs.appendFileSync(path.join(live, 'supa-a/index.md'), '\nнов ред'); fs.rmSync(path.join(live, 'supa-b'), { recursive: true }); fs.cpSync(path.join(live, 'supa-v'), path.join(live, 'supa-nova'), { recursive: true });
      assert.equal(tree(), now);
    }
  }
  assert.deepEqual([...seen].sort(), ['cancelled', 'finished']);
  assert.equal(tree(), saved, 'без прекъсване стига докрай');
});

test('без достатъчно място се отказва, преди да е копирано каквото и да е', () => {
  const before = tree();
  patched('statfsSync', () => () => ({ bavail: 10, bsize: 4096 }), () => assert.throws(() => B.restoreContent(ctx, dir, { recoveryStamp: 'recovery-7' }), /няма достатъчно място/));
  assert.equal(tree(), before);
  assert.ok(!fs.existsSync(path.join(ctx.paths.backups, 'recovery-7')));
});

const edit = (d, fn) => { const f = path.join(d, 'manifest.json'); const m = JSON.parse(fs.readFileSync(f, 'utf8')); fn(m); fs.writeFileSync(f, JSON.stringify(m)); };
const problems = (d) => B.verifyBackup(d).problems.join();

test('копие без ключ или с чужд ключ не се води цяло, но рецептите му могат да се върнат', () => {
  const d = B.createBackup(ctx, { withContent: true, stamp: '20261217000010' }).dir, key = path.join(d, 'secret.key');
  assert.equal(problems(d), '');
  fs.writeFileSync(key, Buffer.alloc(32, 7)); assert.match(problems(d), /не е ключът/);
  fs.writeFileSync(key, ''); assert.match(problems(d), /не е ключът/);
  fs.rmSync(key); assert.match(problems(d), /липсва secret\.key/);
  const t = fs.mkdtempSync(path.join(root, 'r-')), paths = { db: path.join(t, 'cms.sqlite'), secret: path.join(t, 'secret.key'), backups: path.join(t, 'b') };
  fs.writeFileSync(paths.secret, 'сегашен ключ');
  assert.throws(() => B.restoreDatabase({ paths }, d), /липсва secret\.key/);
  assert.equal(fs.existsSync(paths.db), false);
  assert.equal(B.restoreDatabase({ paths }, d, { allowNoKey: true }).hasKey, false, 'само с изрично съгласие');
  assert.equal(fs.readFileSync(paths.secret, 'utf8'), 'сегашен ключ');
  B.restoreContent(ctx, d, { recoveryStamp: 'recovery-8' });
});

test('по-старо копие без отпечатък: чуждият ключ се познава по шифрования втори фактор', async () => {
  const id = await A.createOwner(ctx, { email: 'owner@example.invalid', password: 'Силна-парола-2026!' });
  const bare = B.createBackup(ctx, { stamp: '20261217000011' }).dir;
  edit(bare, (m) => delete m.secretCheck);
  assert.equal(problems(bare), '', 'без втори фактор няма с какво да се сравни');
  const { secret } = A.startTotpSetup(ctx, { id, email: 'owner@example.invalid' });
  assert.equal(A.enableTotp(ctx, id, C.hotp(secret, Math.floor(Date.now() / 30000))).ok, true);
  const d = B.createBackup(ctx, { stamp: '20261217000012' }).dir;
  edit(d, (m) => delete m.secretCheck);
  assert.equal(problems(d), '');
  fs.writeFileSync(path.join(d, 'secret.key'), Buffer.alloc(32, 7));
  assert.match(problems(d), /не е ключът/);
});

test('изнесеното копие носи отпечатъка на ключа', () => {
  const { root: r } = B.createOffsite(ctx);
  const m = JSON.parse(fs.readFileSync(path.join(r, 'stage/manifest.json'), 'utf8'));
  assert.match(m.secretCheck, /^[0-9a-f]{64}$/);
  assert.ok(!JSON.stringify(m).includes(ctx.secret.toString('hex')));
});
