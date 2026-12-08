# 00 · Базова линия на одита (преди каквато и да е поправка)

Дата: 2026-12-08 12:09 FLEST
Клон на одита: `audit/admin-cms-verification-remediation` (създаден от `feature/admin-cms-v2`; съдържанието му е равно на `main` recipes@fe486e6)

## Състояние на Git
```
HEAD: 6c2308d6bebc11ad025f907eeacaadaef62034eb
origin/main: fe486e6ff2138349cc0b3731d85fd3442c56d5e8
remote: https://github.com/aiskrev/cooking.git
--- status --short
?? .claude/
?? docs/admin/audit/
--- diff --stat
--- diff --cached --stat
--- log -12
6c2308d Merge remote-tracking branch 'origin/main' into feature/admin-cms-v2
6e5d4e0 Рецепти: естествен български без калки (продължение на dc9300d) (#52)
9bc6b67 Документи 12 (публичен сайт – непроверен) и 18 (финален приемателен отчет)
de3559c Галерия: бутон за замяна на снимка; документи docs/admin 00–11 и 13–17
cf70608 Приемателен тест: сценарий от 54 стъпки през истинските маршрути (вход, категория, кухня, 10 снимки, подредба, рестарт, EN, публикуване, замяна, архив, журнал)
b9b7953 CMS: нови категории от интерфейса, замяна на снимка със запазена идентичност, истинският потребител в журнала на публикуване
14ff87e Модул „Кухни“: регистър _cuisines.json, страница и API, избор в редактора, четене от discovery.ts; проверка в check-discovery
2d95fa3 Редактор: визуална подредба на снимките (влачене с мишка/пръст, клавиатура, множествен избор, отмяна, запис, ред от ревизия)
803b00b Подредба на снимките: API с оптимистична конкурентност, връщане на ред от ревизия, 11 теста
0ce74eb Администрация v2: роли и права (RBAC), управление на потребители и сесии, журнал, Cloudflare Access, задължителен MFA по избор
deb5899 Партида 30: Бистека ала Фиорентина и Пиле ала Качатора (снимки от Facebook) (#56)
07db9fa Партида 29: 52 нови рецепти (италианска, френска, азиатска кухня) с подредени карусели; филтър по кухни (#55)
--- branches
* audit/admin-cms-verification-remediation
  batch10-owner-posts
+ batch11-fb-only
+ batch12-new-folder-2
+ batch13-ostrich-bison
  batch14-extra-frames
  batch15-japanese-korean
  batch17-thai-korean
  batch18-root-extras
  batch7-en-publish
  batch7-facebook-recipes
  batch8-facebook-links
  batch8-traditional-six
  batch9-new-folder
  content/batch19-root-leftovers-manual
  content/batch20-carousel-order
  content/batch21-move-misplaced-frames
  content/batch22-remove-foreign-plates
  content/batch29-italian
  content/batch30-facebook-missing
```

## Миграции
- 001_init.sql
- 002_accounts.sql
- 003_rbac.sql

## Тестове (инвентар)
- acceptance.test.mjs
- accounts.test.mjs
- auth.test.mjs
- community.test.mjs
- cuisines.test.mjs
- helpers.mjs
- media.test.mjs
- photos.test.mjs
- rbac.test.mjs
- recipes.test.mjs
- translation.test.mjs

## Образи в Docker (локално)
- recipes-cms:prod 830MB
- recipes-cms:prev-20261208c 830MB
- recipes-cms:prev-20261208b 830MB
- recipes-cms:prev-20261208 830MB
- recipes-cms:prev-20261203 830MB
- recipes-cms:prev 830MB
- recipes-l10n-check:latest 6.18GB
- recipes-qa-local:latest 1.88GB
- recipes-dev:latest 1.45GB
- recipes-cms:latest 829MB
- recipes-build-tmp:latest 4.2GB
- recipes-web:latest 1.44GB

## Важна честна бележка
Одитираната реализация вече е **слята в `main` и внедрена на сървъра по изрично искане на собственика** в предишния ход на тази сесия (PR #57, образ `recipes-cms:prod`, миграция 003, резервно копие `/data/backups/20261208100627`). Правилото „без деплой без одобрение“ от одитното задание се отнася за нови промени; този одит не прави промени в продукцията.

## Известни ограничения на средата
- На хоста няма Node; всичко се пуска в Docker.
- Няма Playwright на хоста; браузърни проверки: вграденият браузър на приложението (mcp Claude_Browser) и контейнер `recipes-qa`/`recipes-qa-local`.
- Продукционен вход на собственика не може да бъде тестван от мен (парола/MFA са на собственика).
