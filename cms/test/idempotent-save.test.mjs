// Повторно изпратен запис (двойно щракване или изгубен отговор) не е „чужда промяна“: не дава конфликт и не създава нова ревизия.
// Различно съдържание върху остаряла версия продължава да дава 409.
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'povtoren-zapis': {} } });
const A = await import('../lib/auth.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const b = adminClient(app);
assert.equal((await b.login('owner@example.invalid', PW)).status, 302);
const slug = 'povtoren-zapis';
const url = `/admin/api/recipes/${slug}`;
const get = async () => (await b.req('GET', url)).data;
const revs = () => rec.listRevisions(ctx, slug).length;
const pause = () => new Promise((r) => setTimeout(r, 20));

test('PUT на рецепта: повторение със стар mtime е безвредно, различен текст е конфликт', async () => {
  const start = await get();
  await pause();
  const body = { data: { ...start.data, intro: 'Ново въведение за проверка.' }, body: start.body, expectedMtime: start.mtime };
  const first = await b.req('PUT', url, body);
  assert.equal(first.status, 200, JSON.stringify(first.data));
  const n = revs();
  const again = await b.req('PUT', url, body);
  assert.equal(again.status, 200, JSON.stringify(again.data));
  assert.equal(again.data.unchanged, true);
  assert.equal(again.data.mtime, first.data.mtime, 'клиентът получава текущото време на файла');
  assert.equal(revs(), n, 'без нова ревизия');
  const other = await b.req('PUT', url, { ...body, data: { ...body.data, intro: 'Чужд, различен текст.' } });
  assert.equal(other.status, 409);
  assert.equal(other.data.conflict, true);
  assert.equal((await get()).data.intro, 'Ново въведение за проверка.');
});

test('подредба на снимки: повторение е безвредно, различен ред върху стара версия е конфликт', async () => {
  const fd = new FormData();
  for (let i = 0; i < 3; i++) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="hsl(${i * 90},70%,45%)"/><circle cx="${100 + i * 180}" cy="240" r="${40 + i * 30}" fill="white"/></svg>`;
    fd.append('files', new Blob([await sharp(Buffer.from(svg)).jpeg().toBuffer()], { type: 'image/jpeg' }), `k${i}.jpg`);
  }
  assert.equal((await b.raw('POST', `${url}/media`, { form: fd })).status, 200);
  const m = (await b.req('GET', `${url}/photos`)).data;
  const files = m.items.map((x) => x.file);
  await pause();
  const body = { order: [files[2], files[0], files[1]], expectedMtime: m.mtime };
  const first = await b.req('PUT', `${url}/photos/layout`, body);
  assert.equal(first.status, 200, JSON.stringify(first.data));
  const n = revs();
  const again = await b.req('PUT', `${url}/photos/layout`, body);
  assert.equal(again.status, 200, JSON.stringify(again.data));
  assert.deepEqual(again.data.order, body.order);
  assert.equal(revs(), n);
  const other = await b.req('PUT', `${url}/photos/layout`, { order: files, expectedMtime: m.mtime });
  assert.equal(other.status, 409);
  // чужда редакция на текста след подредбата: повторението вече не минава и не дава новото време на файла
  await pause();
  const rec = (await b.req('GET', url)).data;
  assert.equal((await b.req('PUT', url, { data: { ...rec.data, summary: 'чужда редакция' }, body: rec.body, expectedMtime: rec.mtime })).status, 200);
  const late = await b.req('PUT', `${url}/photos/layout`, body);
  assert.equal(late.status, 409, JSON.stringify(late.data));
});
