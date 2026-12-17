// Администрация → „Защита на медията“: глобални настройки на видимия знак, настройка и преглед по снимка.
// Оригиналите никога не се променят оттук. Прегледът на публичния вариант ползва същия код като сглобяването.
import { esc } from '../lib/util.mjs';
import { layout, notice } from '../views/ui.mjs';
import { permissionsOf } from '../lib/rbac.mjs';
import { commentCounts } from '../lib/community.mjs';
import { readRecipe, listPhotoFiles, SLUG_RE } from '../lib/recipes.mjs';
import { mediaFor } from '../lib/media.mjs';
import { readProtection, saveProtection, previewPublic, setOverride, roleList, VARIANT_LABELS, WATERMARK_VERSION } from '../lib/mediaprotection.mjs';
import { ANCHORS, MODES, YEAR_MODES, ROLES } from '../../src/lib/watermark/config.mjs';

const FILE_RE = /^[A-Za-z0-9._-]+$/;
const POS_LABEL = { NW: 'горе вляво', N: 'горе', NE: 'горе вдясно', W: 'вляво', C: 'център', E: 'вдясно', SW: 'долу вляво', S: 'долу', SE: 'долу вдясно' };

export function registerProtection(app, ctx) {
  const A = '/admin/api';
  const render = (c, o) => c.html(layout({ user: c.get('user'), csrf: c.get('session').csrf_token, badges: { comments: commentCounts(ctx).pending || 0 }, perms: permissionsOf(c.get('user')), scripts: ['/admin/assets/protection.js'], ...o }));
  const err = (c, status, error, extra = {}) => c.json({ error, ...extra }, status);
  const who = (c) => c.get('user');
  const json = async (c) => { try { return await c.req.json(); } catch { return null; } };
  const sel = (name, opts, cur, dis) => `<select id="f-${name}" name="${name}"${dis ? ' disabled' : ''}>${opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const num = (name, v, min, max, step, dis) => `<input type="number" id="f-${name}" name="${name}" value="${esc(v)}" min="${min}" max="${max}" step="${step}"${dis ? ' disabled' : ''}>`;

  // ---------- Настройки ----------
  app.get('/admin/media-protection', (c) => {
    const { settings: s, errors } = readProtection(ctx), can = permissionsOf(who(c)).has('settings.write'), d = !can;
    // етикетът сочи полето си; за отметка (тя има собствен етикет) горният ред е само заглавие
    const field = (label, control, hint = '') => {
      const text = `${esc(label)}${hint ? ` <span class="muted small">${esc(hint)}</span>` : ''}`, name = /^<(?:input|select)\b[^>]*\bname="([^"]+)"/.exec(control)?.[1];
      return name ? `<div class="field"><label for="f-${esc(name)}">${text}</label>${/^<\w+ [^>]*\bid="/.test(control) ? control : control.replace(/^<(input|select)/, `<$1 id="f-${esc(name)}"`)}</div>` : `<div class="field"><span class="label">${text}</span>${control}</div>`;
    };
    const roles = roleList().map((r) => field(`Най-голяма дълга страна – ${r.label}`, `<input type="number" name="roleMax.${r.key}" value="${esc(s.roleMax[r.key])}" min="160" max="4096" step="10"${d ? ' disabled' : ''}>`, 'px, без увеличаване над оригинала')).join('');
    const body = `<div class="page-head"><h1>Защита на медията</h1></div>
${notice('', '<strong>Какво е това.</strong> Всяка публична снимка получава <em>видим знак, изпечен в пикселите</em> – така той остава и при сваляне, и при снимка на екрана. Оригиналите остават непроменени и не се публикуват. Промяната на тези настройки създава <strong>нови производни с нови адреси</strong> при следващото публикуване; не презаписва нищо. <strong>Не е гаранция:</strong> снимките не могат да бъдат „несваляеми“, а знакът може да се премахне с достатъчно редакция.')}
${errors.length ? notice('bad', esc(errors.join('; '))) : ''}
<section class="card"><form data-protection style="max-width:760px">
<p class="muted small">Версия на знака: <strong>${esc(WATERMARK_VERSION)}</strong> (сменя се само с нова версия на кода).</p>
${field('Знакът е включен', `<label><input type="checkbox" name="enabled"${s.enabled ? ' checked' : ''}${d ? ' disabled' : ''}> Нанасяне на знак върху всички публични снимки</label>`, 'изключването е изрично решение на собственика')}
${field('Вариант по подразбиране', sel('variant', Object.entries(VARIANT_LABELS), s.variant, d))}
${field('Позиция по подразбиране', sel('position', ANCHORS.map((a) => [a, `${a} · ${POS_LABEL[a]}`]), s.position, d))}
${field('Непрозрачност на основния знак', num('primaryOpacity', s.primaryOpacity, 0.05, 0.6, 0.01, d), '0.05–0.6 (препоръка 0.16–0.22)')}
${field('Вторичен знак (срещу изрязване)', `<label><input type="checkbox" name="secondaryEnabled"${s.secondaryEnabled ? ' checked' : ''}${d ? ' disabled' : ''}> Включен (само при вариант C)</label>`)}
${field('Непрозрачност на вторичния знак', num('secondaryOpacity', s.secondaryOpacity, 0.02, 0.3, 0.01, d), '0.02–0.3 (препоръка 0.06–0.10)')}
${field('Мащаб', num('scale', s.scale, 0.5, 2, 0.05, d), '0.5–2')}
${field('Отстъп от ръба', num('insetPct', s.insetPct, 1, 12, 0.5, d), '% от по-късата страна')}
${field('Адаптивен контраст', `<label><input type="checkbox" name="adaptiveContrast"${s.adaptiveContrast ? ' checked' : ''}${d ? ' disabled' : ''}> Светъл/тъмен знак според яркостта на мястото</label>`)}
${field('Режим на цвета', sel('mode', MODES.map((m) => [m, m === 'auto' ? 'автоматичен' : m === 'light' ? 'винаги светъл' : 'винаги тъмен']), s.mode, d))}
${field('Социални мрежи: усилване на знака', num('socialOpacityBoost', s.socialOpacityBoost, 1, 2, 0.05, d), '×')}
${field('Печат: множител на знака', num('printOpacityFactor', s.printOpacityFactor, 0.5, 1.5, 0.05, d), '1 = непроменен')}
${field('Име в знака', `<input name="brandText" value="${esc(s.brandText)}" maxlength="60"${d ? ' disabled' : ''}>`, 'виж „Дизайн“ по-долу')}
${field('Монограма', `<input name="monogramText" value="${esc(s.monogramText)}" maxlength="3"${d ? ' disabled' : ''}>`, 'до 3 знака')}
${field('Адрес в знака', `<input name="domainLabel" value="${esc(s.domainLabel)}" maxlength="60"${d ? ' disabled' : ''}>`, 'еднакъв за двата езика')}
<h2>Авторски права (метаданни и видим текст)</h2>
${notice('', 'Носител се записва <strong>само ако е потвърден от собственика</strong>. Празно = без „©“ и без твърдение за авторство. Не е правен съвет.')}
${field('Носител на авторските права', `<input name="copyrightHolder" value="${esc(s.copyrightHolder)}" maxlength="80"${d ? ' disabled' : ''}>`, 'празно = не се показва')}
${field('Година', sel('copyrightYearMode', YEAR_MODES.map((m) => [m, m === 'none' ? 'без година' : m === 'single' ? 'една година' : 'от … до текущата']), s.copyrightYearMode, d))}
${field('Начална година', `<input type="number" name="copyrightYearStart" value="${esc(s.copyrightYearStart ?? '')}" min="1990" max="2100"${d ? ' disabled' : ''}>`)}
<h2>Публични резолюции по роля</h2>${roles}
${can ? '<button class="btn" type="submit">Запази</button>' : '<p class="muted">Нямате право да променяте тези настройки.</p>'}
</form></section>
<section class="card"><h2>Преглед по снимка</h2><p class="muted">Отворете рецепта → „Знак по снимка“, за да видите оригинала (само за вас) и публичния вариант един до друг и да зададете позиция, мащаб или прозрачност за конкретна снимка.</p></section>`;
    return render(c, { title: 'Защита на медията', active: 'media-protection', body });
  });
  app.put(`${A}/media-protection`, async (c) => {
    const b = await json(c);
    const r = saveProtection(ctx, b);
    if (r.error) return err(c, r.status, r.error, { errors: r.errors });
    ctx.audit(who(c).email, 'media.protection.settings', null, JSON.stringify({ changed: r.changed, before: r.before, after: r.after }).slice(0, 1500), c.get('ip'));
    return c.json({ ok: true, changed: r.changed });
  });

  // ---------- Преглед на публичния вариант (само за влезли администратори; не се кешира) ----------
  app.get('/admin/media/wm-preview/:slug/:file', async (c) => {
    const { slug, file } = c.req.param(); const q = c.req.query();
    if (!SLUG_RE.test(slug) || !FILE_RE.test(file)) return c.text('Не е намерено.', 404);
    const ov = {};
    for (const k of ['position', 'mode']) if (q[k]) ov[k] = q[k];
    for (const k of ['scale', 'opacity', 'dx', 'dy']) if (q[k] !== undefined && q[k] !== '') ov[k] = Number(q[k]);
    if (q.secondary !== undefined && q.secondary !== '') ov.secondary = q.secondary === '1' || q.secondary === 'true';
    const patch = ['variant'].reduce((o, k) => (q[k] ? { ...o, [k]: q[k] } : o), {});
    if (q.primaryOpacity) patch.primaryOpacity = Number(q.primaryOpacity);
    try {
      const r = await previewPublic(ctx, slug, file, { role: q.role || 'hero', override: Object.keys(ov).length ? ov : null, settingsPatch: Object.keys(patch).length ? patch : null, width: q.w ? Math.min(1600, Math.max(200, Number(q.w) | 0)) : 1200 });
      if (!r) return c.text('Не е намерено.', 404);
      return c.body(r.buf, 200, { 'Content-Type': 'image/webp', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Wm-Identity': r.identity });
    } catch (e) { return c.text('Прегледът не може да се направи: ' + e.message, 422); }
  });

  // ---------- Знак по снимка ----------
  app.get('/admin/recipes/:slug/watermark', (c) => {
    const slug = c.req.param('slug');
    if (!SLUG_RE.test(slug)) return c.text('Не е намерено.', 404);
    const r = readRecipe(ctx, slug);
    if (!r || r.error) return c.text('Не е намерено.', 404);
    const files = listPhotoFiles(ctx, slug), can = permissionsOf(who(c)).has('media.write');
    const file = FILE_RE.test(c.req.query('file') ?? '') && files.includes(c.req.query('file')) ? c.req.query('file') : files[0];
    if (!file) return render(c, { title: 'Знак по снимка', active: 'media', body: notice('', 'Рецептата няма снимки.') });
    const meta = r.data.photos?.[file] ?? {}, ov = meta.wm ?? {}, g = readProtection(ctx).settings;
    const hasOrig = !!mediaFor(ctx, slug, file);
    const roleSel = sel('role', Object.entries(ROLES).map(([k, v]) => [k, v.label]), c.req.query('role') || 'hero', false);
    const body = `<div class="page-head"><h1>Знак по снимка</h1><a class="btn secondary" href="/admin/recipes/${esc(slug)}/edit#photos">← Към рецептата</a></div>
${notice('', 'Знакът се нанася върху публичните производни, <strong>никога върху оригинала</strong>. Редът, ролите и описанията на снимките не се променят оттук. Промяната се вижда на сайта след следващото публикуване.')}
<nav class="btn-row" style="flex-wrap:wrap">${files.map((f) => `<a class="btn ${f === file ? '' : 'secondary'} small" href="?file=${encodeURIComponent(f)}">${esc(f.length > 26 ? f.slice(0, 24) + '…' : f)}${r.data.photos?.[f]?.wm ? ' ✎' : ''}</a>`).join('')}</nav>
<div class="grid2" style="margin-top:1rem">
<section class="card"><h2>ОРИГИНАЛ — само за вас</h2><p class="muted small"><strong>Частен оригинал – никога не се публикува.</strong> ${hasOrig ? 'Качен оригинал (умален за показване).' : 'Изходен файл на рецептата (умален за показване).'}</p>
<img id="wm-original" alt="Частен оригинал (преглед)" style="max-width:100%;border-radius:8px" src="/admin/media/${hasOrig ? 'original' : 'photo'}/${esc(slug)}/${encodeURIComponent(file)}"></section>
<section class="card"><h2>ПУБЛИЧЕН ВАРИАНТ — как го виждат посетителите</h2><p class="muted small">Същият код като при сглобяването. Знакът е в пикселите.</p>
<img id="wm-public" alt="Публичен вариант със знак (преглед)" style="max-width:100%;border-radius:8px" src="/admin/media/wm-preview/${esc(slug)}/${encodeURIComponent(file)}?role=hero"></section></div>
<section class="card"><form data-wm-image data-slug="${esc(slug)}" data-file="${esc(file)}" style="max-width:640px">
<div class="field"><label><input type="checkbox" name="custom"${Object.keys(ov).length ? ' checked' : ''}${can ? '' : ' disabled'}> Собствена настройка за тази снимка <span class="muted small">(иначе – глобалните настройки)</span></label></div>
<div class="field"><label for="f-role">Роля за прегледа</label>${roleSel}</div>
<div class="field"><label for="f-position">Позиция</label>${sel('position', ANCHORS.map((a) => [a, `${a} · ${POS_LABEL[a]}`]), ov.position ?? g.position, !can)}</div>
<div class="field"><label for="f-scale">Мащаб</label>${num('scale', ov.scale ?? g.scale, 0.5, 2, 0.05, !can)}</div>
<div class="field"><label for="f-opacity">Непрозрачност</label>${num('opacity', ov.opacity ?? g.primaryOpacity, 0.05, 0.6, 0.01, !can)}</div>
<div class="field"><label for="f-mode">Режим на цвета</label>${sel('mode', MODES.map((m) => [m, m === 'auto' ? 'автоматичен' : m === 'light' ? 'светъл' : 'тъмен']), ov.mode ?? g.mode, !can)}</div>
<div class="field"><label><input type="checkbox" name="secondary"${(ov.secondary ?? g.secondaryEnabled) ? ' checked' : ''}${can ? '' : ' disabled'}> Вторичен знак (вариант C)</label></div>
<div class="field"><label for="f-dx">Отместване по хоризонтала (%)</label>${num('dx', ov.dx ?? 0, -30, 30, 1, !can)}</div>
<div class="field"><label for="f-dy">Отместване по вертикала (%)</label>${num('dy', ov.dy ?? 0, -30, 30, 1, !can)}</div>
${can ? '<div class="btn-row"><button class="btn" type="submit">Запази</button><button class="btn secondary" type="button" data-reset>Върни към глобалните</button></div>' : '<p class="muted">Нямате право да променяте снимките.</p>'}
</form></section>`;
    return render(c, { title: 'Знак по снимка', active: 'media', body });
  });
  app.put(`${A}/recipes/:slug/media/:file/watermark`, async (c) => {
    const { slug, file } = c.req.param();
    const b = await json(c); if (!b || typeof b !== 'object' || !('override' in b)) return err(c, 400, 'Невалидна заявка.');
    const r = setOverride(ctx, slug, file, b.override, who(c).id);
    if (r.error) return err(c, r.status, r.error);
    ctx.audit(who(c).email, 'media.watermark', `${slug}/${file}`, JSON.stringify(r.override), c.get('ip'));
    return c.json({ ok: true, override: r.override });
  });
}
