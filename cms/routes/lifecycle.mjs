// V6: списък на рецептите, масови действия, кошче за рецепти, преместване в категория/кухня и център за публикуване.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { bodyLimit } from 'hono/body-limit';
import { esc, fmtDate, fmtDay, plural } from '../lib/util.mjs';
import { layout, badge, notice, table } from '../views/ui.mjs';
import { permissionsOf } from '../lib/rbac.mjs';
import { commentCounts } from '../lib/community.mjs';
import { SLUG_RE, COLLECTIONS } from '../lib/recipes.mjs';
import { listCuisines } from '../lib/cuisines.mjs';
import { currentRelease, listReleases, lastJobs, currentReleaseId, runningJob } from '../lib/publish.mjs';
import {
  queryRecipes, SORTS, FILTERS, trashRecipe, listTrashedRecipes, trashEntry, restoreRecipe, purgeRecipe, bulkApply, impactOfTrash, setCategory, moveToCuisine,
  setPublicationState, pendingChanges, trashRoot, BULK_ACTIONS, BULK_MAX,
} from '../lib/lifecycle.mjs';
import { categoryList } from '../lib/categories.mjs';

const BULK_PERM = { trash: 'recipes.delete', archive: 'recipes.publish', unpublish: 'recipes.publish', publish: 'recipes.publish', category: 'recipes.write', cuisine: 'recipes.write', 'cuisine-add': 'recipes.write' };
const REASON = { trashed: 'В кошчето', unpublished: 'Премахната от сайта', archived: 'Архивирана', gone: 'Изтрита' };

export function registerLifecycle(app, ctx) {
  const A = '/admin/api';
  const render = (c, o) => c.html(layout({ user: c.get('user'), csrf: c.get('session').csrf_token, badges: { comments: commentCounts(ctx).pending || 0, recipetrash: listTrashedRecipes(ctx).length || 0 }, perms: permissionsOf(c.get('user')), ...o }));
  const err = (c, status, error, extra = {}) => c.json({ error, ...extra }, status);
  const json = async (c) => { try { return await c.req.json(); } catch { return null; } };
  const who = (c) => c.get('user');
  const small = bodyLimit({ maxSize: 64 * 1024, onError: (c) => err(c, 413, 'Заявката е твърде голяма.') });
  const busy = (c) => (runningJob(ctx) ? err(c, 409, 'Тече публикуване на сайта – промените са временно заключени. Изчакайте го да приключи.') : null);
  const can = (c, perm) => permissionsOf(who(c)).has(perm);
  const actor = (c) => ({ userId: who(c).id, email: who(c).email });

  // ---------- Списък на рецептите ----------
  app.get('/admin/recipes', (c) => {
    const qp = c.req.query();
    const view = qp.view === 'grid' ? 'grid' : 'list';
    const res = queryRecipes(ctx, { q: qp.q, status: qp.status, missing: qp.missing, category: qp.category, cuisine: qp.cuisine, sort: qp.sort, page: qp.page, per: qp.per });
    const cats = categoryList(ctx), { cuisines } = listCuisines(ctx);
    const perms = permissionsOf(who(c));
    const keep = { q: qp.q, status: qp.status, missing: qp.missing, category: qp.category, cuisine: qp.cuisine, sort: qp.sort, view: qp.view, per: qp.per };
    const qs = (o) => '?' + new URLSearchParams(Object.fromEntries(Object.entries({ ...keep, ...o }).filter(([, v]) => v))).toString();
    const opt = (v, label, cur) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(label)}</option>`;
    const thumb = (r, cls = 'thumb') => (r.cover ? `<img class="${cls}" loading="lazy" src="/admin/media/thumb/${esc(r.slug)}/${esc(r.cover)}" alt="">` : `<span class="${cls}" aria-hidden="true"></span>`);
    const btn = (act, label, extra = '') => `<button type="button" class="btn small ghost" data-act="${act}"${extra}>${esc(label)}</button>`;
    const actions = (r) => `<div class="btn-row rc-actions" data-slug="${esc(r.slug)}" data-title="${esc(r.title)}">
<a class="btn small" href="/admin/recipes/${esc(r.slug)}/edit">${perms.has('recipes.write') ? 'Редактирай' : 'Отвори'}</a>
<a class="btn small ghost" href="/admin/recipes/${esc(r.slug)}/edit#photos">Снимки</a>
<a class="btn small ghost" href="/admin/recipes/${esc(r.slug)}/preview" target="_blank" rel="noopener">Преглед</a>
${perms.has('recipes.write') ? btn('move', 'Премести') + btn('dup', 'Дублирай') : ''}
${perms.has('recipes.publish') ? btn('archive', 'Архивирай') + (r.publication === 'published' || r.site === 'pending' ? btn('unpublish', 'Премахни от сайта') : '') : ''}
${perms.has('recipes.delete') ? btn('trash', 'Изтрий', ' data-danger="1"') : ''}</div>`;
    const lc = (r) => badge(r.lifecycle.label, r.lifecycle.level);
    const chk = (r) => `<input type="checkbox" class="rc-chk" data-slug="${esc(r.slug)}" aria-label="Избери „${esc(r.title)}“">`;
    const list = view === 'list'
      ? `<div class="card">${table(['~Избор', '~Снимка', 'Рецепта', 'Категория и кухня', 'Състояние', 'Снимки', 'Обновена', '~Действия'], res.rows.map((r) => [
        chk(r), thumb(r),
        `<a href="/admin/recipes/${esc(r.slug)}/edit"><strong>${esc(r.title)}</strong></a>${r.titleEn ? `<br><span class="muted small" lang="en">${esc(r.titleEn)}</span>` : ''}${r.error ? `<br>${badge('Грешка във файла', 'bad')}` : ''}`,
        `${esc(r.category)}<br><span class="muted small">${esc(r.cuisineNames.join(', ') || '—')}</span>`,
        `${lc(r)}<br>${badge(r.hasTr ? (r.trStatus === 'published' ? 'EN: публикуван' : 'EN: чернова') : 'EN: няма', r.trStatus === 'published' ? 'ok' : '')}`,
        `${r.photos}${r.photos && !r.hasCover ? '<br><span class="muted small">без заглавна</span>' : ''}`, `<span class="nowrap">${fmtDay(r.updatedMs)}</span>`, actions(r),
      ]), 'Няма рецепти по зададените условия.')}</div>`
      : (res.rows.length ? `<ul class="rc-grid">${res.rows.map((r) => `<li class="rc-card">
<label class="rc-pick">${chk(r)}</label>${thumb(r, 'rc-img')}<div class="rc-meta"><a href="/admin/recipes/${esc(r.slug)}/edit"><strong>${esc(r.title)}</strong></a>
<span class="muted small">${esc(r.category)} · ${esc(r.cuisineNames.join(', ') || 'без кухня')} · ${r.photos} сн.</span>${lc(r)}</div>${actions(r)}</li>`).join('')}</ul>` : '<div class="empty">Няма рецепти по зададените условия.</div>');
    const body = `
<div class="page-head"><h1>Рецепти <span class="muted small">(${res.total})</span></h1><div class="btn-row"><a class="btn" href="/admin/recipes/new">Добави рецепта</a><a class="btn ghost" href="/admin/recipes/trash">Кошче за рецепти</a><a class="btn ghost" href="/admin/publish">Публикуване</a></div></div>
<form class="filters" id="rc-filters" method="get" action="/admin/recipes" role="search">
  <div class="grow"><label for="q">Търсене</label><input id="q" name="q" type="search" value="${esc(qp.q ?? '')}" placeholder="заглавие (BG/EN), категория, кухня, етикет, съставка"></div>
  <div><label for="status">Състояние</label><select id="status" name="status">${opt('', 'Всички', qp.status)}${Object.entries(FILTERS).filter(([k]) => ['published', 'draft', 'archived', 'pending'].includes(k)).map(([k, v]) => opt(k, v, qp.status)).join('')}</select></div>
  <div><label for="missing">Липсва</label><select id="missing" name="missing">${opt('', '—', qp.missing)}${opt('cover', 'Заглавна снимка', qp.missing)}${opt('photos', 'Снимки', qp.missing)}${opt('translation', 'Английски превод', qp.missing)}</select></div>
  <div><label for="category">Категория</label><select id="category" name="category">${opt('', 'Всички', qp.category)}${cats.map((x) => opt(x.name, `${x.name} (${x.count})`, qp.category)).join('')}</select></div>
  <div><label for="cuisine">Национална кухня</label><select id="cuisine" name="cuisine">${opt('', 'Всички', qp.cuisine)}${cuisines.filter((x) => x.status === 'active').map((x) => opt(x.id, x.bg, qp.cuisine)).join('')}</select></div>
  <div><label for="sort">Подредба</label><select id="sort" name="sort">${Object.entries(SORTS).map(([k, v]) => opt(k, v[0], qp.sort || 'updated')).join('')}</select></div>
  <input type="hidden" name="view" value="${view}">
  <div><button class="btn secondary" type="submit">Филтрирай</button></div>
</form>
<div class="btn-row rc-viewbar" role="group" aria-label="Изглед">
  <a class="btn small ${view === 'list' ? '' : 'ghost'}" href="${qs({ view: 'list', page: '' })}"${view === 'list' ? ' aria-current="true"' : ''}>Списък</a>
  <a class="btn small ${view === 'grid' ? '' : 'ghost'}" href="${qs({ view: 'grid', page: '' })}"${view === 'grid' ? ' aria-current="true"' : ''}>Плочки</a>
  <label class="small"><input type="checkbox" id="rc-all"> Избери всички видими</label>
  <span class="muted small" id="rc-total">${plural(res.total, 'рецепта', 'рецепти')}</span>
</div>
<div class="gal-selbar rc-bar" id="rc-bar" role="toolbar" aria-label="Действия с избраните рецепти" hidden>
  <strong id="rc-count" role="status" aria-live="polite">Избрани: 0</strong>
  ${perms.has('recipes.write') ? '<button type="button" class="btn small" data-bulk="move">Премести</button>' : ''}
  ${perms.has('recipes.publish') ? '<button type="button" class="btn small ghost" data-bulk="publish">Маркирай за публикуване</button><button type="button" class="btn small ghost" data-bulk="archive">Архивирай</button><button type="button" class="btn small ghost" data-bulk="unpublish">Премахни от сайта</button>' : ''}
  ${perms.has('recipes.delete') ? '<button type="button" class="btn small danger" data-bulk="trash">Изтрий</button>' : ''}
  <button type="button" class="btn small ghost" data-bulk="clear">Изчисти избора</button>
</div>
${list}
${res.pages > 1 ? `<nav class="pager" aria-label="Страници">${res.page > 1 ? `<a class="btn small ghost" href="${qs({ page: res.page - 1 })}">← Назад</a>` : ''}<span class="muted">Страница ${res.page} от ${res.pages}</span>${res.page < res.pages ? `<a class="btn small ghost" href="${qs({ page: res.page + 1 })}">Напред →</a>` : ''}</nav>` : ''}`;
    const data = { categories: cats.map((x) => x.name), cuisines: cuisines.filter((x) => x.status === 'active').map((x) => ({ id: x.id, bg: x.bg })), bulkMax: BULK_MAX, perms: [...perms].filter((p) => p.startsWith('recipes.')) };
    return render(c, { title: 'Рецепти', active: 'recipes', body, data, scripts: ['/admin/assets/admin.js', '/admin/assets/recipes.js'] });
  });

  // ---------- Масови и единични действия ----------
  app.get(`${A}/recipes/:slug/impact`, (c) => {
    const slug = c.req.param('slug');
    const i = SLUG_RE.test(slug) ? impactOfTrash(ctx, slug) : null;
    return i ? c.json(i) : err(c, 404, 'Рецептата не е намерена.');
  });

  app.post(`${A}/recipes/bulk`, small, async (c) => {
    const b = await json(c);
    if (!b || !BULK_ACTIONS.includes(b.action)) return err(c, 400, 'Непознато действие.');
    if (!can(c, BULK_PERM[b.action])) return err(c, 403, 'Нямате право на това действие.');
    const bz = busy(c); if (bz) return bz;
    const out = bulkApply(ctx, b.action, b.slugs, { ...actor(c), category: b.category, cuisine: b.cuisine });
    if (out.error) return err(c, 400, out.error);
    ctx.audit(who(c).email, 'recipe.bulk', b.action, { done: out.done, failed: out.failed, total: out.total, slugs: out.results.filter((x) => x.ok).map((x) => x.slug).slice(0, 50) }, c.get('ip'));
    return c.json({ ...out, needsSitePublish: out.done > 0 && ['trash', 'archive', 'unpublish', 'publish', 'category', 'cuisine', 'cuisine-add'].includes(b.action) }, out.failed && !out.done ? 422 : 200);
  });

  app.post(`${A}/recipes/:slug/trash`, small, async (c) => {
    const bz = busy(c); if (bz) return bz;
    const out = trashRecipe(ctx, c.req.param('slug'), actor(c));
    if (!out.ok) return err(c, out.error === 'Рецептата не е намерена.' ? 404 : 409, out.error);
    ctx.audit(who(c).email, 'recipe.delete', c.req.param('slug'), { id: out.id, wasLive: out.wasLive }, c.get('ip'));
    return c.json(out);
  });
  app.post(`${A}/recipes/:slug/category`, small, async (c) => {
    const bz = busy(c); if (bz) return bz;
    const b = await json(c);
    const out = setCategory(ctx, c.req.param('slug'), b?.category, { ...actor(c), allowNew: false });
    return out.ok ? c.json({ ...out, needsSitePublish: !out.unchanged }) : err(c, 422, out.error);
  });
  app.post(`${A}/recipes/:slug/cuisine`, small, async (c) => {
    const bz = busy(c); if (bz) return bz;
    const b = await json(c);
    const out = moveToCuisine(ctx, c.req.param('slug'), String(b?.cuisine ?? ''), { add: !!b?.add, email: who(c).email });
    return out.ok ? c.json({ ...out, needsSitePublish: true }) : err(c, 422, out.error);
  });

  // ---------- Кошче за рецепти ----------
  app.get('/admin/media/recipe-trash-thumb/:id/:file', async (c) => {
    const id = c.req.param('id'), file = c.req.param('file');
    if (!/^[a-z0-9-]+-\d{10,}$/.test(id) || !/^[A-Za-z0-9._-]+$/.test(file) || file.includes('..')) return c.text('Не е намерено.', 404);
    const p = path.join(trashRoot(ctx), id, 'photos', file);
    if (!fs.existsSync(p)) return c.text('Не е намерено.', 404);
    try {
      const buf = await sharp(p, { limitInputPixels: ctx.config.upload.maxPixels }).rotate().resize({ width: 320, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
      return c.body(buf, 200, { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=300' });
    } catch { return c.text('Снимката не може да се покаже.', 415); }
  });

  app.get('/admin/recipes/trash', (c) => {
    const items = listTrashedRecipes(ctx);
    const perms = permissionsOf(who(c));
    const canRestore = perms.has('recipes.delete'), canPurge = perms.has('recipes.purge');
    const { cuisines } = listCuisines(ctx);
    const cname = Object.fromEntries(cuisines.map((x) => [x.id, x.bg]));
    const prev = { published: 'Публикувана', draft: 'Чернова', archived: 'Архивирана' };
    const cards = items.map((i) => `<li class="tcard" data-id="${esc(i.id)}" data-slug="${esc(i.slug)}" data-title="${esc(i.title)}">
<label class="tsel"><input type="checkbox" class="rt-chk tchk" aria-label="Избери „${esc(i.title)}“"${canRestore ? '' : ' disabled'}></label>
${i.cover ? `<img loading="lazy" src="/admin/media/recipe-trash-thumb/${esc(i.id)}/${esc(i.cover)}" alt="">` : '<span class="thumb" aria-hidden="true"></span>'}
<div class="tmeta"><strong>${esc(i.title)}</strong><br><span class="muted small">${esc(i.category || 'без категория')} · ${esc(i.cuisines.map((x) => cname[x] ?? x).join(', ') || 'без кухня')}</span><br>
<span class="muted small">Изтрита ${fmtDate(i.deletedAt)}${i.deletedBy ? ` от ${esc(i.deletedBy)}` : ''} · била: ${esc(prev[i.prevPublication] ?? i.prevPublication)} · ${plural(i.photos, 'снимка', 'снимки')} · ${i.hasTranslation ? 'BG + EN' : 'само BG'}</span>
${i.slugTaken ? `<br>${badge('Адресът е зает от друга рецепта', 'warn')}` : ''}${i.legacy ? `<br>${badge('Изтрита от по-стара версия – без бележка', '')}` : ''}</div>
<div class="btn-row">${canRestore ? '<button type="button" class="btn small" data-rt="restore">Възстанови като чернова</button>' : ''}${canPurge ? '<button type="button" class="btn small danger" data-rt="purge">Изтрий окончателно</button>' : ''}</div></li>`).join('');
    const body = `<div class="page-head"><h1>Кошче за рецепти <span class="muted small">(${items.length})</span></h1><a class="btn ghost" href="/admin/recipes">← Всички рецепти</a></div>
${notice('info', '<strong>Изтритата рецепта не е загубена.</strong> Съдържанието (BG и EN), снимките и оригиналите се пазят тук. „Възстанови“ я връща като <em>чернова</em> – на сайта се връща едва когато я публикувате. Изтрита <em>публикувана</em> рецепта остава на сайта, докато не натиснете „Публикувай промените“.')}
${items.length ? `<div class="gal-selbar trash-bar" role="toolbar" aria-label="Действия с кошчето">
<label class="small"><input type="checkbox" id="rt-all"> Избери всички</label><strong id="rt-count" role="status" aria-live="polite">Избрани: 0</strong>
${canRestore ? '<button type="button" class="btn small" id="rt-restore" disabled>Възстанови избраните</button>' : ''}</div>
<ul class="tgrid" id="rt-grid">${cards}</ul>` : '<div class="empty">Кошчето е празно.</div>'}`;
    return render(c, { title: 'Кошче за рецепти', active: 'recipetrash', body, scripts: ['/admin/assets/admin.js', '/admin/assets/recipe-trash.js'] });
  });

  app.post(`${A}/recipe-trash/restore`, small, async (c) => {
    const bz = busy(c); if (bz) return bz;
    const b = await json(c);
    const ids = Array.isArray(b?.ids) ? [...new Set(b.ids.map(String))].slice(0, BULK_MAX) : [];
    if (!ids.length) return err(c, 400, 'Не са избрани рецепти.');
    const results = ids.map((id) => {
      const r = restoreRecipe(ctx, id, { ...actor(c), newSlug: ids.length === 1 && b.newSlug ? String(b.newSlug) : null });
      return { id, ok: !!r.ok, slug: r.slug, error: r.ok ? undefined : r.error, code: r.code };
    });
    const done = results.filter((x) => x.ok).length;
    return c.json({ ok: done === results.length, partial: done > 0 && done < results.length, done, failed: results.length - done, results }, done ? 200 : 409);
  });
  app.post(`${A}/recipe-trash/purge`, small, async (c) => {
    const bz = busy(c); if (bz) return bz;
    const b = await json(c);
    const out = purgeRecipe(ctx, String(b?.id ?? ''), { confirm: b?.confirm, email: who(c).email });
    return out.ok ? c.json(out) : err(c, out.error?.startsWith('Потвърдете') ? 400 : 404, out.error);
  });

  // ---------- Център за публикуване ----------
  app.get(`${A}/publish/pending`, (c) => c.json(pendingChanges(ctx)));
  app.get('/admin/publish', (c) => {
    const pend = pendingChanges(ctx);
    const rel = currentRelease(ctx), cur = currentReleaseId(ctx), releases = listReleases(ctx), jobs = lastJobs(ctx, 8);
    const canPublish = permissionsOf(who(c)).has('site.publish');
    const li = (r, extra = '') => `<li><a href="/admin/recipes/${esc(r.slug)}/edit">${esc(r.title)}</a>${extra}</li>`;
    const grp = (title, hint, rows, fmt) => (rows.length ? `<section class="pend-group"><h3>${esc(title)} <span class="muted small">(${rows.length})</span></h3><p class="muted small">${esc(hint)}</p><ul>${rows.map(fmt).join('')}</ul></section>` : '');
    const groups = [
      grp('Нови рецепти', 'Ще се появят на сайта.', pend.added, (r) => li(r)),
      grp('Възстановени рецепти', 'Върнати от кошчето и публикувани отново.', pend.restored, (r) => li(r)),
      grp('Обновени рецепти', 'Публичната страница ще се промени.', pend.updated, (r) => li(r, r.kinds.length ? ` <span class="muted small">– ${esc(r.kinds.join(', '))}</span>` : '')),
      grp('Рецепти, които ще бъдат свалени от сайта', 'Българската и английската страница, търсенето, категориите, кухните и картата на сайта се обновяват. Рецептите остават възстановими.',
        pend.removed, (r) => `<li>${r.reason === 'trashed' ? `<a href="/admin/recipes/trash">${esc(r.title)}</a>` : `<a href="/admin/recipes/${esc(r.slug)}/edit">${esc(r.title)}</a>`} <span class="muted small">– ${esc(REASON[r.reason] ?? '')}</span></li>`),
    ].join('');
    const body = `<div class="page-head"><h1>Публикуване на сайта</h1></div>
<section class="card"><h2>Как работи</h2><p><strong>Запазването</strong> записва промените в администрацията. <strong>Публичният сайт се променя само при публикуване</strong>: сглобява се нова версия в отделна папка, проверява се и чак тогава се включва наведнъж. Ако нещо не успее, продължава да работи текущата версия, а чакащите промени остават.</p>
<p class="muted small">Публикуването включва <strong>всички</strong> чакащи промени по-долу – сайтът се сглобява цял, не поотделно за една рецепта.</p></section>
<section class="card" aria-labelledby="h-state"><h2 id="h-state">Текущо състояние</h2>
<p>Публикувана версия: <strong>${rel ? esc(rel.id) : 'няма'}</strong>${rel?.created_at ? ` · ${fmtDate(rel.created_at)}` : ''}</p>
${pend.total ? notice('warn', `<strong>${plural(pend.total, 'промяна чака', 'промени чакат')} публикуване.</strong>`) + groups : '<p class="muted">Няма чакащи промени. Сайтът съответства на съдържанието.</p>'}
<div class="btn-row">${canPublish ? `<button type="button" class="btn" data-publish-start>Публикувай промените на сайта</button>` : '<span class="muted small">Нямате право да публикувате.</span>'}<span class="muted small">Със студен кеш за снимките отнема десетки минути; обикновено – около 1–3 минути.</span></div>
<div data-publish-box hidden style="margin-top:1rem"><p><strong data-publish-stage></strong></p><div class="progress" aria-hidden="true"><i></i></div><pre class="log" data-publish-log tabindex="0" aria-label="Журнал на сглобяването"></pre></div></section>
<section class="card"><h2>Версии</h2>${table(['Версия', 'Създадена', 'Рецепти', 'Бележка', '~Действия'], releases.map((r) => [
      `<strong>${esc(r.id)}</strong> ${r.id === cur ? badge('Текуща', 'ok') : ''}`, fmtDate(r.created_at), r.recipe_count ?? '—', esc(r.note ?? (r.source === 'seed' ? 'Начална версия' : '')),
      r.id === cur || !canPublish ? '' : `<button class="btn small ghost" data-api="/admin/api/publish/rollback" data-body='${JSON.stringify({ id: r.id })}' data-confirm="Да се включи ли версия ${esc(r.id)}? Публичният сайт веднага ще се върне към нея. Рецепти, които са били премахнати от сайта след тази версия, ще се появят отново и ще трябва да бъдат свалени с ново публикуване.">Върни тази версия</button>`,
    ]), 'Няма версии.')}</section>
<section class="card"><h2>Последни сглобявания</h2>${table(['Начало', 'Версия', 'Резултат', 'Етап', 'Грешка'], jobs.map((j) => [
      fmtDate(j.started_at), esc(j.release_id ?? ''), j.status === 'succeeded' ? badge('Успешно', 'ok') : j.status === 'running' ? badge('В ход', 'warn') : badge('Неуспешно', 'bad'), esc(j.stage ?? ''), esc(j.error ?? ''),
    ]), 'Още няма сглобявания.')}</section>`;
    return render(c, { title: 'Публикуване', active: 'publish', body, scripts: ['/admin/assets/admin.js'] });
  });
}

export { setPublicationState };
