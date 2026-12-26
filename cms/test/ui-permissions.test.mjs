// Интерфейсът не предлага действия, които сървърът ще откаже: за всяка роля всяка връзка и всеки бутон с адрес в HTML са позволени и отговарят без 403.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, adminClient } from './helpers.mjs';

const { ctx, cleanup } = await makeCtx({ recipes: { 'edna-supa': { category: 'Супи' }, 'chernova': { publication: 'draft' } } });
const A = await import('../lib/auth.mjs');
const { createApp } = await import('../app.mjs');
const { ROLES, permissionsOf, requiredPermission } = await import('../lib/rbac.mjs');
const { gateByPermission } = await import('../views/ui.mjs');
const app = createApp(ctx);
test.after(cleanup);
const PW = 'Силна-парола-2026!';
await A.createOwner(ctx, { email: 'owner@example.invalid', password: PW });
const owner = adminClient(app);
assert.equal((await owner.login('owner@example.invalid', PW)).status, 302);
const variants = Object.keys(ROLES).filter((r) => r !== 'owner').map((r) => ({ name: r, role: r, publish: false }))
  .concat([{ name: 'editor-pub', role: 'editor', publish: true }, { name: 'translator-pub', role: 'translator', publish: true }]);
for (const v of variants) {
  const r = await owner.req('POST', '/admin/api/users', { email: `${v.name}@example.invalid`, name: v.name, role: v.role, password: PW });
  assert.ok(r.status < 300, `${v.name}: ${JSON.stringify(r.data)}`);
}
ctx.db.run("UPDATE admin_users SET must_change_password = 0");
ctx.db.run("UPDATE admin_users SET can_publish = 1 WHERE email LIKE '%-pub@%'");

const PAGES = ['/admin', '/admin/recipes', '/admin/recipes?view=list', '/admin/recipes/new', '/admin/recipes/edna-supa/edit', '/admin/recipes/chernova/edit', '/admin/recipes/edna-supa/translation', '/admin/recipes/edna-supa/story',
  '/admin/recipes/trash', '/admin/publish', '/admin/workflow', '/admin/translations', '/admin/categories', '/admin/cuisines', '/admin/media', '/admin/media/library', '/admin/media/trash', '/admin/comments', '/admin/ratings',
  '/admin/reports', '/admin/trials', '/admin/seasons', '/admin/quality', '/admin/seo', '/admin/duplicates', '/admin/import', '/admin/backups', '/admin/site-settings', '/admin/media-protection', '/admin/users', '/admin/audit', '/admin/settings'];

for (const v of variants) {
  test(`${v.name}: няма бутони и връзки към забранени действия`, async () => {
    const b = adminClient(app, { ip: `203.0.113.${60 + variants.indexOf(v)}` });
    assert.equal((await b.login(`${v.name}@example.invalid`, PW)).status, 302);
    const perms = permissionsOf({ role: v.role, can_publish: v.publish, status: 'active' });
    const may = (m, u) => { const need = requiredPermission(m, u.split(/[?#]/)[0]); return need === null || perms.has(need); };
    let seen = 0;
    for (const p of PAGES) {
      const r = await b.raw('GET', p, { json: false });
      if (!may('GET', p)) { assert.equal(r.status, 403, `${p} трябва да е забранена`); continue; }
      if (r.status === 404) continue;
      assert.equal(r.status, 200, p);
      seen++;
      const html = await r.res.text();
      for (const [, url] of html.matchAll(/<a\b[^>]*\shref="(\/admin[^"]*)"/g)) assert.ok(url.startsWith('/admin/assets/') || may('GET', url.replace(/&amp;/g, '&')), `${p}: връзка към забранена ${url}`);
      for (const [tag, url] of html.matchAll(/<(?:button|form)\b[^>]*\s(?:data-api|action)="(\/admin\/api\/[^"]*)"[^>]*>/g)) assert.ok(may(/data-method="DELETE"/.test(tag) ? 'DELETE' : 'POST', url), `${p}: действие без право ${url}`);
      if (!perms.has('taxonomy.write')) assert.ok(!/data-(cu-(edit|status|merge|delete)|cat-save|rename)=/.test(html), `${p}: редакция на таксономия без право`);
      if (!perms.has('community.moderate')) assert.ok(!html.includes('data-comment='), `${p}: коментари на посетители без право за модерация`);
      if (!perms.has('backup.create')) assert.ok(!html.includes('/admin/api/backup'), `${p}: резервно копие без право`);
    }
    assert.ok(seen >= 3);
  });
}

test('филтърът запазва текста на връзките, маха бутоните и не пипа позволеното', () => {
  const perms = new Set(['recipes.read']);
  const html = '<p><a href="/admin/comments?slug=x">x</a> <a class="btn" href="/admin/users">Потребители</a> <a href="/admin/recipes">Рецепти</a></p><button data-api="/admin/api/backup">Копие</button>';
  assert.equal(gateByPermission(html, perms), '<p>x  <a href="/admin/recipes">Рецепти</a></p>');
});
