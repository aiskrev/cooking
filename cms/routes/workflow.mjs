// Работен процес и автозапис: страница „Работен процес“, преходи между етапите, ръчно изпълнение на дължими насрочвания, автозапис на редактора.
import { bodyLimit } from 'hono/body-limit';
import { esc, fmtDate } from '../lib/util.mjs';
import { layout, badge, notice, table } from '../views/ui.mjs';
import { permissionsOf } from '../lib/rbac.mjs';
import { commentCounts } from '../lib/community.mjs';
import { readRecipe } from '../lib/recipes.mjs';
import { STATES, STATE_LEVEL, workflowList, transition, runDue, saveAutosave, getAutosave, clearAutosave } from '../lib/workflow.mjs';

export function registerWorkflow(app, ctx) {
  const A = '/admin/api';
  const render = (c, o) => c.html(layout({ user: c.get('user'), csrf: c.get('session').csrf_token, badges: { comments: commentCounts(ctx).pending || 0 }, perms: permissionsOf(c.get('user')), scripts: ['/admin/assets/admin.js', '/admin/assets/ops.js'], ...o }));
  const err = (c, status, error, extra = {}) => c.json({ error, ...extra }, status);
  const who = (c) => c.get('user');
  const json = async (c) => { try { return await c.req.json(); } catch { return null; } };

  app.get('/admin/workflow', (c) => {
    const perms = permissionsOf(c.get('user')), canReq = perms.has('recipes.write'), canDecide = perms.has('recipes.publish');
    const q = c.req.query('state') ?? '';
    const all = workflowList(ctx);
    const counts = Object.fromEntries(Object.keys(STATES).map((k) => [k, all.filter((x) => x.state === k).length]));
    const rows = all.filter((x) => !q || x.state === q).sort((a, b) => (a.scheduledAt ?? 9e15) - (b.scheduledAt ?? 9e15) || a.title.localeCompare(b.title, 'bg'));
    const act = (x) => {
      const post = (a, label, cls = '', extra = '') => `<button class="btn small ${cls}" data-api="${A}/workflow/${esc(x.slug)}/${a}" ${extra}>${esc(label)}</button>`;
      const out = [];
      if (['draft', 'incomplete'].includes(x.state) && canReq) out.push(post('request', 'За преглед', '', x.blockers.length ? 'disabled title="Първо отстранете липсите"' : ''));
      if (x.state === 'pending_review') {
        if (canReq) out.push(post('withdraw', 'Оттегли', 'ghost'));
        if (canDecide) out.push(post('approve', 'Одобри'), `<button class="btn small ghost" data-wf-changes="${esc(x.slug)}">Върни за корекции</button>`);
      }
      if (x.state === 'approved' && canDecide) out.push(`<form class="inline" data-wf-schedule="${esc(x.slug)}"><input type="datetime-local" required aria-label="Кога да се публикува"> <button class="btn small" type="submit">Насрочи</button></form>`, `<button class="btn small ghost" data-wf-changes="${esc(x.slug)}">Върни за корекции</button>`);
      if (x.state === 'scheduled' && canDecide) out.push(post('unschedule', 'Махни насрочването', 'ghost'));
      out.push(`<a class="btn small ghost" href="/admin/recipes/${esc(x.slug)}/edit">Отвори</a>`);
      return `<div class="btn-row">${out.join('')}</div>`;
    };
    const tabs = [['', 'Всички', all.length], ...Object.entries(STATES).map(([k, l]) => [k, l, counts[k]])]
      .map(([k, l, n]) => `<a class="btn small ${k === q ? '' : 'ghost'}" href="/admin/workflow${k ? '?state=' + k : ''}"${k === q ? ' aria-current="page"' : ''}>${esc(l)} <span class="muted small">${n}</span></a>`).join(' ');
    const body = `<div class="page-head"><h1>Работен процес</h1></div>
${notice('', '<strong>Как работи:</strong> чернова → <em>за преглед</em> → <em>одобрена</em> → <em>насрочена</em> или публикувана ръчно. Одобрението важи за точно това съдържание: ако рецептата се промени след него, тя се връща за нов преглед и насрочването не се изпълнява. Насрочената рецепта става „публикувана“ в уречения час, но <strong>сайтът се сглобява отделно</strong> от „Публикуване“ – така нищо не излиза без видим, проследим ход.')}
<nav class="btn-row" aria-label="Състояние">${tabs}</nav>
<section class="card">${table(['Рецепта', 'Състояние', 'Насрочена за', 'Бележка', '~Действия'], rows.map((x) => [
      `<a href="/admin/recipes/${esc(x.slug)}/edit"><strong>${esc(x.title)}</strong></a><div class="muted small">${esc(x.category)}</div>`,
      `${badge(STATES[x.state], STATE_LEVEL[x.state])}${x.stale ? ' <span class="badge warn" title="Променена след одобрението">нов преглед</span>' : ''}${x.state === 'incomplete' && x.blockers.length ? `<div class="muted small">${esc(x.blockers[0])}</div>` : ''}`,
      x.scheduledAt ? `<span class="nowrap">${fmtDate(x.scheduledAt)}</span>` : '—',
      `<span class="small">${esc(x.note)}</span>${x.requestedBy && x.state === 'pending_review' ? `<div class="muted small">от ${esc(x.requestedBy)}</div>` : ''}`,
      act(x),
    ]), 'Няма рецепти в това състояние.')}</section>
${canDecide ? `<section class="card"><h2>Дължими насрочвания</h2><p class="muted">Проверката върви на сървъра всяка минута. При нужда можете да я пуснете веднага.</p><button class="btn small" data-api="${A}/workflow/run-due">Изпълни дължимите сега</button></section>` : ''}`;
    return render(c, { title: 'Работен процес', active: 'workflow', body });
  });

  const actions = ['request', 'withdraw', 'approve', 'changes', 'schedule', 'unschedule'];
  app.post(`${A}/workflow/run-due`, (c) => {
    const r = runDue(ctx);
    ctx.audit(who(c).email, 'workflow.run-due', null, { published: r.published.length, returned: r.returned.length }, c.get('ip'));
    const n = [r.published.length, r.returned.length];
    return c.json({ ok: true, ...r, message: n[0] + n[1] ? `Публикувани: ${n[0]}. Върнати за преглед: ${n[1]}${n[1] ? ` (${r.returned[0].why})` : ''}.` : 'Няма дължими насрочвания.' });
  });
  app.post(`${A}/workflow/:slug/:action`, async (c) => {
    const { slug, action } = c.req.param();
    if (!actions.includes(action)) return err(c, 404, 'Непознато действие.');
    if (!readRecipe(ctx, slug)) return err(c, 404, 'Рецептата не е намерена.');
    const b = (await json(c)) ?? {};
    const r = transition(ctx, slug, action, who(c), { note: b.note, at: b.at });
    if (!r.ok) return err(c, r.status, r.error);
    ctx.audit(who(c).email, `workflow.${action}`, slug, { to: r.state, ...(action === 'schedule' ? { at: b.at } : {}), ...(b.note ? { note: String(b.note).slice(0, 120) } : {}) }, c.get('ip'));
    return c.json({ ok: true, state: r.state });
  });

  // ---- Автозапис на редактора (работно копие на сървъра; не променя рецептата) ----
  app.put(`${A}/recipes/:slug/autosave`, bodyLimit({ maxSize: 2 * 1024 * 1024 }), async (c) => {
    const b = await json(c); if (!b) return err(c, 400, 'Невалидна заявка.');
    const r = saveAutosave(ctx, c.req.param('slug'), who(c).id, { data: b.data, body: b.body, baseMtime: typeof b.baseMtime === 'number' ? b.baseMtime : null });
    return r.ok ? c.json(r) : err(c, r.status, r.error);
  });
  app.get(`${A}/recipes/:slug/autosave`, (c) => c.json({ autosave: getAutosave(ctx, c.req.param('slug'), who(c).id) }));
  app.delete(`${A}/recipes/:slug/autosave`, (c) => { clearAutosave(ctx, c.req.param('slug'), who(c).id); return c.json({ ok: true }); });
}
