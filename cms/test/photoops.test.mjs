// v5: операции на визуалната галерия през истинските маршрути – изтриване на група с отмяна, роли независимо от реда,
// местене и копиране между рецепти (сблъсък на имена, BG/EN, произход, оригинали), конкурентност, права, невалидни данни.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'iztochnik': { title: 'Източник за тест' }, 'tsel': { title: 'Цел за тест' }, 'treta': { title: 'Трета рецепта' } } });
const A = await import('../lib/auth.mjs');
const AD = await import('../lib/admins.mjs');
const T = await import('../lib/translations.mjs');
const L = await import('../lib/library.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
let ipN = 10;
const client = () => adminClient(app, { ip: `203.0.113.${++ipN}` });
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'Собственик', password: PW });
const ownerId = ctx.db.get("SELECT id FROM admin_users WHERE email = 'owner@example.invalid'").id;
const b = client(); assert.equal((await b.login('owner@example.invalid', PW)).status, 302);
async function mk(role) {
  const email = `${role}@example.invalid`;
  const r = await AD.createAdmin(ctx, { email, name: role, password: PW, role, createdBy: ownerId });
  ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE id = ?', r.id);
  const x = client(); assert.equal((await x.login(email, PW)).status, 302); return x;
}

const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const pdir = (s) => path.join(ctx.config.contentDir, s, 'photos');
const model = async (s) => (await b.raw('GET', `/admin/api/recipes/${s}/photos`)).data;
const order = async (s) => (await model(s)).items.map((i) => i.file);
const data = (s) => rec.readRecipe(ctx, s).data;
const N = (i) => `${String(i).padStart(2, '0')}-kadar-${i}.webp`;
const shas = {};

async function seed(slug, n, { prefix = '' } = {}) {
  fs.mkdirSync(pdir(slug), { recursive: true });
  const files = [];
  for (let i = 1; i <= n; i++) {
    const f = prefix + N(i);
    await sharp({ create: { width: 80 + i, height: 60, channels: 3, background: { r: (i * 23) % 255, g: (i * 71) % 255, b: (i * 131) % 255 } } }).webp().toFile(path.join(pdir(slug), f));
    shas[`${slug}/${f}`] = sha(path.join(pdir(slug), f)); files.push(f);
  }
  const r = rec.readRecipe(ctx, slug);
  const photos = Object.fromEntries(files.map((f, i) => [f, { alt: `Кадър ${i + 1} от ${slug} – описание`, caption: `Подпис ${i + 1}`, order: i + 1 }]));
  rec.writeRecipe(ctx, slug, { ...r.data, photos, cover: files[0], steps: [{ text: 'Първа стъпка.', photo: files[2] }, { text: 'Втора стъпка.' }] }, r.body);
  fs.writeFileSync(path.join(ctx.config.contentDir, slug, 'manifest.json'), JSON.stringify({ slug, photos: Object.fromEntries(files.map((f) => [f, { sourceName: `src-${f}`, sourceSha256: shas[`${slug}/${f}`] }])) }, null, 2));
  T.writeTranslation(ctx, slug, { ...rec.readRecipe(ctx, slug).data, title: `EN ${slug}`, photos: Object.fromEntries(files.map((f, i) => [f, { alt: `EN alt ${i + 1}`, order: i + 1 }])) }, '');
  return files;
}

let F;
test('подготовка: две рецепти с по десет различни снимки, регистър на произхода и английска версия', async () => {
  F = await seed('iztochnik', 10);
  await seed('tsel', 3);
  assert.deepEqual(await order('iztochnik'), F);
});

test('изтриване на една снимка: изчезва, останалите се преномерират, отмяната я връща на същото място с описанията', async () => {
  const m = await model('iztochnik');
  const r = await b.req('POST', '/admin/api/recipes/iztochnik/photos/trash', { files: [F[4]], expectedMtime: m.mtime });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(r.data.order, F.filter((f) => f !== F[4]));
  assert.deepEqual(Object.values(data('iztochnik').photos).map((p) => p.order).sort((a, z) => a - z), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const u = await b.req('POST', '/admin/api/recipes/iztochnik/photos/untrash', { names: r.data.trashed.map((t) => t.name) });
  assert.equal(u.status, 200, JSON.stringify(u.data));
  assert.deepEqual(await order('iztochnik'), F, 'точно предишният ред');
  assert.equal(data('iztochnik').photos[F[4]].caption, 'Подпис 5');
  assert.equal(T.readTranslation(ctx, 'iztochnik').data.photos[F[4]].alt, 'EN alt 5');
  assert.equal(sha(path.join(pdir('iztochnik'), F[4])), shas[`iztochnik/${F[4]}`], 'същите байтове');
});

test('групово изтриване на заглавната, свързаната със стъпка и още една; ясна резервна заглавна; отмяната връща и ролите', async () => {
  const imp = await b.req('POST', '/admin/api/recipes/iztochnik/photos/impact', { files: [F[0], F[2], F[7]] });
  assert.deepEqual(imp.data.roles, ['cover']);
  assert.deepEqual(imp.data.steps.map((s) => s.step), [1]);
  const m = await model('iztochnik');
  const r = await b.req('POST', '/admin/api/recipes/iztochnik/photos/trash', { files: [F[0], F[2], F[7]], expectedMtime: m.mtime });
  assert.equal(r.status, 200);
  assert.equal(r.data.trashed.length, 3);
  assert.equal(r.data.coverChanged, F[1], 'заглавната стана първата останала снимка – съобщава се');
  assert.equal(data('iztochnik').cover, F[1]);
  assert.equal(data('iztochnik').steps[0].photo ?? '', '');
  assert.equal(L.listTrash(ctx).filter((t) => t.slug === 'iztochnik').length, 3);
  const u = await b.req('POST', '/admin/api/recipes/iztochnik/photos/untrash', { names: r.data.trashed.map((t) => t.name) });
  assert.equal(u.status, 200, JSON.stringify(u.data));
  assert.deepEqual(await order('iztochnik'), F);
  assert.equal(data('iztochnik').cover, F[0], 'заглавната е върната');
  assert.equal(data('iztochnik').steps[0].photo, F[2], 'стъпката е върната');
  assert.equal(L.listTrash(ctx).filter((t) => t.slug === 'iztochnik').length, 0);
});

test('роли: заглавна, отделен герой и социална снимка се сменят независимо от реда; редът не се променя', async () => {
  const before = await order('iztochnik');
  const m = await model('iztochnik');
  const r = await b.req('POST', '/admin/api/recipes/iztochnik/photos/roles', { cover: F[9], social: F[3], expectedMtime: m.mtime });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(data('iztochnik').cover, F[9]);
  assert.equal(data('iztochnik').social, F[3]);
  assert.deepEqual(await order('iztochnik'), before, 'заглавната не мести снимката в реда');
  assert.equal((await b.req('POST', '/admin/api/recipes/iztochnik/photos/roles', { cover: '' })).status, 422, 'заглавна е задължителна');
  assert.equal((await b.req('POST', '/admin/api/recipes/iztochnik/photos/roles', { social: '' })).status, 200);
  assert.equal(data('iztochnik').social, undefined);
  await b.req('POST', '/admin/api/recipes/iztochnik/photos/roles', { cover: F[0] });
});

test('конкурентност: остаряла версия (друг раздел) → 409 и нищо не е изтрито', async () => {
  const r = await b.req('POST', '/admin/api/recipes/iztochnik/photos/trash', { files: [F[1]], expectedMtime: 1 });
  assert.equal(r.status, 409);
  assert.ok(r.data.conflict);
  assert.ok(fs.existsSync(path.join(pdir('iztochnik'), F[1])));
});

test('невалидни данни: обход на пътя, несъществуваща снимка, повторение, празен избор, непозната рецепта', async () => {
  const P = (body, s = 'iztochnik') => b.req('POST', `/admin/api/recipes/${s}/photos/trash`, body);
  assert.equal((await P({ files: ['../index.md'] })).status, 400);
  assert.equal((await P({ files: ['nyama.webp'] })).status, 404);
  assert.equal((await P({ files: [F[1], F[1]] })).status, 422);
  assert.equal((await P({ files: [] })).status, 400);
  assert.equal((await P({ files: [F[1]] }, 'nyama-takava')).status, 404);
  assert.equal((await b.req('POST', '/admin/api/recipes/iztochnik/photos/transfer', { files: [F[1]], to: '../x', mode: 'move' })).status, 400);
  assert.equal((await b.req('POST', '/admin/api/recipes/iztochnik/photos/transfer', { files: [F[1]], to: 'iztochnik', mode: 'move' })).status, 422);
  assert.equal((await b.req('POST', '/admin/api/recipes/iztochnik/photos/transfer', { files: [F[1]], to: 'tsel', mode: 'izbrisi' })).status, 400);
  assert.equal((await b.req('POST', '/admin/api/recipes/iztochnik/photos/transfer', { files: [F[1]], to: 'nyama-takava', mode: 'copy' })).status, 404);
  assert.deepEqual(await order('iztochnik'), F, 'нищо не е променено');
});

test('местене на снимка между рецепти със същото име в целта: ново име, без презапис, същите байтове, BG/EN/произход се пренасят', async () => {
  const destBefore = await order('tsel');
  assert.ok(destBefore.includes(F[1]), 'в целта има файл със същото име');
  const destSha = sha(path.join(pdir('tsel'), F[1]));
  const m = await model('iztochnik');
  const r = await b.req('POST', '/admin/api/recipes/iztochnik/photos/transfer', { files: [F[1]], to: 'tsel', mode: 'move', position: 1, expectedMtime: m.mtime });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const n = r.data.map[F[1]];
  assert.notEqual(n, F[1]);
  assert.equal(sha(path.join(pdir('tsel'), F[1])), destSha, 'съществуващият файл в целта не е презаписан');
  assert.equal(sha(path.join(pdir('tsel'), n)), shas[`iztochnik/${F[1]}`], 'без прекодиране');
  assert.equal((await order('tsel'))[0], n, 'на избраната позиция');
  assert.ok(!(await order('iztochnik')).includes(F[1]), 'вече не е в източника');
  assert.equal(data('tsel').photos[n].caption, 'Подпис 2');
  assert.equal(T.readTranslation(ctx, 'tsel').data.photos[n].alt, 'EN alt 2');
  assert.equal(T.readTranslation(ctx, 'iztochnik').data.photos[F[1]], undefined);
  const man = (s) => JSON.parse(fs.readFileSync(path.join(ctx.config.contentDir, s, 'manifest.json'), 'utf8')).photos;
  assert.ok(man('tsel')[n] && !man('iztochnik')[F[1]], 'произходът е пренесен');
  const log = ctx.db.all("SELECT action FROM audit_events WHERE action IN ('media.move','media.copy','media.trash','media.untrash','media.roles')").map((x) => x.action);
  assert.ok(log.includes('media.move') && log.includes('media.trash') && log.includes('media.untrash') && log.includes('media.roles'), 'действията са в журнала');
});

test('местене на заглавната и на свързана със стъпка снимка: източникът получава резервна заглавна, стъпката се освобождава', async () => {
  const m = await model('iztochnik');
  const r = await b.req('POST', '/admin/api/recipes/iztochnik/photos/transfer', { files: [F[0], F[2]], to: 'treta', mode: 'move', expectedMtime: m.mtime });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(data('iztochnik').cover, (await order('iztochnik'))[0]);
  assert.equal(data('iztochnik').steps[0].photo ?? '', '');
  assert.deepEqual(await order('treta'), [F[0], F[2]], 'относителният ред на групата е запазен');
  assert.equal(data('treta').cover, F[0], 'целта без снимки получава заглавна');
});

test('копиране: снимката остава в източника и се добавя в целта', async () => {
  const before = await order('iztochnik');
  const r = await b.req('POST', '/admin/api/recipes/iztochnik/photos/transfer', { files: [before[0]], to: 'treta', mode: 'copy' });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(await order('iztochnik'), before);
  assert.ok((await order('treta')).includes(r.data.map[before[0]]));
});

test('кошче: групово връщане; права – наблюдател не може да трие, мести или връща', async () => {
  const s = await order('iztochnik');
  const t = await b.req('POST', '/admin/api/recipes/iztochnik/photos/trash', { files: [s[0], s[1]] });
  assert.equal(t.status, 200);
  const viewer = await mk('viewer');
  assert.equal((await viewer.req('POST', '/admin/api/recipes/iztochnik/photos/trash', { files: [s[2]] })).status, 403);
  assert.equal((await viewer.req('POST', '/admin/api/recipes/iztochnik/photos/transfer', { files: [s[2]], to: 'tsel', mode: 'move' })).status, 403);
  assert.equal((await viewer.req('POST', '/admin/api/recipes/iztochnik/photos/roles', { cover: s[2] })).status, 403);
  const items = t.data.trashed.map((x) => ({ slug: 'iztochnik', name: x.name }));
  assert.equal((await viewer.req('POST', '/admin/api/media/trash/restore-bulk', { items })).status, 403);
  assert.equal((await viewer.raw('GET', '/admin/api/media/recipes?q=цел')).status, 200, 'търсенето е само четене');
  const r = await b.req('POST', '/admin/api/media/trash/restore-bulk', { items });
  assert.equal(r.status, 200);
  assert.equal(r.data.restored, 2);
  assert.deepEqual(await order('iztochnik'), s);
});

test('кошче: групово връщане в обратен ред на избора – всяка снимка пак е на старото си място', async () => {
  const s = await order('iztochnik');
  assert.ok(s.length >= 4);
  const t = await b.req('POST', '/admin/api/recipes/iztochnik/photos/trash', { files: [s[1], s[3]] });
  assert.equal(t.status, 200);
  const items = t.data.trashed.map((x) => ({ slug: 'iztochnik', name: x.name })).reverse(); // по-късното място е първо
  const r = await b.req('POST', '/admin/api/media/trash/restore-bulk', { items });
  assert.equal(r.data.restored, 2);
  assert.deepEqual(await order('iztochnik'), s);
});

test('избор на рецепта: търсене по българско и английско заглавие, без текущата', async () => {
  const bg = (await b.raw('GET', '/admin/api/media/recipes?q=' + encodeURIComponent('цел за'))).data.items;
  assert.deepEqual(bg.map((i) => i.slug), ['tsel']);
  const en = (await b.raw('GET', '/admin/api/media/recipes?q=EN%20tsel')).data.items;
  assert.deepEqual(en.map((i) => i.slug), ['tsel']);
  const ex = (await b.raw('GET', '/admin/api/media/recipes?exclude=iztochnik')).data.items;
  assert.ok(!ex.some((i) => i.slug === 'iztochnik'));
});

test('кошче: показва оригиналното име, възстановимостта и срока за пазене; няма автоматично изтриване', async () => {
  const s = await order('iztochnik'); const f = s.at(-1);
  ctx.db.run('INSERT INTO media_assets (recipe_slug, file, original_sha256, original_name, original_path, original_bytes, width, height, dhash, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    'iztochnik', f, 'x'.repeat(64), 'Моята снимка 12.jpg', '/nyama/original.jpg', 1, 10, 10, '0', null, Date.now());
  const t = await b.req('POST', '/admin/api/recipes/iztochnik/photos/trash', { files: [f] });
  assert.equal(t.status, 200, JSON.stringify(t.data));
  const it = L.listTrash(ctx).find((x) => x.name === t.data.trashed[0].name);
  assert.equal(it.originalName, 'Моята снимка 12.jpg');
  const pg = await b.raw('GET', '/admin/media/trash', { json: false });
  assert.equal(pg.status, 200);
  const html = await pg.res.text();
  assert.match(html, /Моята снимка 12\.jpg/);
  assert.match(html, /Може да се върне/);
  assert.match(html, /срок за пазене: още 30 дни/);
  assert.match(html, /Автоматично изтриване не е включено/);
  const u = await b.req('POST', '/admin/api/recipes/iztochnik/photos/untrash', { names: [t.data.trashed[0].name] });
  assert.equal(u.status, 200);
  assert.deepEqual(await order('iztochnik'), s);
});

test('целостта: всички файлове от началото съществуват някъде (рецепта или кошче) с непроменени байтове', () => {
  const all = new Set();
  for (const s of ['iztochnik', 'tsel', 'treta']) for (const f of fs.readdirSync(pdir(s))) all.add(sha(path.join(pdir(s), f)));
  for (const [k, v] of Object.entries(shas)) assert.ok(all.has(v), `липсва ${k}`);
});
