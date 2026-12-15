# Опис на контролите и матрица UI → backend → тест

Генерирано от `tools/qa/zd-matrix.py` върху обхода по роли (`zd-crawl.mjs`) за ролите: admin, editor, editorpub, moderator, owner, translator, viewer. Единица = уникална двойка контрола × роля × страница/състояние (страницата носи състоянието: рецепта със снимки, без снимки, публикувана, чернова, превод и т.н.).

* Общо (знаменател): **4061**
* FAIL: 190
* NOT VERIFIED: 138
* PASS: 3733
* Покритие = проверени / всички = **3733/4061 = 91.9 %**; FAIL, BLOCKED и NOT VERIFIED не се броят за PASS.

## По роли

| Роля | Всички | PASS | NOT VERIFIED | FAIL |
|---|---|---|---|---|
| admin | 803 | 739 | 31 | 33 |
| editor | 661 | 610 | 18 | 33 |
| editorpub | 673 | 622 | 18 | 33 |
| moderator | 48 | 48 | 0 | 0 |
| owner | 820 | 756 | 31 | 33 |
| translator | 506 | 464 | 13 | 29 |
| viewer | 550 | 494 | 27 | 29 |

## Непотвърдени и неуспешни (всички)

| Роля | Страница | Вид | Контрола | Цел | Статус | Защо |
|---|---|---|---|---|---|---|
| admin | `/admin/audit` | field | Действие (започва с) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/audit` | field | Кой | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/audit` | field | Обект | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/comments?status=approved` | action | Публикувай отговора | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/media` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест без снимки (копие) | `/admin/recipes/qa-no-photo-kopie/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест рецепта А (копие) | `/admin/recipes/qa-recipe-a-kopie/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| admin | `/admin/media` | link | Тест чернова В (копие) | `/admin/recipes/qa-recipe-c-kopie/edit#photos` | FAIL | отговор None |
| admin | `/admin/media/library` | link | a | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| admin | `/admin/media/library` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| admin | `/admin/media/library` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| admin | `/admin/media/library` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест без снимки (копие) | `/admin/recipes/qa-no-photo-kopie/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта А (копие) | `/admin/recipes/qa-recipe-a-kopie/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Тест чернова В (копие) | `/admin/recipes/qa-recipe-c-kopie/edit#photos` | FAIL | отговор None |
| admin | `/admin/recipes` | action | Изчисти избора | `data-bulk` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| admin | `/admin/recipes/qa-no-photo/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/story` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/site-settings` | field | Copyright holder (English) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/site-settings` | field | Site description (English) (до 300 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/site-settings` | field | Site name (English) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/site-settings` | field | Tagline (English) (до 120 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/site-settings` | field | Автор в структурираните данни (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/site-settings` | field | Име на сайта (български) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/site-settings` | field | Носител на авторските права (български) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/site-settings` | field | Описание на сайта (български) (до 300 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| admin | `/admin/site-settings` | field | Подзаглавие (български) (до 120 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/media` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест без снимки (копие) | `/admin/recipes/qa-no-photo-kopie/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест рецепта А (копие) | `/admin/recipes/qa-recipe-a-kopie/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| editor | `/admin/media` | link | Тест чернова В (копие) | `/admin/recipes/qa-recipe-c-kopie/edit#photos` | FAIL | отговор None |
| editor | `/admin/media/library` | link | a | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| editor | `/admin/media/library` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| editor | `/admin/media/library` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editor | `/admin/media/library` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест без снимки (копие) | `/admin/recipes/qa-no-photo-kopie/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта А (копие) | `/admin/recipes/qa-recipe-a-kopie/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Тест чернова В (копие) | `/admin/recipes/qa-recipe-c-kopie/edit#photos` | FAIL | отговор None |
| editor | `/admin/recipes` | action | Изчисти избора | `data-bulk` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editor | `/admin/recipes/qa-no-photo/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/story` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | полето не се попълва в тест |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/media` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест без снимки (копие) | `/admin/recipes/qa-no-photo-kopie/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест рецепта А (копие) | `/admin/recipes/qa-recipe-a-kopie/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media` | link | Тест чернова В (копие) | `/admin/recipes/qa-recipe-c-kopie/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media/library` | link | a | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media/library` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media/library` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media/library` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест без снимки (копие) | `/admin/recipes/qa-no-photo-kopie/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта А (копие) | `/admin/recipes/qa-recipe-a-kopie/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Тест чернова В (копие) | `/admin/recipes/qa-recipe-c-kopie/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/recipes` | action | Изчисти избора | `data-bulk` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/story` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | полето не се попълва в тест |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/audit` | field | Действие (започва с) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/audit` | field | Кой | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/audit` | field | Обект | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/comments?status=approved` | action | Публикувай отговора | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/media` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест без снимки (копие) | `/admin/recipes/qa-no-photo-kopie/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест рецепта А (копие) | `/admin/recipes/qa-recipe-a-kopie/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| owner | `/admin/media` | link | Тест чернова В (копие) | `/admin/recipes/qa-recipe-c-kopie/edit#photos` | FAIL | отговор None |
| owner | `/admin/media/library` | link | a | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| owner | `/admin/media/library` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| owner | `/admin/media/library` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| owner | `/admin/media/library` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест без снимки (копие) | `/admin/recipes/qa-no-photo-kopie/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта А (копие) | `/admin/recipes/qa-recipe-a-kopie/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест с голяма галерия (копие) | `/admin/recipes/qa-big-kopie/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Тест чернова В (копие) | `/admin/recipes/qa-recipe-c-kopie/edit#photos` | FAIL | отговор None |
| owner | `/admin/recipes` | action | Изчисти избора | `data-bulk` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| owner | `/admin/recipes/qa-no-photo/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/story` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| owner | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| owner | `/admin/recipes/qa-recipe-c/edit` | action | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes/qa-recipe-c/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/site-settings` | field | Copyright holder (English) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/site-settings` | field | Site description (English) (до 300 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/site-settings` | field | Site name (English) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/site-settings` | field | Tagline (English) (до 120 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/site-settings` | field | Автор в структурираните данни (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/site-settings` | field | Име на сайта (български) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/site-settings` | field | Носител на авторските права (български) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/site-settings` | field | Описание на сайта (български) (до 300 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| owner | `/admin/site-settings` | field | Подзаглавие (български) (до 120 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/media` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| translator | `/admin/media` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| translator | `/admin/media` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| translator | `/admin/media` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| translator | `/admin/media` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| translator | `/admin/media` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| translator | `/admin/media` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| translator | `/admin/media` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| translator | `/admin/media` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| translator | `/admin/media/library` | link | a | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| translator | `/admin/media/library` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| translator | `/admin/media/library` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| translator | `/admin/media/library` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| translator | `/admin/media/library` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| translator | `/admin/media/library` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| translator | `/admin/media/library` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| translator | `/admin/media/library` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| translator | `/admin/media?recipe=qa-recipe-a` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| translator | `/admin/media?recipe=qa-recipe-a` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| translator | `/admin/media?recipe=qa-recipe-a` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| translator | `/admin/media?recipe=qa-recipe-a` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| translator | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| translator | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| translator | `/admin/media?recipe=qa-recipe-a` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| translator | `/admin/media?recipe=qa-recipe-a` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| translator | `/admin/media?recipe=qa-recipe-a` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| translator | `/admin/recipes` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| translator | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/story` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| translator | `/admin/recipes/qa-recipe-a/watermark` | action | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | disabled: няма тест, който да я натиска |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | полето не се попълва в тест |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| viewer | `/admin/audit` | field | Действие (започва с) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/audit` | field | Кой | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/audit` | field | Обект | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/media` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media-protection` | action | Нанасяне на знак върху всички публични снимки | `` | NOT VERIFIED | disabled: няма тест, който да я натиска |
| viewer | `/admin/media-protection` | action | Светъл/тъмен знак според яркостта на мястото | `` | NOT VERIFIED | disabled: няма тест, който да я натиска |
| viewer | `/admin/media/library` | link | a | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media/library` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media/library` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media/library` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media/library` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media/library` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media/library` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media/library` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media?recipe=qa-recipe-a` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media?recipe=qa-recipe-a` | link | Тест архивирана | `/admin/recipes/qa-archived/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media?recipe=qa-recipe-a` | link | Тест без снимки | `/admin/recipes/qa-no-photo/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media?recipe=qa-recipe-a` | link | Тест за масово изтриване 1 | `/admin/recipes/qa-disp-1/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта А | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media?recipe=qa-recipe-a` | link | Тест рецепта Б | `/admin/recipes/qa-recipe-b/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media?recipe=qa-recipe-a` | link | Тест с голяма галерия | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media?recipe=qa-recipe-a` | link | Тест с една снимка | `/admin/recipes/qa-one-photo/edit#photos` | FAIL | отговор None |
| viewer | `/admin/media?recipe=qa-recipe-a` | link | Тест чернова В | `/admin/recipes/qa-recipe-c/edit#photos` | FAIL | отговор None |
| viewer | `/admin/recipes` | link | Снимки | `/admin/recipes/qa-big/edit#photos` | FAIL | отговор None |
| viewer | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/story` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | action | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | disabled: няма тест, който да я натиска |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | ← Към рецептата | `/admin/recipes/qa-recipe-a/edit#photos` | FAIL | отговор None |
| viewer | `/admin/site-settings` | field | Copyright holder (English) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/site-settings` | field | Site description (English) (до 300 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/site-settings` | field | Site name (English) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/site-settings` | field | Tagline (English) (до 120 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/site-settings` | field | Автор в структурираните данни (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/site-settings` | field | Име на сайта (български) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/site-settings` | field | Носител на авторските права (български) (до 80 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/site-settings` | field | Описание на сайта (български) (до 300 знака) | `` | NOT VERIFIED | полето не се попълва в тест |
| viewer | `/admin/site-settings` | field | Подзаглавие (български) (до 120 знака) | `` | NOT VERIFIED | полето не се попълва в тест |

## Пълна матрица (действия)

| Роля | Страница | Контрола | Цел (endpoint / data) | Статус | Доказателство |
|---|---|---|---|---|---|
| admin | `/admin` | Изтрий | `data-api data-body data-confirm` | PASS | обход: действието мина |
| admin | `/admin` | Одобри | `data-api data-body` | PASS | обход: действието мина |
| admin | `/admin` | Отхвърли | `data-api data-body` | PASS | обход: действието мина |
| admin | `/admin` | Скрий | `data-api data-body` | PASS | обход: действието мина |
| admin | `/admin/audit` | Филтрирай | `` | PASS | обход: действието мина |
| admin | `/admin/backups` | Направи копие | `` | PASS | обход: действието мина |
| admin | `/admin/backups` | Оригинални снимки (по-голямо) | `` | PASS | обход: действието мина |
| admin | `/admin/backups` | Рецепти, превод, таксономия и снимки на сайта | `` | PASS | обход: действието мина |
| admin | `/admin/categories` | Архив Десерти | `data-cat-archived` | PASS | обход: действието мина |
| admin | `/admin/categories` | Архив Мезета и закуски | `data-cat-archived` | PASS | обход: действието мина |
| admin | `/admin/categories` | Архив Основни ястия | `data-cat-archived` | PASS | обход: действието мина |
| admin | `/admin/categories` | Архив Супи | `data-cat-archived` | PASS | обход: действието мина |
| admin | `/admin/categories` | Добави категорията | `` | PASS | очакван отказ: задължително поле празно (браузърна проверка); с данни: zd-forms-e2e.mjs |
| admin | `/admin/categories` | Запази | `data-cat-save` | PASS | обход: действието мина |
| admin | `/admin/categories` | Преименувай / обедини | `data-from data-rename` | PASS | обход: действието мина |
| admin | `/admin/comments` | Търси | `` | PASS | обход: действието мина |
| admin | `/admin/comments?status=approved` | Блокирай автора | `data-api data-body data-confirm` | PASS | обход: действието мина |
| admin | `/admin/comments?status=approved` | Игнорирай жалбите | `data-api` | PASS | обход: действието мина (елементът изчезна след действието) |
| admin | `/admin/comments?status=approved` | Изтрий | `data-api data-body data-confirm` | PASS | обход: действието мина |
| admin | `/admin/comments?status=approved` | Отговор | `data-reply-toggle` | PASS | обход: действието мина |
| admin | `/admin/comments?status=approved` | Публикувай отговора | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/comments?status=approved` | Скрий | `data-api data-body` | PASS | обход: действието мина |
| admin | `/admin/comments?status=approved` | Търси | `` | PASS | обход: действието мина |
| admin | `/admin/cuisines` | Архивирай | `data-cu-status data-to` | PASS | обход: действието мина |
| admin | `/admin/cuisines` | Добави кухнята | `` | PASS | очакван отказ: задължително поле празно; с данни: zd-forms-e2e.mjs |
| admin | `/admin/cuisines` | Редактирай | `data-cu-edit` | PASS | обход: действието мина |
| admin | `/admin/cuisines` | Слей в… | `data-cu-merge data-name` | PASS | обход: действието мина |
| admin | `/admin/duplicates` | Сканирай снимките | `data-dup-scan` | PASS | обход: действието мина |
| admin | `/admin/import` | Внеси като чернови | `data-mode` | PASS | disabled в покой; натиска се в zd-scenario-ef-e2e.mjs |
| admin | `/admin/import` | Сух преглед | `data-mode` | PASS | очакван отказ: без файл → 422 „Няма данни за внос.“; с файл: zd-scenario-ef-e2e.mjs |
| admin | `/admin/media-protection` | Включен (само при вариант C) | `` | PASS | обход: действието мина |
| admin | `/admin/media-protection` | Запази | `` | PASS | обход: действието мина |
| admin | `/admin/media-protection` | Нанасяне на знак върху всички публични снимки | `` | PASS | обход: действието мина |
| admin | `/admin/media-protection` | Светъл/тъмен знак според яркостта на мястото | `` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xxs5-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xxvw-b76d792f.webp от Тест архивирана | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xyey-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xyey-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xyij-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xyij-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xym1-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xym1-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xyq2-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xyq2-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xyu5-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xyu5-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xyyi-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xyyi-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xz31-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xz31-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xz76-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xz76-0aa5d5ba.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzau-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzau-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzer-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzer-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzie-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzie-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzma-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzma-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzpv-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzpv-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xztx-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xztx-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzx9-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0xzx9-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y015-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y074-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0b2-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0b2-3d833d97.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0ey-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0ey-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0j6-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0j6-df13cec6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0mv-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0mv-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0r5-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0r5-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0ve-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y0ve-50666b29.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y11c-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери umxo0y11c-b7ae2fe0.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Избери всички на страницата | `` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Копирай | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/media/library` | Премести | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, v6-bulk-e2e.mjs, v6-editor-e2e.mjs, v6-lifecycle-e2e.mjs, zd-gallery-extra-e2e.mjs, zd-resilience-e2e.mjs, zd-scenario-a-e2e.mjs |
| admin | `/admin/media/library` | Технически данни | `` | PASS | обход: действието мина |
| admin | `/admin/media/library` | Филтрирай | `` | PASS | обход: действието мина |
| admin | `/admin/publish` | Публикувай промените на сайта | `data-publish-start` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Архивирай | `data-act` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Архивирай | `data-bulk` | PASS | hidden в покой; натиска се в v6-bulk-e2e.mjs |
| admin | `/admin/recipes` | Дублирай | `data-act` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Избери всички видими | `` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Изтрий | `data-act data-danger` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Изтрий | `data-bulk` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, v6-a11y-mobile.mjs, zd-forms-e2e.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes` | Изчисти избора | `data-bulk` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes` | Маркирай за публикуване | `data-bulk` | PASS | hidden в покой; натиска се в v6-bulk-e2e.mjs |
| admin | `/admin/recipes` | Премахни от сайта | `data-act` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Премахни от сайта | `data-bulk` | PASS | hidden в покой; натиска се в v6-bulk-e2e.mjs |
| admin | `/admin/recipes` | Премести | `data-act` | PASS | обход: действието мина |
| admin | `/admin/recipes` | Премести | `data-bulk` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, v6-bulk-e2e.mjs, v6-editor-e2e.mjs, v6-lifecycle-e2e.mjs, zd-gallery-extra-e2e.mjs, zd-resilience-e2e.mjs, zd-scenario-a-e2e.mjs |
| admin | `/admin/recipes` | Филтрирай | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | + Нова група съставки | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | + Съставка | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Изтрий стъпката | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Изтрий съставката | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Премести групата нагоре | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Премести групата надолу | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Премести нагоре | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Премести надолу | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Преоразм. | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/new` | Създай чернова | `` | PASS | очакван отказ: празна рецепта → 422 с видима грешка; с данни: zd-scenario-a-e2e.mjs |
| admin | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Архивирай | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Дублирай | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Запази | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Изтрий рецептата | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| admin | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Публикувай рецептата | `data-state` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Архивирай | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Върни | `data-restore` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Дублирай | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | PASS | очакван отказ: снимката вече е заглавна (aria-pressed=true); смяна: e2e-v5-gallery.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | Запази | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Изтрий рецептата | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премахни от сайта | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-a/story` | Запази разказа | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/translation` | Преводът е актуален | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/watermark` | Върни към глобалните | `data-reset` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/watermark` | Запази | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Архивирай | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Дублирай | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| admin | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | PASS | очакван отказ: снимката вече е заглавна (aria-pressed=true); смяна: e2e-v5-gallery.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | Запази | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Изтрий рецептата | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Публикувай рецептата | `data-state` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| admin | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| admin | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | PASS | обход: действието мина |
| admin | `/admin/settings` | Направи копие сега | `data-api` | PASS | обход: действието мина |
| admin | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | PASS | обход: действието мина |
| admin | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | PASS | обход: действието мина |
| admin | `/admin/settings` | Смени паролата | `` | PASS | очакван отказ: задължителни полета празни; с данни: zd-forms-e2e.mjs |
| admin | `/admin/site-settings` | Запази | `` | PASS | обход: действието мина |
| admin | `/admin/workflow` | За преглед | `data-api` | PASS | обход: действието мина |
| admin | `/admin/workflow` | Изпълни дължимите сега | `data-api` | PASS | обход: действието мина |
| editor | `/admin/duplicates` | Сканирай снимките | `data-dup-scan` | PASS | обход: действието мина |
| editor | `/admin/import` | Внеси като чернови | `data-mode` | PASS | disabled в покой; натиска се в zd-scenario-ef-e2e.mjs |
| editor | `/admin/import` | Сух преглед | `data-mode` | PASS | очакван отказ: без файл → 422 „Няма данни за внос.“; с файл: zd-scenario-ef-e2e.mjs |
| editor | `/admin/media/library` | Избери umxo0xxu0-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xxxc-b76d792f.webp от Тест архивирана | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xygv-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xygv-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xyk9-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xyk9-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xynf-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xynf-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xyrt-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xyrt-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xyw0-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xyw0-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xyzz-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xyzz-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xz44-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xz44-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xz88-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xz88-0aa5d5ba.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzca-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzca-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzg4-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzg4-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzk7-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzk7-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xznw-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xznw-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzrk-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzrk-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzv5-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzv5-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzys-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0xzys-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y02z-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y02z-82c6f89b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y095-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0c6-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0c6-3d833d97.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0g6-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0g6-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0jn-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0jn-df13cec6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0nf-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0nf-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0rh-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0rh-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0vk-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y0vk-50666b29.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери umxo0y11j-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Избери всички на страницата | `` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Копирай | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/media/library` | Премести | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, v6-bulk-e2e.mjs, v6-editor-e2e.mjs, v6-lifecycle-e2e.mjs, zd-gallery-extra-e2e.mjs, zd-resilience-e2e.mjs, zd-scenario-a-e2e.mjs |
| editor | `/admin/media/library` | Технически данни | `` | PASS | обход: действието мина |
| editor | `/admin/media/library` | Филтрирай | `` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Дублирай | `data-act` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Избери всички видими | `` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Изчисти избора | `data-bulk` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes` | Премести | `data-act` | PASS | обход: действието мина |
| editor | `/admin/recipes` | Премести | `data-bulk` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, v6-bulk-e2e.mjs, v6-editor-e2e.mjs, v6-lifecycle-e2e.mjs, zd-gallery-extra-e2e.mjs, zd-resilience-e2e.mjs, zd-scenario-a-e2e.mjs |
| editor | `/admin/recipes` | Филтрирай | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | + Нова група съставки | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | + Съставка | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Изтрий стъпката | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Изтрий съставката | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Премести групата нагоре | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Премести групата надолу | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Премести нагоре | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Премести надолу | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Преоразм. | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/new` | Създай чернова | `` | PASS | очакван отказ: празна рецепта → 422 с видима грешка; с данни: zd-scenario-a-e2e.mjs |
| editor | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Дублирай | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Запази | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| editor | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Върни | `data-restore` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Дублирай | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | PASS | очакван отказ: снимката вече е заглавна (aria-pressed=true); смяна: e2e-v5-gallery.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | Запази | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-a/story` | Запази разказа | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/translation` | Преводът е актуален | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/watermark` | Върни към глобалните | `data-reset` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/watermark` | Запази | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Дублирай | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editor | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | PASS | очакван отказ: снимката вече е заглавна (aria-pressed=true); смяна: e2e-v5-gallery.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | Запази | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| editor | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editor | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | PASS | обход: действието мина |
| editor | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | PASS | обход: действието мина |
| editor | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | PASS | обход: действието мина |
| editor | `/admin/settings` | Смени паролата | `` | PASS | очакван отказ: задължителни полета празни; с данни: zd-forms-e2e.mjs |
| editor | `/admin/workflow` | За преглед | `data-api` | PASS | обход: действието мина |
| editorpub | `/admin/duplicates` | Сканирай снимките | `data-dup-scan` | PASS | обход: действието мина |
| editorpub | `/admin/import` | Внеси като чернови | `data-mode` | PASS | disabled в покой; натиска се в zd-scenario-ef-e2e.mjs |
| editorpub | `/admin/import` | Сух преглед | `data-mode` | PASS | очакван отказ: без файл → 422 „Няма данни за внос.“; с файл: zd-scenario-ef-e2e.mjs |
| editorpub | `/admin/media/library` | Избери umxo17esu-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17ew4-b76d792f.webp от Тест архивирана | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fdr-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fdr-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fi9-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fi9-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17flc-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17flc-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fov-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fov-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fs7-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fs7-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fva-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fva-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fyu-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17fyu-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17g1z-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17g1z-0aa5d5ba.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17g4v-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17g4v-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17g8m-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17g8m-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17gcd-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17gcd-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17gfy-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17gfy-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17gjq-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17gjq-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17go1-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17go1-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17gs1-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17gs1-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17gxe-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17gxe-82c6f89b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17h25-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17h25-b0854536.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17h5r-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17h5r-3d833d97.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17h9g-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17h9g-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17hdd-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17hdd-df13cec6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17hh5-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17hh5-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17hkb-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17hkb-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17hng-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери umxo17hqq-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Избери всички на страницата | `` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Копирай | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/media/library` | Премести | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, v6-bulk-e2e.mjs, v6-editor-e2e.mjs, v6-lifecycle-e2e.mjs, zd-gallery-extra-e2e.mjs, zd-resilience-e2e.mjs, zd-scenario-a-e2e.mjs |
| editorpub | `/admin/media/library` | Технически данни | `` | PASS | обход: действието мина |
| editorpub | `/admin/media/library` | Филтрирай | `` | PASS | обход: действието мина |
| editorpub | `/admin/publish` | Публикувай промените на сайта | `data-publish-start` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Архивирай | `data-act` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Архивирай | `data-bulk` | PASS | hidden в покой; натиска се в v6-bulk-e2e.mjs |
| editorpub | `/admin/recipes` | Дублирай | `data-act` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Избери всички видими | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Изчисти избора | `data-bulk` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes` | Маркирай за публикуване | `data-bulk` | PASS | hidden в покой; натиска се в v6-bulk-e2e.mjs |
| editorpub | `/admin/recipes` | Премахни от сайта | `data-act` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Премахни от сайта | `data-bulk` | PASS | hidden в покой; натиска се в v6-bulk-e2e.mjs |
| editorpub | `/admin/recipes` | Премести | `data-act` | PASS | обход: действието мина |
| editorpub | `/admin/recipes` | Премести | `data-bulk` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, v6-bulk-e2e.mjs, v6-editor-e2e.mjs, v6-lifecycle-e2e.mjs, zd-gallery-extra-e2e.mjs, zd-resilience-e2e.mjs, zd-scenario-a-e2e.mjs |
| editorpub | `/admin/recipes` | Филтрирай | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | + Нова група съставки | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | + Съставка | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Изтрий стъпката | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Изтрий съставката | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Премести групата нагоре | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Премести групата надолу | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Премести нагоре | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Премести надолу | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Преоразм. | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/new` | Създай чернова | `` | PASS | очакван отказ: празна рецепта → 422 с видима грешка; с данни: zd-scenario-a-e2e.mjs |
| editorpub | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Архивирай | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Дублирай | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Запази | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| editorpub | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Публикувай рецептата | `data-state` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Архивирай | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Върни | `data-restore` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Дублирай | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | PASS | очакван отказ: снимката вече е заглавна (aria-pressed=true); смяна: e2e-v5-gallery.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Запази | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премахни от сайта | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-a/story` | Запази разказа | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | Преводът е актуален | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | Върни към глобалните | `data-reset` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | Запази | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Архивирай | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Дублирай | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | PASS | очакван отказ: снимката вече е заглавна (aria-pressed=true); смяна: e2e-v5-gallery.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Запази | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Публикувай рецептата | `data-state` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| editorpub | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | PASS | обход: действието мина |
| editorpub | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | PASS | обход: действието мина |
| editorpub | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | PASS | обход: действието мина |
| editorpub | `/admin/settings` | Смени паролата | `` | PASS | очакван отказ: задължителни полета празни; с данни: zd-forms-e2e.mjs |
| editorpub | `/admin/workflow` | За преглед | `data-api` | PASS | обход: действието мина |
| editorpub | `/admin/workflow` | Изпълни дължимите сега | `data-api` | PASS | обход: действието мина |
| moderator | `/admin/comments` | Блокирай автора | `data-api data-body data-confirm` | PASS | обход: действието мина (елементът изчезна след действието) |
| moderator | `/admin/comments` | Изтрий | `data-api data-body data-confirm` | PASS | обход: действието мина (елементът изчезна след действието) |
| moderator | `/admin/comments` | Одобри | `data-api data-body` | PASS | обход: действието мина |
| moderator | `/admin/comments` | Отхвърли | `data-api data-body` | PASS | обход: действието мина |
| moderator | `/admin/comments` | Публикувай отговора | `` | PASS | скрита за роля без права за запис |
| moderator | `/admin/comments` | Търси | `` | PASS | обход: действието мина |
| moderator | `/admin/comments?status=approved` | Блокирай автора | `data-api data-body data-confirm` | PASS | обход: действието мина |
| moderator | `/admin/comments?status=approved` | Игнорирай жалбите | `data-api` | PASS | обход: действието мина |
| moderator | `/admin/comments?status=approved` | Изтрий | `data-api data-body data-confirm` | PASS | обход: действието мина |
| moderator | `/admin/comments?status=approved` | Отговор | `data-reply-toggle` | PASS | обход: действието мина |
| moderator | `/admin/comments?status=approved` | Публикувай отговора | `` | PASS | скрита за роля без права за запис |
| moderator | `/admin/comments?status=approved` | Скрий | `data-api data-body` | PASS | обход: действието мина |
| moderator | `/admin/comments?status=approved` | Търси | `` | PASS | обход: действието мина |
| moderator | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | PASS | обход: действието мина |
| moderator | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | PASS | обход: действието мина |
| moderator | `/admin/settings` | Смени паролата | `` | PASS | очакван отказ: задължителни полета празни; с данни: zd-forms-e2e.mjs |
| owner | `/admin` | Изтрий | `data-api data-body data-confirm` | PASS | обход: действието мина |
| owner | `/admin` | Одобри | `data-api data-body` | PASS | обход: действието мина |
| owner | `/admin` | Отхвърли | `data-api data-body` | PASS | обход: действието мина |
| owner | `/admin` | Скрий | `data-api data-body` | PASS | обход: действието мина |
| owner | `/admin/audit` | Филтрирай | `` | PASS | обход: действието мина |
| owner | `/admin/backups` | Направи копие | `` | PASS | обход: действието мина |
| owner | `/admin/backups` | Оригинални снимки (по-голямо) | `` | PASS | обход: действието мина |
| owner | `/admin/backups` | Рецепти, превод, таксономия и снимки на сайта | `` | PASS | обход: действието мина |
| owner | `/admin/categories` | Архив Десерти | `data-cat-archived` | PASS | обход: действието мина |
| owner | `/admin/categories` | Архив Мезета и закуски | `data-cat-archived` | PASS | обход: действието мина |
| owner | `/admin/categories` | Архив Основни ястия | `data-cat-archived` | PASS | обход: действието мина |
| owner | `/admin/categories` | Архив Супи | `data-cat-archived` | PASS | обход: действието мина |
| owner | `/admin/categories` | Добави категорията | `` | PASS | очакван отказ: задължително поле празно (браузърна проверка); с данни: zd-forms-e2e.mjs |
| owner | `/admin/categories` | Запази | `data-cat-save` | PASS | обход: действието мина |
| owner | `/admin/categories` | Преименувай / обедини | `data-from data-rename` | PASS | обход: действието мина |
| owner | `/admin/comments` | Търси | `` | PASS | обход: действието мина |
| owner | `/admin/comments?status=approved` | Блокирай автора | `data-api data-body data-confirm` | PASS | обход: действието мина |
| owner | `/admin/comments?status=approved` | Игнорирай жалбите | `data-api` | PASS | обход: действието мина (елементът изчезна след действието) |
| owner | `/admin/comments?status=approved` | Изтрий | `data-api data-body data-confirm` | PASS | обход: действието мина |
| owner | `/admin/comments?status=approved` | Отговор | `data-reply-toggle` | PASS | обход: действието мина |
| owner | `/admin/comments?status=approved` | Публикувай отговора | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/comments?status=approved` | Скрий | `data-api data-body` | PASS | обход: действието мина |
| owner | `/admin/comments?status=approved` | Търси | `` | PASS | обход: действието мина |
| owner | `/admin/cuisines` | Архивирай | `data-cu-status data-to` | PASS | обход: действието мина |
| owner | `/admin/cuisines` | Добави кухнята | `` | PASS | очакван отказ: задължително поле празно; с данни: zd-forms-e2e.mjs |
| owner | `/admin/cuisines` | Редактирай | `data-cu-edit` | PASS | обход: действието мина |
| owner | `/admin/cuisines` | Слей в… | `data-cu-merge data-name` | PASS | обход: действието мина |
| owner | `/admin/duplicates` | Сканирай снимките | `data-dup-scan` | PASS | обход: действието мина |
| owner | `/admin/import` | Внеси като чернови | `data-mode` | PASS | disabled в покой; натиска се в zd-scenario-ef-e2e.mjs |
| owner | `/admin/import` | Сух преглед | `data-mode` | PASS | очакван отказ: без файл → 422 „Няма данни за внос.“; с файл: zd-scenario-ef-e2e.mjs |
| owner | `/admin/media-protection` | Включен (само при вариант C) | `` | PASS | обход: действието мина |
| owner | `/admin/media-protection` | Запази | `` | PASS | обход: действието мина |
| owner | `/admin/media-protection` | Нанасяне на знак върху всички публични снимки | `` | PASS | обход: действието мина |
| owner | `/admin/media-protection` | Светъл/тъмен знак според яркостта на мястото | `` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xxh2-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xxkm-b76d792f.webp от Тест архивирана | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xy3f-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xy3f-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xy74-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xy74-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyas-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyas-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xye3-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xye3-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyhk-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyhk-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyku-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyku-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyo5-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyo5-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyst-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyst-0aa5d5ba.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyx1-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xyx1-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xz1e-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xz1e-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xz5a-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xz5a-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xz97-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xz97-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzcy-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzcy-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzgz-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzgz-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzkj-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzkj-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzo7-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzo7-82c6f89b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzrv-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzrv-b0854536.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzvl-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzvl-3d833d97.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzzx-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0xzzx-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0y057-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0y0a6-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0y0a6-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0y0dm-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0y0dm-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0y0h9-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0y0h9-50666b29.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери umxo0y0kr-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Избери всички на страницата | `` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Копирай | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/media/library` | Премести | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, v6-bulk-e2e.mjs, v6-editor-e2e.mjs, v6-lifecycle-e2e.mjs, zd-gallery-extra-e2e.mjs, zd-resilience-e2e.mjs, zd-scenario-a-e2e.mjs |
| owner | `/admin/media/library` | Технически данни | `` | PASS | обход: действието мина |
| owner | `/admin/media/library` | Филтрирай | `` | PASS | обход: действието мина |
| owner | `/admin/publish` | Публикувай промените на сайта | `data-publish-start` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Архивирай | `data-act` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Архивирай | `data-bulk` | PASS | hidden в покой; натиска се в v6-bulk-e2e.mjs |
| owner | `/admin/recipes` | Дублирай | `data-act` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Избери всички видими | `` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Изтрий | `data-act data-danger` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Изтрий | `data-bulk` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, v6-a11y-mobile.mjs, zd-forms-e2e.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes` | Изчисти избора | `data-bulk` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes` | Маркирай за публикуване | `data-bulk` | PASS | hidden в покой; натиска се в v6-bulk-e2e.mjs |
| owner | `/admin/recipes` | Премахни от сайта | `data-act` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Премахни от сайта | `data-bulk` | PASS | hidden в покой; натиска се в v6-bulk-e2e.mjs |
| owner | `/admin/recipes` | Премести | `data-act` | PASS | обход: действието мина |
| owner | `/admin/recipes` | Премести | `data-bulk` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, v6-bulk-e2e.mjs, v6-editor-e2e.mjs, v6-lifecycle-e2e.mjs, zd-gallery-extra-e2e.mjs, zd-resilience-e2e.mjs, zd-scenario-a-e2e.mjs |
| owner | `/admin/recipes` | Филтрирай | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | + Нова група съставки | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | + Съставка | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Изтрий стъпката | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Изтрий съставката | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Премести групата нагоре | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Премести групата надолу | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Премести нагоре | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Премести надолу | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Преоразм. | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/new` | Създай чернова | `` | PASS | очакван отказ: празна рецепта → 422 с видима грешка; с данни: zd-scenario-a-e2e.mjs |
| owner | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Архивирай | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Дублирай | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Запази | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Изтрий рецептата | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| owner | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Публикувай рецептата | `data-state` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Архивирай | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Върни | `data-restore` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Дублирай | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | PASS | очакван отказ: снимката вече е заглавна (aria-pressed=true); смяна: e2e-v5-gallery.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | Запази | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Изтрий рецептата | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премахни от сайта | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-a/story` | Запази разказа | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/translation` | Преводът е актуален | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/watermark` | Върни към глобалните | `data-reset` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/watermark` | Запази | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | button | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Архивирай | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Дублирай | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | hidden: няма тест, който да я натиска |
| owner | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | PASS | очакван отказ: снимката вече е заглавна (aria-pressed=true); смяна: e2e-v5-gallery.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | Запази | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Изтрий рецептата | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | PASS | hidden в покой; натиска се в zd-resilience-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | PASS | hidden в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Публикувай рецептата | `data-state` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | PASS | обход: действието мина |
| owner | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | PASS | hidden в покой; натиска се в zd-gallery-extra-e2e.mjs |
| owner | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | PASS | обход: действието мина |
| owner | `/admin/settings` | Направи копие сега | `data-api` | PASS | обход: действието мина |
| owner | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | PASS | обход: действието мина |
| owner | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | PASS | обход: действието мина |
| owner | `/admin/settings` | Смени паролата | `` | PASS | очакван отказ: задължителни полета празни; с данни: zd-forms-e2e.mjs |
| owner | `/admin/site-settings` | Запази | `` | PASS | обход: действието мина |
| owner | `/admin/users` | Изключи | `data-to data-user-toggle` | PASS | обход: действието мина |
| owner | `/admin/users` | Може да публикува | `data-user-publish` | PASS | обход: действието мина |
| owner | `/admin/users` | Нова парола | `data-user-pass` | PASS | обход: действието мина |
| owner | `/admin/users` | Прекрати сесиите (0) | `data-user-revoke` | PASS | обход: действието мина |
| owner | `/admin/users` | Създай | `` | PASS | очакван отказ: задължителни полета празни; с данни: zd-forms-e2e.mjs |
| owner | `/admin/workflow` | За преглед | `data-api` | PASS | обход: действието мина |
| owner | `/admin/workflow` | Изпълни дължимите сега | `data-api` | PASS | обход: действието мина |
| translator | `/admin/media/library` | Технически данни | `` | PASS | обход: действието мина |
| translator | `/admin/media/library` | Филтрирай | `` | PASS | обход: действието мина |
| translator | `/admin/recipes` | Избери всички видими | `` | PASS | обход: действието мина |
| translator | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | PASS | обход: действието мина |
| translator | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | PASS | обход: действието мина |
| translator | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | PASS | обход: действието мина |
| translator | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | PASS | обход: действието мина |
| translator | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | PASS | обход: действието мина |
| translator | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | PASS | обход: действието мина |
| translator | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | PASS | обход: действието мина |
| translator | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | PASS | обход: действието мина |
| translator | `/admin/recipes` | Изчисти избора | `data-bulk` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes` | Филтрирай | `` | PASS | обход: действието мина |
| translator | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | button | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| translator | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| translator | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| translator | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| translator | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | button | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| translator | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| translator | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| translator | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| translator | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | PASS | обход: действието мина |
| translator | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | PASS | обход: действието мина |
| translator | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | PASS | изключена по дизайн, докато не е избран вариант C |
| translator | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | disabled: няма тест, който да я натиска |
| translator | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | button | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| translator | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| translator | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| translator | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| translator | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| translator | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | PASS | скрита за роля без права за запис |
| translator | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | PASS | обход: действието мина |
| translator | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | PASS | обход: действието мина |
| translator | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | PASS | обход: действието мина |
| translator | `/admin/settings` | Смени паролата | `` | PASS | очакван отказ: задължителни полета празни; с данни: zd-forms-e2e.mjs |
| viewer | `/admin/audit` | Филтрирай | `` | PASS | обход: действието мина |
| viewer | `/admin/media-protection` | Включен (само при вариант C) | `` | PASS | disabled в покой; натиска се в zd-ops-e2e.mjs |
| viewer | `/admin/media-protection` | Нанасяне на знак върху всички публични снимки | `` | NOT VERIFIED | disabled: няма тест, който да я натиска |
| viewer | `/admin/media-protection` | Светъл/тъмен знак според яркостта на мястото | `` | NOT VERIFIED | disabled: няма тест, който да я натиска |
| viewer | `/admin/media/library` | Технически данни | `` | PASS | обход: действието мина |
| viewer | `/admin/media/library` | Филтрирай | `` | PASS | обход: действието мина |
| viewer | `/admin/recipes` | Избери всички видими | `` | PASS | обход: действието мина |
| viewer | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | PASS | обход: действието мина |
| viewer | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | PASS | обход: действието мина |
| viewer | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | PASS | обход: действието мина |
| viewer | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | PASS | обход: действието мина |
| viewer | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | PASS | обход: действието мина |
| viewer | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | PASS | обход: действието мина |
| viewer | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | PASS | обход: действието мина |
| viewer | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | PASS | обход: действието мина |
| viewer | `/admin/recipes` | Изчисти избора | `data-bulk` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes` | Филтрирай | `` | PASS | обход: действието мина |
| viewer | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | button | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| viewer | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| viewer | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| viewer | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| viewer | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | button | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| viewer | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| viewer | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | PASS | изключена по дизайн, докато не е избран вариант C |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | disabled: няма тест, който да я натиска |
| viewer | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | button | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | PASS | обход: действието мина |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | PASS | обход: действието мина |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | PASS | само за преглед: контролата е изключена за ролята |
| viewer | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | PASS | disabled в покой; натиска се в e2e-v5-gallery.mjs, zd-gallery-extra-e2e.mjs |
| viewer | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | PASS | disabled в покой; натиска се в zd-gallery-extra-e2e.mjs |
| viewer | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | PASS | скрита за роля без права за запис |
| viewer | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | PASS | обход: действието мина |
| viewer | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | PASS | обход: действието мина |
| viewer | `/admin/settings` | Смени паролата | `` | PASS | очакван отказ: задължителни полета празни; с данни: zd-forms-e2e.mjs |
