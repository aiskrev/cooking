// Кулинарни проби и „кадърът показва друго“: списък и API. Правата се налагат централно (lib/rbac.mjs): четене – recipes.read, запис –
// recipes.write; CSRF и произходът на заявката се проверяват в app.mjs. В журнала влиза какво е направено, без самото основание.
import { bodyLimit } from 'hono/body-limit';
import { esc, fmtDay } from '../lib/util.mjs';
import { layout, badge, notice, table, pubBadge } from '../views/ui.mjs';
import { permissionsOf } from '../lib/rbac.mjs';
import { runningJob } from '../lib/publish.mjs';
import { originOf, addTrial, keepTrial, revokeTrial, setPhotoNote, trialList, inView, VIEWS } from '../lib/origin.mjs';

const PAGE = 50;
export function registerOrigin(app, ctx) {
  const A = '/admin/api/recipes/:slug';
  const small = bodyLimit({ maxSize: 32 * 1024, onError: (c) => c.json({ error: 'Заявката е твърде голяма.' }, 413) });
  const json = async (c) => { try { const v = await c.req.json(); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
  /** Един път за всички промени: заключване при публикуване → действие → журнал → новото състояние */
  const act = (run, action, detail = () => null, ok = 200) => async (c) => {
    if (runningJob(ctx)) return c.json({ error: 'Тече публикуване на сайта – промените са временно заключени. Изчакайте го да приключи.' }, 409);
    const slug = c.req.param('slug'), who = c.get('user').email, input = await json(c), r = run(slug, c.req.param('id'), input, who);
    if (!r.ok) return c.json({ error: r.error, ...(r.rev ? { conflict: true, rev: r.rev } : {}) }, r.status);
    ctx.audit(who, action(r), slug, detail(r, input), c.get('ip'));
    return c.json({ ...r, origin: originOf(ctx, slug) }, ok);
  };
  app.get(`${A}/origin`, (c) => { const r = originOf(ctx, c.req.param('slug')); return r.ok ? c.json(r) : c.json({ error: r.error }, r.status); });
  app.post(`${A}/trials`, small, act((s, _id, i, who) => addTrial(ctx, s, i, who), () => 'trial.add', (r, i) => ({ id: r.id, on: i.on, result: i.result }), 201));
  app.post(`${A}/trials/:id/keep`, small, act((s, id, i, who) => keepTrial(ctx, s, id, i, who), () => 'trial.keep', (r) => ({ id: r.id, changed: r.changed })));
  app.post(`${A}/trials/:id/revoke`, small, act((s, id, i, who) => revokeTrial(ctx, s, id, i, who), () => 'trial.revoke', (r) => ({ id: r.id })));
  app.put(`${A}/photo-notes`, small, act((s, _id, i, who) => setPhotoNote(ctx, s, i, who), (r) => (r.removed ? 'photo-note.remove' : 'photo-note.set'), (r) => ({ file: r.file })));

  app.get('/admin/trials', (c) => {
    const view = Object.hasOwn(VIEWS, c.req.query('view') ?? '') ? c.req.query('view') : 'due';
    const all = trialList(ctx), rows = all.filter((x) => inView(view, x)), pages = Math.max(1, Math.ceil(rows.length / PAGE));
    const page = Math.min(pages, Math.max(1, parseInt(c.req.query('page') ?? '1', 10) || 1));
    const link = (v, p = 1) => `/admin/trials?view=${v}${p > 1 ? `&amp;page=${p}` : ''}`;
    const tabs = Object.entries(VIEWS).map(([k, l]) => `<a class="btn small ${k === view ? '' : 'ghost'}" href="${link(k)}"${k === view ? ' aria-current="page"' : ''}>${esc(l)} (${all.filter((x) => inView(k, x)).length})</a>`).join('');
    const why = (x) => (x.state === 'changes' ? 'Пробата е показала, че текстът трябва да се поправи' : x.state === 'stale' ? `Променени след пробата: ${x.changed.join(', ')}` : x.state === 'edited' ? 'Текстът е уточнен, готвенето е същото' : x.state === 'current' ? 'По сегашния текст' : '—');
    const empty = { due: 'Няма рецепти за повторна проба.', tried: 'Още няма записани проби. Записват се от редактора на рецептата, раздел „Проба в кухня“.', photos: 'Няма рецепти с такава бележка.', none: 'Всички рецепти имат записана проба.' }[view];
    const body = `<div class="page-head"><h1>Кулинарни проби</h1></div>
${notice('', 'Тук се вижда кои рецепти са действително сготвени и кои са променени след това. „Проверена по източник“ не е проба. Когато след пробата се променят продуктите, порциите, стъпките, техниката или температурата, рецептата минава в „За повторна проба“ и страницата ѝ го казва след следващото публикуване.')}
<nav class="btn-row" aria-label="Изгледи" style="flex-wrap:wrap;margin-bottom:1rem">${tabs}</nav>
<section class="card">${table(['Рецепта', 'Състояние', 'Сготвена на', 'Какво', 'Бележки за снимки'], rows.slice((page - 1) * PAGE, page * PAGE).map((x) => [
      `<a href="/admin/recipes/${esc(x.slug)}/edit#proba">${esc(x.title)}</a>`, pubBadge(x.publication), x.on ? esc(fmtDay(Date.parse(x.on + 'T12:00:00Z'))) : '—',
      ['stale', 'changes'].includes(x.state) ? badge(why(x), 'warn') : esc(why(x)), x.photoNotes || '—']), empty)}</section>
${pages > 1 ? `<nav class="btn-row" aria-label="Страници">${page > 1 ? `<a class="btn small ghost" href="${link(view, page - 1)}" rel="prev">← Предишна</a>` : ''}<span class="muted small">Страница ${page} от ${pages}</span>${page < pages ? `<a class="btn small ghost" href="${link(view, page + 1)}" rel="next">Следваща →</a>` : ''}</nav>` : ''}`;
    return c.html(layout({ title: 'Кулинарни проби', active: 'trials', body, user: c.get('user'), csrf: c.get('session').csrf_token, perms: permissionsOf(c.get('user')), scripts: ['/admin/assets/admin.js'] }));
  });
}
