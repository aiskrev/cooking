// Справки, SEO проверка, дубликати, резервни копия (страници и възстановяване), внос/износ – през истинските маршрути.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient, minimal } from './helpers.mjs';

const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'supa-edno': {}, 'supa-dve': { title: 'Рецепта supa-edno' }, 'chernova': { publication: 'draft' } } });
const A = await import('../lib/auth.mjs');
const AD = await import('../lib/admins.mjs');
const REP = await import('../lib/reports.mjs');
const IMP = await import('../lib/importer.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);

const PW = 'Силна-парола-2026!';
let ipN = 100, mkN = 0;
const client = () => adminClient(app, { ip: `203.0.113.${++ipN}` });
await A.createOwner(ctx, { email: 'owner@example.invalid', name: 'Собственик', password: PW });
const ownerId = ctx.db.get("SELECT id FROM admin_users WHERE email = 'owner@example.invalid'").id;
async function mk(role) {
  const email = `${role}${++mkN}@example.invalid`;
  const r = await AD.createAdmin(ctx, { email, name: role, password: PW, role, createdBy: ownerId });
  ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE id = ?', r.id);
  const b = client(); assert.equal((await b.login(email, PW)).status, 302); return b;
}
const owner = client();
assert.equal((await owner.login('owner@example.invalid', PW)).status, 302);
const page = (b, p) => b.raw('GET', p, { json: false });

test('страниците се изобразяват за собственика', async () => {
  for (const p of ['/admin/reports', '/admin/seo', '/admin/duplicates', '/admin/backups', '/admin/import']) {
    const r = await page(owner, p); assert.equal(r.status, 200, p);
    const html = await r.res.text(); assert.match(html, /<h1>/, p);
  }
});

test('права: наблюдателят чете справките, но не копия/внос; редакторът не пипа копия; модераторът няма справки; възстановяване – само собственик', async () => {
  const viewer = await mk('viewer'), editor = await mk('editor'), mod = await mk('moderator'), admin = await mk('admin');
  assert.equal((await page(viewer, '/admin/reports')).status, 200);
  assert.equal((await page(viewer, '/admin/seo')).status, 200);
  assert.equal((await page(viewer, '/admin/duplicates')).status, 200);
  assert.equal((await page(viewer, '/admin/backups')).status, 403);
  assert.equal((await page(viewer, '/admin/import')).status, 403);
  assert.equal((await viewer.req('POST', '/admin/api/import', { format: 'json', text: '[]' })).status, 403);
  assert.equal((await viewer.req('POST', '/admin/api/duplicates/scan', {})).status, 403);
  assert.equal((await viewer.raw('GET', '/admin/api/export/recipes.json')).status, 200);
  assert.equal((await editor.req('POST', '/admin/api/backups', {})).status, 403);
  assert.equal((await page(editor, '/admin/import')).status, 200);
  assert.equal((await page(mod, '/admin/reports')).status, 403);
  assert.equal((await admin.req('POST', '/admin/api/backups/20260101000000/restore-content', { confirm: 'x' })).status, 403);
  assert.equal((await admin.req('POST', '/admin/api/backups', { withContent: false })).status, 201);
  const anon = client();
  assert.equal((await page(anon, '/admin/reports')).status, 302);
  assert.equal((await anon.req('POST', '/admin/api/import', {})).status, 401);
});

test('справки: числата идват от данните; SEO открива повтарящо се заглавие', () => {
  const R = REP.reports(ctx);
  assert.equal(R.totals.recipes, 3); assert.equal(R.totals.published, 2); assert.equal(R.totals.drafts, 1);
  assert.equal(R.byCategory.find((x) => x.name === 'Основни ястия').count, 3);
  assert.equal(R.noPhotos.length, 3);
  assert.equal(R.missingTranslations.length, 3);
  const S = REP.seoAudit(ctx);
  rec.writeRecipe(ctx, 'dublikat-zaglavie', { ...minimal('x'), title: 'Рецепта supa-edno' }, '');
  const S2 = REP.seoAudit(ctx);
  assert.ok(S2.rows.find((r) => r.slug === 'dublikat-zaglavie').issues.some((i) => i.msg.includes('Повтарящо се')));
  assert.ok(S2.errors > S.errors);
  fs.rmSync(path.join(ctx.config.contentDir, 'dublikat-zaglavie'), { recursive: true });
});

test('дубликати: сканиране на порции, групи, потвърждаване като умишлен; нищо не се трие', async () => {
  const bytes = Buffer.from('един и същ файл'.repeat(50));
  for (const [s, f, b] of [['supa-edno', 'a.jpg', bytes], ['supa-dve', 'b.jpg', bytes], ['supa-dve', 'c.jpg', Buffer.from('различен')]]) {
    fs.mkdirSync(path.join(ctx.config.contentDir, s, 'photos'), { recursive: true }); fs.writeFileSync(path.join(ctx.config.contentDir, s, 'photos', f), b);
  }
  let r = (await owner.req('POST', '/admin/api/duplicates/scan', {})).data;
  assert.equal(r.total, 3); assert.equal(r.remaining, 0);
  const g = (await owner.req('GET', '/admin/api/duplicates')).data.groups;
  assert.equal(g.length, 1); assert.deepEqual(g[0].files, ['supa-dve/b.jpg', 'supa-edno/a.jpg']); assert.equal(g[0].sameRecipe, false);
  assert.equal((await owner.req('POST', `/admin/api/duplicates/${g[0].sha256}/ack`, { note: 'умишлен' })).status, 200);
  assert.ok((await owner.req('GET', '/admin/api/duplicates')).data.groups[0].acknowledged);
  assert.equal((await owner.req('POST', `/admin/api/duplicates/${'0'.repeat(64)}/ack`, {})).status, 404);
  assert.equal((await owner.req('DELETE', `/admin/api/duplicates/${g[0].sha256}/ack`)).status, 200);
  assert.ok(fs.existsSync(path.join(ctx.config.contentDir, 'supa-edno/photos/a.jpg')) && fs.existsSync(path.join(ctx.config.contentDir, 'supa-dve/photos/b.jpg')));
  // ограничението на порцията
  assert.equal(REP.scanHashes(ctx, { limit: 1 }).remaining, 0);
  fs.writeFileSync(path.join(ctx.config.contentDir, 'supa-edno/photos/n.jpg'), 'нов'); fs.writeFileSync(path.join(ctx.config.contentDir, 'supa-edno/photos/m.jpg'), 'нов2');
  const part = REP.scanHashes(ctx, { limit: 1 }); assert.equal(part.hashed, 1); assert.equal(part.remaining, 1);
  assert.equal(REP.scanHashes(ctx, { limit: 10 }).remaining, 0);
  // изтрит файл се маха от кеша
  fs.rmSync(path.join(ctx.config.contentDir, 'supa-edno/photos/n.jpg')); REP.scanHashes(ctx);
  assert.equal(ctx.db.get("SELECT COUNT(*) n FROM media_hashes WHERE path = 'supa-edno/n.jpg'").n, 0);
});

test('резервно копие през интерфейса: създаване, проверка, повреда се открива, възстановяване с потвърждение и възстановително копие', async () => {
  const created = await owner.req('POST', '/admin/api/backups', { withContent: true, withOriginals: false });
  assert.equal(created.status, 201); assert.equal(created.data.ok, true);
  const name = created.data.name;
  assert.equal((await owner.req('POST', `/admin/api/backups/${name}/verify`, {})).data.ok, true);
  assert.equal((await owner.req('POST', '/admin/api/backups/..%2F..%2Fetc/verify', {})).status, 404);
  assert.equal((await owner.req('POST', '/admin/api/backups/neshto/verify', {})).status, 404);
  const html = await (await page(owner, '/admin/backups')).res.text();
  assert.ok(html.includes(name) && html.includes('Върни рецептите'));
  // промяна след копието
  rec.writeRecipe(ctx, 'supa-edno', { ...minimal('x'), title: 'Променено след копието' }, '');
  assert.equal((await owner.req('POST', `/admin/api/backups/${name}/restore-content`, { confirm: 'грешно' })).status, 400);
  const ok = await owner.req('POST', `/admin/api/backups/${name}/restore-content`, { confirm: name });
  assert.equal(ok.status, 200);
  assert.equal(rec.readRecipe(ctx, 'supa-edno').data.title, 'Рецепта supa-edno');
  assert.ok(fs.existsSync(path.join(ctx.paths.backups, ok.data.recovery, 'content', 'supa-edno', 'index.md')));
  assert.match(fs.readFileSync(path.join(ctx.paths.backups, ok.data.recovery, 'content', 'supa-edno', 'index.md'), 'utf8'), /Променено след копието/);
  // повреден файл
  fs.appendFileSync(path.join(ctx.paths.backups, name, 'content', 'supa-dve', 'index.md'), '\nповреда');
  const bad = (await owner.req('POST', `/admin/api/backups/${name}/verify`, {})).data;
  assert.equal(bad.ok, false); assert.ok(bad.problems.some((p) => p.includes('supa-dve')));
  const refuse = await owner.req('POST', `/admin/api/backups/${name}/restore-content`, { confirm: name });
  assert.equal(refuse.status, 422);
  // одитът е записан
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'backup.restore.content'"));
});

test('внос: сух преглед не пише; запис прави чернови; повторен внос е безвреден; грешки и ограничения', async () => {
  const json = JSON.stringify([
    { slug: 'vnesena-edno', data: { ...minimal('x'), title: 'Внесена рецепта едно', publication: 'published', cover: 'x.jpg', photos: { 'x.jpg': { alt: 'нещо си' } } }, body: 'Увод.' },
    { data: { ...minimal('x'), title: 'Внесена рецепта две' } },
    { slug: 'supa-edno', data: { ...minimal('x'), title: 'Съществуваща' } },
    { slug: 'greshka', data: { title: '' } },
  ]);
  const dry = await owner.req('POST', '/admin/api/import', { format: 'json', text: json });
  assert.equal(dry.status, 200); assert.equal(dry.data.dryRun, true);
  assert.deepEqual(dry.data.plan.map((p) => p.status), ['create', 'create', 'exists', 'error']);
  assert.equal(dry.data.plan[1].slug, 'vnesena-retsepta-dve');
  assert.ok(!fs.existsSync(path.join(ctx.config.contentDir, 'vnesena-edno')));
  const done = await owner.req('POST', '/admin/api/import', { format: 'json', text: json, dryRun: false });
  assert.equal(done.status, 201); assert.equal(done.data.created.length, 2);
  const r1 = rec.readRecipe(ctx, 'vnesena-edno');
  assert.equal(r1.data.publication, 'draft'); assert.ok(!r1.data.cover); assert.deepEqual(r1.data.photos ?? {}, {}); assert.equal(r1.body, 'Увод.');
  assert.equal(rec.readRecipe(ctx, 'supa-edno').data.title, 'Рецепта supa-edno'); // не е презаписана
  const again = await owner.req('POST', '/admin/api/import', { format: 'json', text: json, dryRun: false });
  assert.equal(again.data.created.length, 0);
  assert.ok(ctx.db.get("SELECT 1 FROM audit_events WHERE action = 'recipe.import'"));
  assert.equal((await owner.req('POST', '/admin/api/import', { format: 'xml', text: '<a/>' })).status, 422);
  assert.equal((await owner.req('POST', '/admin/api/import', { format: 'json', text: '{не е json' })).status, 422);
  assert.equal((await owner.req('POST', '/admin/api/import', { format: 'json', text: JSON.stringify(Array.from({ length: 101 }, () => ({}))) })).status, 422);
});

test('внос на CSV (шаблонът) и Markdown; износ и повторен внос на износа', async () => {
  const csv = IMP.CSV_TEMPLATE;
  const items = IMP.parseItems('csv', csv);
  assert.equal(items.length, 1); assert.equal(items[0].data.ingredients[0].items.length, 3); assert.equal(items[0].data.steps.length, 2);
  assert.equal(items[0].data.ingredients[0].items[0].amount, 2);
  const dry = await owner.req('POST', '/admin/api/import', { format: 'csv', text: csv });
  assert.equal(dry.data.plan[0].status, 'create', JSON.stringify(dry.data.plan));
  const commit = await owner.req('POST', '/admin/api/import', { format: 'csv', text: csv, dryRun: false });
  assert.deepEqual(commit.data.created, ['primer-supa']);
  assert.equal(rec.readRecipe(ctx, 'primer-supa').data.publication, 'draft');
  // кавички и запетаи в CSV
  assert.deepEqual(IMP.parseCsv('a,"b,c","d""e"\n1,2,3\n'), [['a', 'b,c', 'd"e'], ['1', '2', '3']]);
  // Markdown
  const md = '---\ntitle: Рецепта от Markdown\ncategory: Основни ястия\ndescription: Достатъчно дълго описание на рецептата.\nservings: 2\nprepTime: 5\ncookTime: 10\ningredients:\n  - items:\n      - name: сол\nsteps:\n  - text: Посолете.\n---\n\nУвод от Markdown.\n';
  const m = await owner.req('POST', '/admin/api/import', { format: 'md', text: md, dryRun: false });
  assert.equal(m.status, 201, JSON.stringify(m.data)); assert.equal(m.data.created.length, 1);
  // износ → внос на друга инстанция би бил идентичен: тук проверяваме формата
  const one = await owner.raw('GET', '/admin/api/recipes/supa-edno/export');
  assert.equal(one.status, 200); assert.equal(one.data.slug, 'supa-edno'); assert.ok(one.data.data.title);
  assert.equal((await owner.raw('GET', '/admin/api/recipes/nqma/export')).status, 404);
  const all = (await owner.raw('GET', '/admin/api/export/recipes.json')).data;
  assert.equal(all.count, all.recipes.length); assert.ok(all.count >= 5);
  assert.equal((await owner.raw('GET', '/admin/api/import/template.csv', { json: false })).status, 200);
});

test('медийна библиотека: филтри и страници; кошче: връщане с временно описание, окончателно изтриване само с право', async () => {
  const dir = (s) => path.join(ctx.config.contentDir, s, 'photos');
  const d = rec.readRecipe(ctx, 'supa-dve').data;
  rec.writeRecipe(ctx, 'supa-dve', { ...d, cover: 'b.jpg', photos: { 'b.jpg': { alt: 'Супа в купа на маса' }, 'c.jpg': { alt: 'х' } } }, '');
  const html = await (await page(owner, '/admin/media/library')).res.text();
  assert.ok(html.includes('b.jpg') && html.includes('Медийна библиотека'));
  const L = await import('../lib/library.mjs');
  const all = L.libraryItems(ctx);
  assert.ok(L.filterLibrary(all, { flag: 'cover' }).every((i) => i.isCover));
  assert.ok(L.filterLibrary(all, { flag: 'noalt' }).some((i) => i.file === 'c.jpg'));
  assert.equal(L.filterLibrary(all, { q: 'supa-dve', ext: 'jpg' }).length >= 2, true);
  assert.equal((await page(owner, '/admin/media/library?flag=noalt&page=99')).status, 200);
  // изтриване в кошче чрез съществуващия API, после връщане
  assert.equal((await owner.req('DELETE', '/admin/api/recipes/supa-dve/media/c.jpg')).status, 200);
  assert.ok(!fs.existsSync(path.join(dir('supa-dve'), 'c.jpg')));
  const trash = L.listTrash(ctx).find((t) => t.slug === 'supa-dve' && t.file === 'c.jpg');
  assert.ok(trash);
  assert.ok((await (await page(owner, '/admin/media/trash')).res.text()).includes('c.jpg'));
  const editor = await mk('editor');
  assert.equal((await editor.req('DELETE', '/admin/api/media/trash', { slug: 'supa-dve', name: trash.name })).status, 403);
  assert.equal((await owner.req('POST', '/admin/api/media/trash/restore', { slug: 'supa-dve', name: '../../x' })).status, 404);
  const back = await owner.req('POST', '/admin/api/media/trash/restore', { slug: 'supa-dve', name: trash.name });
  assert.equal(back.status, 200);
  assert.ok(fs.existsSync(path.join(dir('supa-dve'), 'c.jpg')));
  // връщането е пълно: старото описание идва от бележката в кошчето (публикуването пак ще изиска описание ≥ 5 знака)
  assert.equal(rec.readRecipe(ctx, 'supa-dve').data.photos['c.jpg'].alt, 'х');
  assert.equal((await owner.req('POST', '/admin/api/media/trash/restore', { slug: 'supa-dve', name: trash.name })).status, 404);
  // снимка в кошчето без бележка (изтрита преди тази версия) – връща се с временно описание, както досега
  assert.equal((await owner.req('DELETE', '/admin/api/recipes/supa-dve/media/c.jpg')).status, 200);
  const legacy = L.listTrash(ctx).find((t) => t.slug === 'supa-dve' && t.file === 'c.jpg');
  fs.rmSync(path.join(ctx.paths.trash, 'supa-dve', '.meta', legacy.name + '.json'));
  assert.equal((await owner.req('POST', '/admin/api/media/trash/restore', { slug: 'supa-dve', name: legacy.name })).status, 200);
  assert.match(rec.readRecipe(ctx, 'supa-dve').data.photos['c.jpg'].alt, /добавете/);
  // окончателно изтриване
  assert.equal((await owner.req('DELETE', '/admin/api/recipes/supa-dve/media/c.jpg')).status, 200);
  const t2 = L.listTrash(ctx).find((t) => t.slug === 'supa-dve' && t.file === 'c.jpg');
  assert.equal((await owner.req('DELETE', '/admin/api/media/trash', { slug: 'supa-dve', name: t2.name })).status, 200);
  assert.ok(!L.listTrash(ctx).some((t) => t.name === t2.name));
  assert.equal((await owner.req('DELETE', '/admin/api/media/trash', { slug: 'supa-dve', name: t2.name })).status, 404);
});

test('таблото показва реални предупреждения; опашката с преводи се филтрира', async () => {
  const html = await (await page(owner, '/admin')).res.text();
  assert.match(html, /Какво изисква внимание/);
  assert.match(html, /няма резервно копие|резервно копие/i);
  const tr = await page(owner, '/admin/translations?state=missing');
  assert.equal(tr.status, 200);
  assert.ok((await tr.res.text()).includes('Към превода'));
  const w = REP.healthWarnings(ctx);
  assert.ok(Array.isArray(w) && w.every((x) => x.msg && x.href));
});
