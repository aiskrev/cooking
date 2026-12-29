// Общо оформление на страниците на администрацията (сървърно изобразяване, без вграден JavaScript – CSP позволява само 'self').
import { esc, jsonForHtml } from '../lib/util.mjs';
import { permissionsOf, requiredPermission } from '../lib/rbac.mjs';

// [адрес, текст, ключ, необходимо право (null = за всички)] – по групи (v5: по-кратко и по-лесно за намиране меню)
const NAV_GROUPS = [
  ['Съдържание', [
    ['/admin', 'Табло', 'dashboard', null],
    ['/admin/recipes', 'Рецепти', 'recipes', 'recipes.read'],
    ['/admin/recipes/new', 'Добави рецепта', 'new', 'recipes.write'],
    ['/admin/recipes/trash', 'Кошче за рецепти', 'recipetrash', 'recipes.read'],
    ['/admin/media', 'Медия', 'media', 'media.read'],
    ['/admin/media/trash', 'Кошче за снимки', 'trash', 'media.read'],
    ['/admin/translations', 'Преводи', 'translations', 'recipes.read'],
  ]],
  ['Подредба', [
    ['/admin/categories', 'Категории', 'categories', 'taxonomy.read'],
    ['/admin/cuisines', 'Кухни', 'cuisines', 'taxonomy.read'],
  ]],
  ['Публикуване', [
    ['/admin/workflow', 'Работен процес', 'workflow', 'recipes.read'],
    ['/admin/publish', 'Публикуване', 'publish', 'site.read'],
  ]],
  ['Общност', [
    ['/admin/comments', 'Коментари', 'comments', 'community.moderate'],
    ['/admin/ratings', 'Оценки', 'ratings', 'community.moderate'],
  ]],
  ['Проверки', [
    ['/admin/reports', 'Справки', 'reports', 'recipes.read'],
    ['/admin/trials', 'Кулинарни проби', 'trials', 'recipes.read'],
    ['/admin/seasons', 'Сезонен календар', 'seasons', 'recipes.read'],
    ['/admin/regions', 'Кулинарни области', 'regions', 'recipes.read'],
    ['/admin/quality', 'Контрол на качеството', 'quality', 'quality.read'],
    ['/admin/seo', 'SEO проверка', 'seo', 'recipes.read'],
    ['/admin/duplicates', 'Дубликати на снимки', 'duplicates', 'media.read'],
  ]],
  ['Система', [
    ['/admin/import', 'Внос и износ', 'import', 'recipes.write'],
    ['/admin/backups', 'Резервни копия', 'backups', 'backup.create'],
    ['/admin/site-settings', 'Настройки на сайта', 'site-settings', 'settings.read'],
    ['/admin/media-protection', 'Защита на медията', 'media-protection', 'settings.read'],
    ['/admin/users', 'Потребители', 'users', 'users.manage'],
    ['/admin/audit', 'Журнал', 'audit', 'audit.read'],
    ['/admin/settings', 'Настройки и сигурност', 'settings', null],
  ]],
];
const NAV = NAV_GROUPS.flatMap(([, items]) => items);
export { NAV };

/**
 * Един централен филтър: от готовата страница се махат действията, които сървърът ще откаже на тази роля. Изчислява се от СЪЩАТА таблица
 * на правата, по която се проверяват заявките, затова не може да се разминат. Сървърната проверка остава – това е само за интерфейса.
 */
export function gateByPermission(html, perms) {
  const may = (method, url) => {
    const need = requiredPermission(method, url.split(/[?#]/)[0]);
    return need === null || (need !== undefined && perms.has(need));
  };
  return String(html)
    .replace(/<button\b[^>]*?\sdata-api="(\/admin\/api\/[^"]*)"[^>]*>[\s\S]*?<\/button>/g, (m, url) => (may(/\sdata-method="DELETE"/.test(m) ? 'DELETE' : 'POST', url) ? m : ''))
    .replace(/<form\b[^>]*?\saction="(\/admin\/api\/[^"]*)"[^>]*>[\s\S]*?<\/form>/g, (m, url) => (may('POST', url) ? m : ''))
    .replace(/<a\b([^>]*?)\shref="(\/admin[^"]*)"([^>]*)>([\s\S]*?)<\/a>/g, (m, pre, url, post, inner) => {
      if (/^\/admin\/assets\//.test(url) || may('GET', url.replace(/&amp;/g, '&'))) return m;
      return /class="[^"]*\bbtn\b/.test(pre + post) ? '' : inner; // бутон-връзка изчезва; връзка в текст остава само като текст
    });
}

export function layout({ title, body, user, csrf, active, scripts = [], badges = {}, data = null, wide = false, perms = null }) {
  const item = ([href, label, key]) => {
    const n = badges[key];
    return `<li><a href="${href}"${active === key ? ' aria-current="page"' : ''}><span>${esc(label)}</span>${n ? `<span class="count" aria-label="${n} чакащи">${n}</span>` : ''}</a></li>`;
  };
  perms ??= permissionsOf(user);
  const allowed = ([, , , need]) => !need || perms.has(need);
  const nav = NAV_GROUPS.map(([group, items]) => {
    const vis = items.filter(allowed);
    return vis.length ? `<li class="nav-group"><span class="nav-h">${esc(group)}</span><ul class="nav">${vis.map(item).join('')}</ul></li>` : '';
  }).join('');
  return `<!doctype html>
<html lang="bg">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="csrf-token" content="${esc(csrf)}">
<title>${esc(title)} · Администрация</title>
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="stylesheet" href="/admin/assets/admin.css">
</head>
<body class="admin">
<a class="skip" href="#main">Към съдържанието</a>
<div class="shell">
  <aside class="side">
    <a class="brand" href="/admin">Модерна кухня с Мишлен щрих<small>Администрация</small></a>
    <button type="button" class="btn ghost small side-search" id="cmdk-open" aria-keyshortcuts="Control+K">Търсене… <kbd>Ctrl K</kbd></button>
    <nav aria-label="Администрация"><ul class="nav-groups">${nav}</ul></nav>
    <div class="side-foot">
      <a class="btn ghost small" href="/" target="_blank" rel="noopener">Към сайта ↗</a>
      <p class="muted small" style="margin:0">${esc(user.display_name)}<br>${esc(user.email)}</p>
      <form method="post" action="/admin/logout"><input type="hidden" name="_csrf" value="${esc(csrf)}"><button class="btn secondary small" type="submit">Изход</button></form>
    </div>
  </aside>
  <main id="main" class="content" tabindex="-1">
${gateByPermission(body, perms)}
  </main>
</div>
${data ? `<script type="application/json" id="page-data">${jsonForHtml(data)}</script>` : ''}
${scripts.map((s) => `<script type="module" src="${esc(s)}"></script>`).join('\n')}
</body>
</html>`;
}

export function loginLayout({ title, body, csrf = '' }) {
  return `<!doctype html>
<html lang="bg">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} · Администрация</title>
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="stylesheet" href="/admin/assets/admin.css">
</head>
<body class="admin login">
<main class="card login-card" id="main">
${body}
</main>
</body>
</html>`;
}

export const badge = (text, kind = '') => `<span class="badge${kind ? ' ' + kind : ''}">${esc(text)}</span>`;

export function pubBadge(p) {
  return p === 'published' ? badge('Публикувана', 'ok') : p === 'archived' ? badge('Архив') : badge('Чернова', 'warn');
}

export function notice(kind, html) { return `<div class="notice ${kind}" role="${kind === 'bad' ? 'alert' : 'status'}">${html}</div>`; }

export function stars(avg) {
  const full = Math.round(avg);
  return `<span class="stars" aria-hidden="true">${'★'.repeat(full)}${'☆'.repeat(5 - full)}</span>`;
}

/** Таблица от редове; празно състояние, когато няма данни. `label` е името за екранни четци; задава се, когато в страницата има таблици с еднакви колони. */
export function table(headers, rows, empty = 'Няма данни.', label = headers.filter((h) => !h.startsWith('~')).join(', ')) {
  if (!rows.length) return `<div class="empty">${esc(empty)}</div>`;
  return `<div class="tablewrap" tabindex="0" role="region" aria-label="Таблица: ${esc(label)} (превърта се настрани)"><table><thead><tr>${headers.map((h) => (h.startsWith('~') ? `<th scope="col"><span class="sr-only">${esc(h.slice(1))}</span></th>` : `<th scope="col">${esc(h)}</th>`)).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
