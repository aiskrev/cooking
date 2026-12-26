// „Сезонен календар“ (F13): преглед към избрана дата (без да се пипа часовникът), периодите и ръчните корекции.
import { esc } from '../lib/util.mjs';
import { layout, badge, notice, table } from '../views/ui.mjs';
import { permissionsOf } from '../lib/rbac.mjs';
import { commentCounts } from '../lib/community.mjs';
import { DATA, saveOverride, seasonState } from '../lib/seasons-store.mjs';
import { isoOf, occurrence, parseIso, periodsOn, sofiaToday } from '../../src/lib/seasons/core.ts';
import { tSeasons } from '../../src/i18n/features/seasons.ts';

const name = (id) => tSeasons('bg', `${id}.title`);
const fmt = (day) => new Intl.DateTimeFormat('bg-BG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(day * 86_400_000));

export function registerSeasons(app, ctx) {
  const render = (c, o) => c.html(layout({ user: c.get('user'), csrf: c.get('session').csrf_token, badges: { comments: commentCounts(ctx).pending || 0 }, perms: permissionsOf(c.get('user')), active: 'seasons', scripts: ['/admin/assets/admin.js'], ...o }));

  app.get('/admin/seasons', (c) => {
    const asked = c.req.query('date') ?? '', valid = parseIso(asked), day = valid ?? parseIso(sofiaToday(Date.now()));
    const can = permissionsOf(c.get('user')).has('settings.write');
    const s = seasonState(ctx), hits = periodsOn(s.periods, day), shown = hits[0];
    const recipes = (col) => (col.items.length ? `<ul>${col.items.map((i) => `<li><a href="/admin/recipes/${esc(i.slug)}/edit">${esc(i.title)}</a></li>`).join('')}</ul>` : '<p class="muted">Няма подходящи рецепти.</p>');
    const fallbackNote = (col) => (col.fallback ? ` ${badge('Резервна селекция', 'warn')}` : '');
    const preview = shown
      ? (() => { const col = s.collection(shown); return `<p><strong data-season-preview="${shown.id}">${esc(name(shown.id))}</strong>${fallbackNote(col)}${hits.length > 1 ? ` <span class="muted small">По-нисък приоритет: ${esc(hits.slice(1).map((p) => name(p.id)).join(', '))}</span>` : ''}</p>${recipes(col)}`; })()
      : '<p data-season-preview="">На тази дата няма включен период: разделът на началната страница е скрит.</p>';
    const form = (p) => {
      const o = s.overrides[p.id] ?? {}, col = s.collection(p), id = p.id;
      const field = (k, label, hint, value, area) => `<div class="field"><label for="s-${id}-${k}">${label} <span class="muted small">${hint}</span></label>${area ? `<textarea id="s-${id}-${k}" name="${k}" rows="3"${can ? '' : ' disabled'}>${esc(value)}</textarea>` : `<input id="s-${id}-${k}" name="${k}" value="${esc(value)}" maxlength="5" placeholder="ММ-ДД" autocomplete="off"${can ? '' : ' disabled'}>`}</div>`;
      return `<details class="card" id="p-${id}"><summary>Корекция и рецепти: ${esc(name(id))}${s.overrides[id] ? ` ${badge('Ръчна корекция', 'info')}` : ''}</summary>
${recipes(col)}
<form data-json-form data-reload action="/admin/api/seasons/${id}" method="post" data-success="Запазено. Ще се види на сайта след публикуване.">
<label class="check"><input type="checkbox" name="off"${o.off ? ' checked' : ''}${can ? '' : ' disabled'}> Изключен период</label>
${field('start', 'Друго начало', '(ММ-ДД; празно = по календара)', o.start ?? '')}${field('end', 'Друг край', '(ММ-ДД)', o.end ?? '')}
${field('add', 'Добавени рецепти', '(адреси, по един на ред; показват се първи)', (o.add ?? []).join('\n'), true)}${field('remove', 'Махнати рецепти', '(адреси, по един на ред)', (o.remove ?? []).join('\n'), true)}
${can ? '<button class="btn" type="submit">Запази</button>' : ''}</form>
<p class="muted small">Източници: ${p.sources.map((k) => `<a href="${esc(DATA.sources[k].url)}" rel="noopener noreferrer" target="_blank">${esc(tSeasons('bg', `src.${k}`))}</a> (проверено на ${esc(DATA.sources[k].checked)})`).join('; ')}</p></details>`;
    };
    const rows = s.periods.map((p) => { const [a, b] = occurrence(p, day), col = s.collection(p); return [`<a href="#p-${p.id}">${esc(name(p.id))}</a>`, `${esc(fmt(a))} – ${esc(fmt(b))}`, String(p.priority), p.off ? badge('Изключен', 'warn') : p.id === shown?.id ? badge('Показва се', 'ok') : 'Включен', `${col.items.length ? `${col.items.length}` : badge('Празна', 'bad')}${fallbackNote(col)}`]; });
    const body = `<div class="page-head"><h1>Сезонен календар</h1></div>
${notice('', 'Датите са календарни дни в България (Europe/Sofia). Корекциите се виждат на публичния сайт <strong>след следващото публикуване</strong> (не се броят в „чакащи промени“). Коледните страници и ротациите на рецепти не се променят оттук.')}
<section class="card" aria-labelledby="s-prev"><h2 id="s-prev">Преглед към дата</h2>
${asked && valid === null ? notice('bad', 'Невалидна дата. Показан е днешният ден.') : ''}
<form action="/admin/seasons" method="get"><div class="field"><label for="s-date">Дата</label><input id="s-date" type="date" name="date" value="${isoOf(day)}" min="1900-01-01" max="2099-12-31"></div><button class="btn secondary" type="submit">Покажи</button></form>
<p class="muted small">${esc(fmt(day))} Взети са предвид запазените корекции, включително непубликуваните.</p>${preview}</section>
<section class="card"><h2>Периоди</h2>${table(['Период', 'Следващи дати', 'Приоритет', 'Състояние', 'Рецепти'], rows)}</section>
${s.periods.map(form).join('\n')}`;
    return render(c, { title: 'Сезонен календар', body });
  });

  app.post('/admin/api/seasons/:id', async (c) => {
    let b = null; try { b = await c.req.json(); } catch { /* по-долу */ }
    if (!b || typeof b !== 'object' || Array.isArray(b)) return c.json({ error: 'Невалидна заявка.' }, 400);
    const r = saveOverride(ctx, c.req.param('id'), b);
    if (r.error) return c.json({ error: r.error }, r.status);
    ctx.audit(c.get('user').email, 'seasons.update', c.req.param('id'), JSON.stringify({ from: r.before, to: r.after }).slice(0, 2000), c.get('ip'));
    return c.json({ ok: true });
  });
}
