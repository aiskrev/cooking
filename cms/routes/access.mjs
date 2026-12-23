// Потребители и роли, сесии, журнал на действията. Правата се налагат централно в app.mjs (таблицата ROUTES в lib/rbac.mjs).
import { bodyLimit } from 'hono/body-limit';
import { esc, fmtDate } from '../lib/util.mjs';
import { layout, badge, notice, table } from '../views/ui.mjs';
import { permissionsOf, ROLES, ROLE_PERMISSIONS, matrix } from '../lib/rbac.mjs';
import { listAdmins, createAdmin, updateAdmin, resetAdminPassword, listSessions, revokeSession, revokeAllSessions } from '../lib/admins.mjs';

const PERM_LABELS = {
  'recipes.read': 'Четене на рецепти и чернови', 'recipes.write': 'Създаване и редакция на рецепти', 'recipes.publish': 'Публикуване / архивиране на рецепта',
  'recipes.delete': 'Изтриване на чернова', 'media.read': 'Преглед на медията', 'media.write': 'Качване и подреждане на снимки', 'translations.write': 'Редакция на превода',
  'taxonomy.read': 'Преглед на категории и кухни', 'taxonomy.write': 'Управление на категории и кухни', 'site.read': 'Преглед на публикуването', 'site.publish': 'Публикуване на сайта',
  'community.moderate': 'Модерация на коментари', 'audit.read': 'Журнал', 'backup.create': 'Резервно копие', 'backup.restore': 'Възстановяване (само команден ред)', 'users.manage': 'Потребители и роли', 'settings.read': 'Системни настройки',
};

export function registerAccess(app, ctx) {
  const A = '/admin/api';
  const small = bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.json({ error: 'Заявката е твърде голяма.' }, 413) });
  const err = (c, status, error) => c.json({ error }, status);
  const json = async (c) => { try { return (await c.req.json()) ?? {}; } catch { return {}; } };
  const who = (c) => c.get('user');
  const render = (c, o) => c.html(layout({ user: who(c), csrf: c.get('session').csrf_token, perms: permissionsOf(who(c)), ...o }));

  // ---------- Потребители ----------
  app.get('/admin/users', (c) => {
    const rows = listAdmins(ctx);
    const roleOpts = (cur, withOwner) => Object.entries(ROLES).filter(([k]) => withOwner || k !== 'owner').map(([k, v]) => `<option value="${k}"${cur === k ? ' selected' : ''}>${esc(v)}</option>`).join('');
    const m = matrix();
    const permCols = Object.keys(PERM_LABELS);
    const body = `<div class="page-head"><h1>Потребители и роли</h1></div>
${notice('', 'Акаунтите на администрацията са отделни от профилите на посетителите. Правата се проверяват на сървъра при всяка заявка. Правото „публикуване“ за редактор и преводач се дава поотделно.')}
<section class="card"><h2>Администратори</h2>
${table(['Потребител', 'Роля', 'Състояние', 'Публикуване', 'Защита', 'Последен вход', '~Действия'], rows.map((u) => {
      const own = u.id === who(c).id;
      return [`<strong>${esc(u.display_name)}</strong><br><span class="muted small">${esc(u.email)}</span>`,
        own || u.role === 'owner' ? esc(ROLES[u.role]) : `<select data-user-role="${u.id}" aria-label="Роля на ${esc(u.display_name)}">${roleOpts(u.role, false)}</select>`,
        u.status === 'active' ? badge('Активен', 'ok') : badge('Изключен', 'bad'),
        ['editor', 'translator'].includes(u.role) ? `<label class="check"><input type="checkbox" data-user-publish="${u.id}"${u.can_publish ? ' checked' : ''}> Може да публикува</label>` : (u.role === 'owner' || u.role === 'admin' ? 'да' : '—'),
        `${u.totp_enabled ? badge('MFA', 'ok') : badge('без MFA', 'warn')}${u.must_change_password ? ' ' + badge('смяна на парола', 'warn') : ''}`,
        u.last_login_at ? fmtDate(u.last_login_at) : '—',
        own ? '<span class="muted small">това сте вие</span>' : `<div class="btn-row">
          <button type="button" class="btn small ghost" data-user-toggle="${u.id}" data-to="${u.status === 'active' ? 'disabled' : 'active'}">${u.status === 'active' ? 'Изключи' : 'Включи'}</button>
          <button type="button" class="btn small ghost" data-user-pass="${u.id}">Нова парола</button>
          <button type="button" class="btn small ghost" data-user-revoke="${u.id}">Прекрати сесиите (${u.sessions})</button></div>`];
    }), 'Няма администратори.')}</section>
<section class="card"><h2>Нов администратор</h2>
<form data-json-form action="/admin/api/users" data-success="Потребителят е създаден. При първия вход ще трябва да смени паролата си." data-reload style="max-width:460px">
  <div class="field"><label for="nu-email">Имейл</label><input id="nu-email" name="email" type="email" required autocomplete="off"></div>
  <div class="field"><label for="nu-name">Име</label><input id="nu-name" name="name" type="text" maxlength="60" autocomplete="off"></div>
  <div class="field"><label for="nu-role">Роля</label><select id="nu-role" name="role">${roleOpts('editor', false)}</select></div>
  <div class="field"><label for="nu-pass">Начална парола (поне 12 знака; предайте я по сигурен канал)</label><input id="nu-pass" name="password" type="password" required minlength="12" autocomplete="new-password"></div>
  <button class="btn" type="submit">Създай</button></form>
<p class="muted small">Ролята „Собственик“ не се дава от интерфейса. Последният активен собственик не може да бъде понижен или изключен.</p></section>
<section class="card"><h2>Матрица на правата</h2>
<div class="tablewrap" tabindex="0" role="region" aria-label="Права по роли"><table><thead><tr><th scope="col">Право</th>${Object.entries(ROLES).map(([, v]) => `<th scope="col">${esc(v)}</th>`).join('')}</tr></thead><tbody>
${permCols.map((p) => `<tr><td>${esc(PERM_LABELS[p])}<br><code class="small">${p}</code></td>${Object.keys(ROLES).map((r) => `<td>${m[r].includes(p) ? '✔' : (['editor', 'translator'].includes(r) && ['recipes.publish', 'site.publish'].includes(p) ? '<span title="по отделно разрешение">◐</span>' : '')}</td>`).join('')}</tr>`).join('')}
</tbody></table></div><p class="muted small">◐ – само ако е дадено право „Може да публикува“.</p></section>`;
    return render(c, { title: 'Потребители', active: 'users', body, scripts: ['/admin/assets/admin.js', '/admin/assets/users.js'] });
  });

  app.post(`${A}/users`, small, async (c) => {
    const i = await json(c);
    const r = await createAdmin(ctx, { email: i.email, name: i.name, password: i.password, role: String(i.role), canPublish: false, createdBy: who(c).id });
    if (!r.ok) return err(c, r.status, r.error);
    ctx.audit(who(c).email, 'admin.create', String(r.id), { role: i.role }, c.get('ip'));
    return c.json({ ok: true, id: r.id }, 201);
  });
  app.post(`${A}/users/:id`, small, async (c) => {
    const i = await json(c);
    const id = Number(c.req.param('id'));
    const r = updateAdmin(ctx, id, { role: i.role, status: i.status, can_publish: i.can_publish, display_name: i.display_name }, who(c).id);
    if (!r.ok) return err(c, r.status, r.error);
    ctx.audit(who(c).email, 'admin.update', String(id), { before: r.before, after: r.after }, c.get('ip'));
    return c.json({ ok: true });
  });
  app.post(`${A}/users/:id/password`, small, async (c) => {
    const i = await json(c);
    const id = Number(c.req.param('id'));
    if (id === who(c).id) return err(c, 409, 'Своята парола сменете от „Настройки“.');
    const r = await resetAdminPassword(ctx, id, i.password);
    if (!r.ok) return err(c, r.status, r.error);
    ctx.audit(who(c).email, 'admin.password_reset', String(id), null, c.get('ip'));
    return c.json({ ok: true });
  });
  app.post(`${A}/users/:id/sessions/revoke`, (c) => {
    const id = Number(c.req.param('id'));
    const n = revokeAllSessions(ctx, id, id === who(c).id ? c.get('session').id : null);
    ctx.audit(who(c).email, 'admin.sessions_revoked', String(id), { n }, c.get('ip'));
    return c.json({ ok: true, revoked: n });
  });

  // ---------- Собствени сесии ----------
  app.get(`${A}/sessions`, (c) => c.json({ sessions: listSessions(ctx, who(c).id, c.get('session').id) }));
  app.post(`${A}/sessions/revoke`, small, async (c) => {
    const i = await json(c);
    const n = revokeSession(ctx, who(c).id, i.handle);
    if (!n) return err(c, 404, 'Сесията не е намерена.');
    ctx.audit(who(c).email, 'session.revoked', null, null, c.get('ip'));
    return c.json({ ok: true });
  });
  app.post(`${A}/sessions/revoke-others`, (c) => {
    const n = revokeAllSessions(ctx, who(c).id, c.get('session').id);
    ctx.audit(who(c).email, 'session.revoked_others', null, { n }, c.get('ip'));
    return c.json({ ok: true, revoked: n });
  });

  // ---------- Журнал ----------
  const auditQuery = (q) => {
    const per = 50;
    const where = [], args = [];
    if (q.actor) { where.push('actor LIKE ?'); args.push(`%${String(q.actor).slice(0, 80)}%`); }
    if (q.action) { where.push('action LIKE ?'); args.push(`${String(q.action).slice(0, 60).replace(/[%_]/g, '')}%`); }
    if (q.target) { where.push('target LIKE ?'); args.push(`%${String(q.target).slice(0, 80)}%`); }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const total = ctx.db.get(`SELECT COUNT(*) AS n FROM audit_events ${w}`, ...args).n;
    const pages = Math.max(1, Math.ceil(total / per)), page = Math.min(pages, Math.max(1, Math.floor(Number(q.page)) || 1));
    const rows = ctx.db.all(`SELECT id, at, actor, action, target, detail FROM audit_events ${w} ORDER BY id DESC LIMIT ? OFFSET ?`, ...args, per, (page - 1) * per);
    return { rows, total, page, pages };
  };
  app.get(`${A}/audit`, (c) => c.json(auditQuery(c.req.query())));
  app.get('/admin/audit', (c) => {
    const q = c.req.query();
    const r = auditQuery(q);
    const qs = (p) => '?' + new URLSearchParams({ ...Object.fromEntries(['actor', 'action', 'target'].filter((k) => q[k]).map((k) => [k, q[k]])), page: String(p) });
    const body = `<div class="page-head"><h1>Журнал на действията <span class="muted small">(${r.total})</span></h1></div>
<form class="filters" method="get" action="/admin/audit" role="search">
  <div><label for="a-actor">Кой</label><input id="a-actor" name="actor" value="${esc(q.actor ?? '')}"></div>
  <div><label for="a-action">Действие (започва с)</label><input id="a-action" name="action" value="${esc(q.action ?? '')}" placeholder="напр. recipe, login, media"></div>
  <div><label for="a-target">Обект</label><input id="a-target" name="target" value="${esc(q.target ?? '')}"></div>
  <div><button class="btn secondary" type="submit">Филтрирай</button></div></form>
<div class="card">${table(['Кога', 'Кой', 'Действие', 'Обект', 'Подробности'], r.rows.map((a) => [fmtDate(a.at), esc(a.actor), `<code>${esc(a.action)}</code>`, esc(a.target ?? ''), `<span class="small muted">${esc((a.detail ?? '').slice(0, 160))}</span>`]), 'Няма записи по зададените условия.')}
${r.pages > 1 ? `<nav class="pager" aria-label="Страници">${r.page > 1 ? `<a class="btn small ghost" href="${qs(r.page - 1)}">← Назад</a>` : ''}<span class="muted">Страница ${r.page} от ${r.pages}</span>${r.page < r.pages ? `<a class="btn small ghost" href="${qs(r.page + 1)}">Напред →</a>` : ''}</nav>` : ''}</div>`;
    return render(c, { title: 'Журнал', active: 'audit', body, scripts: ['/admin/assets/admin.js'] });
  });
}
