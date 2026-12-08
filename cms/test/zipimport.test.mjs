// ZIP внос: рецепти + снимки, ред на снимките, защита (ZIP Slip, бомби, повреди), права.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import sharp from 'sharp';
import { makeCtx, adminClient, minimal } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'sashtestvuvasta': {} } });
const A = await import('../lib/auth.mjs');
const AD = await import('../lib/admins.mjs');
const Z = await import('../lib/zipimport.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'С', password: 'Силна-парола-2026!' });
const owner = adminClient(app);
assert.equal((await owner.login('owner@example.invalid', 'Силна-парола-2026!')).status, 302);

/** Минимален ZIP писач: [{name, data, deflate?, flags?, rawCrc?}] */
function zip(files) {
  const parts = [], cd = []; let off = 0;
  for (const f of files) {
    const name = Buffer.from(f.name), data = Buffer.from(f.data);
    const comp = f.deflate === false ? data : zlib.deflateRawSync(data);
    const method = f.deflate === false ? 0 : 8, crc = f.badCrc ? 1 : zlib.crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(f.flags ?? 0, 6); lh.writeUInt16LE(method, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26);
    parts.push(lh, name, comp);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(f.flags ?? 0, 8); ch.writeUInt16LE(method, 10); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(off, 42);
    cd.push(ch, name); off += 30 + name.length + comp.length;
  }
  const cdBuf = Buffer.concat(cd), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cdBuf.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cdBuf, end]);
}
const img = (i) => sharp({ create: { width: 320, height: 240, channels: 3, background: { r: 30 + i * 40, g: 90, b: 160 } } }).jpeg().toBuffer();
const recipeJson = (title, extra = {}) => JSON.stringify({ data: { ...minimal('x'), title }, body: 'Увод.', ...extra });
const post = (buf, dry = true) => { const fd = new FormData(); fd.append('file', new Blob([buf], { type: 'application/zip' }), 'p.zip'); fd.append('dryRun', dry ? '1' : '0'); return owner.raw('POST', '/admin/api/import/zip', { form: fd }); };

test('сух преглед не пише; запис създава чернови със снимки по име, с поръчан ред и корица; повторение е безвредно', async () => {
  const [a, b, c] = [await img(0), await img(1), await img(2)];
  const pkg = zip([
    { name: 'prva-recepta/recipe.json', data: recipeJson('Първа рецепта') },
    { name: 'prva-recepta/photos/10.jpg', data: c }, { name: 'prva-recepta/photos/2.jpg', data: a }, { name: 'prva-recepta/photos/1.jpg', data: b },
    { name: 'vtora/recipe.json', data: recipeJson('Втора рецепта', { order: ['b.jpg', 'a.jpg'], cover: 'a.jpg' }), deflate: false },
    { name: 'vtora/a.jpg', data: a }, { name: 'vtora/b.jpg', data: b },
    { name: 'sashtestvuvasta/recipe.json', data: recipeJson('Друга') },
    { name: 'samo-snimki/x.jpg', data: a },
    { name: '__MACOSX/vtora/._a.jpg', data: 'junk' },
  ]);
  const dry = await post(pkg);
  assert.equal(dry.status, 200, JSON.stringify(dry.data));
  const by = Object.fromEntries(dry.data.plan.map((p) => [p.key, p]));
  assert.equal(by['prva-recepta'].status, 'create'); assert.equal(by['prva-recepta'].photos, 3);
  assert.equal(by['sashtestvuvasta'].status, 'exists');
  assert.equal(by['samo-snimki'].status, 'error'); assert.match(by['samo-snimki'].errors[0], /само със снимки/);
  assert.ok(!fs.existsSync(path.join(ctx.config.contentDir, 'prva-recepta')), 'сухият преглед не пише');
  const done = await post(pkg, false);
  assert.equal(done.status, 201); assert.deepEqual(done.data.created.sort(), ['prva-recepta', 'vtora']);
  const r1 = rec.readRecipe(ctx, 'prva-recepta');
  assert.equal(r1.data.publication, 'draft');
  const names = Object.entries(r1.data.photos).sort((x, y) => x[1].order - y[1].order);
  assert.equal(names.length, 3);
  // естествен ред: 1.jpg (b) → 2.jpg (a) → 10.jpg (c): сравняваме по съдържание чрез оригиналите
  const orig = (f) => ctx.db.get('SELECT original_name FROM media_assets WHERE recipe_slug = ? AND file = ?', 'prva-recepta', f).original_name;
  assert.deepEqual(names.map(([f]) => orig(f)), ['1.jpg', '2.jpg', '10.jpg']);
  assert.equal(r1.data.cover, names[0][0]);
  const r2 = rec.readRecipe(ctx, 'vtora'); const n2 = Object.entries(r2.data.photos).sort((x, y) => x[1].order - y[1].order);
  const o2 = (f) => ctx.db.get('SELECT original_name FROM media_assets WHERE recipe_slug = ? AND file = ?', 'vtora', f).original_name;
  assert.deepEqual(n2.map(([f]) => o2(f)), ['b.jpg', 'a.jpg']); assert.equal(o2(r2.data.cover), 'a.jpg');
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'recipe.import'"));
  assert.ok(!fs.existsSync(path.join(ctx.config.contentDir, 'samo-snimki')));
  assert.equal((await post(pkg, false)).data.created.length, 0, 'идемпотентно');
});

test('защита: ZIP Slip, шифровани, повреден CRC, бомба, не-ZIP, повредена снимка', async () => {
  const ok = await img(1);
  for (const bad of ['../evil/recipe.json', '/abs/recipe.json', 'a/../../b.json', 'a\\b.json', 'C:/x.json']) {
    const r = await post(zip([{ name: bad, data: '{}' }]));
    assert.equal(r.status, 422, bad); assert.match(r.data.error, /Опасен път/);
  }
  assert.equal((await post(zip([{ name: 'a/recipe.json', data: '{}', flags: 1 }]))).status, 422);
  const crc = await post(zip([{ name: 'a/recipe.json', data: recipeJson('Х'), badCrc: true }]));
  assert.equal(crc.status, 200); assert.equal(crc.data.plan[0].status, 'error'); assert.match(crc.data.plan[0].errors[0], /контролна сума|повреден/);
  const bomb = zip([{ name: 'a/big.json', data: Buffer.alloc(3 * 1024 * 1024, 0) }]);
  assert.equal((await post(bomb)).status, 422); // 3 MB нули: степен на компресия над 200 → отказан
  const bomb2 = zip([{ name: 'a/x.jpg', data: Buffer.alloc(20 * 1024 * 1024, 0) }]);
  assert.equal((await post(bomb2)).status, 422); // 20 MB нули: също
  assert.equal((await post(Buffer.from('не е zip'.repeat(10)))).status, 422);
  const broken = await post(zip([{ name: 'dobra/recipe.json', data: recipeJson('Добра') }, { name: 'dobra/1.jpg', data: Buffer.from('не е снимка') }, { name: 'dobra/2.jpg', data: ok }]));
  assert.equal(broken.data.plan[0].status, 'error'); assert.match(broken.data.plan[0].errors.join(' '), /1\.jpg/);
  assert.equal((await post(zip([{ name: 'x/readme.txt', data: 'hi' }]))).status, 422);
  assert.ok(!fs.existsSync(path.join(ctx.config.contentDir, 'dobra')));
  assert.equal(Z.readZip(zip([{ name: 'a/b.jpg', data: ok }]))[0].read().length, ok.length);
});

test('права: наблюдател и преводач не внасят ZIP', async () => {
  for (const [role, ip] of [['viewer', '203.0.113.71'], ['translator', '203.0.113.72']]) {
    const r = await AD.createAdmin(ctx, { email: `${role}@example.invalid`, name: role, password: 'Силна-парола-2026!', role, createdBy: 1 });
    ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE id = ?', r.id);
    const c = adminClient(app, { ip }); assert.equal((await c.login(`${role}@example.invalid`, 'Силна-парола-2026!')).status, 302);
    const fd = new FormData(); fd.append('file', new Blob([zip([{ name: 'a/recipe.json', data: '{}' }])]), 'p.zip');
    assert.equal((await c.raw('POST', '/admin/api/import/zip', { form: fd })).status, 403, role);
  }
});
