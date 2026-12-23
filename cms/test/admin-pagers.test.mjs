// Прелистването в администрацията пази филтрите, а страница извън края показва последната (след модерация на последния коментар списъкът не изглежда празен).
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'edna-supa': {}, 'druga-supa': {} } });
const A = await import('../lib/auth.mjs');
const { createApp } = await import('../app.mjs');
test.after(cleanup);
const app = createApp(ctx), PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
ctx.db.run('UPDATE admin_users SET must_change_password = 0');
const owner = adminClient(app);
assert.equal((await owner.login('owner@example.invalid', PW)).status, 302);
const cols = ctx.db.all('PRAGMA table_info(comments)').map((x) => x.name);
const add = (slug, i) => {
  const row = { recipe_slug: slug, author_name: `Гост ${i}`, body: `вкусно & лесно ${i}`, status: 'pending', body_hash: `h${slug}${i}`, created_at: 1e12 + i, updated_at: 1e12 + i, is_admin: 0 };
  const keys = Object.keys(row).filter((k) => cols.includes(k));
  ctx.db.run(`INSERT INTO comments (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`, ...keys.map((k) => row[k]));
};
for (let i = 0; i < 41; i++) add('edna-supa', i);
for (let i = 0; i < 25; i++) add('druga-supa', 100 + i);
const html = async (url) => { const r = await owner.raw('GET', url, { json: false }); assert.equal(r.status, 200, url); return r.res.text(); };
const pager = (h) => [...(h.match(/<nav class="pager"[\s\S]*?<\/nav>/)?.[0] ?? '').matchAll(/href="([^"]+)"/g)].map((m) => new URL(m[1].replace(/&amp;/g, '&'), 'http://x/admin/comments'));

test('коментари: „Напред“ и „Назад“ пазят рецептата, търсенето и състоянието', async () => {
  const links = pager(await html('/admin/comments?status=pending&slug=edna-supa&q=' + encodeURIComponent('вкусно &') + '&page=2'));
  assert.equal(links.length, 2);
  assert.deepEqual(links.map((u) => u.searchParams.get('page')), ['1', '3']);
  for (const u of links) { assert.equal(u.searchParams.get('slug'), 'edna-supa'); assert.equal(u.searchParams.get('q'), 'вкусно &'); assert.equal(u.searchParams.get('status'), 'pending'); }
  const h = await html(links[1].pathname + links[1].search);
  assert.equal([...h.matchAll(/data-comment="/g)].length, 1); // 41 = 20 + 20 + 1
  assert.ok(!h.includes('comments?slug=druga-supa'));
});

test('страница след края показва последната, а не празен списък', async () => {
  const h = await html('/admin/comments?status=pending&slug=edna-supa&page=9');
  assert.equal([...h.matchAll(/data-comment="/g)].length, 1);
  assert.match(h, /Страница 3 от 3/);
  const a = await html('/admin/audit?page=9999');
  assert.ok(!a.includes('Няма записи по зададените условия'));
  assert.match(await html('/admin/recipes?page=99'), /recipes\/edna-supa\/edit/);
});
