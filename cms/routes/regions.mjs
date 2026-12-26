// „Кулинарни области“ (F12): редакторска опашка – предложените връзки, основанието им, потвърждаване, отхвърляне и смяна на областта.
import { esc } from '../lib/util.mjs';
import { layout, badge, notice } from '../views/ui.mjs';
import { permissionsOf } from '../lib/rbac.mjs';
import { commentCounts } from '../lib/community.mjs';
import { DATA, regionState, saveDecision } from '../lib/regions-store.mjs';
import { KINDS } from '../../src/lib/bulgaria/core.ts';
import { sofiaToday } from '../../src/lib/seasons/core.ts';

const name = (id) => DATA.regions.find((r) => r.id === id)?.bg ?? id;
const KIND = { traditional: 'Традиционна рецепта', variant: 'Регионален вариант', interpretation: 'Авторска интерпретация' };
const FIELD = { title: 'заглавие', tags: 'етикети', description: 'описание', intro: 'увод', context: 'контекст' };

export function registerRegions(app, ctx) {
  app.get('/admin/regions', (c) => {
    const can = permissionsOf(c.get('user')).has('recipes.write'), s = regionState(ctx);
    const regionSelect = (id, chosen) => `<div class="field"><label for="${id}">Област</label><select id="${id}" name="region" required>${chosen ? '' : '<option value="">—</option>'}${DATA.regions.map((r) => `<option value="${r.id}"${r.id === chosen ? ' selected' : ''}>${esc(r.bg)}</option>`).join('')}</select></div>`;
    const kindSelect = (id) => `<div class="field"><label for="${id}">Вид</label><select id="${id}" name="kind" required><option value="">—</option>${KINDS.map((k) => `<option value="${k}">${KIND[k]}</option>`).join('')}</select></div>`;
    const noteField = (id, required) => `<div class="field"><label for="${id}">Бележка за основанието</label><input id="${id}" name="note" maxlength="500" autocomplete="off"${required ? ' required' : ''}></div>`;
    const form = (hidden, inner, button, cls = '') => `<form data-json-form data-reload action="/admin/api/regions" method="post" data-success="Запазено. Ще се види на сайта след публикуване.">${Object.entries(hidden).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join('')}${inner}<button class="btn${cls}" type="submit">${button}</button></form>`;
    const title = (i) => `<a href="/admin/recipes/${esc(i.slug)}/edit">${esc(i.title)}</a>`;
    const queue = s.queue.map((i) => `<article class="card" data-region-item="${esc(i.slug)}"><h3>${title(i)}</h3>${i.pending.map((p) => `<section data-region-proposal="${p.region}"><p>${badge('Предложена', 'warn')} <strong>${esc(name(p.region))}</strong></p>
<ul>${p.basis.map((b) => `<li class="small">${FIELD[b.field]}: „${esc(b.quote)}“</li>`).join('')}</ul>
${can ? `${form({ slug: i.slug, action: 'confirm', from: p.region }, `${regionSelect(`r-${i.slug}-${p.region}`, p.region)}${kindSelect(`k-${i.slug}-${p.region}`)}${noteField(`n-${i.slug}-${p.region}`)}`, 'Потвърди')}
${form({ slug: i.slug, action: 'reject', region: p.region }, '', 'Отхвърли', ' secondary')}` : ''}</section>`).join('')}</article>`).join('\n');
    const decided = s.decided.map((i) => `<li data-region-decided="${esc(i.slug)}">${title(i)}<ul>${Object.entries(i.decisions).map(([id, d]) => `<li data-region-state="${d.state}">${badge(d.state === 'confirmed' ? 'Потвърдена' : 'Отхвърлена', d.state === 'confirmed' ? 'ok' : 'info')} ${esc(name(id))}${d.kind ? ` – ${KIND[d.kind].toLowerCase()}` : ''} <span class="muted small">${esc(d.on)}${d.basis ? ` · ${esc(d.basis)}` : ''}</span>${can ? form({ slug: i.slug, action: 'reset', region: id }, '', 'Върни за преглед', ' secondary') : ''}</li>`).join('')}</ul></li>`).join('');
    const add = can ? `<section class="card" aria-labelledby="rg-add"><h2 id="rg-add">Добавяне на връзка без предложение</h2>
<form data-json-form data-reload action="/admin/api/regions" method="post" data-success="Запазено. Ще се види на сайта след публикуване."><input type="hidden" name="action" value="confirm">
<div class="field"><label for="rg-slug">Адрес на рецептата</label><input id="rg-slug" name="slug" list="rg-slugs" required autocomplete="off"><datalist id="rg-slugs">${s.items.map((i) => `<option value="${esc(i.slug)}">${esc(i.title)}</option>`).join('')}</datalist></div>
${regionSelect('rg-region')}${kindSelect('rg-kind')}${noteField('rg-note', true)}<button class="btn" type="submit">Добави и потвърди</button></form></section>` : '';
    const body = `<div class="page-head"><h1>Кулинарни области</h1></div>
${notice('', 'Предложенията идват само от изрично назоваване на областта в текста на рецептата и <strong>не се показват на сайта</strong>, докато редактор не ги потвърди. Рецепта без потвърдена област е с „неуточнен произход“. Промените се виждат <strong>след следващото публикуване</strong>.')}
<section aria-labelledby="rg-q"><h2 id="rg-q">Чакат редактор (<span data-region-pending>${s.queue.length}</span>)</h2>${queue || '<p class="muted">Няма чакащи предложения.</p>'}</section>
<section class="card" aria-labelledby="rg-d"><h2 id="rg-d">Решени</h2>${decided ? `<ul>${decided}</ul>` : '<p class="muted">Още няма решения.</p>'}</section>
${add}`;
    return c.html(layout({ user: c.get('user'), csrf: c.get('session').csrf_token, badges: { comments: commentCounts(ctx).pending || 0 }, perms: permissionsOf(c.get('user')), active: 'regions', scripts: ['/admin/assets/admin.js'], title: 'Кулинарни области', body }));
  });

  app.post('/admin/api/regions', async (c) => {
    let b = null; try { b = await c.req.json(); } catch { /* по-долу */ }
    if (!b || typeof b !== 'object' || Array.isArray(b)) return c.json({ error: 'Невалидна заявка.' }, 400);
    const r = saveDecision(ctx, b, sofiaToday(Date.now()));
    if (r.error) return c.json({ error: r.error }, r.status);
    ctx.audit(c.get('user').email, 'regions.update', r.slug, JSON.stringify({ action: b.action, region: b.region, from: r.before, to: r.after }).slice(0, 2000), c.get('ip'));
    return c.json({ ok: true });
  });
}
