// Редакционен работен процес: състояния, преглед, одобрение, насрочване, изпълнение на дължими, права, автозапис.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, adminClient, minimal } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({
  recipes: {
    'gotova-chernova': { publication: 'draft' },
    'kratka-chernova': { publication: 'draft', description: 'къса' },
    'vecheposlana': { publication: 'published' },
    'v-arhiv': { publication: 'archived' },
  },
});
const A = await import('../lib/auth.mjs');
const AD = await import('../lib/admins.mjs');
const W = await import('../lib/workflow.mjs');
const R = await import('../lib/recipes.mjs');
const { createApp } = await import('../app.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
const owner = await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const mk = async (role, canPublish = false) => {
  const r = await AD.createAdmin(ctx, { email: `${role}${canPublish ? '-p' : ''}@example.invalid`, name: role, password: PW, role, canPublish, createdBy: owner.id ?? 1 });
  ctx.db.run('UPDATE admin_users SET must_change_password = 0 WHERE email = ?', `${role}${canPublish ? '-p' : ''}@example.invalid`);
  return r;
};
await mk('editor'); await mk('viewer');
const login = async (email) => { const c = adminClient(app); assert.equal((await c.login(email, PW)).status, 302); return c; };
const ow = await login('owner@example.invalid');
const ed = await login('editor@example.invalid');
const vw = await login('viewer@example.invalid');
const wf = (c, slug, action, body = {}) => c.req('POST', `/admin/api/workflow/${slug}/${action}`, body);
const stateOf = (slug) => W.stateOf(ctx, slug).state;

test('ефективни състояния: чернова, непълна, публикувана, архив', () => {
  assert.equal(stateOf('gotova-chernova'), 'draft');
  assert.equal(stateOf('kratka-chernova'), 'incomplete');
  assert.equal(stateOf('vecheposlana'), 'published');
  assert.equal(stateOf('v-arhiv'), 'archived');
});

test('непълна рецепта не може да се изпрати за преглед', async () => {
  const r = await wf(ed, 'kratka-chernova', 'request');
  assert.equal(r.status, 422);
});

test('редакторът изпраща за преглед, но не може да одобри; наблюдателят не може нищо', async () => {
  assert.equal((await wf(ed, 'gotova-chernova', 'request', { note: 'Моля за преглед' })).status, 200);
  assert.equal(stateOf('gotova-chernova'), 'pending_review');
  assert.equal((await wf(ed, 'gotova-chernova', 'approve')).status, 403);
  assert.equal((await wf(vw, 'gotova-chernova', 'request')).status, 403);
  assert.equal((await wf(vw, 'gotova-chernova', 'approve')).status, 403);
  assert.equal((await wf(ed, 'gotova-chernova', 'schedule', { at: Date.now() + 3600e3 })).status, 403);
});

test('връщането за корекции изисква бележка; връща се в чернова', async () => {
  assert.equal((await wf(ow, 'gotova-chernova', 'changes', {})).status, 422);
  assert.equal((await wf(ow, 'gotova-chernova', 'changes', { note: 'Добавете време за печене' })).status, 200);
  assert.equal(stateOf('gotova-chernova'), 'draft');
  assert.match(W.rowOf(ctx, 'gotova-chernova').note, /печене/);
});

test('одобрение → насрочване: минало и твърде далечно време се отказват', async () => {
  assert.equal((await wf(ed, 'gotova-chernova', 'request')).status, 200);
  assert.equal((await wf(ow, 'gotova-chernova', 'schedule', { at: Date.now() + 3600e3 })).status, 409, 'не е одобрена');
  assert.equal((await wf(ow, 'gotova-chernova', 'approve')).status, 200);
  assert.equal(stateOf('gotova-chernova'), 'approved');
  assert.equal((await wf(ow, 'gotova-chernova', 'schedule', { at: Date.now() - 1000 })).status, 422);
  assert.equal((await wf(ow, 'gotova-chernova', 'schedule', { at: Date.now() + 400 * 86400e3 })).status, 422);
  assert.equal((await wf(ow, 'gotova-chernova', 'schedule', { at: 'скоро' })).status, 422);
  const at = Date.now() + 3600e3;
  assert.equal((await wf(ow, 'gotova-chernova', 'schedule', { at })).status, 200);
  assert.equal(stateOf('gotova-chernova'), 'scheduled');
});

test('преди часа нищо не се публикува; след часа рецептата става „публикувана“ и процесът приключва', () => {
  assert.deepEqual(W.runDue(ctx, Date.now()).published, []);
  assert.equal(R.readRecipe(ctx, 'gotova-chernova').data.publication, 'draft');
  const out = W.runDue(ctx, Date.now() + 2 * 3600e3);
  assert.deepEqual(out.published, ['gotova-chernova']);
  assert.equal(R.readRecipe(ctx, 'gotova-chernova').data.publication, 'published');
  assert.equal(W.rowOf(ctx, 'gotova-chernova'), null);
  assert.equal(stateOf('gotova-chernova'), 'published');
  assert.ok(ctx.db.get("SELECT 1 AS x FROM audit_events WHERE action = 'recipe.scheduled-publish' AND target = 'gotova-chernova'"));
  assert.equal(W.runDue(ctx, Date.now() + 3 * 3600e3).published.length, 0, 'вторичното изпълнение не прави нищо');
});

test('промяна след одобрението: насрочването не се изпълнява, рецептата се връща за преглед и остава чернова', async () => {
  R.writeRecipe(ctx, 'sled-odobrenie', { ...minimal('sled-odobrenie'), publication: 'draft' }, '');
  assert.equal((await wf(ed, 'sled-odobrenie', 'request')).status, 200);
  assert.equal((await wf(ow, 'sled-odobrenie', 'approve')).status, 200);
  assert.equal((await wf(ow, 'sled-odobrenie', 'schedule', { at: Date.now() + 3600e3 })).status, 200);
  const r = R.readRecipe(ctx, 'sled-odobrenie');
  R.writeRecipe(ctx, 'sled-odobrenie', { ...r.data, description: 'Променено описание след одобрението на рецептата.' }, r.body);
  const st = W.stateOf(ctx, 'sled-odobrenie');
  assert.equal(st.state, 'pending_review'); assert.equal(st.stale, true);
  const out = W.runDue(ctx, Date.now() + 2 * 3600e3);
  assert.deepEqual(out.published, []); assert.equal(out.returned[0].slug, 'sled-odobrenie');
  assert.equal(R.readRecipe(ctx, 'sled-odobrenie').data.publication, 'draft');
  assert.equal(W.rowOf(ctx, 'sled-odobrenie').stage, 'pending_review');
});

test('махане на насрочването връща „одобрена“; публикуваните не влизат в процеса', async () => {
  R.writeRecipe(ctx, 'za-mahane', { ...minimal('za-mahane'), publication: 'draft' }, '');
  await wf(ed, 'za-mahane', 'request'); await wf(ow, 'za-mahane', 'approve');
  await wf(ow, 'za-mahane', 'schedule', { at: Date.now() + 3600e3 });
  assert.equal((await wf(ow, 'za-mahane', 'unschedule')).status, 200);
  assert.equal(stateOf('za-mahane'), 'approved');
  assert.equal((await wf(ed, 'vecheposlana', 'request')).status, 409);
});

test('разделяне на задълженията (CMS_REVIEW_SEPARATE=1): авторът не одобрява собствената си заявка', async () => {
  R.writeRecipe(ctx, 'dvama', { ...minimal('dvama'), publication: 'draft' }, '');
  assert.equal((await wf(ow, 'dvama', 'request')).status, 200);
  process.env.CMS_REVIEW_SEPARATE = '1';
  try { assert.equal((await wf(ow, 'dvama', 'approve')).status, 403); } finally { delete process.env.CMS_REVIEW_SEPARATE; }
  assert.equal((await wf(ow, 'dvama', 'approve')).status, 200);
});

test('ръчната смяна на състоянието приключва етапите на процеса', async () => {
  R.writeRecipe(ctx, 'ruchno', { ...minimal('ruchno'), publication: 'draft' }, '');
  await wf(ed, 'ruchno', 'request');
  assert.ok(W.rowOf(ctx, 'ruchno'));
  assert.equal((await ow.req('POST', '/admin/api/recipes/ruchno/state', { publication: 'published' })).status, 200);
  assert.equal(W.rowOf(ctx, 'ruchno'), null);
});

test('страницата „Работен процес“ се отваря и е защитена', async () => {
  const p = await ow.raw('GET', '/admin/workflow', { json: false });
  assert.equal(p.status, 200); assert.match(await p.res.text(), /Работен процес/);
  assert.equal((await vw.raw('GET', '/admin/workflow', { json: false })).status, 200, 'само четене');
});

test('автозапис: пази се на сървъра, не променя рецептата и ревизиите, личен е и се изтрива', async () => {
  const before = R.readRecipe(ctx, 'dvama'), revs = R.listRevisions(ctx, 'dvama').length;
  const draft = { ...before.data, title: 'Работно заглавие, което още не е записано' };
  assert.equal((await ed.req('PUT', '/admin/api/recipes/dvama/autosave', { data: draft, body: 'Работен текст', baseMtime: before.mtime })).status, 200);
  const after = R.readRecipe(ctx, 'dvama');
  assert.equal(after.data.title, before.data.title); assert.equal(after.mtime, before.mtime);
  assert.equal(R.listRevisions(ctx, 'dvama').length, revs);
  const mine = (await ed.req('GET', '/admin/api/recipes/dvama/autosave')).data.autosave;
  assert.equal(mine.data.title, draft.title); assert.equal(mine.body, 'Работен текст');
  assert.equal((await ow.req('GET', '/admin/api/recipes/dvama/autosave')).data.autosave, null, 'чуждо работно копие не се вижда');
  assert.equal((await vw.req('PUT', '/admin/api/recipes/dvama/autosave', { data: draft })).status, 403);
  assert.equal((await ed.req('PUT', '/admin/api/recipes/nyama/autosave', { data: draft })).status, 404);
  assert.equal((await ed.req('PUT', '/admin/api/recipes/dvama/autosave', { data: [1] })).status, 400);
  assert.equal((await ed.req('DELETE', '/admin/api/recipes/dvama/autosave')).status, 200);
  assert.equal((await ed.req('GET', '/admin/api/recipes/dvama/autosave')).data.autosave, null);
});
