// §35: резервното копие трябва да покрива рецептите и да се проверява; възстановяването да връща точно записаното.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'supa-a': {}, 'supa-b': {} } });
const B = await import('../lib/backup.mjs');
test.after(cleanup);
const idx = (s) => path.join(ctx.config.contentDir, s, 'index.md');

test('копие с --with-content съдържа рецептите, манифест със SHA-256 и минава проверка', () => {
  fs.mkdirSync(path.join(ctx.config.contentDir, 'supa-a/photos'), { recursive: true });
  fs.writeFileSync(path.join(ctx.config.contentDir, 'supa-a/photos/x.webp'), Buffer.from('снимка'));
  fs.writeFileSync(path.join(ctx.config.contentDir, '_cuisines.json'), '{"cuisines":[]}');
  const { dir, manifest } = B.createBackup(ctx, { withContent: true, stamp: 'T1' });
  assert.equal(manifest.recipes, 2);
  assert.ok(manifest.files['content/supa-a/index.md'] && manifest.files['content/supa-a/photos/x.webp'] && manifest.files['content/_cuisines.json'] && manifest.files['cms.sqlite']);
  assert.ok(!('secret.key' in manifest.files), 'тайният ключ не е в манифеста');
  assert.equal(B.verifyBackup(dir).ok, true);
});

test('повредено или липсващо във копието се открива', () => {
  const dir = path.join(ctx.paths.backups, 'T1');
  fs.appendFileSync(path.join(dir, 'content/supa-b/index.md'), '\nповреда');
  let v = B.verifyBackup(dir); assert.equal(v.ok, false); assert.match(v.problems.join(), /supa-b/);
  fs.rmSync(path.join(dir, 'content/supa-a/photos/x.webp'));
  v = B.verifyBackup(dir); assert.match(v.problems.join(), /липсва: content\/supa-a\/photos\/x\.webp/);
  assert.equal(B.verifyBackup(path.join(ctx.paths.backups, 'няма')).ok, false);
});

test('възстановяване: рецептите се връщат точно, прави се възстановително копие; повредено копие се отказва', () => {
  const { dir } = B.createBackup(ctx, { withContent: true, stamp: 'T2' });
  const before = fs.readFileSync(idx('supa-a'), 'utf8');
  fs.writeFileSync(idx('supa-a'), 'ИЗТРИТО'); fs.rmSync(path.join(ctx.config.contentDir, 'supa-b'), { recursive: true });
  const r = B.restoreContent(ctx, dir, { recoveryStamp: 'rec-test' });
  assert.equal(fs.readFileSync(idx('supa-a'), 'utf8'), before);
  assert.ok(fs.existsSync(idx('supa-b')));
  assert.ok(fs.existsSync(path.join(r.recovery, 'content/supa-a/index.md')), 'сегашното състояние е запазено преди замяната');
  assert.equal(fs.readFileSync(path.join(r.recovery, 'content/supa-a/index.md'), 'utf8'), 'ИЗТРИТО');
  fs.appendFileSync(path.join(dir, 'cms.sqlite'), 'x');
  assert.throws(() => B.restoreContent(ctx, dir), /не е цяло/);
});

test('копие без съдържание не може да върне рецепти', () => {
  const { dir } = B.createBackup(ctx, { stamp: 'T3' });
  assert.throws(() => B.restoreContent(ctx, dir), /не съдържа рецептите/);
});

test('всички .mjs файлове в cms/ се разбират от Node (напр. cli.mjs)', async () => {
  const { execFileSync } = await import('node:child_process');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const root = path.resolve(import.meta.dirname, '..');
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === 'test') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (e.name.endsWith('.mjs')) files.push(p);
  } };
  walk(root);
  assert.ok(files.length > 10);
  for (const f of files) execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
});
