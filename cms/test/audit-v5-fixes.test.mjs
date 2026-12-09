// Регресии от одита на v5: прегледът следва реда на галерията и показва „Герой“ горе; качването уведомява английската версия.
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'odit-pregled': {} } });
const A = await import('../lib/auth.mjs');
const T = await import('../lib/translations.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const b = adminClient(app);
assert.equal((await b.login('owner@example.invalid', PW)).status, 302);
const slug = 'odit-pregled';

const frame = (i) => sharp({ create: { width: 200 + i * 7, height: 150, channels: 3, background: { r: (i * 53) % 255, g: (i * 97) % 255, b: (i * 31) % 255 } } }).jpeg().toBuffer();
async function upload(names) {
  const fd = new FormData();
  for (const [i, n] of names.entries()) fd.append('files', new Blob([await frame(i + names.length * 3)], { type: 'image/jpeg' }), n);
  return b.raw('POST', `/admin/api/recipes/${slug}/media`, { form: fd });
}
const order = async () => (await b.raw('GET', `/admin/api/recipes/${slug}/photos`)).data.items.map((i) => i.file);
const previewImgs = async (q = '') => {
  const html = await (await b.raw('GET', `/admin/recipes/${slug}/preview${q}`, { json: false })).res.text();
  const hero = /class="hero-fig"><img class="hero-photo" src="[^"]*\/([^/"]+)"/.exec(html)?.[1];
  const more = /<section class="more-photos">([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '';
  return { hero: hero && decodeURIComponent(hero), more: [...more.matchAll(/src="[^"]*\/([^/"]+)"/g)].map((m) => decodeURIComponent(m[1])) };
};

test('прегледът показва снимките в реда на галерията, а горе – „Герой“ (както публичната страница)', async () => {
  const up = await upload(['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg']);
  assert.equal(up.status, 200, JSON.stringify(up.data));
  const f = await order();
  const want = [f[3], f[0], f[2], f[1]];
  const m = (await b.raw('GET', `/admin/api/recipes/${slug}/photos`)).data;
  assert.equal((await b.req('PUT', `/admin/api/recipes/${slug}/photos/layout`, { order: want, expectedMtime: m.mtime })).status, 200);
  let p = await previewImgs();
  assert.equal(p.hero, rec.readRecipe(ctx, slug).data.cover, 'без отделен герой горе е заглавната');
  assert.deepEqual(p.more, want.filter((x) => x !== p.hero), 'останалите – в реда на галерията');
  assert.equal((await b.req('POST', `/admin/api/recipes/${slug}/photos/roles`, { hero: want[2] })).status, 200);
  p = await previewImgs();
  assert.equal(p.hero, want[2], 'горе е избраният герой');
  assert.deepEqual(p.more, want.filter((x) => x !== want[2]), 'заглавната е сред останалите снимки, в реда на галерията');
});

test('качване: публикуван превод с нови (непреведени) снимки става „за преглед“; редът на общите снимки в EN следва BG', async () => {
  const d = rec.readRecipe(ctx, slug).data;
  T.writeTranslation(ctx, slug, { ...d, title: 'EN preview audit', photos: Object.fromEntries(Object.entries(d.photos).map(([k, v]) => [k, { alt: `EN ${k}`, order: v.order }])), translation: { status: 'published' } }, '');
  const up = await upload(['e.jpg']);
  assert.equal(up.status, 200, JSON.stringify(up.data));
  const en = T.readTranslation(ctx, slug).data;
  assert.equal(en.translation.status, 'needs-review');
  const bg = rec.readRecipe(ctx, slug).data;
  for (const k of Object.keys(en.photos)) assert.equal(en.photos[k].order, bg.photos[k].order, `ред на ${k}`);
});

test('английският преглед следва реда на галерията и за снимки, които още чакат превод', async () => {
  // новата снимка (e.jpg) не е в английската версия; премества се на първо място – прегледът EN трябва да я покаже там, не накрая
  const f = await order(); const neu = f.at(-1); const want = [neu, ...f.slice(0, -1)];
  const m = (await b.raw('GET', `/admin/api/recipes/${slug}/photos`)).data;
  assert.equal((await b.req('PUT', `/admin/api/recipes/${slug}/photos/layout`, { order: want, expectedMtime: m.mtime })).status, 200);
  assert.ok(!T.readTranslation(ctx, slug).data.photos[neu], 'новата снимка още няма превод');
  const bg = await previewImgs(), en = await previewImgs('?lang=en');
  assert.deepEqual(en.more, bg.more, 'EN: „Още снимки“ в реда на галерията');
  assert.equal(en.hero, bg.hero);
});
