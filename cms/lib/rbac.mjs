// Роли и права на администраторите (RBAC). Проверката е на сървъра за всяка заявка към /admin/** (виж app.mjs);
// скритите бутони в интерфейса са само удобство. Правилото по подразбиране е „отказ“: път без запис в ROUTES е недостъпен.
//
// Права (permissions):
//   recipes.read      четене на рецепти, чернови, ревизии, преглед
//   recipes.write     създаване и редакция на рецепти (без смяна на състоянието „публикувана“)
//   recipes.publish   публикуване/връщане в чернова/архивиране на отделна рецепта (смяна на състоянието)
//   recipes.delete    преместване на рецепта в кошчето (възстановимо) и връщане от кошчето
//   recipes.purge     окончателно изтриване на рецепта от кошчето (само собственик)
//   media.read        преглед на медийната библиотека
//   media.write       качване, подреждане, роли, изрязване, изтриване на снимки
//   translations.write  редакция на английския превод и на описанията на снимките (alt) в превода
//   taxonomy.read / taxonomy.write   категории, етикети, начини на готвене, кухни
//   site.read         преглед на състоянието на публикуването
//   site.publish      сглобяване и включване на нова версия на сайта; връщане към предишна
//   community.moderate  коментари и оценки
//   audit.read        журнал на действията
//   backup.create     резервно копие на базата
//   backup.restore    възстановяване на рецептите от копие (с потвърждение; базата – само чрез командния ред)
//   users.manage      потребители и роли на администрацията, прекратяване на чужди сесии
//   settings.read     системни настройки (без тайни)
//   settings.write    настройки на сайта (име, описание, автор)
//   quality.read      контрол на качеството: проблеми, история, сравнение, износ
//   quality.run       пускане и прекратяване на проверка (само чете съдържанието)
export const ROLES = {
  owner: 'Собственик',
  admin: 'Администратор',
  editor: 'Редактор',
  translator: 'Преводач',
  moderator: 'Модератор',
  viewer: 'Наблюдател (само четене)',
};

const ALL = [
  'recipes.read', 'recipes.write', 'recipes.publish', 'recipes.delete', 'recipes.purge', 'media.read', 'media.write', 'translations.write',
  'taxonomy.read', 'taxonomy.write', 'site.read', 'site.publish', 'community.moderate', 'audit.read', 'backup.create',
  'backup.restore', 'users.manage', 'settings.read', 'settings.write', 'quality.read', 'quality.run',
];

export const ROLE_PERMISSIONS = {
  owner: ALL,
  // администраторът управлява съдържанието и сайта; потребителите и възстановяването са само на собственика
  admin: ALL.filter((p) => !['users.manage', 'backup.restore', 'recipes.purge'].includes(p)),
  // редакторът създава и редактира; публикуването (на рецепта и на сайта) се дава поотделно чрез can_publish
  editor: ['recipes.read', 'recipes.write', 'media.read', 'media.write', 'translations.write', 'taxonomy.read', 'site.read', 'quality.read'],
  translator: ['recipes.read', 'media.read', 'translations.write', 'taxonomy.read', 'site.read', 'quality.read'],
  moderator: ['community.moderate', 'site.read'],
  viewer: ['recipes.read', 'media.read', 'taxonomy.read', 'site.read', 'audit.read', 'settings.read', 'quality.read'],
};

/** Правата на потребителя: от ролята, плюс правото за публикуване, ако е дадено поотделно. */
export function permissionsOf(user) {
  if (!user || user.status === 'disabled') return new Set();
  const set = new Set(ROLE_PERMISSIONS[user.role] ?? []);
  if (user.can_publish && ['editor', 'translator'].includes(user.role)) { set.add('recipes.publish'); set.add('site.publish'); }
  return set;
}
export const can = (user, perm) => permissionsOf(user).has(perm);

// ---- Таблица на маршрутите: [метод, регулярен израз за пътя, право]. null = достатъчна е валидна сесия (само за себе си). ----
// Редът е важен: първото съвпадение печели.
const R = (method, re, perm) => ({ method, re, perm });
export const ROUTES = [
  // свои данни: профил, парола, втори фактор, сесии – за всеки влязъл администратор
  R('*', /^\/admin\/api\/(password|mfa\/(setup|enable|disable)|sessions(\/.*)?)$/, null),
  R('GET', /^\/admin\/?$/, null),
  R('GET', /^\/admin\/settings$/, null),
  R('GET', /^\/admin\/site-settings$/, 'settings.read'),
  // защита на медията: настройките – само с право за настройки; преглед на публичния вариант – като медията
  R('GET', /^\/admin\/media-protection$/, 'settings.read'),
  R('*', /^\/admin\/api\/media-protection$/, 'settings.write'),
  R('*', /^\/admin\/api\/site-settings$/, 'settings.write'),
  R('GET', /^\/admin\/assets\/.*$/, null),
  // потребители
  R('*', /^\/admin\/users(\/.*)?$/, 'users.manage'),
  R('*', /^\/admin\/api\/users(\/.*)?$/, 'users.manage'),
  // журнал
  R('GET', /^\/admin\/audit$/, 'audit.read'),
  R('GET', /^\/admin\/api\/audit$/, 'audit.read'),
  // резервно копие
  R('POST', /^\/admin\/api\/backup$/, 'backup.create'),
  R('GET', /^\/admin\/backups$/, 'backup.create'),
  R('POST', /^\/admin\/api\/backups\/[^/]+\/restore-content$/, 'backup.restore'),
  R('*', /^\/admin\/api\/backups(\/.*)?$/, 'backup.create'),
  // справки и SEO проверка (само четене)
  R('GET', /^\/admin\/(reports|seo|translations)$/, 'recipes.read'),
  // кулинарни проби: списъкът; записът е по рецепта (/admin/api/recipes/<адрес>/trials|photo-notes) и е recipes.write
  R('GET', /^\/admin\/trials$/, 'recipes.read'),
  // сезонен календар: прегледът е четене; ръчната корекция – като настройките на сайта
  R('GET', /^\/admin\/seasons$/, 'recipes.read'),
  R('POST', /^\/admin\/api\/seasons\/[a-z]+$/, 'settings.write'),
  // кулинарни области: опашката е четене; потвърждаването – редакция на рецепти
  R('GET', /^\/admin\/regions$/, 'recipes.read'),
  R('POST', /^\/admin\/api\/regions$/, 'recipes.write'),
  // контрол на качеството: всичко е четене; отделно право само за пускане и прекратяване
  R('GET', /^\/admin\/quality(\/compare|\/runs\/[^/]+)?$/, 'quality.read'),
  R('GET', /^\/admin\/api\/quality\/(status|export\.json|export\.csv)$/, 'quality.read'),
  R('POST', /^\/admin\/api\/quality\/(run|cancel)$/, 'quality.run'),
  // дубликати на снимки
  R('GET', /^\/admin\/duplicates$/, 'media.read'),
  R('GET', /^\/admin\/api\/duplicates$/, 'media.read'),
  R('*', /^\/admin\/api\/duplicates(\/.*)?$/, 'media.write'),
  // внос и износ
  R('GET', /^\/admin\/api\/export(\/.*)?$/, 'recipes.read'),
  R('*', /^\/admin\/(api\/)?import(\/.*)?$/, 'recipes.write'),
  // работен процес: изпращане за преглед – който пише; одобрение, насрочване и изпълнение на дължими – който публикува
  R('GET', /^\/admin\/workflow$/, 'recipes.read'),
  R('POST', /^\/admin\/api\/workflow\/[^/]+\/(request|withdraw)$/, 'recipes.write'),
  R('POST', /^\/admin\/api\/workflow\/(run-due|[^/]+\/[^/]+)$/, 'recipes.publish'),
  // публикуване на сайта
  R('GET', /^\/admin\/publish$/, 'site.read'),
  R('GET', /^\/admin\/api\/publish\/status$/, 'site.read'),
  R('POST', /^\/admin\/api\/publish(\/rollback)?$/, 'site.publish'),
  // коментари и оценки
  R('*', /^\/admin\/(comments|ratings)$/, 'community.moderate'),
  R('*', /^\/admin\/api\/(comments|actors|ratings)\/.*$/, 'community.moderate'),
  // таксономия: категории, етикети, кухни
  R('GET', /^\/admin\/(categories|cuisines)$/, 'taxonomy.read'),
  R('GET', /^\/admin\/api\/(taxonomy|cuisines|categories)(\/.*)?$/, 'taxonomy.read'),
  R('POST', /^\/admin\/api\/taxonomy\/translate$/, 'translations.write'),
  R('*', /^\/admin\/api\/(taxonomy|cuisines|categories)(\/.*)?$/, 'taxonomy.write'),
  // кошче за снимки
  R('POST', /^\/admin\/api\/media\/trash\/(restore|restore-bulk)$/, 'media.write'),
  R('DELETE', /^\/admin\/api\/media\/trash$/, 'recipes.delete'),
  // медия
  R('GET', /^\/admin\/media(\/.*)?$/, 'media.read'),
  R('GET', /^\/admin\/api\/media(\/.*)?$/, 'media.read'),
  R('GET', /^\/admin\/api\/recipes\/[^/]+\/photos$/, 'media.read'),
  R('GET', /^\/admin\/api\/recipes\/[^/]+\/photos\/story$/, 'media.read'),
  R('*', /^\/admin\/api\/recipes\/[^/]+\/(media|photos)(\/.*)?$/, 'media.write'),
  // превод
  R('GET', /^\/admin\/recipes\/[^/]+\/translation$/, 'recipes.read'),
  R('GET', /^\/admin\/api\/recipes\/[^/]+\/translation$/, 'recipes.read'),
  R('*', /^\/admin\/api\/recipes\/[^/]+\/translation(\/.*)?$/, 'translations.write'),
  R('GET', /^\/admin\/recipes\/new$/, 'recipes.write'), // формулярът за нова рецепта е безсмислен без право за писане
  // рецепти: четене
  R('GET', /^\/admin\/recipes(\/.*)?$/, 'recipes.read'),
  R('GET', /^\/admin\/api\/recipes\/.*$/, 'recipes.read'),
  // рецепти: смяна на състояние и изтриване
  R('POST', /^\/admin\/api\/recipes\/[^/]+\/state$/, 'recipes.publish'),
  // V6: масови действия (правото за всяко действие се проверява в обработчика), кошче за рецепти
  R('POST', /^\/admin\/api\/recipes\/bulk$/, 'recipes.read'),
  R('POST', /^\/admin\/api\/recipes\/[^/]+\/trash$/, 'recipes.delete'),
  R('POST', /^\/admin\/api\/recipe-trash\/restore$/, 'recipes.delete'),
  R('POST', /^\/admin\/api\/recipe-trash\/purge$/, 'recipes.purge'),
  R('GET', /^\/admin\/api\/publish\/pending$/, 'site.read'),
  R('DELETE', /^\/admin\/api\/recipes\/[^/]+$/, 'recipes.delete'),
  // рецепти: запис, дублиране, ревизии
  R('*', /^\/admin\/api\/recipes(\/.*)?$/, 'recipes.write'),
];

/** Кое право изисква заявката. undefined = няма запис (отказ); null = само сесия. */
export function requiredPermission(method, path) {
  for (const r of ROUTES) if ((r.method === '*' || r.method === method) && r.re.test(path)) return r.perm;
  return undefined;
}

/** Данни за матрицата (документация и интерфейс). */
export function matrix() {
  return Object.fromEntries(Object.keys(ROLES).map((role) => [role, ROLE_PERMISSIONS[role]]));
}
