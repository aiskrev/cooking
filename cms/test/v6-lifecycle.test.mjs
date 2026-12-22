// V6: жизнен цикъл на рецептата – кошче (и публикувана рецепта), възстановяване, окончателно изтриване, масови действия,
// преместване в категория/кухня без загуба на съдържание, чакащи промени и публикуване с проверка за изчезване от сайта.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient, minimal } from './helpers.mjs';

const SEED = {
  'supa-a': { title: 'Супа А', category: 'Супи' },
  'supa-b': { title: 'Супа Б', category: 'Супи' },
  'salata-c': { title: 'Салата В', category: 'Салати' },
  'chernova-d': { title: 'Чернова Г', category: 'Салати', publication: 'draft' },
};
const { ctx, rec, cleanup } = await makeCtx({ recipes: SEED });
const L = await import('../lib/lifecycle.mjs');
const P = await import('../lib/publish.mjs');
const A = await import('../lib/auth.mjs');
const AD = await import('../lib/admins.mjs');
const CU = await import('../lib/cuisines.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);

const dirOf = (s) => path.join(ctx.config.contentDir, s);
const hasRecipe = (s) => fs.existsSync(path.join(dirOf(s), 'index.md'));
const PW = 'Силна-парола-2026!';
let ipN = 40;
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'Собственик', password: PW });
const ownerId = ctx.db.get("SELECT id FROM admin_users WHERE email = 'owner@example.invalid'").id;
async function login(email, role) {
  if (role) {
    const r = await AD.createAdmin(ctx, { email, name: role, password: PW, role, canPublish: false, createdBy: ownerId });
    assert.equal(r.ok, true, r.error);
    ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE id = ?', r.id);
  }
  const b = adminClient(app, { ip: `203.0.113.${++ipN}` });
  assert.equal((await b.login(email, PW)).status, 302);
  return b;
}

// фотографии: истински файлове + редове в media_assets (оригиналите са извън съдържанието)
function addPhoto(slug, file, bytes = 'x') {
  const pd = path.join(dirOf(slug), 'photos'); fs.mkdirSync(pd, { recursive: true });
  fs.writeFileSync(path.join(pd, file), bytes);
  { const cur = rec.readRecipe(ctx, slug); rec.writeRecipe(ctx, slug, { ...cur.data, cover: cur.data.cover ?? file, photos: { ...(cur.data.photos ?? {}), [file]: { alt: 'Описание на снимка ' + file } } }, cur.body); }
  const orig = path.join(ctx.paths.originals, `${slug}-${file}`); fs.mkdirSync(ctx.paths.originals, { recursive: true }); fs.writeFileSync(orig, 'ORIG-' + bytes);
  ctx.db.run('INSERT INTO media_assets (recipe_slug, file, original_sha256, original_name, original_path, original_bytes, width, height, dhash, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    slug, file, 'sha-' + slug + file, file, orig, 6, 10, 10, 'dh', null, Date.now());
  return orig;
}
const photoRows = (s) => ctx.db.all('SELECT file FROM media_assets WHERE recipe_slug = ? ORDER BY file', s).map((x) => x.file);

// кухни: регистърът се създава от жизнения цикъл на кухните
CU.ensureRegistry(ctx);

test('V6-RECIPE-DELETE: публикувана рецепта се премества в кошчето (възстановимо), оригиналите и редовете се пазят', () => {
  const orig = addPhoto('supa-a', '01.jpg', 'AAAA');
  addPhoto('supa-a', '02.jpg', 'BBBB');
  CU.setRecipeCuisines(ctx, 'supa-a', ['italian']);
  const before = fs.readFileSync(path.join(dirOf('supa-a'), 'index.md'), 'utf8');
  const r = L.trashRecipe(ctx, 'supa-a', { userId: ownerId, email: 'owner@example.invalid' });
  assert.equal(r.ok, true);
  assert.equal(hasRecipe('supa-a'), false, 'изчезва от активните рецепти (и от следващото сглобяване)');
  assert.equal(rec.slugs(ctx).includes('supa-a'), false);
  assert.equal(photoRows('supa-a').length, 0, 'редовете на медията са извадени от активната таблица');
  assert.equal(fs.existsSync(orig), true, 'оригиналът остава на диска');
  const list = L.listTrashedRecipes(ctx);
  assert.equal(list.length, 1);
  assert.equal(list[0].slug, 'supa-a'); assert.equal(list[0].title, 'Супа А'); assert.equal(list[0].photos, 2);
  assert.deepEqual(list[0].cuisines, ['italian']); assert.equal(list[0].prevPublication, 'published');
  // кухните: рецептата не остава в регистъра
  assert.equal(JSON.stringify(CU.recipeCuisines(ctx, 'supa-a').assigned), '[]');
  // съдържанието в кошчето е непроменено
  assert.equal(fs.readFileSync(path.join(trashRootDir(), list[0].id, 'index.md'), 'utf8'), before);
});
const trashRootDir = () => path.join(ctx.paths.trash, 'recipes');

test('V6-RECIPE-RESTORE: възстановяване като чернова с всички снимки, редове, кухни; публичното състояние не се променя', () => {
  const [ent] = L.listTrashedRecipes(ctx);
  const r = L.restoreRecipe(ctx, ent.id, { userId: ownerId, email: 'owner@example.invalid' });
  assert.equal(r.ok, true); assert.equal(r.slug, 'supa-a'); assert.equal(r.publication, 'draft');
  const back = rec.readRecipe(ctx, 'supa-a');
  assert.equal(back.data.publication, 'draft', 'не се публикува сама');
  assert.equal(back.data.title, 'Супа А');
  assert.deepEqual(rec.listPhotoFiles(ctx, 'supa-a'), ['01.jpg', '02.jpg']);
  assert.deepEqual(photoRows('supa-a'), ['01.jpg', '02.jpg']);
  assert.deepEqual(CU.recipeCuisines(ctx, 'supa-a').assigned, ['italian']);
  assert.equal(fs.existsSync(path.join(dirOf('supa-a'), L.NOTE)), false, 'бележката за кошчето не попада в съдържанието');
  assert.equal(L.listTrashedRecipes(ctx).length, 0);
  assert.equal(ctx.db.get("SELECT COUNT(*) AS n FROM recipe_revisions WHERE slug = 'supa-a' AND action = 'trash-restore'").n, 1);
  // връща се като публикувана със същата валидна форма
  assert.equal(L.setPublicationState(ctx, 'supa-a', 'published', { userId: ownerId }).ok, true);
});

test('V6-RECIPE-RESTORE: зает адрес не презаписва друга рецепта – безопасно решение с нов адрес', () => {
  const t = L.trashRecipe(ctx, 'supa-b', { userId: ownerId });
  assert.equal(t.ok, true);
  rec.writeRecipe(ctx, 'supa-b', { ...minimal('supa-b'), title: 'Нова рецепта на същия адрес' }, '');
  const [ent] = L.listTrashedRecipes(ctx);
  assert.equal(ent.slugTaken, true);
  const bad = L.restoreRecipe(ctx, ent.id, {});
  assert.equal(bad.ok, false); assert.equal(bad.code, 'slug_taken');
  assert.equal(rec.readRecipe(ctx, 'supa-b').data.title, 'Нова рецепта на същия адрес', 'другата рецепта е недокосната');
  assert.equal(L.listTrashedRecipes(ctx).length, 1, 'остава в кошчето');
  const ok = L.restoreRecipe(ctx, ent.id, { newSlug: 'supa-b-vazstanovena' });
  assert.equal(ok.ok, true); assert.equal(ok.slug, 'supa-b-vazstanovena');
  assert.equal(rec.readRecipe(ctx, 'supa-b-vazstanovena').data.title, 'Супа Б');
  // връщаме реда за следващите проверки
  assert.equal(L.trashRecipe(ctx, 'supa-b-vazstanovena', {}).ok, true);
  fs.rmSync(dirOf('supa-b'), { recursive: true, force: true });
  const [e2] = L.listTrashedRecipes(ctx);
  assert.equal(L.restoreRecipe(ctx, e2.id, { newSlug: 'supa-b' }).ok, true);
  assert.equal(rec.readRecipe(ctx, 'supa-b').data.title, 'Супа Б');
  assert.equal(L.setPublicationState(ctx, 'supa-b', 'published', {}).ok, true, 'върната е като публикувана за следващите проверки');
});

test('V6-RECIPE-PURGE: окончателно изтриване иска адреса; споделен оригинал не се трие', () => {
  const shared = addPhoto('salata-c', '01.jpg', 'CCCC');
  const own = addPhoto('chernova-d', '01.jpg', 'DDDD');
  // втора рецепта ползва същия оригинал (като при копиране на снимка)
  ctx.db.run("UPDATE media_assets SET original_path = ? WHERE recipe_slug = 'chernova-d'", shared);
  fs.rmSync(own, { force: true });
  assert.equal(L.trashRecipe(ctx, 'salata-c', {}).ok, true);
  const [ent] = L.listTrashedRecipes(ctx);
  assert.equal(L.purgeRecipe(ctx, ent.id, { confirm: 'грешен' }).ok, false);
  assert.equal(L.listTrashedRecipes(ctx).length, 1, 'без потвърждение нищо не се трие');
  const out = L.purgeRecipe(ctx, ent.id, { confirm: 'salata-c', email: 'o@x' });
  assert.equal(out.ok, true); assert.equal(out.originalsKept, 1); assert.equal(out.originalsRemoved, 0);
  assert.equal(fs.existsSync(shared), true, 'оригиналът, ползван от друга рецепта, се пази');
  assert.equal(L.listTrashedRecipes(ctx).length, 0);
  assert.ok(ctx.db.get("SELECT 1 AS x FROM audit_events WHERE action = 'recipe.purge'"));
  // връщаме салатата за останалите проверки
  rec.writeRecipe(ctx, 'salata-c', { ...minimal('salata-c'), ...SEED['salata-c'] }, '');
});

test('V6-RECIPE-MOVE: смяна на категория и кухня запазва съдържанието, снимките и адреса', () => {
  addPhoto('supa-b', '01.jpg', 'EEEE');
  const snap = () => { const r = rec.readRecipe(ctx, 'supa-b'); const { category, updated, ...rest } = r.data; return JSON.stringify({ rest, body: r.body, photos: rec.listPhotoFiles(ctx, 'supa-b') }); };
  const before = snap();
  const c = L.setCategory(ctx, 'supa-b', 'Салати', { userId: ownerId, email: 'o@x' });
  assert.equal(c.ok, true); assert.equal(c.from, 'Супи');
  assert.equal(rec.readRecipe(ctx, 'supa-b').data.category, 'Салати');
  assert.equal(snap(), before, 'продукти, стъпки, снимки и всички други полета са същите');
  assert.equal(L.setCategory(ctx, 'supa-b', 'Несъществуваща', {}).ok, false, 'не се създава категория по погрешка');
  assert.equal(L.setCategory(ctx, 'supa-b', 'Салати', {}).unchanged, true);
  const k = L.moveToCuisine(ctx, 'supa-b', 'japanese', { email: 'o@x' });
  assert.equal(k.ok, true); assert.deepEqual(k.assigned, ['japanese']);
  const k2 = L.moveToCuisine(ctx, 'supa-b', 'italian', { add: true });
  assert.deepEqual(k2.assigned, ['japanese', 'italian']);
  const k3 = L.moveToCuisine(ctx, 'supa-b', 'italian', {});
  assert.deepEqual(k3.assigned, ['italian'], 'преместване = замяна, не дубликат');
  assert.equal(L.moveToCuisine(ctx, 'supa-b', 'nqma', {}).ok, false);
  assert.equal(rec.slugs(ctx).filter((s) => s === 'supa-b').length, 1, 'няма дубликат на рецептата');
  assert.equal(L.setCategory(ctx, 'supa-b', 'Супи', {}).ok, true);
});

test('V6-RECIPE-BULK: резултат за всяка рецепта; частичен провал не се отчита като успех; без дубликати', () => {
  const r = L.bulkApply(ctx, 'category', ['supa-a', 'няма-такава', 'supa-a', 'salata-c', '../x'], { category: 'Салати', userId: ownerId });
  assert.equal(r.total, 4, 'дублираният адрес е отчетен веднъж');
  assert.equal(r.ok, false); assert.equal(r.partial, true); assert.equal(r.done, 2); assert.equal(r.failed, 2);
  assert.equal(r.results.find((x) => x.slug === 'няма-такава').ok, false);
  assert.equal(rec.readRecipe(ctx, 'supa-a').data.category, 'Салати');
  assert.equal(L.bulkApply(ctx, 'category', ['supa-a'], { category: 'Супи' }).ok, true);
  assert.equal(L.bulkApply(ctx, 'category', ['salata-c'], { category: 'Салати' }).ok, true);
  assert.equal(L.bulkApply(ctx, 'wtf', ['supa-a']).ok, false);
  assert.equal(L.bulkApply(ctx, 'trash', []).ok, false);
  assert.equal(L.bulkApply(ctx, 'trash', Array.from({ length: L.BULK_MAX + 1 }, (_, i) => 's' + i)).ok, false, 'таван за броя');
  // архивиране и сваляне от сайта: различни действия, нищо не се изтрива
  assert.equal(L.bulkApply(ctx, 'archive', ['salata-c']).ok, true);
  assert.equal(rec.readRecipe(ctx, 'salata-c').data.publication, 'archived');
  assert.equal(L.bulkApply(ctx, 'unpublish', ['supa-a']).ok, true);
  assert.equal(rec.readRecipe(ctx, 'supa-a').data.publication, 'draft');
  assert.equal(rec.slugs(ctx).length >= 4, true, 'рецептите са налични за редакция');
  for (const s of ['salata-c', 'supa-a']) assert.equal(L.setPublicationState(ctx, s, 'published', {}).ok, true);
});

test('V6-LIST: търсене по BG/EN заглавие, категория, кухня, съставка; филтри и подредба', () => {
  rec.writeRecipe(ctx, 'supa-b', { ...rec.readRecipe(ctx, 'supa-b').data, ingredients: [{ items: [{ name: 'пащърнак', amount: 2, unit: 'бр', scale: true }] }] }, '');
  const q = (p) => L.queryRecipes(ctx, p).all.map((r) => r.slug);
  assert.deepEqual(q({ q: 'пащърнак' }), ['supa-b'], 'по съставка');
  assert.ok(q({ q: 'италианска' }).includes('supa-b'), 'по кухня');
  assert.ok(q({ q: 'супи' }).includes('supa-b'), 'по категория');
  assert.deepEqual(q({ q: 'чернова' }), ['chernova-d']);
  assert.deepEqual(q({ status: 'draft' }), ['chernova-d']);
  assert.equal(q({ cuisine: 'italian' }).includes('supa-b'), true);
  assert.deepEqual(q({ missing: 'photos' }), ['salata-c'], 'само салатата е без снимки');
  assert.equal(L.queryRecipes(ctx, { sort: 'title' }).rows[0].title <= L.queryRecipes(ctx, { sort: 'title' }).rows[1].title, true);
  const pg = L.queryRecipes(ctx, { per: 5, page: 99 });
  assert.equal(pg.page, pg.pages, 'страницата се ограничава');
});

test('V6-PUBLISH-PENDING: групи – нови, обновени (с вид), свалени (кошче/чернова) и възстановени', async () => {
  // първо публикуване (фалшив сглобяващ скрипт, но истинският ход: проверки, включване, манифест)
  installFakeBuilder();
  await buildAndWait();
  assert.equal(L.pendingChanges(ctx).total, 0, 'след публикуване няма чакащи промени');
  // обновена + преместена
  L.setCategory(ctx, 'supa-b', 'Салати', {});
  // свалена от сайта (кошче) и от чернова
  L.trashRecipe(ctx, 'supa-a', { userId: ownerId });
  L.setPublicationState(ctx, 'salata-c', 'draft', {});
  // нова
  rec.writeRecipe(ctx, 'nova-e', { ...minimal('nova-e'), title: 'Нова Е' }, '');
  const p = L.pendingChanges(ctx);
  assert.deepEqual(p.added.map((x) => x.slug), ['nova-e']);
  const upd = p.updated.find((x) => x.slug === 'supa-b');
  assert.ok(upd, 'обновена: ' + JSON.stringify(p)); assert.ok(upd.kinds.some((k) => k.startsWith('категория: Супи → Салати')), upd.kinds.join());
  const rem = Object.fromEntries(p.removed.map((x) => [x.slug, x.reason]));
  assert.equal(rem['supa-a'], 'trashed'); assert.equal(rem['salata-c'], 'unpublished');
  assert.equal(p.total, 4);
  // изтритата рецепта е в кошчето, но още е на сайта до публикуване
  const html = fs.readFileSync(path.join(ctx.config.releasesDir, P.currentReleaseId(ctx), 'bg/recepti/supa-a/index.html'), 'utf8');
  assert.match(html, /Супа А|supa-a/);
});

test('V6-PUBLIC-REMOVE: след публикуване изтритите рецепти изчезват от страниците BG/EN, картата на сайта и търсенето', async () => {
  const prevId = P.currentReleaseId(ctx);
  const out = await buildAndWait();
  assert.equal(out.status, 'succeeded', out.error);
  const rel = P.currentReleaseId(ctx); assert.notEqual(rel, prevId, 'нова версия е включена');
  const dir = path.join(ctx.config.releasesDir, rel);
  for (const gone of ['supa-a', 'salata-c']) {
    assert.equal(fs.existsSync(path.join(dir, 'bg/recepti', gone)), false, `BG ${gone}`);
    assert.equal(fs.existsSync(path.join(dir, 'en/recipes', gone)), false, `EN ${gone}`);
    assert.equal(fs.readFileSync(path.join(dir, 'sitemap-0.xml'), 'utf8').includes(`/${gone}/`), false, `sitemap ${gone}`);
  }
  for (const stay of ['supa-b', 'nova-e']) assert.equal(fs.existsSync(path.join(dir, 'bg/recepti', stay, 'index.html')), true, stay);
  assert.ok(fs.existsSync(path.join(ctx.config.releasesDir, prevId, 'bg/recepti/supa-a/index.html')), 'предишната версия се пази за връщане');
  assert.equal(L.pendingChanges(ctx).total, 0);
  assert.ok(ctx.db.get("SELECT 1 AS x FROM audit_events WHERE action = 'publish.ok'"));
  assert.match(fs.readFileSync(path.join(ctx.paths.logs, `build-${rel}.log`), 'utf8'), /проверка на премахнатите рецепти/);
});

test('V6-PUBLISH-FAIL: остатъчна стара страница проваля публикуването – старата версия остава, чакащото не се губи, повторният опит успява', async () => {
  L.trashRecipe(ctx, 'supa-b', { userId: ownerId });
  const live = P.currentReleaseId(ctx);
  fakeKeep = 'supa-b'; // „сглобяването“ забравя да махне страницата
  const bad = await buildAndWait();
  assert.equal(bad.status, 'failed'); assert.match(bad.error, /премахнатите рецепти/);
  assert.equal(P.currentReleaseId(ctx), live, 'публичната версия не е сменена');
  assert.equal(fs.existsSync(path.join(ctx.config.releasesDir, live, 'bg/recepti/supa-b/index.html')), true);
  assert.deepEqual(L.pendingChanges(ctx).removed.map((x) => x.slug), ['supa-b'], 'чакащото сваляне остава');
  assert.equal(L.listTrashedRecipes(ctx).some((x) => x.slug === 'supa-b'), true, 'рецептата остава възстановима');
  assert.ok(ctx.db.get("SELECT 1 AS x FROM audit_events WHERE action = 'publish.failed'"));
  fakeKeep = null;
  const ok = await buildAndWait();
  assert.equal(ok.status, 'succeeded', ok.error);
  assert.equal(fs.existsSync(path.join(ctx.config.releasesDir, P.currentReleaseId(ctx), 'bg/recepti/supa-b')), false);
  assert.equal(fs.existsSync(path.join(ctx.config.releasesDir, P.currentReleaseId(ctx), 'bg/recepti/nova-e/index.html')), true, 'несвързани рецепти остават');
  // възстановяване и повторно публикуване
  const [ent] = L.listTrashedRecipes(ctx).filter((x) => x.slug === 'supa-b');
  assert.equal(L.restoreRecipe(ctx, ent.id, {}).ok, true);
  assert.equal(L.pendingChanges(ctx).total, 0, 'чернова не се публикува сама');
  assert.equal(L.setPublicationState(ctx, 'supa-b', 'published', {}).ok, true);
  assert.deepEqual(L.pendingChanges(ctx).restored.map((x) => x.slug), ['supa-b']);
  assert.equal((await buildAndWait()).status, 'succeeded');
  assert.equal(fs.existsSync(path.join(ctx.config.releasesDir, P.currentReleaseId(ctx), 'bg/recepti/supa-b/index.html')), true, 'върната на сайта');
});

test('V6-RBAC: редакторът не трие и не публикува; администраторът трие, но не изтрива окончателно; собственикът може', async () => {
  const owner = await login('owner@example.invalid');
  const editor = await login('editor1@example.invalid', 'editor');
  const admin = await login('admin1@example.invalid', 'admin');
  rec.writeRecipe(ctx, 'rbac-r', { ...minimal('rbac-r'), title: 'За права' }, '');
  const anon = adminClient(app, { ip: '203.0.113.200' });
  assert.ok([302, 401, 403].includes((await anon.req('POST', '/admin/api/recipes/bulk', { action: 'trash', slugs: ['rbac-r'] })).status), 'без вход');
  assert.equal((await editor.req('POST', '/admin/api/recipes/bulk', { action: 'trash', slugs: ['rbac-r'] })).status, 403);
  assert.equal((await editor.req('POST', '/admin/api/recipes/bulk', { action: 'unpublish', slugs: ['rbac-r'] })).status, 403);
  assert.equal((await editor.req('POST', '/admin/api/recipes/rbac-r/trash', {})).status, 403);
  assert.equal(hasRecipe('rbac-r'), true);
  const mv = await editor.req('POST', '/admin/api/recipes/bulk', { action: 'category', slugs: ['rbac-r'], category: 'Салати' });
  assert.equal(mv.status, 200); assert.equal(mv.data.done, 1);
  const tr = await admin.req('POST', '/admin/api/recipes/rbac-r/trash', {});
  assert.equal(tr.status, 200, JSON.stringify(tr.data));
  assert.equal(hasRecipe('rbac-r'), false);
  const [ent] = L.listTrashedRecipes(ctx).filter((x) => x.slug === 'rbac-r');
  assert.equal((await editor.req('POST', '/admin/api/recipe-trash/restore', { ids: [ent.id] })).status, 403);
  assert.equal((await admin.req('POST', '/admin/api/recipe-trash/purge', { id: ent.id, confirm: 'rbac-r' })).status, 403, 'администратор не изтрива окончателно');
  assert.equal(L.listTrashedRecipes(ctx).some((x) => x.id === ent.id), true);
  assert.equal((await owner.req('POST', '/admin/api/recipe-trash/purge', { id: ent.id, confirm: 'не' })).status, 400);
  assert.equal((await owner.req('POST', '/admin/api/recipe-trash/purge', { id: ent.id, confirm: 'rbac-r' })).status, 200);
  assert.equal(L.listTrashedRecipes(ctx).some((x) => x.id === ent.id), false);
});

test('V6-UI: страниците „Рецепти“, „Кошче за рецепти“ и „Публикуване“ се изобразяват; DELETE на публикувана рецепта вече е разрешен', async () => {
  const owner = await login('owner@example.invalid');
  rec.writeRecipe(ctx, 'ui-r', { ...minimal('ui-r'), title: 'Рецепта за интерфейса' }, '');
  const list = await owner.raw('GET', '/admin/recipes?q=интерфейса&view=grid', { json: false });
  assert.equal(list.status, 200);
  const html = await list.res.text();
  for (const t of ['Рецепта за интерфейса', 'data-act="trash"', 'data-act="move"', 'Премахни от сайта', 'Избери всички видими', 'recipes.js']) assert.ok(html.includes(t), t);
  const del = await owner.req('DELETE', '/admin/api/recipes/ui-r', { confirm: 'ui-r' });
  assert.equal(del.status, 200, JSON.stringify(del.data));
  const tp = await (await owner.raw('GET', '/admin/recipes/trash', { json: false })).res.text();
  assert.ok(tp.includes('Рецепта за интерфейса') && tp.includes('Възстанови като чернова') && tp.includes('Изтрий окончателно'));
  const pp = await (await owner.raw('GET', '/admin/publish', { json: false })).res.text();
  assert.ok(pp.includes('Публикувай промените на сайта'));
  const imp = await owner.req('GET', '/admin/api/recipes/supa-b/impact');
  assert.equal(imp.status, 200); assert.equal(imp.data.slug, 'supa-b');
  const rest = await owner.req('POST', '/admin/api/recipe-trash/restore', { ids: [L.listTrashedRecipes(ctx).find((x) => x.slug === 'ui-r').id] });
  assert.equal(rest.status, 200); assert.equal(rest.data.done, 1);
  assert.equal(rec.readRecipe(ctx, 'ui-r').data.publication, 'draft');
});

// ---- фалшив сглобяващ скрипт: прави същата структура като сайта (страници BG/EN, карта на сайта, индекс за търсене) ----
let fakeKeep = null;
function installFakeBuilder() {
  ctx.buildStages = ({ tmp }) => [['сглобяване (тест)', 'node', ['-e', `
    const fs=require('fs'),path=require('path');
    const content=${JSON.stringify(ctx.config.contentDir)}, out=process.env.ASTRO_OUT_DIR, keep=${JSON.stringify(fakeKeep ?? '')}; // сглобяването получава само разрешените променливи (AUD-SEC-08)
    const slugs=fs.readdirSync(content,{withFileTypes:true}).filter(e=>e.isDirectory()&&fs.existsSync(path.join(content,e.name,'index.md'))).map(e=>e.name);
    const pub=slugs.filter(s=>!/publication: (draft|archived)/.test(fs.readFileSync(path.join(content,s,'index.md'),'utf8')));
    if(keep&&!pub.includes(keep)) pub.push(keep);
    fs.mkdirSync(out,{recursive:true}); fs.writeFileSync(path.join(out,'index.html'),'<h1>'+pub.length+'</h1>');
    for(const s of pub){ for(const d of ['bg/recepti','en/recipes']){ fs.mkdirSync(path.join(out,d,s),{recursive:true}); fs.writeFileSync(path.join(out,d,s,'index.html'),'<h1>'+s+'</h1>'); } }
    fs.writeFileSync(path.join(out,'sitemap-0.xml'),'<urlset>'+pub.map(s=>'<url><loc>https://x/bg/recepti/'+s+'/</loc></url>').join('')+'</urlset>');
    fs.mkdirSync(path.join(out,'pagefind'),{recursive:true}); fs.writeFileSync(path.join(out,'pagefind','pagefind.js'),'//'+pub.join(','));
  `]]];
}
async function buildAndWait() {
  const r = P.startBuild(ctx, ownerId, { note: 'тест' });
  assert.ok(r.jobId, JSON.stringify(r));
  for (let i = 0; i < 300; i++) {
    const j = ctx.db.get('SELECT * FROM build_jobs WHERE id = ?', r.jobId);
    if (j.status !== 'running') return j;
    await new Promise((res) => setTimeout(res, 100));
  }
  throw new Error('сглобяването не приключи');
}

test('резервното копие включва кошчето: след загуба на съдържание и кошче изтрита рецепта се възстановява', async () => {
  const B = await import('../lib/backup.mjs');
  const slug = 'za-kopie';
  fs.mkdirSync(dirOf(slug), { recursive: true });
  fs.writeFileSync(path.join(dirOf(slug), 'index.md'), '---\ntitle: За копие\ncategory: Супи\npublication: draft\n---\n');
  const t = L.trashRecipe(ctx, slug, { userId: ownerId, email: 'owner@example.invalid' });
  assert.equal(t.ok, true, t.error);
  const { dir } = B.createBackup(ctx, { withContent: true, stamp: '29990101000000' });
  assert.equal(B.verifyBackup(dir).ok, true);
  fs.rmSync(L.trashRoot(ctx), { recursive: true, force: true }); // загуба на кошчето (напр. нов сървър)
  assert.equal(L.listTrashedRecipes(ctx).some((i) => i.slug === slug), false);
  B.restoreContent(ctx, dir, { recoveryStamp: 'recovery-1' });
  const item = L.listTrashedRecipes(ctx).find((i) => i.slug === slug);
  assert.ok(item, 'изтритата рецепта е отново в кошчето');
  assert.equal(L.restoreRecipe(ctx, item.id, { userId: ownerId, email: 'owner@example.invalid' }).ok, true);
  assert.equal(hasRecipe(slug), true);
});

test('сигурност на новите адреси: без вход, без CSRF, без право, обхождане на пътища и XSS в заглавие', async () => {
  const anon = adminClient(app, { ip: '198.51.100.7' });
  for (const u of ['/admin/recipes', '/admin/recipes/trash', '/admin/publish']) assert.ok([302, 303, 401, 403].includes((await anon.raw('GET', u, { json: false })).status), 'без вход: ' + u);
  assert.equal((await anon.raw('GET', '/admin/api/publish/pending')).status, 401);
  for (const u of ['/admin/api/recipes/bulk', '/admin/api/recipes/supa-a/trash', '/admin/api/recipe-trash/restore', '/admin/api/recipe-trash/purge']) {
    assert.ok([401, 403].includes((await anon.raw('POST', u, { body: {} })).status), 'без вход POST: ' + u);
  }
  const owner = await login('owner@example.invalid');
  const noCsrf = await owner.raw('POST', '/admin/api/recipes/bulk', { body: { action: 'trash', slugs: ['supa-a'] }, headers: { 'x-csrf-token': 'грешен'.length ? 'bad' : '' } });
  assert.equal(noCsrf.status, 403, 'без валиден CSRF');
  assert.equal(hasRecipe('supa-a') || L.listTrashedRecipes(ctx).some((i) => i.slug === 'supa-a'), true);
  const viewer = await login('viewer-sec@example.invalid', 'viewer');
  for (const [u, body] of [['/admin/api/recipes/bulk', { action: 'trash', slugs: ['salata-c'] }], ['/admin/api/recipes/bulk', { action: 'archive', slugs: ['salata-c'] }], ['/admin/api/recipes/salata-c/trash', {}], ['/admin/api/recipe-trash/purge', { id: 'x-1', confirm: 'x' }]]) {
    assert.equal((await viewer.raw('POST', u, { body })).status, 403, 'само преглед: ' + u);
  }
  for (const u of ['/admin/media/recipe-trash-thumb/..%2F..%2Fdata/cms.sqlite', '/admin/media/recipe-trash-thumb/za-1234567890123/..%2F..%2Fsecret.key']) {
    assert.ok([400, 404, 415].includes((await owner.raw('GET', u, { json: false })).status), 'обхождане на път: ' + u);
  }
  for (const id of ['../..', '..\\..', 'supa-a/../../x']) {
    const r = await owner.raw('POST', '/admin/api/recipe-trash/restore', { body: { id } });
    assert.ok(r.status >= 400 || r.data?.ok === false || r.data?.results?.every((x) => !x.ok), 'възстановяване с лош идентификатор: ' + id + ' ' + JSON.stringify(r.data));
  }
  const evil = 'xss-probe';
  const bad = '<img src=x onerror=alert(1)>';
  fs.mkdirSync(dirOf(evil), { recursive: true });
  fs.writeFileSync(path.join(dirOf(evil), 'index.md'), `---\ntitle: '${bad}'\ncategory: '${bad}'\npublication: draft\n---\n`);
  const pageHtml = async (u) => (await (await owner.raw('GET', u, { json: false })).res.text());
  assert.ok(!(await pageHtml('/admin/recipes?q=xss-probe')).includes(bad), 'списък: заглавието е екранирано');
  assert.equal(L.trashRecipe(ctx, evil, { userId: ownerId, email: 'owner@example.invalid' }).ok, true);
  assert.ok(!(await pageHtml('/admin/recipes/trash')).includes(bad), 'кошче: екранирано');
  assert.ok(!(await pageHtml('/admin/publish')).includes(bad), 'публикуване: екранирано');
});
