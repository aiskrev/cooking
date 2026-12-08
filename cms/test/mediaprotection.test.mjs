// Защита на медията (администрация): настройки, права, одит, преглед на публичния вариант, настройка по снимка; оригиналът не се променя.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';
import { parseXmp } from '../../src/lib/watermark/xmp.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { supa: {} } });
const A = await import('../lib/auth.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'С', password: 'Силна-парола-2026!' });
const owner = adminClient(app);
assert.equal((await owner.login('owner@example.invalid', 'Силна-парола-2026!')).status, 302);

const photo = 'u1-test.webp';
const dir = rec.photoDir(ctx, 'supa');
fs.mkdirSync(dir, { recursive: true });
const src = path.join(dir, photo);
fs.writeFileSync(src, await sharp({ create: { width: 1536, height: 1024, channels: 3, background: { r: 60, g: 40, b: 30 } } }).webp({ quality: 80 }).toBuffer());
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const before = sha(src);
{ const r = rec.readRecipe(ctx, 'supa'); rec.writeRecipe(ctx, 'supa', { ...r.data, photos: { [photo]: { alt: 'Тестова снимка за проба' } } }, r.body); }
const settingsFile = path.join(ctx.config.contentDir, '_media-protection.json');

test('страницата и запис на настройки; невалидното се отказва; одит', async () => {
  const page = await owner.raw('GET', '/admin/media-protection', { json: false });
  assert.equal(page.status, 200);
  const html = await page.res.text();
  assert.ok(html.includes('Защита на медията') && html.includes('wm-v1'));
  assert.ok(!fs.existsSync(settingsFile));
  const ok = await owner.req('PUT', '/admin/api/media-protection', { primaryOpacity: 0.18, variant: 'signature', position: 'SW' });
  assert.equal(ok.status, 200); assert.ok(ok.data.changed.includes('variant'));
  const j = JSON.parse(fs.readFileSync(settingsFile, 'utf8')).settings;
  assert.equal(j.variant, 'signature'); assert.equal(j.position, 'SW'); assert.equal(j.version, 'wm-v1');
  for (const bad of [{ primaryOpacity: 5 }, { domainLabel: '漢字' }, { roleMax: { hero: 5 } }, { variant: 'nope' }, { copyrightHolder: 'x'.repeat(200) }]) {
    assert.equal((await owner.req('PUT', '/admin/api/media-protection', bad)).status, 422, JSON.stringify(bad));
  }
  assert.equal(JSON.parse(fs.readFileSync(settingsFile, 'utf8')).settings.variant, 'signature', 'отказът не променя файла');
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'media.protection.settings'"), 'промяната е в журнала');
  // връщане към вариант C за следващите тестове
  assert.equal((await owner.req('PUT', '/admin/api/media-protection', { variant: 'dual', position: 'SE', primaryOpacity: 0.2 })).status, 200);
});

test('без вход: няма достъп до настройките и прегледа', async () => {
  const anon = adminClient(app);
  for (const [m, p] of [['GET', '/admin/media-protection'], ['PUT', '/admin/api/media-protection'], ['GET', `/admin/media/wm-preview/supa/${photo}`]]) {
    const r = await anon.raw(m, p, { json: false, body: m === 'PUT' ? {} : undefined });
    assert.ok([302, 401, 403].includes(r.status), `${m} ${p} → ${r.status}`);
  }
});

test('преглед на публичния вариант: със знак (XMP), различен от оригинала, private/no-store; без произволни пътища', async () => {
  const r = await owner.raw('GET', `/admin/media/wm-preview/supa/${photo}?role=hero&w=1200`, { json: false }); if (r.status !== 200) console.log('PREVIEW ERR', await r.res.clone().text());
  assert.equal(r.status, 200);
  assert.match(r.res.headers.get('cache-control'), /no-store/);
  assert.match(r.res.headers.get('x-robots-tag') ?? '', /noindex/);
  const buf = Buffer.from(await r.res.arrayBuffer());
  const meta = await sharp(buf).metadata();
  const x = parseXmp(meta.xmp);
  assert.equal(x.watermarkApplied, 'true'); assert.equal(x.watermarkVersion, 'wm-v1');
  assert.equal(meta.width, 1200);
  const orig = await sharp(src).resize({ width: 1200 }).raw().toBuffer(), pub = await sharp(buf).raw().toBuffer();
  assert.ok(Buffer.compare(orig, pub) !== 0, 'пикселите са различни (знакът е вътре)');
  for (const bad of ['../../etc/passwd', '..%2f..%2fsecret', 'x/y', 'нищо.webp']) {
    const x = await owner.raw('GET', `/admin/media/wm-preview/supa/${bad}`, { json: false });
    assert.ok([400, 404].includes(x.status), bad + ' → ' + x.status);
  }
  assert.equal((await owner.raw('GET', `/admin/media/wm-preview/..%2f/${photo}`, { json: false })).status, 404);
});

test('настройка по снимка: запис в рецептата, преглед, оцеляване при запис на рецептата, връщане; невалидно се отказва', async () => {
  const url = `/admin/api/recipes/supa/media/${photo}/watermark`;
  const ok = await owner.req('PUT', url, { override: { position: 'NE', scale: 1.3, secondary: false } });
  assert.equal(ok.status, 200); assert.equal(ok.data.override.position, 'NE');
  const r = rec.readRecipe(ctx, 'supa');
  assert.equal(r.data.photos[photo].wm.position, 'NE');
  // нормализацията при обикновен запис на рецепта не бива да губи настройката
  const n = rec.normalize(r.data, ctx);
  assert.equal(n.photos[photo].wm.scale, 1.3);
  const p = await owner.raw('GET', `/admin/media/wm-preview/supa/${photo}?position=NE&scale=1.3&secondary=0&w=1200`, { json: false });
  assert.equal(p.status, 200);
  for (const bad of [{ override: { position: 'ZZ' } }, { override: { off: true } }, { override: { opacity: 9 } }, { override: { evil: 1 } }, {}]) {
    assert.ok([400, 422].includes((await owner.req('PUT', url, bad)).status), JSON.stringify(bad));
  }
  assert.equal((await owner.req('PUT', `/admin/api/recipes/supa/media/nema.webp/watermark`, { override: null })).status, 404);
  assert.equal((await owner.req('PUT', url, { override: null })).status, 200);
  assert.equal(rec.readRecipe(ctx, 'supa').data.photos[photo].wm, undefined, 'върнато към глобалните');
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'media.watermark'"));
});

test('страницата „Знак по снимка“ показва ОРИГИНАЛ (частен) и ПУБЛИЧЕН ВАРИАНТ', async () => {
  const r = await owner.raw('GET', '/admin/recipes/supa/watermark', { json: false });
  assert.equal(r.status, 200);
  const html = await r.res.text();
  assert.ok(html.includes('никога не се публикува') && html.includes('ПУБЛИЧЕН ВАРИАНТ') && html.includes('wm-preview'));
});

test('оригиналът (изходният файл) е байт-за-байт непроменен след всички операции', () => {
  assert.equal(sha(src), before);
});
