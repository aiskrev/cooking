// Проба в кухня и „кадърът показва друго“: независим запис, повторна проба при съществена промяна, нищо вътрешно към сайта, права, журнал, кошче.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient } from './helpers.mjs';

// Измислени тестови данни: рецептите, готвачите и пробите съществуват само тук
const soup = { servings: 4, technique: 'Бавно варене.', temperature: 'Слаб огън.', tips: ['Сервирайте топла.', 'На снимките има магданоз, а в рецептата няма.'],
  ingredients: [{ items: [{ name: 'вода', amount: 1, unit: 'л', scale: true }, { name: 'сол', scale: false }] }], steps: [{ text: 'Сварете водата.', time: 10 }, { text: 'Посолете.' }] };
const { ctx, cleanup, rec } = await makeCtx({ recipes: { 'edna-supa': soup, 'vtora-supa': soup, 'treta-supa': soup } });
const O = await import('../lib/origin.mjs');
const { trialMarks } = await import('../../src/lib/origin/index.ts');
const L = await import('../lib/lifecycle.mjs');
const { currentManifest, startBuild, runningJob } = await import('../lib/publish.mjs');
const A = await import('../lib/auth.mjs'), AD = await import('../lib/admins.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!', ME = 'owner@example.invalid', SECRET = 'Вътрешна бележка на ТЕСТ-ГОТВАЧ за пробата';
await A.createOwner(ctx, { email: ME, password: PW });
const owner = adminClient(app); await owner.login(ME, PW);

const file = path.join(ctx.config.contentDir, '_origin.json');
const pub = () => JSON.parse(fs.readFileSync(file, 'utf8'));
const revOf = (s) => trialMarks(rec.readRecipe(ctx, s).data).rev;
const change = (s, patch) => { const r = rec.readRecipe(ctx, s); rec.writeRecipe(ctx, s, { ...r.data, ...patch }, r.body); };
const photo = (s, f) => { const d = rec.photoDir(ctx, s); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, f), 'x'); };
const trial = (s, extra = {}) => ({ on: '2026-02-03', servings: 4, result: 'ok', basis: SECRET, cookedBy: 'ТЕСТ-ГОТВАЧ', rev: revOf(s), ...extra });
const url = '/admin/api/recipes/edna-supa';

test('без записи: няма файл, хешът и публикуваното не се менят', () => {
  const h = rec.contentHash(ctx, 'edna-supa');
  O.syncOrigin(ctx);
  assert.equal(fs.existsSync(file), false, 'празно състояние не създава файл');
  assert.equal(rec.contentHash(ctx, 'edna-supa'), h);
  const o = O.originOf(ctx, 'edna-supa');
  assert.equal(o.state, 'none'); assert.deepEqual(o.trials, []);
  assert.deepEqual(o.inTips, ['На снимките има магданоз, а в рецептата няма.'], 'разликата, описана в съветите, се разпознава');
});

test('проверки при запис на проба', async () => {
  const bad = [[{ on: '2026-02-31' }, 422], [{ on: '' }, 422], [{ on: '2999-01-01' }, 422], [{ result: 'супер' }, 422], [{ servings: 0 }, 422], [{ servings: 2.5 }, 422], [{ basis: 'кратко' }, 422], [{ basis: 'я'.repeat(2001) }, 422], [{ rev: 'a.b.c.d' }, 409], [{ rev: undefined }, 409]];
  for (const [extra, status] of bad) assert.equal((await owner.req('POST', `${url}/trials`, trial('edna-supa', extra))).status, status, JSON.stringify(extra).slice(0, 60));
  assert.equal((await owner.req('POST', '/admin/api/recipes/nyama-takava/trials', trial('edna-supa'))).status, 404);
  assert.equal(ctx.db.get('SELECT count(*) AS n FROM recipe_trials').n, 0);
  assert.equal(O.todaySofia(Date.parse('2026-07-01T21:30:00Z')), '2026-07-02', 'след полунощ в София вече е следващият ден');
});

test('проба: независима от status и review, рецептата не се пипа, към сайта излиза само безопасното', async () => {
  const md = path.join(ctx.config.contentDir, 'edna-supa/index.md'), before = fs.readFileSync(md, 'utf8'), h = rec.contentHash(ctx, 'edna-supa'), other = rec.contentHash(ctx, 'vtora-supa');
  const r = await owner.req('POST', `${url}/trials`, trial('edna-supa'));
  assert.equal(r.status, 201); assert.equal(r.data.origin.state, 'current');
  assert.equal(fs.readFileSync(md, 'utf8'), before, 'index.md е същият');
  assert.deepEqual(pub().trials, { 'edna-supa': { on: '2026-02-03', servings: 4, rev: revOf('edna-supa') } });
  const raw = fs.readFileSync(file, 'utf8');
  for (const s of [SECRET, 'ТЕСТ-ГОТВАЧ', ME, 'basis', 'cooked_by']) assert.ok(!raw.includes(s), `изтича: ${s}`);
  assert.notEqual(rec.contentHash(ctx, 'edna-supa'), h, 'чака публикуване'); assert.equal(rec.contentHash(ctx, 'vtora-supa'), other, 'другите – не');
  assert.equal(rec.readRecipe(ctx, 'edna-supa').data.status, 'reconstruction', 'статусът не се е сменил');
});

test('съществена промяна → повторна проба; снимка, съвет и заглавие – не', async () => {
  for (const [name, patch, part] of [['количество', { ingredients: [{ items: [{ name: 'вода', amount: 2, unit: 'л', scale: true }, { name: 'сол', scale: false }] }] }, 'продукти и количества'], ['порции', { servings: 6 }, 'порции'],
    ['стъпка', { steps: [{ text: 'Сварете водата.', time: 25 }, { text: 'Посолете.' }] }, 'стъпки'], ['температура', { temperature: '180 °C.' }, 'техника и температура'], ['техника', { technique: 'Печене.' }, 'техника и температура']]) {
    change('edna-supa', patch);
    const o = O.originOf(ctx, 'edna-supa');
    assert.equal(o.state, 'stale', name); assert.deepEqual(o.changed, [part], name);
    change('edna-supa', soup);
    assert.equal(O.originOf(ctx, 'edna-supa').state, 'current', `${name}: върнатият текст пак е сготвеният`);
  }
  change('edna-supa', { title: 'Друго заглавие', tips: ['Нов съвет.'], description: 'Ново описание на тестова рецепта.', status: 'verified', steps: [{ title: 'Ново име на стъпка', text: 'Сварете водата', time: 10 }, { text: 'Посолете.' }] });
  assert.equal(O.originOf(ctx, 'edna-supa').state, 'current');
  change('edna-supa', soup);
});

test('„промяната не засяга готвенето“: само с обяснение и само за текущия текст', async () => {
  const id = O.originOf(ctx, 'edna-supa').trials[0].id;
  assert.equal((await owner.req('POST', `${url}/trials/${id}/keep`, { note: 'Нищо не е променено.', rev: revOf('edna-supa') })).status, 409, 'няма какво да се потвърждава');
  const old = revOf('edna-supa');
  change('edna-supa', { steps: [{ text: 'Кипнете водата.', time: 10 }, { text: 'Посолете.' }] });
  assert.equal((await owner.req('POST', `${url}/trials/${id}/keep`, { note: 'дума', rev: revOf('edna-supa') })).status, 422);
  assert.equal((await owner.req('POST', `${url}/trials/${id}/keep`, { note: 'Сменена е само една дума.', rev: old })).status, 409);
  const r = await owner.req('POST', `${url}/trials/${id}/keep`, { note: 'Сменена е само една дума.', rev: revOf('edna-supa') });
  assert.equal(r.status, 200); assert.equal(r.data.origin.state, 'edited');
  assert.deepEqual(pub().trials['edna-supa'], { on: '2026-02-03', servings: 4, rev: revOf('edna-supa'), edited: true });
  assert.ok(!fs.readFileSync(file, 'utf8').includes('една дума'), 'обяснението е вътрешно');
  change('edna-supa', { servings: 5 });
  assert.equal(O.originOf(ctx, 'edna-supa').state, 'stale', 'следваща промяна пак иска проба');
  change('edna-supa', soup);
  assert.equal(O.originOf(ctx, 'edna-supa').state, 'current', 'върнатият първоначален текст е този, който е сготвен');
  assert.equal(O.syncOrigin(ctx).trials['edna-supa'].edited, undefined);
});

test('проба с проблем: не се представя на сайта като сготвена и влиза в списъка; оттеглянето пази историята', async () => {
  const bad = await owner.req('POST', `${url}/trials`, trial('edna-supa', { on: '2026-03-01', result: 'changes' }));
  assert.equal(bad.data.origin.state, 'changes'); assert.equal(pub().trials['edna-supa'], undefined, 'по-старата добра проба не прикрива новия проблем');
  assert.ok(O.trialList(ctx).filter((x) => O.inView('due', x)).some((x) => x.slug === 'edna-supa'));
  const id = bad.data.origin.trials[0].id;
  assert.equal((await owner.req('POST', `${url}/trials/${id}/revoke`, { reason: '' })).status, 422);
  const r = await owner.req('POST', `${url}/trials/${id}/revoke`, { reason: 'Записана по погрешка.' });
  assert.equal(r.data.origin.state, 'current'); assert.equal(r.data.origin.trials.length, 2); assert.equal(r.data.origin.trials[0].revoked.reason, 'Записана по погрешка.');
  assert.ok(pub().trials['edna-supa']);
  assert.equal((await owner.req('POST', `${url}/trials/${id}/revoke`, { reason: 'Още веднъж.' })).status, 404);
  assert.equal((await owner.req('POST', `/admin/api/recipes/vtora-supa/trials/${id}/revoke`, { reason: 'Чужда рецепта.' })).status, 404, 'запис на друга рецепта');
});

test('бележка за снимка: двата езика, истинска снимка, премахване; изтрита снимка не излиза на сайта', async () => {
  photo('edna-supa', 'a.webp'); photo('edna-supa', 'b.webp');
  const good = { file: 'a.webp', bg: 'На кадъра има магданоз, в рецептата няма.', en: 'The photo shows parsley; the recipe has none.' };
  for (const [extra, status] of [[{ file: 'няма.webp' }, 422], [{ file: '../index.md' }, 422], [{ en: '' }, 422], [{ bg: 'кратко' }, 422], [{ en: 'Това е на български език.' }, 422], [{ bg: 'This is in English.' }, 422], [{ bg: 'а'.repeat(401) }, 422]]) {
    assert.equal((await owner.req('PUT', `${url}/photo-notes`, { ...good, ...extra })).status, status, JSON.stringify(extra).slice(0, 50));
  }
  assert.equal((await owner.req('PUT', `${url}/photo-notes`, good)).status, 200);
  assert.deepEqual(pub().photos, { 'edna-supa': [good] });
  assert.equal((await owner.req('PUT', `${url}/photo-notes`, { ...good, en: 'The photo shows parsley, the recipe does not.' })).data.origin.notes.length, 1, 'втори запис поправя първия');
  fs.rmSync(path.join(rec.photoDir(ctx, 'edna-supa'), 'a.webp'));
  O.syncOrigin(ctx); assert.deepEqual(pub().photos, {});
  assert.equal(O.originOf(ctx, 'edna-supa').notes[0].missing, true, 'редакторът вижда, че снимката я няма');
  assert.equal((await owner.req('PUT', `${url}/photo-notes`, { file: 'a.webp', bg: '', en: '' })).data.removed, true, 'и може да махне бележката');
  assert.equal((await owner.req('PUT', `${url}/photo-notes`, { file: 'a.webp', bg: '', en: '' })).status, 404);
});

test('права: наблюдател чете, но не записва; модератор – нищо; без CSRF – отказ', async () => {
  const add = async (role) => { const r = await AD.createAdmin(ctx, { email: `${role}@example.invalid`, password: PW, role }); ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE id = ?', r.id); const b = adminClient(app, { ip: '203.0.113.' + (60 + r.id) }); await b.login(`${role}@example.invalid`, PW); return b; };
  const n = () => ctx.db.get('SELECT count(*) AS n FROM recipe_trials').n, before = n();
  const viewer = await add('viewer'), mod = await add('moderator'), editor = await add('editor'), tr = await add('translator');
  assert.equal((await viewer.raw('GET', '/admin/trials', { json: false })).status, 200); assert.equal((await viewer.req('GET', `${url}/origin`)).status, 200);
  for (const b of [viewer, tr]) { assert.equal((await b.req('POST', `${url}/trials`, trial('edna-supa'))).status, 403); assert.equal((await b.req('PUT', `${url}/photo-notes`, { file: 'b.webp', bg: 'Друга гарнитура на кадъра.', en: 'A different garnish.' })).status, 403); }
  assert.equal((await mod.req('GET', `${url}/origin`)).status, 403); assert.equal((await mod.raw('GET', '/admin/trials', { json: false })).status, 403);
  assert.equal((await owner.req('POST', `${url}/trials`, trial('edna-supa'), { 'x-csrf-token': 'x' })).status, 403);
  assert.equal((await adminClient(app).req('POST', `${url}/trials`, trial('edna-supa'))).status, 401);
  assert.equal(n(), before);
  assert.equal((await editor.req('POST', '/admin/api/recipes/vtora-supa/trials', trial('vtora-supa'))).status, 201);
});

test('журнал: кой, какво и за коя рецепта – без самото основание', () => {
  const ev = ctx.db.all("SELECT * FROM audit_events WHERE action LIKE 'trial.%' OR action LIKE 'photo-note.%'");
  for (const a of ['trial.add', 'trial.keep', 'trial.revoke', 'photo-note.set', 'photo-note.remove']) assert.ok(ev.some((e) => e.action === a && e.target), a);
  assert.ok(!JSON.stringify(ev).includes(SECRET)); assert.ok(!JSON.stringify(ev).includes('Записана по погрешка'));
});

test('списъкът показва броя и разделя състоянията', async () => {
  change('vtora-supa', { servings: 8 });
  const html = await (await owner.raw('GET', '/admin/trials', { json: false })).res.text();
  assert.match(html, /За повторна проба \(1\)/); assert.match(html, /vtora-supa\/edit#proba/); assert.match(html, /Променени след пробата: порции/);
  assert.match(html, /С валидна проба \(1\)/); assert.match(html, /Без записана проба \(1\)/); assert.match(html, /Кадърът показва друго \(3\)/);
  assert.equal((await owner.raw('GET', '/admin/trials?view=<script>&page=-5', { json: false })).status, 200);
  assert.ok(!html.includes(SECRET), 'основанието е само в рецептата');
  change('vtora-supa', soup);
});

test('кошче: записите чакат с рецептата и не минават към нова със същия адрес', () => {
  const t = L.trashRecipe(ctx, 'vtora-supa', { email: ME }); assert.ok(t.ok);
  assert.equal(pub().trials['vtora-supa'], undefined);
  rec.writeRecipe(ctx, 'vtora-supa', { ...rec.readRecipe(ctx, 'treta-supa').data, title: 'Нова със същия адрес' }, '');
  assert.equal(O.originOf(ctx, 'vtora-supa').state, 'none', 'новата рецепта не наследява чужда проба');
  const r = L.restoreRecipe(ctx, t.id, { email: ME, newSlug: 'vtora-supa-2' }); assert.ok(r.ok, r.error);
  assert.equal(O.originOf(ctx, 'vtora-supa-2').state, 'current', 'върнатата рецепта си е със своята проба');
  const t2 = L.trashRecipe(ctx, 'vtora-supa-2', { email: ME }); L.purgeRecipe(ctx, t2.id, { confirm: 'vtora-supa-2', email: ME });
  assert.equal(ctx.db.get("SELECT count(*) AS n FROM recipe_trials WHERE slug LIKE 'vtora-supa%'").n, 0, 'окончателното изтриване маха и записите');
});

test('публикуване: файлът се сглобява от базата; докато тече, промените са заключени', async () => {
  fs.writeFileSync(file, '{повреден'); assert.equal(O.originOf(ctx, 'edna-supa').state, 'current', 'повреден файл не пречи на администрацията');
  assert.ok(currentManifest(ctx)['edna-supa'].hash);
  ctx.buildStages = () => [['тест', 'node', ['-e', 'setTimeout(()=>process.exit(3),400)']]];
  const b = startBuild(ctx, null); assert.ok(b.jobId, b.error);
  assert.ok(pub().trials['edna-supa'], 'повреденият файл е заменен преди сглобяването');
  assert.ok(runningJob(ctx)); assert.equal((await owner.req('POST', `${url}/trials`, trial('edna-supa'))).status, 409);
  while (runningJob(ctx)) await new Promise((r) => setTimeout(r, 50));
  assert.equal((await owner.req('POST', `${url}/trials`, trial('edna-supa', { on: '2026-04-01' }))).status, 201);
});

test('миграцията само добавя: 009 минава без 008, 008 може да дойде и по-късно', async () => {
  const { openDb, migrate } = await import('../lib/db.mjs');
  const dir = path.join(process.cwd(), 'cms/migrations'), tmp = fs.mkdtempSync(path.join(ctx.config.contentDir, '..', 'mig-')), old = path.join(tmp, 'm');
  fs.mkdirSync(old); for (const f of fs.readdirSync(dir)) if (parseInt(f, 10) < 8) fs.copyFileSync(path.join(dir, f), path.join(old, f));
  const db = openDb(path.join(tmp, 'a.sqlite')); migrate(db, old);
  db.run("INSERT INTO recipe_workflow (slug, stage, updated_at) VALUES ('x', 'draft', 1)");
  const names = () => db.all("SELECT name, sql FROM sqlite_master WHERE type = 'table'"), before = names();
  // само до 009 и без 008 – както ще изглежда базата, ако клоновете се качат в друг ред; после се появява 008 (измислена миграция за теста)
  fs.copyFileSync(path.join(dir, '009_trials.sql'), path.join(old, '009_trials.sql')); for (const f of fs.readdirSync(old)) if (parseInt(f, 10) === 8) fs.rmSync(path.join(old, f));
  assert.ok(migrate(db, old).includes('009_trials.sql')); assert.deepEqual(migrate(db, old), []);
  fs.writeFileSync(path.join(old, '008_later.sql'), 'CREATE TABLE later_008 (id INTEGER PRIMARY KEY);');
  assert.deepEqual(migrate(db, old), ['008_later.sql'], 'закъснялата 008 се прилага и след 009'); assert.deepEqual(migrate(db, old), []);
  assert.equal(db.get("SELECT count(*) AS n FROM recipe_workflow").n, 1);
  for (const t of before) assert.equal(names().find((x) => x.name === t.name).sql, t.sql, t.name);
  db.close();
});
