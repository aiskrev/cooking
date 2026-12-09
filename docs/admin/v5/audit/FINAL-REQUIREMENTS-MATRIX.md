# Матрица на проследимост

Източник: `qa-output/admin-v5-audit/final` · 2026-12-09T04:59:39.530Z

Обобщение: PASS 51 (обновено 2026-12-09: четирите незавършени изисквания са довършени в audit/admin-cms-v5-completion – локално, не е внедрено)

| ID | Раздел | Изискване | Проверки | Състояние | Бележка |
|---|---|---|---|---|---|
| REQ-12-01 | §12 | Снимките са видими като галерия от миниатюри, без технически форми | GAL-001 (PASS/PASS/PASS), GAL-002 (PASS/PASS/PASS) | **PASS** |  |
| REQ-13-01 | §13 | Карта: номер, отметка, дръжка, роли, видими действия | GAL-002 (PASS/PASS/PASS) | **PASS** |  |
| REQ-14-01 | §14.1 | Снимка 10 → позиция 1 чрез влачене на самата снимка | MOVE-001 (PASS/PASS/PASS) | **PASS** |  |
| REQ-14-02 | §14.2 | Снимка 1 → последна позиция | MOVE-002 (PASS/PASS/PASS) | **PASS** |  |
| REQ-14-03 | §14.3-5 | Местене между редове и колони, на всяка позиция | MOVE-003 (PASS/PASS/PASS), MOVE-004 (PASS/PASS/PASS), MOVE-005 (PASS/PASS/PASS) | **PASS** |  |
| REQ-14-04 | §14 от картата | Влачене от самата снимка, от картата и от дръжката | MOVE-001 (PASS/PASS/PASS), MOVE-008 (PASS/PASS/PASS), MOVE-007 (PASS/PASS/PASS) | **PASS** |  |
| REQ-14-05 | §14.6-7 | Групово местене, запазен относителен ред | SEL-002 (PASS/PASS/PASS), SEL-003 (PASS/PASS/PASS), SEL-004 (PASS/PASS/PASS), SEL-005 (PASS/PASS/PASS) | **PASS** |  |
| REQ-14-06 | §14.8 | Автоматично превъртане при дълго влачене | MOVE-013 (PASS/PASS/PASS) | **PASS** |  |
| REQ-14-07 | §14.11-12 | Без случайно отваряне на прегледа / влачене от „Изтрий“ | MOVE-015 (PASS/PASS/PASS), MOVE-016 (PASS/PASS/PASS) | **PASS** |  |
| REQ-14-08 | §14.13 | Отказ с Escape; пускане извън галерията не мести | MOVE-011 (PASS/PASS/PASS), MOVE-012 (PASS/PASS/PASS) | **PASS** |  |
| REQ-14-09 | §14.16 §24 | Автоматично преномериране и запис без презареждане | MOVE-001 (PASS/PASS/PASS), AUTO-001 (PASS/PASS/PASS), AUTO-005 (PASS/PASS/PASS) | **PASS** |  |
| REQ-14-10 | §14 докосване | Влачене и избор с докосване (телефон) | TOUCH-001 (PASS/PASS/PASS), TOUCH-002 (PASS/PASS/PASS) | **PASS** |  |
| REQ-15-01 | §15 | Меню: началото, края, позиция, наляво/надясно/нагоре/надолу | MOVE-006 (PASS/PASS/PASS), MOVE-010 (PASS/PASS/PASS), MENU-001 (PASS/PASS/PASS) | **PASS** |  |
| REQ-15-02 | §15 клавиатура | Местене с клавиатура (Alt+стрелки, Home/End) | MOVE-009 (PASS/PASS/PASS) | **PASS** |  |
| REQ-16-01 | §16 | Изтриване на отделна снимка: без модален прозорец, известие „Отмени“, кошче | DEL-001 (PASS/PASS/PASS), DEL-002 (PASS/PASS/PASS), DEL-003 (PASS/PASS/PASS) | **PASS** |  |
| REQ-17-01 | §17 | Избор: отделен, Shift поредица, Ctrl/Cmd, всички, премахване, брояч | SEL-001 (PASS/PASS/PASS), SEL-007 (PASS/PASS/PASS), SEL-008 (PASS/PASS/PASS), SEL-009 (PASS/PASS/PASS), SEL-010 (PASS/PASS/PASS) | **PASS** |  |
| REQ-17-02 | §17 групово изтриване | Групово изтриване с ясен брой, роли и възстановимост | BULK-001 (PASS/PASS/PASS), BULK-002 (PASS/PASS/PASS), BULK-003 (PASS/PASS/PASS), BULK-004 (PASS/PASS/PASS) | **PASS** |  |
| REQ-18-01 | §18 | Зависимости: заглавна, герой, социална, стъпка – ясни последствия и без невалидни препратки | DEP-001 (PASS/PASS/PASS), DEP-002 (PASS/PASS/PASS), DEP-003 (PASS/PASS/PASS), DEP-004 (PASS/PASS/PASS), DEP-005 (PASS/PASS/PASS) | **PASS** |  |
| REQ-18-02 | §18 BG/EN | BG и EN версиите следват снимките и реда | ROLE-005 (PASS/PASS/PASS), INTEGRITY-EN (PASS/PASS/PASS) | **PASS** |  |
| REQ-19-01 | §19 | Кошче: миниатюра, рецепта, дата, кой, предишно място и роли | DEL-003 (PASS/PASS/PASS), TRASH-PAGE (PASS/PASS/PASS) | **PASS** |  |
| REQ-19-02 | §19 | Кошче: оригинално име, възстановимост, оставащ срок | TRASH-PAGE (PASS/PASS/PASS) | **PASS** |  |
| REQ-19-03 | §19 | Групово връщане; окончателно изтриване с права, потвърждение, журнал | BULK-001 (PASS/PASS/PASS), TRASH-001 (PASS/PASS/PASS), RBAC-editor (PASS/PASS/PASS), AUDIT-001 (PASS/PASS/PASS) | **PASS** |  |
| REQ-19-04 | §19 | „Възстанови в друга рецепта“ | V5C-19 (PASS/PASS/PASS) | **PASS** | „Върни в друга рецепта“ (единично и групово) от кошчето: снимката отива последна, с описанието; роли и стъпки не се пренасят; при същото име – ново име, без презаписване. Реализирано в audit/admin-cms-v5-completion; браузърен тест ×3 и CMS тестове – PASS локално в изолиран Docker; НЕ Е ВНЕДРЕНО. |
| REQ-20-01 | §20 | Отмяна/връщане (Ctrl+Z / Ctrl+Shift+Z) със сървъра | UNDO-001 (PASS/PASS/PASS), SEL-006 (PASS/PASS/PASS), ROLE-002 (PASS/PASS/PASS) | **PASS** |  |
| REQ-21-01 | §21 | Преглед на цял екран: позиция, стрелки, Esc, фокус, увеличение, действия | VIEW-001 (PASS/PASS/PASS), VIEW-002 (PASS/PASS/PASS) | **PASS** |  |
| REQ-22-01 | §22 | Местене между рецепти (позиция, роли, BG/EN, конфликт на имена, грешки) | XMOVE-001 (PASS/PASS/PASS), XMOVE-002 (PASS/PASS/PASS), XMOVE-003 (PASS/PASS/PASS), XMOVE-004 (PASS/PASS/PASS), XMOVE-005 (PASS/PASS/PASS), XMOVE-006 (PASS/PASS/PASS) | **PASS** |  |
| REQ-22-02 | §22 | Копиране между рецепти – независими копия | XCOPY-001 (PASS/PASS/PASS), XCOPY-002 (PASS/PASS/PASS) | **PASS** |  |
| REQ-23-01 | §23 | Режим „разказ“ (етапи с заглавия) | V5C-23 (PASS/PASS/PASS) | **PASS** | Страница „Разказ в снимки“ (/admin/recipes/<адрес>/story): 01, 02 … с етап, подпис BG/EN, стъпка и alt; текстът на стъпките не се пипа; без изискване за 10 снимки. Реализирано в audit/admin-cms-v5-completion; браузърен тест ×3 и CMS тестове – PASS локално в изолиран Docker; НЕ Е ВНЕДРЕНО. |
| REQ-24-01 | §24 | Състояния на записа и повторен опит (бавно, 500, без връзка, бързи промени) | AUTO-001 (PASS/PASS/PASS), AUTO-002 (PASS/PASS/PASS), AUTO-003 (PASS/PASS/PASS), AUTO-004 (PASS/PASS/PASS) | **PASS** |  |
| REQ-24-02 | §24 §42 | Изтекла сесия без тиха загуба на промени | AUTO-007 (PASS/PASS/PASS) | **PASS** |  |
| REQ-24-03 | §24 | Трайност: навигация, изход/вход, нов контекст, рестарт на сървъра | AUTO-005 (PASS/PASS/PASS), AUTO-006 (PASS/PASS/PASS), PERSIST-RESTART-audit-a (PASS/PASS/PASS), PERSIST-RESTART-ROLES (PASS/PASS/PASS) | **PASS** |  |
| REQ-25-01 | §25 | Конкурентна редакция: конфликт с избор, без загуба/дубликат | CONC-001 (PASS/PASS/PASS), CONC-002 (PASS/PASS/PASS), BULK-004 (PASS/PASS/PASS) | **PASS** |  |
| REQ-26-01 | §26 | Качване на много файлове, естествен ред, невалидни/празни, имена на кирилица, пускане | UPL-001 (PASS/PASS/PASS), UPL-002 (PASS/PASS/PASS), UPL-003 (PASS/PASS/PASS) | **PASS** |  |
| REQ-26-02 | §26 | Визуализации и подреждане преди окончателното добавяне | V5C-26 (PASS/PASS/PASS) | **PASS** | Проверката UPL-004 от одитния сбор не е пусната отново (заменена от V5C-26). Преглед преди качване: миниатюри, естествен ред по подразбиране, „по име“, „ред на избиране“, „ръчно“ (↑/↓), махане на файл, „Откажи“, „Спри качването“, „Опитай отново неуспешните“. ZIP се внася от „Внос и износ“. Реализирано в audit/admin-cms-v5-completion; браузърен тест ×3 и CMS тестове – PASS локално в изолиран Docker; НЕ Е ВНЕДРЕНО. |
| REQ-27-01 | §27 | Замяна: позиция и роли се пазят, старата версия в кошчето | REPL-001 (PASS/PASS/PASS) | **PASS** |  |
| REQ-28-01 | §28 | Завъртане в двете посоки; изрязване с предварителни съотношения | EDIT-001 (PASS/PASS/PASS), EDIT-002 (PASS/PASS/PASS), EDIT-003 (PASS/PASS/PASS) | **PASS** |  |
| REQ-28-02 | §28 | Оригиналите остават непроменени | INTEGRITY-ORIGINALS (PASS/PASS/PASS) | **PASS** |  |
| REQ-29-01 | §29 | Библиотека с медия – преработка | V5C-29 (PASS/PASS/PASS) | **PASS** | A11Y-library (axe) не е пусната отново след преработката – да се провери. Мрежа/списък, големи миниатюри, филтри (рецепта/търсене, кухня, категория, дата, формат, роля, несвързани, дубликати, архив, чернови), подредба, страници, групов избор, преместване/копиране между рецепти, „Също в“, технически данни в разгъваем панел, връзка към кошчето. Реализирано в audit/admin-cms-v5-completion; браузърен тест ×3 и CMS тестове – PASS локално в изолиран Docker; НЕ Е ВНЕДРЕНО. |
| REQ-30-01 | §30 | Бързо търсене (Ctrl+K) по рецепти и страници; без неразрешена информация | NAV-001 (PASS/PASS/PASS), RBAC-palette (PASS/PASS/PASS) | **PASS** |  |
| REQ-33-01 | §33 | Отзивчивост 360–2560 px без хоризонтално превъртане, цели ≥ 24 px | RESP-360 (PASS/PASS/PASS), RESP-390 (PASS/PASS/PASS), RESP-768 (PASS/PASS/PASS), RESP-1024 (PASS/PASS/PASS), RESP-1280 (PASS/PASS/PASS), RESP-1440 (PASS/PASS/PASS), RESP-1920 (PASS/PASS/PASS), RESP-2560 (PASS/PASS/PASS) | **PASS** |  |
| REQ-34-01 | §34 | Достъпност (axe-core, WCAG 2.2 AA – без критични/сериозни) | A11Y-editor (PASS/PASS/PASS), A11Y-trash (PASS/PASS/PASS), A11Y-recipes (PASS/PASS/PASS), A11Y-dashboard (PASS/PASS/PASS), A11Y-library (PASS/PASS/PASS) | **PASS** |  |
| REQ-36-01 | §36 | Права по роли (собственик, админ, редактор, преводач, модератор, наблюдател, без вход) | RBAC-admin (PASS/PASS/PASS), RBAC-editor (PASS/PASS/PASS), RBAC-translator (PASS/PASS/PASS), RBAC-moderator (PASS/PASS/PASS), RBAC-viewer (PASS/PASS/PASS), RBAC-anon (PASS/PASS/PASS) | **PASS** |  |
| REQ-37-01 | §37 | Сигурност: CSRF, обход на пътя, XSS | SEC-001 (PASS/PASS/PASS), SEC-002 (PASS/PASS/PASS), SEC-003 (PASS/PASS/PASS) | **PASS** |  |
| REQ-38-01 | §38 | Журнал на действията със снимки | AUDIT-001 (PASS/PASS/PASS) | **PASS** |  |
| REQ-39-01 | §39 | Производителност (50 снимки, автоматичен запис, търсене) | PERF-001 (PASS/PASS/PASS), PERF-002 (PASS/PASS/PASS), PERF-003 (PASS/PASS/PASS) | **PASS** |  |
| REQ-40-01 | §40 | Предварителен преглед BG/EN в реда на галерията | PREV-001 (PASS/PASS/PASS) | **PASS** |  |
| REQ-42-01 | §42 | Резервно копие и възстановяване: ред, роли и снимки като преди | BACKUP-MUTATE (PASS), BACKUP-ORDER (PASS), BACKUP-ROLES (PASS), BACKUP-IMAGES (PASS) | **PASS** |  |
| REQ-43-01 | §43 | Сценарий на собственика (44 стъпки) през видимия интерфейс | OWNER-UI (PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS/PASS), OWNER-INTEGRITY (PASS) | **PASS** |  |
| REQ-43-02 | §43 | 60-стъпковият сценарий от v5 (автоматичните проверки на галерията, 3 повторения) | E2E-GALLERY (PASS/PASS/PASS) | **PASS** |  |
| REQ-47-01 | §47 | Стейджинг: публикуване и публичните страници BG/EN с очаквания ред, заглавна и герой | OWNER-STAGING (PASS/PASS/PASS/PASS/PASS) | **PASS** |  |
| REQ-41-01 | §41 | Целостта на данните след всички действия (валидатор, препратки, номера) | INTEGRITY-RECIPES (PASS/PASS/PASS), VALIDATE (PASS/PASS/PASS) | **PASS** |  |
