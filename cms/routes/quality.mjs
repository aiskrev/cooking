// „Контрол на качеството“: само четене. Проверката върви в отделен процес (lib/quality/runner.mjs); тук са екранът, състоянието, историята и износът.
import { esc, fmtDate } from '../lib/util.mjs';
import { layout, badge, notice, table } from '../views/ui.mjs';
import { permissionsOf } from '../lib/rbac.mjs';
import { commentCounts } from '../lib/community.mjs';
import { openQuality, readFilter, findIssues, counts, listRuns, getRun, lastGood, compareRuns, finish, STATES } from '../lib/quality/store.mjs';
import { createRunner } from '../lib/quality/runner.mjs';
import { CERTAINTY, MODULES, SEVERITIES } from '../../scripts/quality/issue.mjs';
import { toCsv, toJson } from '../../scripts/quality/export.mjs';

const PER = 50, EXPORT_MAX = 50_000;
const STATUS = { running: ['Тече', 'info'], succeeded: ['Завършена', 'ok'], cancelled: ['Прекратена', 'warn'], failed: ['Неуспешна', 'bad'] };
const MANY = { error: 'Грешки', warning: 'Предупреждения', info: 'За сведение', proven: 'Доказани', suspect: 'Съмнения' };
const SEV = { error: 'bad', warning: 'warn', info: '' };
const secs = (r) => (r.finished_at ? `${Math.max(1, Math.round((r.finished_at - r.started_at) / 1000))} s` : '—');
const modeLabel = (r) => `${r.mode === 'changed' ? 'само променените' : 'пълна'}${r.deep ? ', сходни кадри' : ''}`;
const inside = (u, re) => (re.test(u ?? '') && !/[\\\s]|\/\//.test(u) ? u : '');

export function registerQuality(app, ctx) {
  const A = '/admin/api/quality', q = (ctx.quality ??= openQuality(ctx.config.dataDir)), runner = (ctx.qualityRunner ??= createRunner(ctx, q));
  // Прекъсната от рестарт: дъщерният процес спира заедно с услугата
  for (const r of listRuns(q, 1)) if (r.status === 'running') finish(q, r.id, 'failed', { error: 'Прекъсната (услугата е рестартирана).' });
  const render = (c, o) => c.html(layout({ user: c.get('user'), csrf: c.get('session').csrf_token, badges: { comments: commentCounts(ctx).pending || 0 }, perms: permissionsOf(c.get('user')), active: 'quality', scripts: ['/admin/assets/admin.js', '/admin/assets/quality.js'], ...o }));
  const json = async (c) => { try { const b = await c.req.json(); return b && typeof b === 'object' && !Array.isArray(b) ? b : null; } catch { return null; } };
  const query = (f, x = {}) => { const p = new URLSearchParams(Object.entries({ ...f, ...x }).filter(([k, v]) => v && !(k === 'state' && v === 'open')).map(([k, v]) => [k, String(v)])); return p.size ? `?${p}` : ''; };
  const place = (i) => { const url = inside(i.url, /^\/[a-z0-9]/i); return `${i.slug ? `<span class="q-slug">${esc(i.slug)}</span>` : ''}${i.lang ? ` <span class="muted">${esc(i.lang.toUpperCase())}</span>` : ''}${url ? `<br><a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a>` : ''}${!i.slug && !url ? '<span class="muted">целия сайт</span>' : ''}`; };
  const row = (i) => { const edit = inside(i.edit, /^\/admin\/[a-z]/); return [
    `${badge(SEVERITIES[i.severity] ?? i.severity, SEV[i.severity])}<br><span class="muted small">${esc(CERTAINTY[i.certainty] ?? i.certainty)}</span>`,
    `${esc(MODULES[i.module] ?? i.module)}<br>${place(i)}`,
    `<div class="q-cause">${esc(i.cause)}</div><details class="q-more"><summary>Доказателство, очаквано и реално</summary><dl class="kv"><dt>Доказателство</dt><dd>${esc(i.evidence)}</dd><dt>Очаквано</dt><dd>${esc(i.expected)}</dd><dt>Реално</dt><dd>${esc(i.actual)}</dd><dt>Ключ</dt><dd><code>${esc(i.key)}</code></dd><dt>Видян за пръв път</dt><dd>${fmtDate(i.first_seen)}</dd><dt>Последно</dt><dd>${fmtDate(i.last_seen)}</dd>${i.resolved_at ? `<dt>Решен</dt><dd>${fmtDate(i.resolved_at)}</dd>` : ''}</dl></details>`,
    edit ? `<a class="btn small secondary" href="${esc(edit)}">Към редакция<span class="sr-only"> – ${esc(i.slug || i.cause)}</span></a>` : ''];
  };
  const issues = (rows, empty, label) => `<div class="q-issues">${table(['Тежест', 'Модул и място', 'Проблем', '~Действия'], rows.map(row), empty, label)}</div>`;
  const options = (set, cur, all) => `${all ? `<option value="">${esc(all)}</option>` : ''}${Object.entries(set).map(([k, l]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${esc(l)}</option>`).join('')}`;
  const coverage = (r) => table(['Модул', 'Проверка', 'Резултат', 'Време'], r.coverage.map((x) => [esc(MODULES[x.module] ?? x.module), esc(x.title), `${x.status === 'ran' ? `${badge('мина', 'ok')} проверени ${x.checked}, намерени ${x.issues}` : x.status === 'failed' ? badge('не завърши', 'bad') : badge('пропуснато', 'warn')}${x.reason ? ` <span class="muted small">${esc(x.reason)}</span>` : ''}`, `${x.ms} ms`]), 'Няма данни за обхвата.', 'обхват на проверката');
  const state = (r) => r && { id: r.id, status: r.status, stage: r.stage, step: r.step, steps: r.steps, done: r.done, total: r.total, cancelling: !!r.cancel_requested, error: r.error ?? '' };

  app.get('/admin/quality', (c) => {
    const f = readFilter((k) => c.req.query(k)), active = runner.active(), good = lastGood(q), prev = good && lastGood(q, good.id), runs = listRuns(q), n = counts(q), page = Math.max(1, Math.min(10_000, parseInt(c.req.query('page') ?? '1', 10) || 1)), last = runs.find((r) => r.status !== 'running');
    const { total, rows } = findIssues(q, f, { limit: PER, offset: (page - 1) * PER }), pages = Math.max(1, Math.ceil(total / PER)), filtered = Object.entries(f).some(([k, v]) => v && !(k === 'state' && v === 'open'));
    const stat = (num, label, x) => `<a class="stat q-stat" href="/admin/quality${query(x)}#problemi"><span class="n">${num ?? 0}</span><span class="l">${esc(label)}</span></a>`;
    const okRuns = runs.filter((r) => r.status === 'succeeded'), pick = (name, label, cur) => `<div class="field"><label for="q-${name}">${label}</label><select id="q-${name}" name="${name}">${okRuns.map((r) => `<option value="${r.id}"${r.id === cur ? ' selected' : ''}>№ ${r.id} · ${fmtDate(r.started_at)}</option>`).join('')}</select></div>`;
    const body = `<div class="page-head"><h1>Контрол на качеството</h1></div>
<p class="muted">Проверките само четат рецептите и включената версия на сайта. Нищо не се поправя автоматично. „Доказана грешка“ следва от данните; „съмнение“ решава редактор. Снимките се сравняват по файлове и подписи – какво има на кадъра, се вижда само с око.</p>
<section class="card" aria-labelledby="q-now"><h2 id="q-now">Проверка</h2>
${good ? `<dl class="kv"><dt>Последна успешна</dt><dd>№ ${good.id} · ${fmtDate(good.finished_at)} · ${modeLabel(good)} · ${secs(good)}</dd><dt>Версия на сайта</dt><dd>${good.release_id ? esc(good.release_id) : 'няма включена версия – проверени са само рецептите'}</dd><dt>Обхват</dt><dd>${good.coverage.filter((x) => x.status === 'ran').length} от ${good.coverage.length} проверки; прочетени наново: рецепти ${good.stats.recipesChecked ?? 0} от ${good.stats.recipes ?? 0}, страници ${good.stats.pagesRead ?? 0} от ${good.stats.pages ?? 0}</dd></dl>` : '<p>Още няма успешна проверка. Пуснете първата – ще прочете всичко.</p>'}
${!active && last && last.status !== 'succeeded' ? notice(last.status === 'failed' ? 'bad' : 'warn', `Последната проверка (№ ${last.id}) е ${last.status === 'failed' ? 'неуспешна' : 'прекратена'}.${last.error ? ` ${esc(last.error)}` : ''} Резултатите долу са от предишната успешна.`) : ''}
<div class="q-run" data-quality-progress data-active="${active ? active.id : ''}"${active ? '' : ' hidden'}><p role="status" aria-live="polite" data-quality-stage>${active ? esc(active.stage) : ''}</p><progress max="100" value="0" data-quality-bar aria-label="Напредък на проверката"></progress><div class="btn-row"><button type="button" class="btn small danger" data-api="${A}/cancel" data-body="{}" data-no-reload data-quality-cancel>Прекрати проверката</button></div></div>
<form action="${A}/run" method="post" data-quality-run class="q-form"${active ? ' hidden' : ''}><fieldset><legend>Какво да се провери</legend><div class="q-mods">${Object.entries(MODULES).map(([k, l]) => `<label class="check"><input type="checkbox" name="modules" value="${k}" checked> ${esc(l)}</label>`).join('')}</div></fieldset>
<label class="check"><input type="checkbox" name="deep"> И сходни кадри (първия път отнема няколко минути)</label>
<div class="btn-row"><button type="submit" class="btn" name="mode" value="changed">Провери само променените</button><button type="submit" class="btn secondary" name="mode" value="full">Пълна проверка</button></div></form></section>
<section class="stats" aria-label="Отворени проблеми">${Object.keys(SEVERITIES).map((k) => stat(n.severity[k], MANY[k], { severity: k })).join('')}${Object.keys(CERTAINTY).map((k) => stat(n.certainty[k], MANY[k], { certainty: k })).join('')}</section>
<section class="card" id="problemi" aria-labelledby="q-list"><h2 id="q-list">Проблеми</h2>
<form method="get" action="/admin/quality#problemi" class="q-filter">
<div class="field"><label for="f-state">Състояние</label><select id="f-state" name="state">${options(STATES, f.state)}</select></div>
<div class="field"><label for="f-severity">Тежест</label><select id="f-severity" name="severity">${options(SEVERITIES, f.severity, 'Всички')}</select></div>
<div class="field"><label for="f-certainty">Вид</label><select id="f-certainty" name="certainty">${options(CERTAINTY, f.certainty, 'Всички')}</select></div>
<div class="field"><label for="f-module">Модул</label><select id="f-module" name="module">${options(MODULES, f.module, 'Всички')}</select></div>
<div class="field"><label for="f-lang">Език</label><select id="f-lang" name="lang">${options({ bg: 'Български', en: 'Английски' }, f.lang, 'Всички')}</select></div>
<div class="field"><label for="f-slug">Рецепта (адрес)</label><input type="text" id="f-slug" name="slug" value="${esc(f.slug)}" autocomplete="off" spellcheck="false" placeholder="shopska-salata"></div>
<div class="field"><label for="f-from">Видян от</label><input type="date" id="f-from" name="from" value="${esc(f.from)}"></div>
<div class="field"><label for="f-to">Видян до</label><input type="date" id="f-to" name="to" value="${esc(f.to)}"></div>
<div class="btn-row"><button class="btn small" type="submit">Филтрирай</button>${filtered ? '<a class="btn small ghost" href="/admin/quality#problemi">Изчисти</a>' : ''}</div></form>
<div class="q-bar"><p class="muted" data-quality-total>Намерени: ${total}</p><div class="btn-row"><a class="btn small ghost" href="${A}/export.csv${esc(query(f))}" download>CSV</a><a class="btn small ghost" href="${A}/export.json${esc(query(f))}" download>JSON</a></div></div>
${issues(rows, !good ? 'Още няма проверка.' : filtered ? 'Няма проблеми с тези филтри.' : 'Няма отворени проблеми.', 'проблеми')}
${pages > 1 ? `<nav class="btn-row" aria-label="Страници">${page > 1 ? `<a class="btn small ghost" href="/admin/quality${esc(query(f, { page: page - 1 }))}#problemi">Назад</a>` : ''}<span class="muted">Страница ${page} от ${pages}</span>${page < pages ? `<a class="btn small ghost" href="/admin/quality${esc(query(f, { page: page + 1 }))}#problemi">Напред</a>` : ''}</nav>` : ''}</section>
${good ? `<section class="card"><details><summary>Обхват на последната успешна проверка</summary>${coverage(good)}</details></section>` : ''}
<section class="card" aria-labelledby="q-hist"><h2 id="q-hist">История</h2>
${okRuns.length > 1 ? `<form method="get" action="/admin/quality/compare" class="q-filter">${pick('a', 'По-стара', prev?.id)}${pick('b', 'По-нова', good.id)}<div class="btn-row"><button class="btn small secondary" type="submit">Сравни</button></div></form>` : ''}
${table(['№', 'Начало', 'Вид', 'Състояние', 'Времетраене', 'Проблеми', 'Пусната от'], runs.map((r) => [`<a href="/admin/quality/runs/${r.id}">${r.id}</a>`, fmtDate(r.started_at), esc(modeLabel(r)), `${badge(...STATUS[r.status])}${r.error ? `<br><span class="muted small">${esc(r.error)}</span>` : ''}`, secs(r), r.summary ? String(r.summary.total) : '—', esc(r.started_by)]), 'Още няма проверки.', 'история на проверките')}</section>`;
    return render(c, { title: 'Контрол на качеството', body });
  });

  app.get('/admin/quality/compare', (c) => {
    const id = (k) => { const v = c.req.query(k) ?? ''; return /^\d{1,9}$/.test(v) ? Number(v) : 0; }, d = compareRuns(q, ...[id('a'), id('b')].sort((x, y) => x - y));
    if (!d) return c.html(layout({ title: 'Сравнение', user: c.get('user'), csrf: c.get('session').csrf_token, active: 'quality', scripts: ['/admin/assets/admin.js'], body: `<div class="page-head"><h1>Сравнение</h1></div>${notice('warn', 'Изберете две успешни проверки.')}<p><a href="/admin/quality">Към контрола на качеството</a></p>` }), 404);
    const cut = (l) => (l.length > 200 ? `<p class="muted">Показани са първите 200 от ${l.length}.</p>` : '');
    return render(c, { title: 'Сравнение на проверки', body: `<div class="page-head"><h1>№ ${d.a.id} → № ${d.b.id}</h1><a class="btn small ghost" href="/admin/quality">Назад</a></div>
<p class="muted">${fmtDate(d.a.started_at)} → ${fmtDate(d.b.started_at)}. Сравняват се само проверките, минали и двата пъти${d.notCompared.length ? `; извън сравнението: ${esc(d.notCompared.join(', '))}` : ''}.</p>
<section class="card"><h2>Нови (${d.added.length})</h2>${cut(d.added)}${issues(d.added.slice(0, 200), 'Няма нови проблеми.', 'нови проблеми')}</section>
<section class="card"><h2>Изчезнали (${d.gone.length})</h2>${cut(d.gone)}${issues(d.gone.slice(0, 200), 'Няма изчезнали проблеми.', 'изчезнали проблеми')}</section>` });
  });

  app.get('/admin/quality/runs/:id', (c) => {
    const n = c.req.param('id'), r = /^\d{1,9}$/.test(n) ? getRun(q, Number(n)) : null; if (!r) return c.text('Няма такава проверка.', 404);
    return render(c, { title: `Проверка № ${r.id}`, body: `<div class="page-head"><h1>Проверка № ${r.id}</h1><a class="btn small ghost" href="/admin/quality">Назад</a></div>
<section class="card"><dl class="kv"><dt>Състояние</dt><dd>${badge(...STATUS[r.status])}${r.error ? ` ${esc(r.error)}` : ''}</dd><dt>Начало</dt><dd>${fmtDate(r.started_at)}</dd><dt>Времетраене</dt><dd>${secs(r)}</dd><dt>Вид</dt><dd>${esc(modeLabel(r))}</dd><dt>Модули</dt><dd>${esc(r.modules.map((m) => MODULES[m] ?? m).join(', '))}</dd><dt>Версия на сайта</dt><dd>${esc(r.release_id ?? '—')}</dd><dt>Пусната от</dt><dd>${esc(r.started_by)}</dd>${r.summary ? `<dt>Проблеми</dt><dd>${r.summary.total} (${Object.entries(SEVERITIES).map(([k, l]) => `${esc(l.toLowerCase())} ${r.summary.severity[k] ?? 0}`).join(', ')})</dd>` : ''}</dl></section>
<section class="card"><h2>Обхват</h2>${coverage(r)}</section>` });
  });

  app.get(`${A}/status`, (c) => { const active = runner.active(), [last] = listRuns(q, 1); return c.json({ active: state(active), last: state(last) ?? null }); });
  app.post(`${A}/run`, async (c) => {
    const b = await json(c); if (!b) return c.json({ error: 'Невалидна заявка.' }, 400);
    const modules = Array.isArray(b.modules) ? [...new Set(b.modules)] : Object.keys(MODULES), mode = b.mode === 'full' ? 'full' : 'changed';
    if (!modules.length || modules.some((m) => typeof m !== 'string' || !Object.hasOwn(MODULES, m))) return c.json({ error: 'Изберете поне един модул.' }, 400);
    const r = runner.start({ mode, deep: b.deep === true, modules, by: c.get('user').display_name || c.get('user').email }); if (r.error) return c.json({ error: r.error }, 409);
    ctx.audit(c.get('user').email, 'quality.run', String(r.id), { mode, deep: b.deep === true, modules: modules.length }, c.get('ip'));
    return c.json({ ok: true, id: r.id, message: 'Проверката започна.' }, 202);
  });
  app.post(`${A}/cancel`, (c) => {
    const r = runner.active(); if (!r) return c.json({ error: 'Няма работеща проверка.' }, 409);
    if (!r.cancel_requested) { runner.cancel(r.id); ctx.audit(c.get('user').email, 'quality.cancel', String(r.id), null, c.get('ip')); }
    return c.json({ ok: true, message: 'Проверката се прекратява.' });
  });
  for (const kind of ['json', 'csv']) app.get(`${A}/export.${kind}`, (c) => {
    const f = readFilter((k) => c.req.query(k)), { rows, total } = findIssues(q, f, { limit: EXPORT_MAX }), iso = (t) => (t ? new Date(t).toISOString() : ''), good = lastGood(q);
    const out = rows.map((i) => ({ key: i.key, severity: i.severity, certainty: i.certainty, module: i.module, lang: i.lang, slug: i.slug, url: i.url, cause: i.cause, evidence: i.evidence, expected: i.expected, actual: i.actual, edit: i.edit, first_seen: iso(i.first_seen), last_seen: iso(i.last_seen), state: i.resolved_at ? 'resolved' : 'open' }));
    ctx.audit(c.get('user').email, 'quality.export', kind, { rows: rows.length }, c.get('ip'));
    return c.body(kind === 'csv' ? toCsv(out) : toJson({ exportedAt: new Date().toISOString(), run: good && { id: good.id, finishedAt: iso(good.finished_at), release: good.release_id }, filter: f, total, issues: out }), 200, { 'content-type': kind === 'csv' ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8', 'content-disposition': `attachment; filename="kachestvo-${new Date().toISOString().slice(0, 10)}.${kind}"`, 'cache-control': 'no-store' });
  });
}
