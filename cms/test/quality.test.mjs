// „Контрол на качеството“: истински валидатор → отделен процес → ред в защитения екран; права, CSRF, повторение, прекратяване, сравнение, износ.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeCtx, adminClient } from './helpers.mjs';

const XSS = '<img src=x onerror=alert(1)>';
const { ctx, rec, cleanup } = await makeCtx({ recipes: { 'dobra-supa': { title: 'Добра супа' }, 'loshi-kolichestva': { title: `Проба ${XSS}`, ingredients: [{ items: [{ name: 'вода', amount: 1, unit: 'ведро', scale: true }] }] }, chernova: { publication: 'draft' } } });
const A = await import('../lib/auth.mjs'), S = await import('../lib/quality/store.mjs');
const { createApp } = await import('../app.mjs'), { createRunner } = await import('../lib/quality/runner.mjs');
ctx.qualityWatchMs = 100;
const app = createApp(ctx), q = ctx.quality, PW = 'Силна-парола-2026!', API = '/admin/api/quality';
test.after(() => { ctx.qualityRunner.stop(); q.close(); cleanup(); });
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const owner = adminClient(app); await owner.login('owner@example.invalid', PW);
const clients = {};
for (const role of ['editor', 'viewer', 'moderator']) { await owner.req('POST', '/admin/api/users', { email: `${role}@example.invalid`, name: role, role, password: PW }); }
ctx.db.run('UPDATE admin_users SET must_change_password = 0');
for (const [i, role] of ['editor', 'viewer', 'moderator'].entries()) { clients[role] = adminClient(app, { ip: `203.0.113.${80 + i}` }); await clients[role].login(`${role}@example.invalid`, PW); }
const html = async (b, p) => (await b.raw('GET', p, { json: false })).res.text();
const wait = async (ms = 90_000) => { const end = Date.now() + ms; for (;;) { const { data } = await owner.req('GET', `${API}/status`); if (!data.active) return data.last; if (Date.now() > end) throw new Error('проверката не свърши'); await new Promise((r) => setTimeout(r, 150)); } };
const run = async (body = {}) => { const r = await owner.req('POST', `${API}/run`, { mode: 'full', modules: ['recipes', 'photos', 'translations', 'content'], ...body }); assert.equal(r.status, 202, JSON.stringify(r.data)); return wait(); };

test('празно състояние: страницата казва, че още няма проверка', async () => {
  const h = await html(owner, '/admin/quality'); assert.match(h, /Още няма успешна проверка/); assert.match(h, /data-quality-run/); assert.match(h, /href="\/admin\/quality" aria-current="page"/);
});

test('достъп: без вход, чужда роля, само четене, без CSRF', async () => {
  const guest = adminClient(app, { ip: '203.0.113.99' });
  assert.equal((await guest.req('GET', `${API}/status`)).status, 401); assert.equal((await guest.req('POST', `${API}/run`, {})).status, 401);
  assert.match((await guest.raw('GET', '/admin/quality', { json: false })).location, /\/admin\/login/); assert.equal((await guest.req('GET', `${API}/export.csv`)).status, 401);
  for (const p of ['/admin/quality', '/admin/quality/compare', '/admin/quality/runs/1', `${API}/status`, `${API}/export.json`, `${API}/export.csv`]) assert.equal((await clients.moderator.raw('GET', p)).status, 403, p);
  for (const role of ['viewer', 'editor']) {
    const h = await html(clients[role], '/admin/quality'); assert.match(h, /Контрол на качеството/); assert.doesNotMatch(h, /<form[^>]*data-quality-run|<button[^>]*data-quality-cancel/);
    for (const x of ['run', 'cancel']) assert.equal((await clients[role].req('POST', `${API}/${x}`, {})).status, 403);
  }
  assert.equal((await owner.req('POST', `${API}/run`, { mode: 'full' }, { 'x-csrf-token': 'greshen' })).status, 403);
  assert.equal(S.listRuns(q).length, 0, 'нито една отказана заявка не е пуснала проверка');
});

test('невалидна заявка не пуска нищо', async () => {
  for (const body of [{ modules: [] }, { modules: ['nyama'] }, { modules: ['__proto__'] }, { modules: [1] }]) assert.equal((await owner.req('POST', `${API}/run`, body)).status, 400);
  assert.equal((await owner.raw('POST', `${API}/run`, { body: [] })).status, 400); assert.equal((await owner.req('POST', `${API}/cancel`, {})).status, 409);
});

test('реален валидатор → процес → ред в екрана; чуждият текст е екраниран', async () => {
  const last = await run(); assert.equal(last.status, 'succeeded', last.error);
  const r = S.getRun(q, last.id); assert.deepEqual(r.coverage.filter((c) => c.status === 'failed'), []); assert.equal(r.stats.recipes, 3); assert.equal(r.release_id, null);
  const h = await html(owner, '/admin/quality?slug=loshi-kolichestva&module=recipes');
  assert.match(h, /Непозната мерна единица „ведро“/); assert.match(h, /Доказана грешка/); assert.match(h, /href="\/admin\/recipes\/loshi-kolichestva\/edit"/); assert.match(h, /единица от общия речник/);
  assert.match(h, /<td>[\s\S]*recipes\/unknown-unit\/bg\/loshi-kolichestva/);
  assert.match(await html(owner, '/admin/quality'), /Последна успешна/);
  assert.ok(ctx.db.get("SELECT 1 AS x FROM audit_events WHERE action = 'quality.run'"));
});

test('повторение: без дублирани редове, прочитат се само променените, поправеното се затваря, върнатото се отваря', async () => {
  const before = q.get('SELECT count(*) AS n FROM quality_issues').n, first = q.get("SELECT first_seen FROM quality_issues WHERE code = 'unknown-unit'").first_seen;
  const two = S.getRun(q, (await run({ mode: 'changed' })).id); assert.equal(two.mode, 'changed'); assert.equal(two.stats.recipesChecked, 0);
  assert.equal(q.get('SELECT count(*) AS n FROM quality_issues').n, before); assert.equal(q.get("SELECT first_seen FROM quality_issues WHERE code = 'unknown-unit'").first_seen, first);
  const { minimal } = await import('./helpers.mjs'); rec.writeRecipe(ctx, 'loshi-kolichestva', { ...minimal('loshi-kolichestva'), title: 'Вече добра' }, '');
  const three = S.getRun(q, (await run({ mode: 'changed' })).id); assert.equal(three.stats.recipesChecked, 1);
  assert.ok(q.get("SELECT resolved_at FROM quality_issues WHERE code = 'unknown-unit'").resolved_at);
  const list = (f) => S.findIssues(q, S.readFilter((k) => f[k])).rows.map((i) => i.code);
  assert.ok(!list({}).includes('unknown-unit')); assert.ok(list({ state: 'resolved' }).includes('unknown-unit'));
  const d = S.compareRuns(q, two.id, three.id); assert.deepEqual(d.added, []); assert.ok(d.gone.some((i) => i.code === 'unknown-unit'));
  const h = await html(owner, `/admin/quality/compare?a=${three.id}&b=${two.id}`); assert.match(h, new RegExp(`№ ${two.id} → № ${three.id}`)); assert.match(h, /Изчезнали \([1-9]/);
  assert.equal((await owner.raw('GET', '/admin/quality/compare?a=1&b=nyama')).status, 404);
  rec.writeRecipe(ctx, 'loshi-kolichestva', { ...minimal('loshi-kolichestva'), title: `Проба ${XSS}`, ingredients: [{ items: [{ name: 'вода', amount: 1, unit: 'ведро', scale: true }] }] }, '');
  await run({ mode: 'changed' }); assert.equal(q.get("SELECT resolved_at FROM quality_issues WHERE code = 'unknown-unit'").resolved_at, null); assert.ok(list({ state: 'new' }).includes('unknown-unit'));
});

test('пропусната група не затваря чужди проблеми', async () => {
  const open = () => q.all('SELECT key FROM quality_issues WHERE resolved_at IS NULL AND module <> ? ORDER BY key', 'photos').map((r) => r.key), before = open();
  await run({ modules: ['photos'] }); assert.deepEqual(open(), before);
});

test('филтри: тежест, вид, модул, език, рецепта и период; непозната стойност се пренебрегва', async () => {
  const f = (x) => S.findIssues(q, S.readFilter((k) => x[k]), { limit: 1000 }), all = f({}).total, by = (k) => new Set(f({}).rows.map((r) => r[k]));
  for (const k of ['severity', 'certainty', 'module', 'lang']) { let n = 0; for (const v of by(k)) if (v) { const r = f({ [k]: v }); assert.ok(r.rows.every((x) => x[k] === v)); n += r.total; } assert.equal(n + (k === 'lang' ? f({}).rows.filter((r) => !r.lang).length : 0), all, k); }
  assert.ok(f({ slug: 'loshi' }).rows.every((r) => r.slug === 'loshi-kolichestva')); assert.equal(f({ severity: "error' OR 1=1 --", slug: "x' OR '1'='1", from: '2026-13-45' }).total, all);
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Sofia' }).format(new Date()); assert.equal(f({ from: day, to: day }).total, all); assert.equal(f({ to: '2020-01-01' }).total, 0); assert.equal(f({ from: '2099-01-01' }).total, 0);
});

test('износ: същите филтри, без формули и без активен HTML', async () => {
  q.run("UPDATE quality_issues SET actual = '=HYPERLINK(\"http://x\")', evidence = ? WHERE code = 'unknown-unit'", `</script>${XSS}`);
  const csv = await owner.raw('GET', `${API}/export.csv?slug=loshi-kolichestva`, { json: false }), text = await csv.res.text();
  assert.match(csv.res.headers.get('content-disposition'), /^attachment; filename="kachestvo-[\d-]+\.csv"$/); assert.equal(csv.res.headers.get('x-content-type-options'), 'nosniff'); assert.match(csv.res.headers.get('content-type'), /text\/csv/);
  assert.ok(text.includes('"\'=HYPERLINK(""http://x"")"')); assert.ok(!/(^|,)"=/.test(text)); assert.ok(!text.includes('dobra-supa'));
  const j = await owner.raw('GET', `${API}/export.json?module=recipes`, { json: false }), raw = await j.res.text(); assert.ok(!raw.includes('<')); const o = JSON.parse(raw); assert.equal(o.total, o.issues.length); assert.ok(o.issues.every((i) => i.module === 'recipes'));
  const h = await html(owner, '/admin/quality?slug=loshi-kolichestva'); assert.ok(!h.includes('<img src=x')); assert.match(h, /&lt;img src=x onerror/);
  // адрес, който не е вътрешен, не става връзка
  q.run("UPDATE quality_issues SET edit = 'javascript:alert(1)', url = '//evil.example/x' WHERE code = 'unknown-unit'"); const bad = await html(owner, '/admin/quality?slug=loshi-kolichestva&module=recipes'); assert.ok(!/href="(?:javascript|\/\/evil)/.test(bad));
});

test('една проверка наведнъж; прекратяване; администрацията отговаря, докато проверката върви', async () => {
  // сто рецепти, за да има какво да се прекъсне
  const { minimal } = await import('./helpers.mjs'); for (let i = 0; i < 100; i++) rec.writeRecipe(ctx, `probna-${i}`, { ...minimal(`probna-${i}`), title: `Пробна ${i}` }, '');
  const good = S.lastGood(q).id, issues = q.get('SELECT count(*) AS n FROM quality_issues').n, a = await Promise.all([1, 2, 3].map(() => owner.req('POST', `${API}/run`, { mode: 'full' })));
  assert.deepEqual(a.map((r) => r.status).sort(), [202, 409, 409]); const id = a.find((r) => r.status === 202).data.id;
  const t0 = Date.now(), h = await html(owner, '/admin/quality'); assert.ok(Date.now() - t0 < 3000); assert.match(h, new RegExp(`data-active="${id}"`)); assert.match(h, /<form[^>]*data-quality-run[^>]* hidden/);
  assert.equal((await owner.req('POST', `${API}/cancel`, {})).status, 200); const last = await wait(20_000); assert.equal(last.id, id); assert.equal(last.status, 'cancelled');
  assert.equal(S.lastGood(q).id, good); assert.equal(q.get('SELECT count(*) AS n FROM quality_issues').n, issues, 'прекратената проверка не записва половин резултат');
  assert.match(await html(owner, '/admin/quality'), /е прекратена/);
});

test('отстъпва на публикуването: не започва, докато се сглобява, и спира, когато започне', async () => {
  const job = () => ctx.db.run("INSERT INTO build_jobs (status, stage, started_at, release_id) VALUES ('running', 'проба', ?, 'r-proba')", Date.now()).id;
  let id = job(); const r = await owner.req('POST', `${API}/run`, { mode: 'full' }); assert.equal(r.status, 409); assert.match(r.data.error, /публикуване/); ctx.db.run("UPDATE build_jobs SET status = 'failed', error = 'проба', finished_at = ? WHERE id = ?", Date.now(), id);
  await owner.req('POST', `${API}/run`, { mode: 'full' }); id = job(); const last = await wait(20_000); ctx.db.run('DELETE FROM build_jobs WHERE id = ?', id);
  assert.equal(last.status, 'cancelled'); assert.match(S.getRun(q, last.id).error, /започна публикуване/);
  const done = await run(); assert.ok(q.get("SELECT 1 AS x FROM quality_issues WHERE code = 'publish-failed' AND resolved_at IS NULL"), done.status); // неуспялото публикуване е проблем
});

test('изчезнал процес и рестарт: проверката не остава „тече“ завинаги', () => {
  const id = S.createRun(q, { mode: 'full', deep: false, modules: ['recipes'], by: 'проба', now: Date.now() - 10 * 60e3 }); assert.ok(id); assert.equal(S.activeRun(q), null); assert.equal(S.getRun(q, id).status, 'failed');
  const two = S.createRun(q, { mode: 'full', deep: false, modules: ['recipes'], by: 'проба' }); assert.equal(S.createRun(q, { mode: 'full', deep: false, modules: ['recipes'], by: 'втора' }), null);
  createApp({ ...ctx, qualityRunner: createRunner(ctx, q) }); assert.equal(S.getRun(q, two).status, 'failed'); assert.match(S.getRun(q, two).error, /рестартирана/);
});

test('базата е отделна: основната няма нова таблица, а историята е ограничена', () => {
  assert.equal(ctx.db.all("SELECT name FROM sqlite_master WHERE name LIKE 'quality%'").length, 0); assert.ok(fs.existsSync(path.join(ctx.config.dataDir, 'quality.sqlite')));
  const empty = { issues: [], coverage: [], summary: { total: 0, severity: {}, certainty: {}, module: {} }, metrics: {}, stats: {}, mode: 'full' };
  for (let i = 0; i < S.RUNS_KEPT + 5; i++) { const id = S.createRun(q, { mode: 'full', deep: false, modules: ['recipes'], by: 'проба' }); assert.ok(S.saveResult(q, id, empty)); }
  assert.equal(S.listRuns(q, 1000).length, S.RUNS_KEPT);
});
