// Модул „Кухни“: засяване без промяна на съществуващото, добавяне и задаване на рецепта, сливане, архив, права.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient } from './helpers.mjs';

// Същата съпоставка като на сайта (в образа: /app/src/lib/discovery-map.json)
const map = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/lib/discovery-map.json'), 'utf8')).cuisines;
const sample = Object.values(map).flat().slice(0, 3);
const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'testova-supa': {}, 'greshka-slug': { cuisine: 'Българска' }, ...Object.fromEntries(sample.map((s) => [s, {}])) } });
const A = await import('../lib/auth.mjs');
const C = await import('../lib/cuisines.mjs');
const AD = await import('../lib/admins.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const owner = adminClient(app); await owner.login('owner@example.invalid', PW);

test('първоначално засяване: същите кухни и съпоставяне като преди; рецептите не се променят', () => {
  const before = fs.readFileSync(path.join(ctx.config.contentDir, 'testova-supa/index.md'), 'utf8');
  const { cuisines } = C.listCuisines(ctx);
  assert.deepEqual(cuisines.map((c) => c.id).sort(), Object.keys(map).concat('bulgarian').sort().filter((v, i, a) => a.indexOf(v) === i));
  const reg = JSON.parse(fs.readFileSync(path.join(ctx.config.contentDir, '_cuisines.json'), 'utf8'));
  for (const s of sample) for (const id of Object.entries(map).filter(([, l]) => l.includes(s)).map(([k]) => k)) assert.ok(reg.assignments[s].includes(id), `${s} → ${id}`);
  assert.deepEqual(reg.assignments['greshka-slug'], ['bulgarian'], 'полето „Българска“ се чете, но не се пипа');
  assert.equal(fs.readFileSync(path.join(ctx.config.contentDir, 'testova-supa/index.md'), 'utf8'), before);
  assert.ok(cuisines.every((c) => c.bg && c.en), 'имена на български и английски');
  assert.equal(cuisines.find((c) => c.id === 'french').bg, 'Френска', 'съществуващите имена са запазени');
});

test('нова кухня: валидация, уникалност, родител, цикъл', () => {
  assert.equal(C.createCuisine(ctx, { id: 'Greek!', bg: 'Гръцка', en: 'Greek' }).status, 422, 'невалиден id');
  assert.equal(C.createCuisine(ctx, { id: 'greek', bg: '', en: 'Greek' }).status, 422, 'без име');
  assert.equal(C.createCuisine(ctx, { id: 'french', bg: 'Друга', en: 'Other' }).status, 409, 'зает id');
  assert.equal(C.createCuisine(ctx, { id: 'frank', bg: 'Френска', en: 'Frank' }).status, 422, 'същото българско име');
  assert.equal(C.createCuisine(ctx, { id: 'greek', bg: 'Гръцка', en: 'Greek', region: 'mars' }).status, 422, 'непознат регион');
  assert.equal(C.createCuisine(ctx, { id: 'greek', bg: 'Гръцка', en: 'Greek', region: 'europe', parent: 'няма' }).status, 422, 'липсващ родител');
  const r = C.createCuisine(ctx, { id: 'greek', bg: 'Гръцка', en: 'Greek', region: 'europe', descBg: 'Средиземноморска', descEn: 'Mediterranean' });
  assert.equal(r.ok, true);
  assert.equal(C.createCuisine(ctx, { id: 'cretan', bg: 'Критска', en: 'Cretan', region: 'europe', parent: 'greek' }).ok, true);
  assert.equal(C.updateCuisine(ctx, 'greek', { parent: 'cretan' }).status, 422, 'цикъл');
  assert.equal(C.updateCuisine(ctx, 'greek', { bg: 'Френска' }).status, 422, 'дублирано име при редакция');
  assert.equal(C.updateCuisine(ctx, 'greek', { descEn: 'Greek food', order: 5 }).ok, true);
  assert.equal(C.listCuisines(ctx).cuisines.find((c) => c.id === 'greek').order, 5);
});

test('задаване на кухня на рецепта: веднага, само активни кухни, чака публикуване (хешът се променя)', async () => {
  const { contentHash } = rec;
  const h0 = contentHash(ctx, 'testova-supa');
  assert.equal(C.setRecipeCuisines(ctx, 'testova-supa', ['greek']).ok, true);
  assert.notEqual(contentHash(ctx, 'testova-supa'), h0, 'промяната на кухнята е „чакаща публикуване“');
  assert.deepEqual(C.recipeCuisines(ctx, 'testova-supa').assigned, ['greek']);
  assert.equal(C.setRecipeCuisines(ctx, 'testova-supa', ['няма']).status, 422);
  assert.equal(C.setRecipeCuisines(ctx, 'няма-такава', ['greek']).status, 404);
  assert.equal(C.setRecipeCuisines(ctx, 'testova-supa', 'greek').status, 400);
  assert.equal(C.setRecipeCuisines(ctx, 'testova-supa', ['greek', 'greek']).assigned.length, 1);
});

test('сливане, архив, изтриване: преглед на засегнатите, без загуба', () => {
  C.setRecipeCuisines(ctx, 'testova-supa', ['cretan']);
  const imp = C.impact(ctx, 'cretan');
  assert.equal(imp.recipes, 1); assert.match(imp.filterUrl.bg, /cuisine=cretan/);
  assert.equal(C.deleteCuisine(ctx, 'cretan').status, 409, 'с рецепти не се изтрива');
  assert.equal(C.deleteCuisine(ctx, 'french').status, 409, 'вградена не се изтрива');
  assert.equal(C.mergeCuisine(ctx, 'cretan', 'cretan').status, 422);
  assert.deepEqual([C.mergeCuisine(ctx, 'cretan', 'greek').ok, C.mergeCuisine(ctx, 'cretan', 'greek').ok], [true, true]);
  assert.deepEqual(C.recipeCuisines(ctx, 'testova-supa').assigned, ['greek']);
  assert.equal(C.listCuisines(ctx).cuisines.find((c) => c.id === 'cretan').status, 'archived');
  assert.equal(C.setRecipeCuisines(ctx, 'testova-supa', ['cretan']).status, 422, 'архивирана не се задава');
  assert.equal(C.deleteCuisine(ctx, 'cretan').ok, true, 'без рецепти се изтрива');
  assert.equal(C.setCuisineStatus(ctx, 'greek', 'archived').ok, true);
  assert.equal(C.mergeCuisine(ctx, 'french', 'greek').status, 422, 'целта трябва да е активна');
  C.setCuisineStatus(ctx, 'greek', 'active');
});

test('API и права: собственикът управлява; редакторът задава на рецепта, но не създава кухни; наблюдателят чете', async () => {
  assert.equal((await owner.req('POST', '/admin/api/cuisines', { id: 'spanish', bg: 'Испанска', en: 'Spanish', region: 'europe' })).status, 201);
  assert.equal((await owner.raw('GET', '/admin/cuisines', { json: false })).status, 200);
  assert.equal((await owner.req('PUT', '/admin/api/recipes/testova-supa/cuisines', { cuisines: ['spanish'] })).status, 200);
  const mk = async (role) => { const r = await AD.createAdmin(ctx, { email: `${role}@example.invalid`, password: PW, role }); ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE id = ?', r.id); const c = adminClient(app, { ip: '203.0.113.' + (60 + r.id) }); await c.login(`${role}@example.invalid`, PW); return c; };
  const ed = await mk('editor'), vw = await mk('viewer'), tr = await mk('translator');
  assert.equal((await ed.req('PUT', '/admin/api/recipes/testova-supa/cuisines', { cuisines: ['greek'] })).status, 200);
  assert.equal((await ed.req('POST', '/admin/api/cuisines', { id: 'x1', bg: 'Х', en: 'X' })).status, 403);
  assert.equal((await ed.req('POST', '/admin/api/cuisines/greek/status', { status: 'archived' })).status, 403);
  assert.equal((await vw.raw('GET', '/admin/api/cuisines')).status, 200);
  assert.equal((await vw.req('PUT', '/admin/api/recipes/testova-supa/cuisines', { cuisines: [] })).status, 403);
  assert.equal((await tr.req('PUT', '/admin/api/recipes/testova-supa/cuisines', { cuisines: [] })).status, 403);
  assert.ok(ctx.db.get("SELECT COUNT(*) n FROM audit_events WHERE action LIKE 'cuisine.%' OR action = 'recipe.cuisines'").n >= 3);
});

test('категории: нова категория с BG/EN имена се появява в речника; дубликат се отхвърля; празна се изтрива, с рецепти – не', async () => {
  const Cat = await import('../lib/categories.mjs');
  assert.equal((await owner.req('POST', '/admin/api/categories', { bg: 'Тестови тестени', en: 'Test pasta' })).status, 201);
  assert.ok(rec.vocabulary(ctx).categories.some((c) => c.name === 'Тестови тестени' && c.count === 0));
  assert.equal((await owner.req('POST', '/admin/api/categories', { bg: 'тестови тестени', en: 'X' })).status, 409);
  assert.equal((await owner.req('POST', '/admin/api/categories', { bg: 'Без английско', en: '' })).status, 422);
  const T = await import('../lib/translations.mjs');
  assert.equal(T.taxonomy(ctx).category['Тестови тестени'], 'Test pasta', 'английското име е в речника на превода');
  const d = rec.readRecipe(ctx, 'testova-supa').data; d.category = 'Тестови тестени'; rec.writeRecipe(ctx, 'testova-supa', d, '');
  assert.equal(Cat.deleteCategory(ctx, 'Тестови тестени').status, 409, 'с рецепти не се изтрива');
  d.category = 'Основни ястия'; rec.writeRecipe(ctx, 'testova-supa', d, '');
  assert.equal((await owner.req('DELETE', `/admin/api/categories/${encodeURIComponent('Тестови тестени')}`, {})).status, 200);
  assert.ok(!rec.vocabulary(ctx).categories.some((c) => c.name === 'Тестови тестени'));
});
