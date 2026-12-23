// Операции и справки: справки (§33), SEO проверка (§32), дубликати на снимки (§22), резервни копия (§35), внос/износ (§24).
import fs from 'node:fs';
import path from 'node:path';
import { bodyLimit } from 'hono/body-limit';
import { esc, fmtDate, plural } from '../lib/util.mjs';
import { layout, badge, notice, table } from '../views/ui.mjs';
import { permissionsOf } from '../lib/rbac.mjs';
import { commentCounts } from '../lib/community.mjs';
import { reports, seoAudit, scanHashes, duplicateGroups, acknowledgeDuplicate, unacknowledgeDuplicate } from '../lib/reports.mjs';
import { createBackup, verifyBackup, restoreContent, listBackups, BACKUP_NAME_RE } from '../lib/backup.mjs';
import { parseItems, planImport, commitImport, planZip, commitZip, CSV_TEMPLATE } from '../lib/importer.mjs';
import { readZip, groupEntries, ZipError } from '../lib/zipimport.mjs';
import { readRecipe, slugs, SLUG_RE } from '../lib/recipes.mjs';
import { runningJob } from '../lib/publish.mjs';
import { loadAll } from '../lib/reports.mjs';
import { FIELDS, flatten, saveSettings } from '../lib/sitesettings.mjs';
import { TRANSLATION_STATUS_LABELS } from '../lib/translations.mjs';
import { libraryItems, filterLibrary, sortLibrary, LIBRARY_SORTS, listTrash, restoreTrashed, purgeTrashed, PER_PAGE } from '../lib/library.mjs';

const mb = (n) => (n >= 1024 ** 3 ? (n / 1024 ** 3).toFixed(2) + ' GB' : n >= 1024 ** 2 ? (n / 1024 ** 2).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
const sha8 = (s) => s.slice(0, 12);

export function registerOps(app, ctx) {
  const A = '/admin/api';
  const render = (c, o) => c.html(layout({ user: c.get('user'), csrf: c.get('session').csrf_token, badges: { comments: commentCounts(ctx).pending || 0 }, perms: permissionsOf(c.get('user')), scripts: ['/admin/assets/admin.js', '/admin/assets/ops.js'], ...o }));
  const err = (c, status, error, extra = {}) => c.json({ error, ...extra }, status);
  const who = (c) => c.get('user');
  const json = async (c) => { try { return await c.req.json(); } catch { return null; } };
  const bar = (n, max) => `<span class="bar" style="display:inline-block;height:.6rem;width:${max ? Math.max(2, Math.round(160 * n / max)) : 0}px;background:var(--gold,#b8913f);border-radius:3px" aria-hidden="true"></span>`;
  const barTable = (title, rows, label = 'Рецепти') => { const max = Math.max(1, ...rows.map((r) => r.count)); return `<section class="card"><h2>${esc(title)}</h2>${table([title.split(' ').pop(), label, '~Диаграма'], rows.map((r) => [esc(r.name), r.count, bar(r.count, max)]), 'Няма данни.', title)}</section>`; };
  const list = (rows, empty) => (rows.length ? `<ul>${rows.slice(0, 40).map((r) => `<li><a href="/admin/recipes/${esc(r.slug)}/edit">${esc(r.title)}</a></li>`).join('')}</ul>${rows.length > 40 ? `<p class="muted small">… и още ${rows.length - 40}</p>` : ''}` : `<p class="muted">${esc(empty)}</p>`);

  // ---------- Справки ----------
  app.get('/admin/reports', (c) => {
    const R = reports(ctx);
    const t = R.totals, s = R.storage;
    const stat = (n, l) => `<div class="stat"><div class="n">${n}</div><div class="l">${esc(l)}</div></div>`;
    const body = `<div class="page-head"><h1>Справки</h1></div>
${notice('', '<strong>Какво е това:</strong> оперативни числа, изчислени от рецептите и базата в момента на отварянето. Това <strong>не са данни за посещаемост</strong> – такива не се събират и не се показват (виж „Анализ на трафика“ по-долу).')}
<section class="stats" aria-label="Обобщение">${stat(t.recipes, 'Рецепти')}${stat(t.published, 'Публикувани')}${stat(t.drafts, 'Чернови')}${stat(t.archived, 'В архив')}${stat(t.photos, 'Снимки')}${stat(R.completeness.average + ' %', 'Средна пълнота')}</section>
<div class="grid2">${barTable('Рецепти по категория', R.byCategory)}${barTable('Рецепти по кухня', R.byCuisine)}</div>
${barTable('Снимки на рецепта (разпределение)', R.imageBuckets)}
<section class="card"><h2>Най-много снимки</h2>${table(['Рецепта', 'Снимки'], R.topImages.map((r) => [`<a href="/admin/recipes/${esc(r.slug)}/edit">${esc(r.title)}</a>`, r.count]))}</section>
<section class="card"><h2>Рецепти без снимки (${R.noPhotos.length})</h2>${list(R.noPhotos, 'Всички рецепти имат снимки.')}</section>
<section class="card"><h2>Липсващ английски превод (${R.missingTranslations.length})</h2>${list(R.missingTranslations, 'Няма липсващи преводи.')}</section>
<section class="card"><h2>Остарял английски превод (${R.outdatedTranslations.length})</h2>${list(R.outdatedTranslations, 'Няма остарели преводи.')}</section>
<section class="card"><h2>Пълнота на съдържанието</h2><p class="muted small">Дял от 8 проверими условия (описание, снимки, заглавна снимка, alt, ≥3 стъпки, категория, време, публикуван превод). Най-непълни:</p>${table(['Рецепта', 'Пълнота', 'Липсва'], R.completeness.lowest.map((r) => [`<a href="/admin/recipes/${esc(r.slug)}/edit">${esc(r.title)}</a>`, r.score + ' %', esc(r.missing.join('; '))]))}</section>
<section class="card"><h2>Последно обновени</h2>${table(['Рецепта', 'Кога'], R.recent.map((r) => [`<a href="/admin/recipes/${esc(r.slug)}/edit">${esc(r.title)}</a>`, fmtDate(r.at)]))}</section>
<section class="card"><h2>Публикувания по месеци</h2>${table(['Месец', 'Версии'], R.publicationsByMonth.map((r) => [esc(r.name), r.count]), 'Още няма версии.')}</section>
<section class="card"><h2>Общност</h2><dl class="kv"><dt>Коментари общо</dt><dd>${R.community.comments}</dd><dt>Чакащи одобрение</dt><dd>${R.community.pending}</dd><dt>Приети оценки</dt><dd>${R.community.ratings}</dd></dl></section>
<section class="card"><h2>Заето място</h2><dl class="kv"><dt>Оригинали (по базата)</dt><dd>${mb(s.originalsBytesDb)}${s.quotaBytes ? ` от ${mb(s.quotaBytes)} (${Math.round(100 * s.originalsBytesDb / s.quotaBytes)} %)` : ''}</dd><dt>Папка с оригинали</dt><dd>${mb(s.originalsDirBytes)}</dd><dt>Съдържание (рецепти и снимки)</dt><dd>${mb(s.contentBytes)}</dd><dt>База данни</dt><dd>${mb(s.dbBytes)}</dd></dl></section>
<section class="card"><h2>Анализ на трафика</h2><p>${badge('Не е настроен')} Посещения, източници и популярност <strong>не се събират</strong> – няма вграден анализ и не е включена външна услуга. Числа за посещаемост не се показват, докато собственикът не одобри конкретна, съобразена с поверителността услуга.</p></section>`;
    return render(c, { title: 'Справки', active: 'reports', body });
  });

  // ---------- Преводи: опашка ----------
  app.get('/admin/translations', (c) => {
    const state = c.req.query('state') ?? '';
    const all = loadAll(ctx).filter((r) => !r.broken);
    const counts = Object.fromEntries(Object.keys(TRANSLATION_STATUS_LABELS).map((k) => [k, all.filter((r) => r.trState === k).length]));
    const rows = all.filter((r) => (state ? r.trState === state : r.trState !== 'published')).sort((a, b) => a.s.title.localeCompare(b.s.title, 'bg'));
    const tab = (k, l, n) => `<a class="btn small ${state === k ? '' : 'ghost'}" href="/admin/translations${k ? '?state=' + k : ''}">${esc(l)}${n != null ? ` (${n})` : ''}</a>`;
    const body = `<div class="page-head"><h1>Преводи (английски)</h1></div>
<nav class="btn-row" aria-label="Състояние на превода" style="flex-wrap:wrap">${tab('', 'Всички за работа', all.length - counts.published)}${Object.entries(TRANSLATION_STATUS_LABELS).map(([k, l]) => tab(k, l, counts[k])).join('')}</nav>
<section class="card">${table(['Рецепта', 'Състояние', '~Действия'], rows.slice(0, 300).map((r) => [esc(r.s.title), badge(TRANSLATION_STATUS_LABELS[r.trState], r.trState === 'published' ? 'ok' : r.trState === 'missing' ? '' : 'warn'), `<a class="btn small" href="/admin/recipes/${esc(r.slug)}/translation">Към превода</a>`]), 'Няма рецепти в това състояние.')}${rows.length > 300 ? `<p class="muted small">Показани са първите 300 от ${rows.length}.</p>` : ''}</section>`;
    return render(c, { title: 'Преводи', active: 'translations', body });
  });

  // ---------- SEO ----------
  app.get('/admin/seo', (c) => {
    const S = seoAudit(ctx);
    const lvl = { error: badge('Грешка', 'bad'), warn: badge('Предупреждение', 'warn'), info: badge('Информация') };
    const bad = S.rows.filter((r) => r.issues.some((i) => i.level !== 'info'));
    const body = `<div class="page-head"><h1>SEO проверка</h1></div>
${S.indexable ? notice('warn', 'Индексирането от търсачки е <strong>разрешено</strong> (INDEXABLE).') : notice('', 'Индексирането от търсачки е <strong>забранено</strong> (noindex). Тази страница само проверява; не променя политиката – това е решение на собственика.')}
<section class="stats"><div class="stat"><div class="n">${S.rows.length}</div><div class="l">Рецепти</div></div><div class="stat"><div class="n">${S.errors}</div><div class="l">Грешки</div></div><div class="stat"><div class="n">${S.warnings}</div><div class="l">Предупреждения</div></div><div class="stat"><div class="n">${S.clean}</div><div class="l">Без забележки</div></div></section>
<section class="card"><h2>Рецепти със забележки (${bad.length})</h2><p class="muted small">Проверяват се: повтарящи се заглавия, дължина на заглавие и описание, снимки и alt, наличие на английски превод (hreflang). Адресът на сайта: <code>${esc(S.siteUrl)}</code>. Рецептурните структурирани данни се проверяват при сглобяване (<code>scripts/check-schema.mjs</code>).</p>
${table(['Рецепта', 'Състояние', 'Забележки'], bad.slice(0, 200).map((r) => [`<a href="/admin/recipes/${esc(r.slug)}/edit">${esc(r.title || r.slug)}</a>`, esc(r.publication), `<ul class="plain">${r.issues.map((i) => `<li>${lvl[i.level]} ${esc(i.msg)}</li>`).join('')}</ul>`]), 'Няма забележки.')}
${bad.length > 200 ? `<p class="muted small">Показани са първите 200 от ${bad.length}.</p>` : ''}</section>`;
    return render(c, { title: 'SEO проверка', active: 'seo', body });
  });

  // ---------- Дубликати на снимки ----------
  app.get('/admin/duplicates', (c) => {
    const groups = duplicateGroups(ctx);
    const total = ctx.db.get('SELECT COUNT(*) n FROM media_hashes').n;
    const can = permissionsOf(c.get('user')).has('media.write');
    const open = groups.filter((g) => !g.acknowledged);
    const body = `<div class="page-head"><h1>Дубликати на снимки</h1>${can ? '<button type="button" class="btn" data-dup-scan>Сканирай снимките</button>' : ''}</div>
${notice('', 'Това е <strong>само справка</strong> (сух преглед). Нищо не се изтрива автоматично. Точните дубликати се намират по SHA-256 на файла; визуално сходни снимки (перцептивен хеш) не се търсят.')}
<p data-dup-progress class="muted" role="status">Хеширани снимки: <strong>${total}</strong>. ${total ? '' : 'Натиснете „Сканирай снимките“ – първото сканиране може да отнеме няколко минути.'}</p>
<section class="card"><h2>Точни дубликати (${open.length} групи за преглед, ${groups.length - open.length} потвърдени като умишлени)</h2>
${groups.length ? groups.map((g) => `<article class="card inner"><div class="meta"><code>${sha8(g.sha256)}…</code> · ${mb(g.size)} · ${g.files.length} копия ${g.sameRecipe ? badge('в една рецепта') : badge('в различни рецепти', 'warn')} ${g.acknowledged ? badge('Умишлен дубликат', 'ok') : ''}</div>
<div class="btn-row" style="flex-wrap:wrap">${g.files.map((f) => { const [s, ...rest] = f.split('/'); return `<a href="/admin/recipes/${esc(s)}/edit"><img class="thumb" loading="lazy" src="/admin/media/thumb/${esc(s)}/${esc(rest.join('/'))}" alt="${esc(f)}"></a>`; }).join('')}</div>
<ul>${g.files.map((f) => `<li><code>${esc(f)}</code></li>`).join('')}</ul>
${can ? (g.acknowledged ? `<button class="btn small ghost" data-api="${A}/duplicates/${g.sha256}/ack" data-method="DELETE">Върни за преглед</button>` : `<button class="btn small secondary" data-api="${A}/duplicates/${g.sha256}/ack" data-body='{"note":"умишлен дубликат"}'>Запази и двете (умишлен дубликат)</button>`) : ''}</article>`).join('') : '<div class="empty">Няма намерени точни дубликати (или още не е сканирано).</div>'}</section>`;
    return render(c, { title: 'Дубликати', active: 'duplicates', body });
  });
  app.post(`${A}/duplicates/scan`, (c) => c.json(scanHashes(ctx, { limit: 300 })));
  app.get(`${A}/duplicates`, (c) => c.json({ groups: duplicateGroups(ctx) }));
  app.post(`${A}/duplicates/:sha/ack`, async (c) => {
    const b = await json(c); const r = acknowledgeDuplicate(ctx, c.req.param('sha'), b?.note, who(c).email);
    if (r.error) return err(c, 404, r.error);
    ctx.audit(who(c).email, 'media.duplicate.ack', c.req.param('sha').slice(0, 12), null, c.get('ip')); return c.json(r);
  });
  app.delete(`${A}/duplicates/:sha/ack`, (c) => { unacknowledgeDuplicate(ctx, c.req.param('sha')); ctx.audit(who(c).email, 'media.duplicate.unack', c.req.param('sha').slice(0, 12), null, c.get('ip')); return c.json({ ok: true }); });

  // ---------- Резервни копия ----------
  app.get('/admin/backups', (c) => {
    const bk = listBackups(ctx);
    const perms = permissionsOf(c.get('user'));
    const kind = { full: 'Пълно', recovery: 'Възстановително', 'db-only': 'Само база' };
    const body = `<div class="page-head"><h1>Резервни копия</h1></div>
<section class="card"><h2>Ново копие</h2>
<form data-backup-form class="btn-row" style="align-items:center;flex-wrap:wrap">
  <label><input type="checkbox" name="withContent" checked> Рецепти, превод, таксономия и снимки на сайта</label>
  <label><input type="checkbox" name="withOriginals"> Оригинални снимки (по-голямо)</label>
  <button class="btn" type="submit">Направи копие</button></form>
<p class="muted small">Винаги се включват базата (оценки, коментари, потребители, ревизии) и ключът. Всеки файл се записва със SHA-256 в манифест; копието се проверява веднага след създаването. Копията са в частна папка на сървъра – не се достъпват по публичен адрес. <strong>За защита от загуба на сървъра копията трябва да се пазят и на друго място</strong> – това е действие на собственика (виж docs/admin/10).</p></section>
<section class="card"><h2>История</h2>${table(['Копие', 'Вид', 'Кога', 'Размер', 'Съдържа', '~Действия'], bk.map((b) => [
      `<code>${esc(b.name)}</code>`, esc(kind[b.kind]), fmtDate(b.at), mb(b.bytes),
      `${b.withContent ? 'рецепти' + (b.recipes != null ? ` (${b.recipes})` : '') : ''}${b.withContent && b.withOriginals ? ', ' : ''}${b.withOriginals ? 'оригинали' : ''}${!b.withContent && !b.withOriginals ? 'само база' : ''}`,
      `<div class="btn-row">${b.kind === 'db-only' ? '' : `<button class="btn small ghost" data-backup-verify="${esc(b.name)}">Провери цялостта</button>`}${perms.has('backup.restore') && b.withContent ? `<button class="btn small danger" data-backup-restore="${esc(b.name)}">Върни рецептите…</button>` : ''}</div>`,
    ]), 'Още няма копия.')}</section>
${perms.has('backup.restore') ? `<section class="card"><h2>Възстановяване</h2><p>„Върни рецептите“ заменя <strong>рецептите, превода, таксономията и снимките на сайта</strong> с тези от копието. Преди това автоматично се прави възстановително копие на сегашното състояние (виж реда „Възстановително“). Базата (потребители, оценки, коментари) <strong>не се възстановява от тук</strong> – това става от командния ред при спрян сървър: <code>cms:cli restore &lt;папка&gt;</code>. Препоръчително е възстановяването да се изпробва първо в тестова среда.</p></section>` : ''}`;
    return render(c, { title: 'Резервни копия', active: 'backups', body });
  });
  app.post(`${A}/backups`, async (c) => {
    const b = (await json(c)) ?? {};
    const r = createBackup(ctx, { withContent: !!b.withContent, withOriginals: !!b.withOriginals });
    const v = verifyBackup(r.dir);
    ctx.audit(who(c).email, 'backup.create', path.basename(r.dir), JSON.stringify({ content: !!b.withContent, originals: !!b.withOriginals, ok: v.ok }), c.get('ip'));
    return c.json({ ok: v.ok, name: path.basename(r.dir), problems: v.problems }, v.ok ? 201 : 500);
  });
  app.post(`${A}/backups/:name/verify`, (c) => {
    const n = c.req.param('name'); if (!BACKUP_NAME_RE.test(n)) return err(c, 404, 'Копието не е намерено.');
    const dir = path.join(ctx.paths.backups, n); if (!fs.existsSync(dir)) return err(c, 404, 'Копието не е намерено.');
    const v = verifyBackup(dir);
    ctx.audit(who(c).email, 'backup.verify', n, String(v.ok), c.get('ip'));
    return c.json({ ok: v.ok, problems: v.problems });
  });
  app.post(`${A}/backups/:name/restore-content`, async (c) => {
    const n = c.req.param('name'); const b = (await json(c)) ?? {};
    if (!BACKUP_NAME_RE.test(n) || !fs.existsSync(path.join(ctx.paths.backups, n))) return err(c, 404, 'Копието не е намерено.');
    if (b.confirm !== n) return err(c, 400, 'Потвърждението не съвпада с името на копието.');
    if (runningJob(ctx)) return err(c, 409, 'Тече публикуване на сайта – изчакайте го да приключи.');
    try {
      const r = restoreContent(ctx, path.join(ctx.paths.backups, n));
      ctx.audit(who(c).email, 'backup.restore.content', n, path.basename(r.recovery), c.get('ip'));
      return c.json({ ok: true, recovery: path.basename(r.recovery) });
    } catch (e) { return err(c, 422, String(e.message)); }
  });

  // ---------- Внос / износ ----------
  app.get('/admin/import', (c) => {
    const body = `<div class="page-head"><h1>Внос и износ</h1></div>
<section class="card"><h2>Внос на рецепти</h2>
${notice('', 'Внесените рецепти <strong>винаги са чернови</strong> – нищо не се публикува автоматично, а рецепти със същия адрес <strong>не се презаписват</strong>. Първо се прави сух преглед, после – запис. <strong>Снимки не се внасят</strong> (качват се след това от галерията); ZIP пакети със снимки – в отделния раздел по-долу.')}
<form data-import-form>
  <div class="field"><label for="fmt">Формат</label><select id="fmt" name="format"><option value="json">JSON</option><option value="csv">CSV</option><option value="md">Markdown (frontmatter)</option></select></div>
  <div class="field"><label for="file">Файл</label><input id="file" type="file" accept=".json,.csv,.md,.txt,text/*,application/json"></div>
  <div class="field"><label for="txt">…или поставете текста</label><textarea id="txt" name="text" rows="8" spellcheck="false"></textarea></div>
  <div class="btn-row"><button class="btn secondary" type="submit" data-mode="dry">Сух преглед</button><button class="btn" type="submit" data-mode="commit" disabled>Внеси като чернови</button></div>
</form><div data-import-result aria-live="polite"></div>
<p><a href="${A}/import/template.csv" download>Свали шаблон (CSV)</a></p></section>
<section class="card"><h2>ZIP пакет с рецепти и снимки</h2>
<p class="muted">Структура: за всяка рецепта папка <code>&lt;адрес&gt;/</code> с <code>recipe.json</code> (<code>{"data":{…},"body":"…","order":["02.jpg","01.jpg"],"cover":"01.jpg"}</code>) или <code>index.md</code>, и снимки в <code>photos/</code> (или направо в папката). Без <code>order</code> снимките се подреждат по име на файла – редът се коригира визуално след внос. Папка само със снимки <strong>не</strong> създава рецепта (не се измислят данни за ястието). Допустими: JPEG, PNG, WebP, AVIF; до 25 MB на снимка, до 150 MB архив.</p>
<form data-zip-form><div class="field"><label for="zipf">ZIP файл</label><input id="zipf" type="file" accept=".zip,application/zip"></div>
<div class="btn-row"><button class="btn secondary" type="submit" data-mode="dry">Сух преглед</button><button class="btn" type="submit" data-mode="commit" disabled>Внеси като чернови</button></div></form><div data-zip-result aria-live="polite"></div></section>
<section class="card"><h2>Износ</h2><p>Свалете всички рецепти (само български текст и метаданни, без снимките) като един JSON файл – подходящ за внос обратно или за преглед.</p>
<p><a class="btn secondary" href="${A}/export/recipes.json" download>Свали всички рецепти (JSON)</a></p>
<p class="muted small">Отделна рецепта: <code>${A}/recipes/&lt;адрес&gt;/export</code>.За пълно копие със снимки – <a href="/admin/backups">Резервни копия</a>.</p></section>`;
    return render(c, { title: 'Внос и износ', active: 'import', body });
  });
  app.get(`${A}/import/template.csv`, (c) => c.body('﻿' + CSV_TEMPLATE, 200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="recipes-template.csv"', 'cache-control': 'no-store' }));
  const exportOne = (slug) => { const r = readRecipe(ctx, slug); return r && !r.error ? { slug, data: r.data, body: r.body } : null; };
  app.get(`${A}/recipes/:slug/export`, (c) => {
    const slug = c.req.param('slug'); const e = SLUG_RE.test(slug) ? exportOne(slug) : null;
    if (!e) return err(c, 404, 'Рецептата не е намерена.');
    return c.body(JSON.stringify(e, null, 1), 200, { 'content-type': 'application/json; charset=utf-8', 'content-disposition': `attachment; filename="${slug}.json"`, 'cache-control': 'no-store' });
  });
  app.get(`${A}/export/recipes.json`, (c) => {
    const all = slugs(ctx).map(exportOne).filter(Boolean);
    ctx.audit(who(c).email, 'recipes.export', null, String(all.length), c.get('ip'));
    return c.body(JSON.stringify({ exportedAt: new Date().toISOString(), count: all.length, recipes: all }), 200, { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="recipes.json"', 'cache-control': 'no-store' });
  });
  app.post(`${A}/import`, bodyLimit({ maxSize: 5 * 1024 * 1024, onError: (c) => err(c, 413, 'Файлът е твърде голям (до 4 MB).') }), async (c) => {
    const b = await json(c);
    if (!b) return err(c, 400, 'Невалидна заявка.');
    if (runningJob(ctx)) return err(c, 409, 'Тече публикуване на сайта – изчакайте го да приключи.');
    let items; try { items = parseItems(b.format, b.text); } catch (e) { return err(c, 422, String(e.message)); }
    if (b.dryRun !== false) return c.json({ dryRun: true, plan: planImport(ctx, items) });
    const r = commitImport(ctx, items, { userId: who(c).id, actor: who(c).email, ip: c.get('ip') });
    return c.json({ dryRun: false, plan: r.plan, created: r.created }, 201);
  });

  app.post(`${A}/import/zip`, bodyLimit({ maxSize: ctx.config.upload.maxBatchBytes + 1024 * 1024, onError: (c) => err(c, 413, 'Архивът е твърде голям.') }), async (c) => {
    if (!permissionsOf(who(c)).has('media.write')) return err(c, 403, 'Нямате право да качвате снимки.');
    if (runningJob(ctx)) return err(c, 409, 'Тече публикуване на сайта – изчакайте го да приключи.');
    const form = await c.req.parseBody();
    const f = form.file;
    if (!f || typeof f !== 'object' || !('arrayBuffer' in f)) return err(c, 400, 'Изберете ZIP файл.');
    let groups;
    try { groups = groupEntries(readZip(Buffer.from(await f.arrayBuffer()), { maxEntryBytes: ctx.config.upload.maxFileBytes })); } catch (e) { if (e instanceof ZipError) return err(c, 422, e.message); throw e; }
    if (!groups.length) return err(c, 422, 'В архива няма рецепти или снимки.');
    if (groups.length > 100) return err(c, 422, 'Най-много 100 рецепти в един архив.');
    if (form.dryRun !== '0') return c.json({ dryRun: true, plan: await planZip(ctx, groups) });
    const r = await commitZip(ctx, groups, { userId: who(c).id, actor: who(c).email, ip: c.get('ip') });
    return c.json({ dryRun: false, plan: r.plan, created: r.created }, 201);
  });

  // ---------- Настройки на сайта ----------
  app.get('/admin/site-settings', (c) => {
    const v = flatten(ctx), can = permissionsOf(c.get('user')).has('settings.write');
    const body = `<div class="page-head"><h1>Настройки на сайта</h1></div>
${notice('', 'Само обикновен текст. Празно поле = стойността по подразбиране от кода. Промените се виждат на публичния сайт <strong>след следващото публикуване</strong> (не се броят в „чакащи промени“). Тайни, HTML и код не се приемат тук.')}
<section class="card"><form data-site-settings style="max-width:720px">${FIELDS.map((f, i) => `<div class="field"><label for="ss${i}">${esc(f.label)} <span class="muted small">(до ${f.max} знака)</span></label>${f.long ? `<textarea id="ss${i}" name="${f.key}" maxlength="${f.max}" rows="3"${can ? '' : ' disabled'}>${esc(v[f.key])}</textarea>` : `<input id="ss${i}" name="${f.key}" maxlength="${f.max}" value="${esc(v[f.key])}"${can ? '' : ' disabled'}>`}</div>`).join('')}
${can ? '<button class="btn" type="submit">Запази</button>' : '<p class="muted">Нямате право да променяте настройките.</p>'}</form></section>
<section class="card"><h2>Какво не е тук</h2><p class="muted">Лого и фавикон, навигация, социални връзки, контактни данни, начална страница и стойности по подразбиране за страниците не се редактират от интерфейса – в сайта те не са поставени на едно място и промяната им би изисквала промяна на шаблоните. Индексирането (<code>INDEXABLE</code>), ключове и пароли са настройки на сървъра и не се виждат тук.</p></section>`;
    return render(c, { title: 'Настройки на сайта', active: 'site-settings', body });
  });
  app.put(`${A}/site-settings`, async (c) => {
    const b = await json(c); if (!b || typeof b !== 'object') return err(c, 400, 'Невалидна заявка.');
    const before = flatten(ctx);
    const r = saveSettings(ctx, b);
    if (r.error) return err(c, r.status, r.error);
    const after = flatten(ctx);
    ctx.audit(who(c).email, 'site.settings', null, JSON.stringify(Object.fromEntries(r.changed.map((k) => [k, { from: before[k].slice(0, 60), to: after[k].slice(0, 60) }]))), c.get('ip'));
    return c.json({ ok: true, changed: r.changed });
  });

  // ---------- Медийна библиотека (§29: работно място за медията) ----------
  app.get('/admin/media/library', (c) => {
    const q = c.req.query();
    const dupes = duplicateGroups(ctx);
    const all = libraryItems(ctx, { dupes });
    const f = { q: q.q ?? '', category: q.category ?? '', cuisine: q.cuisine ?? '', ext: q.ext ?? '', flag: q.flag ?? '', since: q.since ?? '' };
    const sort = LIBRARY_SORTS[q.sort] ? q.sort : 'recipe';
    const view = q.view === 'list' ? 'list' : 'grid';
    const large = q.size === 'l';
    const items = sortLibrary(filterLibrary(all, f), sort);
    const pages = Math.max(1, Math.ceil(items.length / PER_PAGE));
    const page = Math.min(pages, Math.max(1, parseInt(q.page, 10) || 1));
    const slice = items.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    const canWrite = permissionsOf(c.get('user')).has('media.write');
    const titles = new Map(all.map((i) => [i.slug, i.title]));
    const cats = [...new Set(all.map((i) => i.category).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'bg'));
    const cuisines = [...new Map(all.flatMap((i) => i.cuisines).map((cu) => [cu.id, cu.name])).entries()].sort((x, y) => x[1].localeCompare(y[1], 'bg'));
    const exts = [...new Set(all.map((i) => i.ext))].sort();
    const sel = (name, label, val, opts) => `<label class="small">${label}<br><select name="${name}">${opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${val === v ? ' selected' : ''}>${esc(l)}</option>`; }).join('')}</select></label>`;
    const flags = [['', 'Всички'], ['cover', 'Заглавни'], ['step', 'Към стъпка'], ['plain', 'Само в галерията'], ['orphan', 'Без описание в рецептата (несвързани)'], ['dup', 'Дублирани (същото съдържание)'], ['noalt', 'Без описание (alt)'], ['placeholder', 'Чакат описание'], ['archived', 'В архивирани рецепти'], ['draft', 'В чернови']];
    const params = (over) => { const o = { ...f, sort, view, ...(large ? { size: 'l' } : {}), ...over }; return '/admin/media/library?' + new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)); };
    const trashN = listTrash(ctx).length;
    const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB');
    const day = (ms) => (ms ? fmtDate(ms) : '—');
    const roles = (i) => `${i.isCover ? badge('Заглавна', 'ok') : ''}${i.roleHero ? badge('Герой', 'info') : ''}${i.roleSocial ? badge('Социална', 'info') : ''}${i.step ? badge('Стъпка ' + i.step, 'info') : ''}${i.orphan ? badge('Несвързана', 'warn') : ''}${i.dup ? badge('Дубликат', 'warn') : ''}${i.noAlt ? badge('Без alt', 'bad') : i.placeholder ? badge('Чака alt', 'warn') : ''}${i.publication !== 'published' ? badge(i.publication === 'draft' ? 'Чернова' : 'Архив') : ''}`;
    const assoc = (i) => `<a href="/admin/recipes/${esc(i.slug)}/edit#photos" class="lib-open">${esc(i.title)}</a>${i.alsoIn.length ? `<br><span class="muted">Също в: ${i.alsoIn.map((sl) => `<a href="/admin/recipes/${esc(sl)}/edit#photos">${esc(titles.get(sl) ?? sl)}</a>`).join(', ')}</span>` : ''}`;
    const details = (i) => `<details class="lib-details"><summary>Технически данни</summary><dl class="small">
<dt>Файл</dt><dd><code>${esc(i.file)}</code></dd><dt>Формат</dt><dd>${esc(i.ext.toUpperCase())}</dd><dt>Размер</dt><dd>${kb(i.bytes)}</dd><dt>Променен</dt><dd>${day(i.mtime)}</dd>
<dt>Рецепта</dt><dd><code>${esc(i.slug)}</code></dd>${i.cuisines.length ? `<dt>Кухня</dt><dd>${i.cuisines.map((cu) => esc(cu.name)).join(', ')}</dd>` : ''}${i.category ? `<dt>Категория</dt><dd>${esc(i.category)}</dd>` : ''}${i.stage ? `<dt>Етап</dt><dd>${esc(i.stage)}</dd>` : ''}${i.alt && !i.placeholder ? `<dt>Описание</dt><dd>${esc(i.alt.slice(0, 160))}</dd>` : ''}</dl></details>`;
    const chk = (i) => (canWrite ? `<label class="lib-sel"><input type="checkbox" class="lib-chk" data-slug="${esc(i.slug)}" data-file="${esc(i.file)}" aria-label="Избери ${esc(i.file)} от ${esc(i.title)}"></label>` : '');
    const thumb = (i, cls = '') => `<img loading="lazy" class="${cls}" src="/admin/media/thumb/${esc(i.slug)}/${esc(i.file)}" alt="${esc(i.alt && !i.placeholder ? i.alt : i.file)}">`;
    const grid = `<ul class="lib-grid${large ? ' large' : ''}" id="lib-items">${slice.map((i) => `<li class="lib-card card">${chk(i)}<a href="/admin/recipes/${esc(i.slug)}/edit#photos" tabindex="-1" aria-hidden="true">${thumb(i)}</a>
<div class="small"><strong>${assoc(i)}</strong><br><span class="muted">${esc(i.file)}</span><div>${roles(i)}</div>${details(i)}</div></li>`).join('')}</ul>`;
    const list = `<table class="lib-table" id="lib-items"><thead><tr>${canWrite ? '<th scope="col"><span class="sr-only">Избор</span></th>' : ''}<th scope="col">Снимка</th><th scope="col">Файл</th><th scope="col">Рецепта</th><th scope="col">Роли</th><th scope="col">Размер</th><th scope="col">Променен</th><th scope="col">Подробно</th></tr></thead><tbody>
${slice.map((i) => `<tr>${canWrite ? `<td>${chk(i)}</td>` : ''}<td>${thumb(i, 'lib-mini')}</td><td><code>${esc(i.file)}</code></td><td class="small">${assoc(i)}</td><td>${roles(i)}</td><td>${kb(i.bytes)}</td><td>${day(i.mtime)}</td><td>${details(i)}</td></tr>`).join('')}</tbody></table>`;
    const recipeOpts = canWrite ? [...titles.entries()].map(([sl, t]) => `<option value="${esc(sl)}">${esc(t)}</option>`).join('') : '';
    const body = `<div class="page-head"><h1>Медийна библиотека</h1><div class="btn-row"><a class="btn secondary" href="/admin/media">По рецепти</a><a class="btn secondary" href="/admin/duplicates">Дубликати</a><a class="btn secondary" href="/admin/media/trash">Изтрити (кошче: ${trashN})</a></div></div>
<form method="get" class="lib-filters" role="search"><label class="small">Търсене<br><input type="search" name="q" value="${esc(f.q)}" placeholder="Рецепта или файл"></label>
${sel('category', 'Категория', f.category, [['', 'Всички'], ...cats])}${sel('cuisine', 'Кухня', f.cuisine, [['', 'Всички'], ...cuisines])}${sel('since', 'Качена/променена', f.since, [['', 'По всяко време'], ['7', 'Последните 7 дни'], ['30', 'Последните 30 дни'], ['365', 'Последната година']])}
${sel('ext', 'Формат', f.ext, [['', 'Всички'], ...exts])}${sel('flag', 'Роля / състояние', f.flag, flags)}${sel('sort', 'Подредба', sort, Object.entries(LIBRARY_SORTS))}
<input type="hidden" name="view" value="${view}">${large ? '<input type="hidden" name="size" value="l">' : ''}<button class="btn" type="submit">Филтрирай</button>${Object.values(f).some(Boolean) ? '<a class="btn ghost" href="/admin/media/library">Изчисти</a>' : ''}</form>
<div class="btn-row lib-views" role="group" aria-label="Изглед"><a class="btn small ${view === 'grid' ? '' : 'ghost'}" href="${esc(params({ view: 'grid', page: '' }))}"${view === 'grid' ? ' aria-current="true"' : ''}>Мрежа</a><a class="btn small ${view === 'list' ? '' : 'ghost'}" href="${esc(params({ view: 'list', page: '' }))}"${view === 'list' ? ' aria-current="true"' : ''}>Списък</a>${view === 'grid' ? `<a class="btn small ghost" href="${esc(params({ size: large ? '' : 'l', page: '' }))}">${large ? 'Нормални миниатюри' : 'Големи миниатюри'}</a>` : ''}</div>
<p class="muted" role="status">${plural(items.length, 'снимка', 'снимки')} от общо ${all.length}. Страница ${page} от ${pages}.</p>
${canWrite && slice.length ? `<div class="gal-selbar lib-bar" role="toolbar" aria-label="Действия с избраните снимки"><button type="button" class="btn small ghost" id="lib-all">Избери всички на страницата</button><strong id="lib-count" role="status">Избрани: 0</strong>
<label class="small" for="lib-target">В рецепта:</label><input id="lib-target" list="lib-recipes" placeholder="заглавие или адрес" autocomplete="off"><datalist id="lib-recipes">${recipeOpts}</datalist>
<button type="button" class="btn small" id="lib-move" disabled>Премести</button><button type="button" class="btn small secondary" id="lib-copy" disabled>Копирай</button></div>` : ''}
${items.length ? (view === 'list' ? list : grid) : '<div class="empty">Няма снимки по тези филтри.</div>'}
${pages > 1 ? `<nav class="pager" aria-label="Страници">${page > 1 ? `<a class="btn small ghost" href="${esc(params({ page: String(page - 1) }))}">← Назад</a>` : ''}<span class="muted">Страница ${page} от ${pages}</span>${page < pages ? `<a class="btn small ghost" href="${esc(params({ page: String(page + 1) }))}">Напред →</a>` : ''}</nav>` : ''}`;
    return render(c, { title: 'Медийна библиотека', active: 'media', body, scripts: ['/admin/assets/admin.js', '/admin/assets/ops.js', '/admin/assets/library.js'] });
  });

  // ---------- Кошче за снимки ----------
  app.get('/admin/media/trash', (c) => {
    const items = listTrash(ctx);
    const perms = permissionsOf(c.get('user'));
    const users = new Map(ctx.db.all('SELECT id, display_name, email FROM admin_users').map((u) => [u.id, u.display_name || u.email]));
    const roleName = { cover: 'Беше заглавна', hero: 'Беше герой', social: 'Беше социална' };
    const canRestore = perms.has('media.write'), canPurge = perms.has('recipes.delete');
    // предложено правило за срок на пазене (30 дни по подразбиране); само се показва – автоматично изтриване НЯМА
    const keepDays = Math.max(1, Number(process.env.TRASH_RETENTION_DAYS) || 30);
    const left = (at) => Math.ceil((at + keepDays * 864e5 - Date.now()) / 864e5);
    const cards = items.map((i) => {
      const key = esc(JSON.stringify({ slug: i.slug, name: i.name }));
      const search = esc(`${i.title} ${i.slug} ${i.file} ${i.originalName ?? ''} ${i.alt}`.toLowerCase());
      const d = left(i.at);
      return `<li class="tcard" data-item='${key}' data-search="${search}">
<label class="tsel"><input type="checkbox" class="tchk" aria-label="Избери ${esc(i.file)}"${i.recipeExists || canPurge || canRestore ? '' : ' disabled'}></label>
<img loading="lazy" src="/admin/media/trash-thumb/${esc(i.slug)}/${esc(i.name)}" alt="${esc(i.alt || i.file)}">
<div class="small"><strong>${i.recipeExists ? `<a href="/admin/recipes/${esc(i.slug)}/edit#photos">${esc(i.title || i.slug)}</a>` : `${esc(i.slug)} ${badge('рецептата я няма', 'bad')}`}</strong><br>
${i.alt ? `<span>${esc(i.alt.slice(0, 90))}</span><br>` : ''}<span class="muted">Файл: ${esc(i.originalName ?? i.file)}${i.originalName && i.originalName !== i.file ? ` <span title="Име в рецептата">(${esc(i.file)})</span>` : ''}</span><br>
<span class="muted">Изтрита ${fmtDate(i.at)}${i.by != null && users.has(i.by) ? ` от ${esc(users.get(i.by))}` : ''} · ${mb(i.bytes)}${i.position ? ` · беше № ${i.position}` : ''}</span><br>
<span class="muted">${i.recipeExists ? 'Може да се върне' : 'Рецептата я няма – може да се върне само в друга рецепта'} · ${d > 0 ? `срок за пазене: още ${plural(d, 'ден', 'дни')}` : 'срокът за пазене е изтекъл (не се изтрива автоматично)'}</span><br>
${i.roles.map((r) => badge(roleName[r] ?? r, 'info')).join('')}${i.steps.length ? badge('Стъпка ' + i.steps.join(', '), 'info') : ''}${i.file.startsWith('replaced-') ? badge('Стара версия (заменена)', 'info') : i.hasNote ? '' : badge('стар запис – без описание', 'warn')}</div>
<div class="btn-row">${canRestore && i.recipeExists ? `<button class="btn small" data-api="${A}/media/trash/restore" data-body='${key}'>Върни</button>` : ''}${canPurge ? `<button class="btn small danger" data-api="${A}/media/trash" data-method="DELETE" data-body='${key}' data-confirm="Да се изтрие ли окончателно „${esc(i.file)}“? Това не може да се върне.">Изтрий окончателно</button>` : ''}</div></li>`;
    }).join('');
    const recipeOpts = canRestore ? slugs(ctx).map((sl) => { const rr = readRecipe(ctx, sl); return `<option value="${esc(sl)}">${esc(rr && !rr.error ? rr.data.title ?? sl : sl)}</option>`; }).join('') : '';
    const body = `<div class="page-head"><h1>Кошче за снимки</h1><div class="btn-row"><a class="btn secondary" href="/admin/media/library">← Библиотека</a></div></div>
${notice('', 'Изтритите от галерията снимки се пазят тук. „Върни“ слага снимката обратно на старото ѝ място в рецептата – с описанието, подписа и връзката със стъпката, ако не са заети междувременно. За стари записи (отпреди бележките) описанието е временно и трябва да се попълни. Окончателното изтриване е необратимо и е позволено само на роли с право за изтриване.')}
<p class="muted small">Правило за пазене (предложение): снимките стоят в кошчето поне ${plural(keepDays, 'ден', 'дни')}. Автоматично изтриване не е включено – кошчето се чисти само ръчно, след решение на собственика.</p>
${items.length ? `<div class="gal-selbar trash-bar" role="toolbar" aria-label="Действия с кошчето">
<input type="search" id="trash-q" placeholder="Търсене по рецепта, файл или описание" aria-label="Търсене в кошчето">
<button type="button" class="btn small ghost" id="trash-all">Избери всички видими</button>
<strong id="trash-count" role="status">Избрани: 0</strong>
${canRestore ? '<button type="button" class="btn small" id="trash-restore" disabled>Върни избраните</button>' : ''}
${canPurge ? '<button type="button" class="btn small danger" id="trash-purge" disabled>Изтрий окончателно избраните</button>' : ''}
</div>
${canRestore ? `<div class="btn-row trash-other" role="group" aria-label="Връщане в друга рецепта" style="flex-wrap:wrap;align-items:center;margin:.4rem 0">
<label for="trash-target" class="small">Върни избраните в друга рецепта:</label>
<input id="trash-target" list="trash-recipes" placeholder="Започнете да пишете заглавие или адрес" autocomplete="off" style="min-width:18rem">
<datalist id="trash-recipes">${recipeOpts}</datalist>
<button type="button" class="btn small secondary" id="trash-restore-other" disabled>Върни в тази рецепта</button>
<span class="muted small">Снимката отива последна в галерията с описанието си; ролята (заглавна) и връзката със стъпка не се пренасят. Ако името е заето, получава ново име – нищо не се презаписва.</span></div>` : ''}
<p class="muted small" role="status" id="trash-total">${plural(items.length, 'снимка', 'снимки')} в кошчето.</p>
<ul class="tgrid" id="trash-grid">${cards}</ul>` : '<div class="empty">Кошчето е празно.</div>'}`;
    return render(c, { title: 'Кошче', active: 'trash', body, scripts: ['/admin/assets/admin.js', '/admin/assets/ops.js', '/admin/assets/trash.js'] });
  });
  app.post(`${A}/media/trash/restore`, async (c) => {
    const b = await json(c); if (!b) return err(c, 400, 'Невалидна заявка.');
    if (runningJob(ctx)) return err(c, 409, 'Тече публикуване на сайта – изчакайте го да приключи.');
    const target = typeof b.target === 'string' ? b.target.trim() : '';
    const r = restoreTrashed(ctx, String(b.slug ?? ''), String(b.name ?? ''), who(c).id, { target });
    if (r.error) return err(c, r.status, r.error);
    ctx.audit(who(c).email, 'media.restore', `${r.slug}/${r.file}`, target ? JSON.stringify({ from: b.slug, into: target }) : null, c.get('ip')); return c.json(r);
  });
  app.delete(`${A}/media/trash`, async (c) => {
    const b = await json(c); if (!b) return err(c, 400, 'Невалидна заявка.');
    const r = purgeTrashed(ctx, String(b.slug ?? ''), String(b.name ?? ''));
    if (r.error) return err(c, r.status, r.error);
    ctx.audit(who(c).email, 'media.purge', `${b.slug}/${b.name}`, null, c.get('ip')); return c.json(r);
  });
}
