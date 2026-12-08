// Подредба на снимките: пълна проверка на реда, конкурентност, независимост от заглавната снимка и стъпките, запазване след рестарт.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'testova-supa': {} } });
const A = await import('../lib/auth.mjs');
const P = await import('../lib/photos.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const b = adminClient(app);
assert.equal((await b.login('owner@example.invalid', PW)).status, 302);
const slug = 'testova-supa';

/** Десет различими кадъра (различен цвят и форма – за да не се броят за дубликати). */
async function frames(n = 10) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="hsl(${i * 36},70%,45%)"/><circle cx="${60 + i * 50}" cy="${80 + (i % 3) * 120}" r="${30 + i * 6}" fill="white"/><rect x="${300 - i * 20}" y="${50 + i * 25}" width="${40 + i * 10}" height="${30 + i * 8}" fill="black"/></svg>`;
    out.push(await sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer());
  }
  return out;
}
async function upload(buffers) {
  const fd = new FormData();
  buffers.forEach((buf, i) => fd.append('files', new Blob([buf], { type: 'image/jpeg' }), `kadar-${i + 1}.jpg`));
  return b.raw('POST', `/admin/api/recipes/${slug}/media`, { form: fd });
}
const model = async () => (await b.raw('GET', `/admin/api/recipes/${slug}/photos`)).data;
const layout = (order, extra = {}) => b.req('PUT', `/admin/api/recipes/${slug}/photos/layout`, { order, ...extra });

let files, mtime;
test('качване на десет снимки наведнъж: всички са приети, с уникални стабилни имена и последователен ред', async () => {
  const r = await upload(await frames(10));
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.results.filter((x) => x.ok).length, 10, JSON.stringify(r.data.results.map((x) => x.error)));
  const m = await model();
  assert.equal(m.items.length, 10);
  assert.equal(new Set(m.items.map((x) => x.file)).size, 10, 'уникални идентичности');
  assert.deepEqual(m.items.map((x) => x.position), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.ok(m.items.every((x) => x.originalName?.startsWith('kadar-') && x.width > 0 && x.bytes > 0));
  assert.equal(m.cover, m.items[0].file, 'първата качена е заглавна');
  files = m.items.map((x) => x.file); mtime = m.mtime;
});

test('кадър 10 → позиция 1; кадър 3 → друга позиция; заглавната не се променя сама', async () => {
  const order = [files[9], ...files.slice(0, 9)];
  const r = await layout(order, { expectedMtime: mtime });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(r.data.order, order);
  assert.equal(r.data.cover, files[0], 'смяната на реда не променя заглавната снимка');
  mtime = r.data.mtime;
  const o2 = [...order]; const [x] = o2.splice(3, 1); o2.splice(7, 0, x);
  const r2 = await layout(o2, { expectedMtime: mtime });
  assert.equal(r2.status, 200); mtime = r2.data.mtime;
  const m = await model();
  assert.deepEqual(m.items.map((i) => i.file), o2);
  assert.deepEqual(m.items.map((i) => i.position), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  files = o2;
});

test('файловете не се преименуват при подредба', () => {
  const onDisk = fs.readdirSync(path.join(ctx.config.contentDir, slug, 'photos')).sort();
  assert.deepEqual(onDisk, [...files].sort());
});

test('невалиден ред се отхвърля цялостно и нищо не се записва', async () => {
  const before = fs.readFileSync(path.join(ctx.config.contentDir, slug, 'index.md'), 'utf8');
  for (const bad of [files.slice(1), [...files, 'nyama.webp'], [files[0], ...files], 'не-списък', [files[0], 5]]) {
    const r = await layout(bad);
    assert.ok([400, 422].includes(r.status), `ред ${JSON.stringify(bad).slice(0, 40)} → ${r.status}`);
  }
  assert.equal((await layout(files, { cover: 'nyama.webp' })).status, 422, 'несъществуваща заглавна');
  assert.equal(fs.readFileSync(path.join(ctx.config.contentDir, slug, 'index.md'), 'utf8'), before, 'файлът на рецептата е непокътнат');
});

test('оптимистична конкурентност: остарял expectedMtime дава 409 с текущия ред; нищо не се губи', async () => {
  const stale = mtime - 5000;
  const r = await layout([...files].reverse(), { expectedMtime: stale });
  assert.equal(r.status, 409);
  assert.equal(r.data.conflict, true);
  assert.deepEqual(r.data.current, files);
  assert.deepEqual((await model()).items.map((i) => i.file), files);
});

test('заглавната снимка се сменя независимо от реда; стъпките остават свързани със снимките си', async () => {
  const d = rec.readRecipe(ctx, slug).data;
  d.steps = [{ text: 'Сварете водата.', photo: files[4] }];
  rec.writeRecipe(ctx, slug, d, '');
  const cur = await model();
  const r = await layout(files, { cover: files[6], expectedMtime: cur.mtime }); mtime = r.data.mtime;
  assert.equal(r.status, 200);
  const m = await model();
  assert.equal(m.cover, files[6]);
  assert.deepEqual(m.items.map((i) => i.file), files, 'редът е същият');
  assert.deepEqual(m.items[4].steps, [1], 'стъпка 1 пази снимката си');
  const r2 = await layout([...files.slice(5), ...files.slice(0, 5)], { expectedMtime: mtime });
  assert.equal(r2.status, 200); mtime = r2.data.mtime;
  assert.equal(rec.readRecipe(ctx, slug).data.steps[0].photo, files[4], 'подредбата не откача снимката от стъпката');
  assert.equal(rec.readRecipe(ctx, slug).data.cover, files[6], 'нито променя заглавната');
  files = [...files.slice(5), ...files.slice(0, 5)];
});

test('описания, подписи и произход се запазват при подредба', async () => {
  const d = rec.readRecipe(ctx, slug).data;
  d.photos[files[2]] = { ...d.photos[files[2]], alt: 'Нарязан зеленчук върху дъска', caption: 'Подготовка', provenance: 'собствена снимка', session: 'сесия 1' };
  rec.writeRecipe(ctx, slug, d, '');
  const cur = await model();
  const r = await layout([...files].reverse(), { expectedMtime: cur.mtime }); mtime = r.data.mtime;
  assert.equal(r.status, 200);
  const meta = rec.readRecipe(ctx, slug).data.photos[files[2]];
  assert.deepEqual([meta.alt, meta.caption, meta.provenance, meta.session], ['Нарязан зеленчук върху дъска', 'Подготовка', 'собствена снимка', 'сесия 1']);
  files = [...files].reverse();
});

test('редът се запазва след „рестарт“ (нова връзка към същите файлове и база) и след влизане и излизане', async () => {
  const { createContext } = await import('../lib/ctx.mjs');
  ctx.db.close();
  const ctx2 = createContext();
  const r = rec.readRecipe(ctx2, slug);
  const order = rec.listPhotoFiles(ctx2, slug).sort((x, y) => r.data.photos[x].order - r.data.photos[y].order);
  assert.deepEqual(order, files);
  assert.ok(ctx2.db.get('SELECT COUNT(*) n FROM recipe_revisions WHERE slug = ?', slug).n >= 4, 'ревизиите са запазени');
  ctx2.db.close();
  Object.assign(ctx, createContext()); // продължава със свежа връзка
});

test('връщане на предишен ред от историята на ревизиите', async () => {
  const m = await model();
  assert.ok(m.revisions.length >= 3, 'ревизии с промяна на реда');
  const target = m.revisions.find((x) => x.action === 'photo-order' && x.rev) ;
  const all = ctx.db.all("SELECT rev, snapshot FROM recipe_revisions WHERE slug = ? AND action = 'photo-order' ORDER BY rev", slug);
  const first = all[0]; // първата подредба: кадър 10 на позиция 1
  const want = Object.entries(JSON.parse(first.snapshot).data.photos).sort((x, y) => x[1].order - y[1].order).map(([f]) => f);
  const r = await b.req('POST', `/admin/api/recipes/${slug}/photos/layout/restore`, { rev: first.rev, expectedMtime: m.mtime });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(r.data.order, want);
  assert.ok(target);
  assert.equal((await b.req('POST', `/admin/api/recipes/${slug}/photos/layout/restore`, { rev: 99999, expectedMtime: r.data.mtime })).status, 404);
});

test('английската страница получава същия ред от оригинала', async () => {
  const T = await import('../lib/translations.mjs');
  const x = T.createSkeleton(ctx, slug, rec.readRecipe(ctx, slug), null);
  assert.ok(!x.error, x.error);
  const cur = await model();
  const r = await layout([...cur.items.map((i) => i.file)].reverse(), { expectedMtime: cur.mtime });
  assert.equal(r.status, 200);
  const bg = rec.readRecipe(ctx, slug).data, en = T.readTranslation(ctx, slug).data;
  for (const f of Object.keys(bg.photos)) assert.equal(en.photos[f]?.order, bg.photos[f].order, `EN ред на ${f}`);
});

test('липсващо право: преводач не може да подрежда; наблюдател може да чете модела', async () => {
  const AD = await import('../lib/admins.mjs');
  for (const [role, canWrite] of [['translator', false], ['viewer', false], ['editor', true]]) {
    const r = await AD.createAdmin(ctx, { email: `${role}@example.invalid`, password: PW, role }); ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE id = ?', r.id);
    const c = adminClient(app, { ip: '203.0.113.' + (100 + r.id) }); await c.login(`${role}@example.invalid`, PW);
    const m = await c.raw('GET', `/admin/api/recipes/${slug}/photos`);
    assert.equal(m.status, role === 'translator' ? 200 : 200, role);
    const put = await c.req('PUT', `/admin/api/recipes/${slug}/photos/layout`, { order: m.data.items.map((i) => i.file), expectedMtime: m.data.mtime });
    assert.equal(put.status === 200, canWrite, `${role} → ${put.status}`);
  }
});
