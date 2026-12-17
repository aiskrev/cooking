// Вътрешен одит, вълна 2: изтриване на снимка при грешка на диска, чести пароли, журнали на сглобяванията, етикети на полетата.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { supa: { title: 'Супа за тест' } } });
const A = await import('../lib/auth.mjs');
const P = await import('../lib/photoops.mjs');
const T = await import('../lib/translations.mjs');
const { pruneLogs } = await import('../lib/publish.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'Собственик', password: 'Силна-парола-2026!' });

const dir = path.join(ctx.config.contentDir, 'supa'), files = ['01-a.webp', '02-b.webp', '03-c.webp'];
fs.mkdirSync(path.join(dir, 'photos'), { recursive: true });
for (const [i, f] of files.entries()) await sharp({ create: { width: 90 + i, height: 60, channels: 3, background: { r: 40 * i, g: 90, b: 120 } } }).webp().toFile(path.join(dir, 'photos', f));
{
  const r = rec.readRecipe(ctx, 'supa'), photos = Object.fromEntries(files.map((f, i) => [f, { alt: `Кадър ${i + 1} на супата`, order: i + 1 }]));
  rec.writeRecipe(ctx, 'supa', { ...r.data, photos, cover: files[0], hero: files[1], steps: [{ text: 'Първа стъпка.', photo: files[2] }] }, r.body);
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ slug: 'supa', photos: Object.fromEntries(files.map((f) => [f, { sourceName: f, sourceSha256: f }])) }, null, 2));
  T.writeTranslation(ctx, 'supa', { ...rec.readRecipe(ctx, 'supa').data, title: 'Soup', photos }, '');
}
const state = () => JSON.stringify([...['index.md', 'index.en.md', 'manifest.json'].map((f) => fs.readFileSync(path.join(dir, f), 'utf8')), fs.readdirSync(path.join(dir, 'photos')).sort()]);
const trash = () => { try { return fs.readdirSync(path.join(ctx.paths.trash, 'supa'), { recursive: true }).filter((f) => f !== '.meta'); } catch { return []; } };
const enospc = () => Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' });

test('AUD-ADM-02: грешка при изтриване на снимки не оставя счупена рецепта', (t) => {
  const before = state(), real = fs.writeFileSync;
  // всеки запис по реда си се проваля веднъж: рецептата, преводът, регистърът, бележката в кошчето
  let failed = 0;
  for (let n = 1; n <= 12; n++) {
    let i = 0, hit = false;
    const m = t.mock.method(fs, 'writeFileSync', (...a) => { if (++i === n) { hit = true; throw enospc(); } return real(...a); });
    const errs = t.mock.method(console, 'error', () => {});
    const r = P.trashPhotos(ctx, 'supa', [files[0], files[2]]);
    m.mock.restore(); errs.mock.restore();
    if (!hit) { assert.equal(r.ok, true, 'без грешка изтриването минава'); assert.equal(trash().length >= 2, true); break; }
    failed++;
    assert.equal(r.ok, false, `запис ${n}`); assert.equal(r.status, 500); assert.match(r.error, /Няма място на диска\. Нищо не е изтрито/);
    assert.equal(state(), before, `след грешка при запис ${n} всичко е както преди`);
    assert.deepEqual(trash(), [], `кошчето е празно след грешка при запис ${n}`);
  }
  assert.ok(failed >= 3, `проверени места: ${failed}`);
  assert.equal(rec.readRecipe(ctx, 'supa').data.cover, files[1]);
});

test('AUD-SEC-05: чести пароли се отказват, а дългите изрази минават', () => {
  for (const p of ['password1234', '123456789012', 'qwertyuiop12', 'aaaaaaaaaaaa', 'Password2026!', 'recipes2026!!', 'P@ssw0rd2026', 'парола123456', 'Рецепти2026!!', 'abcabcabcabc', '121212121212', 'passwordpassword', 'administrator', 'abcdefghijkl', '1qaz2wsx3edc', '!!!!!!!!!!!!']) assert.match(A.validatePassword(p) ?? 'ПРИЕТА', /твърде проста/, p);
  for (const p of ['Силна-парола-2026!', 'съвсем-нова-парола-77', 'дълга-тестова-парола-42', 'лимон влак тиган зима', 'correct horse battery staple', 'kX9#vTq2!mLz', '8305716249385', 'password-лимон-влак']) assert.equal(A.validatePassword(p), null, p);
});

test('AUD-OPS-06: пазят се последните 30 журнала, другите файлове не се пипат', () => {
  const d = ctx.paths.logs; fs.mkdirSync(d, { recursive: true });
  for (let i = 0; i < 35; i++) fs.writeFileSync(path.join(d, `build-r-202612170${String(10000 + i)}.log`), 'x');
  fs.writeFileSync(path.join(d, 'друг.log'), 'x');
  assert.equal(pruneLogs(ctx), 5);
  const left = fs.readdirSync(d); assert.equal(left.filter((f) => f.startsWith('build-')).length, 30);
  assert.ok(left.includes('друг.log') && left.includes('build-r-20261217010034.log') && !left.includes('build-r-20261217010004.log'));
  assert.equal(pruneLogs(ctx), 0);
});

test('AUD-ADM-04: всяко поле за защитата на медията има етикет', async () => {
  const b = adminClient(app, { ip: '203.0.113.9' }); assert.equal((await b.login('owner@example.invalid', 'Силна-парола-2026!')).status, 302);
  for (const url of ['/admin/media-protection', '/admin/recipes/supa/watermark']) {
    const r = await b.raw('GET', url, { json: false }), html = await r.res.text(); assert.equal(r.status, 200, url);
    const form = html.slice(html.indexOf('<form data-')), ids = [...form.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, 'без повторени id');
    for (const [tag, name] of form.matchAll(/<(?:input|select)\b[^>]*\bname="([^"]+)"[^>]*>/g)) if (!/type="checkbox"/.test(tag)) assert.ok(form.includes(`<label for="f-${name}"`) && tag.includes(`id="f-${name}"`), `${url}: ${name}`);
  }
});
