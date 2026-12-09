// Приемателен тест (раздел 47 от заданието): един последователен сценарий през истинските HTTP маршрути на администрацията.
// Влизане през формата → нова категория и кухня → нова рецепта (BG) → 10 снимки наведнъж → подредба, заглавна, стъпки, alt/подписи
// → запис, рестарт, EN → преглед → публикуване на рецептата → замяна на снимка → връщане на ред → архив и възстановяване → журнал.
// НЕ се покрива тук (отбелязано като такова в docs/admin/18): истинска компилация на Astro и публичен сайт – виж docs/admin/12.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'druga-receta': {} } });
const A = await import('../lib/auth.mjs');
const T = await import('../lib/translations.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const b = adminClient(app);
const slug = 'testovo-yastie-za-priemane';
const dir = () => path.join(ctx.config.contentDir, slug);
const read = () => rec.readRecipe(ctx, slug);
const model = async () => (await b.raw('GET', `/admin/api/recipes/${slug}/photos`)).data;
const layout = (order, extra = {}) => b.req('PUT', `/admin/api/recipes/${slug}/photos/layout`, { order, ...extra });
let files = [], mtime;
let otherBefore;

async function frames(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="hsl(${i * 36},70%,45%)"/><circle cx="${60 + i * 60}" cy="${80 + (i % 3) * 140}" r="${30 + i * 7}" fill="white"/><rect x="${400 - i * 25}" y="${50 + i * 30}" width="${40 + i * 12}" height="${30 + i * 9}" fill="black"/></svg>`;
    out.push(await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer());
  }
  return out;
}

test('1–3. вход през истинската форма; без вход администрацията е недостъпна', async () => {
  const anon = adminClient(app, { ip: '203.0.113.7' });
  assert.equal((await anon.raw('GET', '/admin/recipes', { json: false })).status, 302);
  assert.equal((await anon.req('GET', '/admin/api/recipes/x/photos')).status, 401);
  assert.equal((await b.login('owner@example.invalid', PW)).status, 302);
  assert.equal((await b.raw('GET', '/admin', { json: false })).status, 200);
  otherBefore = fs.readFileSync(path.join(ctx.config.contentDir, 'druga-receta/index.md'), 'utf8');
});

test('4–7. нова категория и нова кухня (BG/EN); дублиране се отказва', async () => {
  assert.equal((await b.req('POST', '/admin/api/categories', { bg: 'Приемателна категория', en: 'Acceptance Category' })).status, 201);
  assert.equal((await b.req('POST', '/admin/api/categories', { bg: 'приемателна категория', en: 'X' })).status, 409);
  assert.equal((await b.req('POST', '/admin/api/cuisines', { id: 'priemna', bg: 'Приемна кухня', en: 'Acceptance Cuisine' })).status, 201);
  assert.equal((await b.req('POST', '/admin/api/cuisines', { id: 'priemna', bg: 'Друга', en: 'Other' })).status, 409);
  const cs = (await b.req('GET', '/admin/api/cuisines')).data.cuisines;
  assert.ok(cs.some((c) => c.id === 'priemna' && c.status === 'active'));
});

test('8–12. нова рецепта на български: чернова, уникален адрес, валидация', async () => {
  const bad = await b.req('POST', '/admin/api/recipes', { data: { title: '' } });
  assert.equal(bad.status, 422);
  const data = { ...(await import('./helpers.mjs')).minimal(slug), title: 'Тестово ястие за приемане', category: 'Приемателна категория', tags: ['тест'], method: ['Варене'], difficulty: 'лесна' };
  const r = await b.req('POST', '/admin/api/recipes', { slug, data, body: 'Кратко въведение.' });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(read().data.publication, 'draft', 'новата рецепта е чернова');
  assert.equal((await b.req('POST', '/admin/api/recipes', { slug, data })).status, 409, 'адресът е зает');
  assert.equal((await b.req('PUT', `/admin/api/recipes/${slug}/cuisines`, { cuisines: ['priemna'] })).status, 200);
  assert.deepEqual((await b.req('GET', `/admin/api/recipes/${slug}/cuisines`)).data.assigned, ['priemna']);
});

test('13–18. десет снимки наведнъж: всички приети, уникални идентичности, последователен ред, заглавна = първата', async () => {
  const fd = new FormData();
  (await frames(10)).forEach((buf, i) => fd.append('files', new Blob([buf], { type: 'image/jpeg' }), `kadar-${i + 1}.jpg`));
  const r = await b.raw('POST', `/admin/api/recipes/${slug}/media`, { form: fd });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.results.filter((x) => x.ok).length, 10);
  const m = await model();
  files = m.items.map((x) => x.file); mtime = m.mtime;
  assert.equal(new Set(files).size, 10);
  assert.deepEqual(m.items.map((x) => x.position), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(m.cover, files[0]);
});

test('19–27. подредба (кадър 10 → 1, кадър 3 → 8), заглавна, стъпка със снимка, alt и подпис; нищо от тях не се губи', async () => {
  const o1 = [files[9], ...files.slice(0, 9)];
  let r = await layout(o1, { expectedMtime: mtime }); assert.equal(r.status, 200); mtime = r.data.mtime;
  const o2 = [...o1]; const [x] = o2.splice(2, 1); o2.splice(7, 0, x);
  r = await layout(o2, { expectedMtime: mtime }); assert.equal(r.status, 200); mtime = r.data.mtime; files = o2;
  // заглавна → кадър 6; стъпка 1 към кадър 5; alt и подпис на кадър 2
  const d = read().data;
  d.steps = [{ text: 'Сварете водата.', photo: files[4] }];
  d.photos[files[1]] = { ...d.photos[files[1]], alt: 'Зеленчуци върху дъска', caption: 'Подготовка' };
  const save = await b.req('PUT', `/admin/api/recipes/${slug}`, { data: d, expectedMtime: read().mtime });
  assert.equal(save.status, 200, JSON.stringify(save.data)); mtime = (await model()).mtime;
  r = await layout(files, { cover: files[5], expectedMtime: mtime }); assert.equal(r.status, 200); mtime = r.data.mtime;
  const f = read().data;
  assert.equal(f.cover, files[5]);
  assert.equal(f.steps[0].photo, files[4]);
  assert.equal(f.photos[files[1]].alt, 'Зеленчуци върху дъска');
  assert.deepEqual((await model()).items.map((i) => i.file), files);
  assert.deepEqual(fs.readdirSync(path.join(dir(), 'photos')).sort(), [...files].sort(), 'файловете не са преименувани');
});

test('28–30. запис от втори прозорец със стар mtime → 409, нищо не се губи', async () => {
  const r = await layout([...files].reverse(), { expectedMtime: mtime - 10000 });
  assert.equal(r.status, 409);
  assert.deepEqual(r.data.current, files);
});

test('31–34. рестарт: редът, заглавната, стъпката и описанията се четат от диска и базата', async () => {
  const { createContext } = await import('../lib/ctx.mjs');
  ctx.db.close();
  const c2 = createContext();
  const r = rec.readRecipe(c2, slug);
  const order = rec.listPhotoFiles(c2, slug).sort((p, q) => r.data.photos[p].order - r.data.photos[q].order);
  assert.deepEqual(order, files);
  assert.equal(r.data.cover, files[5]);
  assert.ok(c2.db.get('SELECT COUNT(*) n FROM recipe_revisions WHERE slug = ?', slug).n >= 5);
  c2.db.close();
  Object.assign(ctx, createContext());
});

test('35–40. английска версия: заготовка, пълен превод, същият ред на снимките, таксономията от оригинала', async () => {
  assert.equal((await b.req('POST', `/admin/api/recipes/${slug}/translation`)).status, 201);
  await b.req('POST', '/admin/api/taxonomy/translate', { group: 'method', value: 'Варене', label: 'Boiling' });
  const payload = { title: 'Acceptance test dish', description: 'An English description that is long enough for validation.', ingredients: [{ items: [{ name: 'water' }] }], steps: [{ text: 'Boil the water.' }], photos: { [files[1]]: { alt: 'Vegetables on a board', caption: 'Preparation' } } };
  const tr = await b.req('PUT', `/admin/api/recipes/${slug}/translation`, { payload, status: 'draft', reviewed: false });
  assert.equal(tr.status, 200, JSON.stringify(tr.data));
  const bg = read().data, en = T.readTranslation(ctx, slug).data;
  for (const f of files) assert.equal(en.photos[f]?.order, bg.photos[f].order, `EN ред ${f}`);
  assert.equal(en.cover ?? bg.cover, bg.cover);
  assert.equal(en.servings, bg.servings);
});

test('41–43. преглед (предварителен изглед) е достъпен само след вход и не променя рецептата', async () => {
  const before = fs.readFileSync(path.join(dir(), 'index.md'), 'utf8');
  const p = await b.raw('GET', `/admin/recipes/${slug}/preview`, { json: false });
  assert.equal(p.status, 200);
  const html = await p.res.text();
  assert.ok(html.includes('Тестово ястие за приемане'));
  assert.equal(fs.readFileSync(path.join(dir(), 'index.md'), 'utf8'), before);
  assert.equal((await adminClient(app, { ip: '203.0.113.8' }).raw('GET', `/admin/recipes/${slug}/preview`, { json: false })).status, 302);
});

test('44–46. публикуване на рецептата: докато снимките нямат описание (alt) – отказ с причини; после успех; публикувана рецепта се изтрива възстановимо', async () => {
  const blocked = await b.req('POST', `/admin/api/recipes/${slug}/state`, { publication: 'published' });
  assert.equal(blocked.status, 422);
  assert.ok(blocked.data.blockers.some((x) => /alt/.test(x)), 'отказът казва какво липсва');
  assert.equal(read().data.publication, 'draft', 'при отказ нищо не се променя');
  const d = read().data;
  files.forEach((f, i) => { d.photos[f] = { ...d.photos[f], alt: f === files[1] ? d.photos[f].alt : `Кадър ${i + 1} от приготвянето на тестовото ястие` }; });
  assert.equal((await b.req('PUT', `/admin/api/recipes/${slug}`, { data: d, expectedMtime: read().mtime })).status, 200);
  const st = await b.req('POST', `/admin/api/recipes/${slug}/state`, { publication: 'published' });
  assert.equal(st.status, 200, JSON.stringify(st.data));
  assert.equal(st.data.needsSitePublish, true, 'промяната чака публикуване на сайта');
  // V6: и публикувана рецепта се изтрива, но възстановимо (кошче); публичното сваляне става чрез публикуване на сайта
  const del = await b.req('DELETE', `/admin/api/recipes/${slug}`, { confirm: slug });
  assert.equal(del.status, 200, JSON.stringify(del.data));
  assert.equal(fs.existsSync(path.join(ctx.config.contentDir, slug, 'index.md')), false, 'вече не е сред активните рецепти');
  const ent = (await import('../lib/lifecycle.mjs')).listTrashedRecipes(ctx).find((x) => x.slug === slug);
  assert.ok(ent, 'рецептата е в кошчето');
  const back = await b.req('POST', '/admin/api/recipe-trash/restore', { ids: [ent.id] });
  assert.equal(back.status, 200, JSON.stringify(back.data));
  assert.equal(read().data.publication, 'draft', 'възстановява се като чернова');
  assert.equal((await b.req('POST', `/admin/api/recipes/${slug}/state`, { publication: 'published' })).status, 200);
});

test('47–48. замяна на снимка: същата идентичност, редът/заглавната/стъпката останват; старата версия е в кошчето', async () => {
  const before = await model();
  const target = files[4];
  const fd = new FormData();
  fd.append('file', new Blob([(await frames(10))[9]], { type: 'image/jpeg' }), 'zamyana.jpg');
  const r = await b.raw('POST', `/admin/api/recipes/${slug}/media/${target}/replace`, { form: fd });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.file, target);
  const after = await model();
  assert.deepEqual(after.items.map((i) => i.file), before.items.map((i) => i.file));
  assert.equal(after.cover, before.cover);
  assert.equal(read().data.steps[0].photo, target);
  assert.ok(fs.readdirSync(path.join(ctx.paths.trash, slug)).some((n) => n.includes('replaced-' + target)), 'старата версия е в кошчето');
  assert.equal((await b.raw('POST', `/admin/api/recipes/${slug}/media/nyama.webp/replace`, { form: fd })).status, 404);
});

test('49–50. връщане на по-стар ред от историята', async () => {
  const m = await model();
  const first = ctx.db.all("SELECT rev, snapshot FROM recipe_revisions WHERE slug = ? AND action = 'photo-order' ORDER BY rev", slug)[0];
  const want = Object.entries(JSON.parse(first.snapshot).data.photos).sort((p, q) => p[1].order - q[1].order).map(([f]) => f);
  const r = await b.req('POST', `/admin/api/recipes/${slug}/photos/layout/restore`, { rev: first.rev, expectedMtime: m.mtime });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(r.data.order, want);
});

test('51–52. архив и възстановяване; рецептата и снимките остават непокътнати', async () => {
  const photosBefore = fs.readdirSync(path.join(dir(), 'photos')).sort();
  assert.equal((await b.req('POST', `/admin/api/recipes/${slug}/state`, { publication: 'archived' })).status, 200);
  assert.equal(read().data.publication, 'archived');
  assert.equal((await b.req('POST', `/admin/api/recipes/${slug}/state`, { publication: 'draft' })).status, 200);
  assert.equal(read().data.publication, 'draft');
  assert.deepEqual(fs.readdirSync(path.join(dir(), 'photos')).sort(), photosBefore);
});

test('53. журналът записва кой и какво е направил (с имейла на потребителя, не общо „admin“)', async () => {
  const rows = ctx.db.all("SELECT action, actor FROM audit_events WHERE target LIKE ? OR action LIKE 'category.%' OR action LIKE 'cuisine.%'", `${slug}%`);
  const actions = new Set(rows.map((x) => x.action));
  for (const a of ['recipe.create', 'recipe.save', 'media.replace', 'category.create', 'cuisine.create']) assert.ok(actions.has(a), `липсва ${a}`);
  assert.ok(rows.every((x) => x.actor === 'owner@example.invalid'));
});

test('54. друго съдържание не е засегнато от целия сценарий', () => {
  assert.equal(fs.readFileSync(path.join(ctx.config.contentDir, 'druga-receta/index.md'), 'utf8'), otherBefore);
});
