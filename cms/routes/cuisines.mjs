// Световни кухни: страница и API. Правата се налагат централно (lib/rbac.mjs): четене – taxonomy.read, промяна – taxonomy.write;
// принадлежността на рецепта към кухни се променя от редактора (recipes.write).
import { bodyLimit } from 'hono/body-limit';
import { esc } from '../lib/util.mjs';
import { layout, badge, notice, table } from '../views/ui.mjs';
import { permissionsOf } from '../lib/rbac.mjs';
import { listCuisines, createCuisine, updateCuisine, setCuisineStatus, mergeCuisine, deleteCuisine, impact, recipeCuisines, setRecipeCuisines } from '../lib/cuisines.mjs';
import { readRecipe, SLUG_RE } from '../lib/recipes.mjs';
import { createCategory, deleteCategory, setCategoryMeta } from '../lib/categories.mjs';

export function registerCuisines(app, ctx) {
  const A = '/admin/api';
  const small = bodyLimit({ maxSize: 32 * 1024, onError: (c) => c.json({ error: 'Заявката е твърде голяма.' }, 413) });
  const who = (c) => c.get('user');
  const json = async (c) => { try { return (await c.req.json()) ?? {}; } catch { return {}; } };
  const out = (c, r, ok = 200) => (r.ok ? c.json(r, ok) : c.json({ error: r.error }, r.status));

  app.get(`${A}/cuisines`, (c) => c.json(listCuisines(ctx)));
  app.get(`${A}/cuisines/:id/impact`, (c) => c.json(impact(ctx, c.req.param('id'))));
  app.post(`${A}/cuisines`, small, async (c) => {
    const r = createCuisine(ctx, await json(c));
    if (r.ok) ctx.audit(who(c).email, 'cuisine.create', r.id, null, c.get('ip'));
    return out(c, r, 201);
  });
  app.post(`${A}/cuisines/:id`, small, async (c) => {
    const r = updateCuisine(ctx, c.req.param('id'), await json(c));
    if (r.ok) ctx.audit(who(c).email, 'cuisine.update', c.req.param('id'), null, c.get('ip'));
    return out(c, r);
  });
  app.post(`${A}/cuisines/:id/status`, small, async (c) => {
    const i = await json(c);
    const r = setCuisineStatus(ctx, c.req.param('id'), i.status);
    if (r.ok) ctx.audit(who(c).email, 'cuisine.status', c.req.param('id'), { to: i.status }, c.get('ip'));
    return out(c, r);
  });
  app.post(`${A}/cuisines/:id/merge`, small, async (c) => {
    const i = await json(c);
    const r = mergeCuisine(ctx, c.req.param('id'), String(i.into ?? ''));
    if (r.ok) ctx.audit(who(c).email, 'cuisine.merge', c.req.param('id'), { into: i.into, moved: r.moved }, c.get('ip'));
    return out(c, r);
  });
  app.delete(`${A}/cuisines/:id`, async (c) => {
    const r = deleteCuisine(ctx, c.req.param('id'));
    if (r.ok) ctx.audit(who(c).email, 'cuisine.delete', c.req.param('id'), null, c.get('ip'));
    return out(c, r);
  });

  // Категории (вид ястие): нова категория с BG/EN имена; празна категория се изтрива
  app.post(`${A}/categories`, small, async (c) => {
    const r = createCategory(ctx, await json(c));
    if (r.ok) ctx.audit(who(c).email, 'category.create', null, null, c.get('ip'));
    return out(c, r, 201);
  });
  app.put(`${A}/categories/meta`, small, async (c) => {
    const b = (await json(c)) ?? {};
    const r = setCategoryMeta(ctx, String(b.name ?? ''), b);
    if (r.ok) ctx.audit(who(c).email, 'category.meta', String(b.name), JSON.stringify(r.meta), c.get('ip'));
    return out(c, r);
  });
  app.delete(`${A}/categories/:name`, async (c) => {
    const r = deleteCategory(ctx, decodeURIComponent(c.req.param('name')));
    if (r.ok) ctx.audit(who(c).email, 'category.delete', c.req.param('name'), null, c.get('ip'));
    return out(c, r);
  });

  // Кухни на рецепта (редакторът ги записва веднага; чака публикуване на сайта като всяка друга промяна)
  app.get(`${A}/recipes/:slug/cuisines`, (c) => (SLUG_RE.test(c.req.param('slug')) && readRecipe(ctx, c.req.param('slug')) ? c.json(recipeCuisines(ctx, c.req.param('slug'))) : c.json({ error: 'Рецептата не е намерена.' }, 404)));
  app.put(`${A}/recipes/:slug/cuisines`, small, async (c) => {
    const i = await json(c);
    const r = setRecipeCuisines(ctx, c.req.param('slug'), i.cuisines);
    if (r.ok) ctx.audit(who(c).email, 'recipe.cuisines', c.req.param('slug'), { cuisines: r.assigned }, c.get('ip'));
    return out(c, r);
  });

  app.get('/admin/cuisines', (c) => {
    const { regions, cuisines } = listCuisines(ctx);
    const rname = (r) => regions[r]?.[0] ?? r;
    const canWrite = permissionsOf(who(c)).has('taxonomy.write');
    const parents = cuisines.filter((x) => x.status === 'active');
    const opt = (v, l, cur) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(l)}</option>`;
    const body = `<div class="page-head"><h1>Световни кухни</h1></div>
${notice('', 'Кухнята описва произхода на ястието (напр. френска, японска); категорията описва вида му (супа, основно). Принадлежността се задава в редактора на рецептата. Имената и съпоставянията, които вече съществуват, не се променят автоматично. Промените се виждат във филтъра „Кухни“ на сайта след публикуване.')}
<section class="card"><h2>Кухни (${cuisines.length})</h2>
${table(['Кухня (BG)', 'English', 'Регион', 'Родител', 'Рецепти', 'Ред', 'Състояние', '~Действия'], cuisines.map((x) => [
      `<strong>${esc(x.bg)}</strong><br><code class="small">${esc(x.id)}</code>`, esc(x.en), esc(rname(x.region)), esc(cuisines.find((p) => p.id === x.parent)?.bg ?? '—'), x.recipes, x.order,
      `${x.status === 'active' ? badge('Активна', 'ok') : badge('Архив')}${x.visible ? '' : ' ' + badge('скрита', 'warn')}`,
      canWrite ? `<div class="btn-row"><button type="button" class="btn small ghost" data-cu-edit="${esc(JSON.stringify(x))}">Редактирай</button>
        <button type="button" class="btn small ghost" data-cu-status="${esc(x.id)}" data-to="${x.status === 'active' ? 'archived' : 'active'}">${x.status === 'active' ? 'Архивирай' : 'Върни'}</button>
        <button type="button" class="btn small ghost" data-cu-merge="${esc(x.id)}" data-name="${esc(x.bg)}">Слей в…</button>
        ${x.builtin ? '' : `<button type="button" class="btn small danger" data-cu-delete="${esc(x.id)}">Изтрий</button>`}</div>` : '',
    ]), 'Няма кухни.')}</section>
${canWrite ? `<section class="card"><h2>Нова кухня</h2>
<form data-json-form action="/admin/api/cuisines" data-success="Кухнята е добавена. Задайте я на рецепти от редактора." data-reload style="max-width:520px">
  <div class="field"><label for="cu-id">Идентификатор (латиница, напр. greek)</label><input id="cu-id" name="id" required pattern="[a-z][a-z0-9\\-]*" maxlength="40"></div>
  <div class="field"><label for="cu-bg">Име на български</label><input id="cu-bg" name="bg" required maxlength="60"></div>
  <div class="field"><label for="cu-en">Name in English</label><input id="cu-en" name="en" required maxlength="60"></div>
  <div class="field"><label for="cu-region">Регион</label><select id="cu-region" name="region">${Object.entries(regions).map(([k, v]) => opt(k, v[0], 'europe')).join('')}</select></div>
  <div class="field"><label for="cu-parent">Родителска кухня (по желание)</label><select id="cu-parent" name="parent"><option value="">—</option>${parents.map((p) => opt(p.id, p.bg, '')).join('')}</select></div>
  <div class="field"><label for="cu-dbg">Описание (BG)</label><textarea id="cu-dbg" name="descBg" rows="2" maxlength="600"></textarea></div>
  <div class="field"><label for="cu-den">Description (EN)</label><textarea id="cu-den" name="descEn" rows="2" maxlength="600"></textarea></div>
  <button class="btn" type="submit">Добави кухнята</button></form></section>` : ''}`;
    return c.html(layout({ title: 'Кухни', active: 'cuisines', body, user: who(c), csrf: c.get('session').csrf_token, perms: permissionsOf(who(c)), data: { regions }, scripts: ['/admin/assets/admin.js', '/admin/assets/cuisines.js'] }));
  });
}
