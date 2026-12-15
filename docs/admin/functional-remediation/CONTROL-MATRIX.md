# Опис на контролите и матрица UI → backend → тест

Генерирано от `tools/qa/zd-matrix.py` върху обхода по роли (`zd-crawl.mjs`) за ролите: admin, editor, editorpub, moderator, owner, translator, viewer. Единица = уникална двойка контрола × роля × страница/състояние (страницата носи състоянието: рецепта със снимки, без снимки, публикувана, чернова, превод и т.н.).

* Общо (знаменател): **4061**
* NOT VERIFIED: 2567
* PASS: 1494
* Покритие = проверени / всички = **1494/4061 = 36.8 %**; FAIL, BLOCKED и NOT VERIFIED не се броят за PASS.

## По роли

| Роля | Всички | PASS | NOT VERIFIED | FAIL |
|---|---|---|---|---|
| admin | 803 | 176 | 627 | 0 |
| editor | 661 | 155 | 506 | 0 |
| editorpub | 673 | 154 | 519 | 0 |
| moderator | 48 | 18 | 30 | 0 |
| owner | 820 | 724 | 96 | 0 |
| translator | 506 | 133 | 373 | 0 |
| viewer | 550 | 134 | 416 | 0 |

## Непотвърдени и неуспешни (всички)

| Роля | Страница | Вид | Контрола | Цел | Статус | Защо |
|---|---|---|---|---|---|---|
| admin | `/admin` | action | Изтрий | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin` | action | Одобри | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin` | action | Отхвърли | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin` | action | Скрий | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/audit` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/audit` | field | Действие (започва с) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/audit` | field | Кой | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/audit` | field | Обект | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/audit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/audit` | link | Напред → | `?page=2` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/backups` | action | Направи копие | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/backups` | action | Оригинални снимки (по-голямо) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/backups` | action | Рецепти, превод, таксономия и снимки на сайта | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/backups` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/categories` | action | Архив Десерти | `data-cat-archived` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | action | Архив Мезета и закуски | `data-cat-archived` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | action | Архив Основни ястия | `data-cat-archived` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | action | Архив Супи | `data-cat-archived` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | action | Добави категорията | `` | NOT VERIFIED | обход: no-effect |
| admin | `/admin/categories` | action | Запази | `data-cat-save` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | action | Преименувай / обедини | `data-from data-rename` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | field | Name in English | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Име на български | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Корица на Десерти | `data-cat-cover` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Корица на Мезета и закуски | `data-cat-cover` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Корица на Основни ястия | `data-cat-cover` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Корица на Супи | `data-cat-cover` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Ред на Десерти | `data-cat-order` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Ред на Мезета и закуски | `data-cat-order` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Ред на Основни ястия | `data-cat-order` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Ред на Супи | `data-cat-order` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Родител на Десерти | `data-cat-parent` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Родител на Мезета и закуски | `data-cat-parent` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Родител на Основни ястия | `data-cat-parent` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | field | Родител на Супи | `data-cat-parent` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/categories` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/comments` | action | Търси | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments` | field | Рецепта (адрес) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/comments` | field | Търсене в текста или автора | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/comments` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/comments?status=approved` | action | Блокирай автора | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments?status=approved` | action | Игнорирай жалбите | `data-api` | NOT VERIFIED | обход: vanished |
| admin | `/admin/comments?status=approved` | action | Изтрий | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments?status=approved` | action | Отговор | `data-reply-toggle` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments?status=approved` | action | Публикувай отговора | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/comments?status=approved` | action | Скрий | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments?status=approved` | action | Търси | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments?status=approved` | field | Отговор от редакцията | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/comments?status=approved` | field | Рецепта (адрес) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/comments?status=approved` | field | Търсене в текста или автора | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/comments?status=approved` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/cuisines` | action | Архивирай | `data-cu-status data-to` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/cuisines` | action | Добави кухнята | `` | NOT VERIFIED | обход: no-effect |
| admin | `/admin/cuisines` | action | Редактирай | `data-cu-edit` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/cuisines` | action | Слей в… | `data-cu-merge data-name` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/cuisines` | field | Description (EN) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/cuisines` | field | Name in English | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/cuisines` | field | Идентификатор (латиница, напр. greek) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/cuisines` | field | Име на български | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/cuisines` | field | Описание (BG) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/cuisines` | field | Регион | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/cuisines` | field | Родителска кухня (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/cuisines` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/duplicates` | action | Сканирай снимките | `data-dup-scan` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/duplicates` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/import` | action | Внеси като чернови | `data-mode` | NOT VERIFIED | обход: disabled |
| admin | `/admin/import` | action | Сух преглед | `data-mode` | NOT VERIFIED | обход: http-error |
| admin | `/admin/import` | field | ZIP файл | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/import` | field | Файл | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/import` | field | Формат | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/import` | field | …или поставете текста | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/import` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/media` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/media-protection` | action | Включен (само при вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media-protection` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media-protection` | action | Нанасяне на знак върху всички публични снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media-protection` | action | Светъл/тъмен знак според яркостта на мястото | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media-protection` | field | brandText | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | copyrightHolder | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | copyrightYearMode | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | copyrightYearStart | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | domainLabel | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | insetPct | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | mode | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | monogramText | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | position | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | primaryOpacity | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | printOpacityFactor | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | roleMax.card | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | roleMax.gallery | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | roleMax.hero | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | roleMax.lightbox | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | roleMax.print | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | roleMax.schema | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | roleMax.social | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | roleMax.step | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | roleMax.thumb | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | scale | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | secondaryOpacity | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | socialOpacityBoost | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | field | variant | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media-protection` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/media/library` | action | Избери umxo57lxj-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57m22-b76d792f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57mm0-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57mm0-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57mq6-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57mq6-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57mtl-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57mtl-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57my2-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57my2-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57n1i-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57n1i-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57n55-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57n55-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57n8l-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57n8l-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57nbz-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57nbz-0aa5d5ba.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57nf6-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57nf6-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57nju-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57nju-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57npa-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57npa-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57nts-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57nts-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57ny7-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57ny7-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57o3f-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57o3f-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57o7q-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57o7q-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57oci-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57oci-82c6f89b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57ogc-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57ogc-b0854536.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57okh-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57okh-3d833d97.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57ooe-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57ooe-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57osk-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57osk-df13cec6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57ow9-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57ow9-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57ozf-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57ozf-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57p2j-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери umxo57p5u-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Избери всички на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Копирай | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/media/library` | action | Премести | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/media/library` | action | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | field | В рецепта: | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media/library` | field | КатегорияВсичкиДесертиМезета и закускиОсновни ястияСупи | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media/library` | field | Качена/промененаПо всяко времеПоследните 7 дниПоследните 30 дниПоследн | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media/library` | field | КухняВсичкиАзиатска (всички)БританскаБългарскаВиетнамскаИндийскаИндоне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media/library` | field | ПодредбаПо рецептаПо име на файлаНай-новиНай-стариНай-големи | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media/library` | field | Роля / състояниеВсичкиЗаглавниКъм стъпкаСамо в галериятаБез описание в | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media/library` | field | Търсене | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media/library` | field | ФорматВсичкиwebp | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/media/library` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/media/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/media?recipe=qa-recipe-a` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/publish` | action | Публикувай промените на сайта | `data-publish-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/publish` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/ratings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes` | action | Архивирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Архивирай | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | action | Дублирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Избери всички видими | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Избери „Тест архивирана“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Избери „Тест без снимки“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Избери „Тест за масово изтриване 3“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Избери „Тест рецепта А“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Избери „Тест рецепта Б“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Избери „Тест с голяма галерия“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Избери „Тест с една снимка“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Избери „Тест чернова В“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Изтрий | `data-act data-danger` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Изтрий | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | action | Изчисти избора | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | action | Маркирай за публикуване | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | action | Премахни от сайта | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Премахни от сайта | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | action | Премести | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | action | Премести | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | field | Категория | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes` | field | Липсва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes` | field | Национална кухня | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes` | field | Подредба | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes` | field | Състояние | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes` | field | Търсене | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes` | link | Плочки | `?view=grid` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes` | link | Списък | `?view=list` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/new` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | action | Създай чернова | `` | NOT VERIFIED | обход: http-error |
| admin | `/admin/recipes/new` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Адрес (slug) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/new` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-no-photo/edit` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Изтрий рецептата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Публикувай рецептата | `data-state` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-no-photo/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-no-photo/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-no-photo/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Върни | `data-restore` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий рецептата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Премахни от сайта | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Към стъпка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Описание на снимката (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Подпис на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Произход на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/story` | action | Запази разказа | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/story` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/translation` | action | Запази превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/translation` | action | Преводът е актуален | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/translation` | action | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/translation` | field | Заглавие (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/translation` | field | Описание (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/translation` | field | Описание (alt) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/translation` | field | Статус на превода | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/translation` | field | Съставка (1 л) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/translation` | field | Съставка (5 г) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/translation` | field | Текст (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | action | Вторичен знак (вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/watermark` | action | Върни към глобалните | `data-reset` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/watermark` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/watermark` | action | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57k2s-0c5bf95f.webp | `?file=umxo57k2s-0c5bf95f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57k7y-b76d792f.webp | `?file=umxo57k7y-b76d792f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kc1-9ddda238.webp | `?file=umxo57kc1-9ddda238.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kfv-dbac7fc4.webp | `?file=umxo57kfv-dbac7fc4.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kjs-fd18c1de.webp | `?file=umxo57kjs-fd18c1de.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kna-03cd6a8b.webp | `?file=umxo57kna-03cd6a8b.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kqn-dd88bb41.webp | `?file=umxo57kqn-dd88bb41.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57ku3-0aa5d5ba.webp | `?file=umxo57ku3-0aa5d5ba.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kxc-2e8dd81e.webp | `?file=umxo57kxc-2e8dd81e.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57l0m-d3a20e70.webp | `?file=umxo57l0m-d3a20e70.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-a/watermark` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий рецептата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Публикувай рецептата | `data-state` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Към стъпка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Описание на снимката (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Подпис на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Произход на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/recipes/qa-recipe-c/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/qa-recipe-c/translation` | action | Създай чернова на превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/recipes/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/reports` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/seo` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/settings` | action | Направи копие сега | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/settings` | action | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/settings` | action | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/settings` | action | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| admin | `/admin/settings` | field | Нова парола (поне 12 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/settings` | field | Текуща парола | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/settings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/site-settings` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/site-settings` | field | Copyright holder (English) (до 80 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/site-settings` | field | Site description (English) (до 300 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/site-settings` | field | Site name (English) (до 80 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/site-settings` | field | Tagline (English) (до 120 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/site-settings` | field | Автор в структурираните данни (до 80 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/site-settings` | field | Име на сайта (български) (до 80 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/site-settings` | field | Носител на авторските права (български) (до 80 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/site-settings` | field | Описание на сайта (български) (до 300 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/site-settings` | field | Подзаглавие (български) (до 120 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| admin | `/admin/site-settings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/translations` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| admin | `/admin/workflow` | action | За преглед | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/workflow` | action | Изпълни дължимите сега | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/workflow` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/categories` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/cuisines` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/duplicates` | action | Сканирай снимките | `data-dup-scan` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/duplicates` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/import` | action | Внеси като чернови | `data-mode` | NOT VERIFIED | обход: disabled |
| editor | `/admin/import` | action | Сух преглед | `data-mode` | NOT VERIFIED | обход: http-error |
| editor | `/admin/import` | field | ZIP файл | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/import` | field | Файл | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/import` | field | Формат | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/import` | field | …или поставете текста | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/import` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/media` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/media/library` | action | Избери umxo57lz1-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57m3q-b76d792f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57mnr-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57mnr-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57mrr-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57mrr-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57mvk-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57mvk-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57mzs-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57mzs-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57n38-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57n38-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57n6x-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57n6x-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57naa-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57naa-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57ndl-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57ndl-0aa5d5ba.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57nhj-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57nhj-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57nma-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57nma-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57ns8-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57ns8-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57nwz-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57nwz-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57o18-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57o18-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57o5k-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57o5k-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57oan-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57oan-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57oeo-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57oeo-82c6f89b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57oit-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57oit-b0854536.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57on6-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57on6-3d833d97.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57orf-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57orf-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57ov9-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57ov9-df13cec6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57oyp-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57oyp-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57p1m-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57p1m-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57p5f-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери umxo57p8x-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Избери всички на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Копирай | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/media/library` | action | Премести | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/media/library` | action | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | field | В рецепта: | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/media/library` | field | КатегорияВсичкиДесертиМезета и закускиОсновни ястияСупи | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/media/library` | field | Качена/промененаПо всяко времеПоследните 7 дниПоследните 30 дниПоследн | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/media/library` | field | КухняВсичкиАзиатска (всички)БританскаБългарскаВиетнамскаИндийскаИндоне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/media/library` | field | ПодредбаПо рецептаПо име на файлаНай-новиНай-стариНай-големи | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/media/library` | field | Роля / състояниеВсичкиЗаглавниКъм стъпкаСамо в галериятаБез описание в | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/media/library` | field | Търсене | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/media/library` | field | ФорматВсичкиwebp | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/media/library` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/media/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/media?recipe=qa-recipe-a` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/publish` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes` | action | Дублирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Избери всички видими | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Избери „Тест архивирана“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Избери „Тест без снимки“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Избери „Тест за масово изтриване 3“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Избери „Тест рецепта А“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Избери „Тест рецепта Б“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Избери „Тест с голяма галерия“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Избери „Тест с една снимка“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Избери „Тест чернова В“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Изчисти избора | `data-bulk` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes` | action | Премести | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | action | Премести | `data-bulk` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | field | Категория | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes` | field | Липсва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes` | field | Национална кухня | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes` | field | Подредба | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes` | field | Състояние | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes` | field | Търсене | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes` | link | Плочки | `?view=grid` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes` | link | Списък | `?view=list` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/new` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | action | Създай чернова | `` | NOT VERIFIED | обход: http-error |
| editor | `/admin/recipes/new` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Адрес (slug) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/new` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-no-photo/edit` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-no-photo/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-no-photo/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-no-photo/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Върни | `data-restore` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Към стъпка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Описание на снимката (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Подпис на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Произход на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/story` | action | Запази разказа | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/story` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/translation` | action | Запази превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/translation` | action | Преводът е актуален | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/translation` | action | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/translation` | field | Заглавие (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/translation` | field | Описание (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/translation` | field | Описание (alt) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/translation` | field | Статус на превода | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/translation` | field | Съставка (1 л) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/translation` | field | Съставка (5 г) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/translation` | field | Текст (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | action | Вторичен знак (вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/watermark` | action | Върни към глобалните | `data-reset` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/watermark` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/watermark` | action | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57k4z-0c5bf95f.webp | `?file=umxo57k4z-0c5bf95f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57k9r-b76d792f.webp | `?file=umxo57k9r-b76d792f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kdu-9ddda238.webp | `?file=umxo57kdu-9ddda238.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57khg-dbac7fc4.webp | `?file=umxo57khg-dbac7fc4.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kl4-fd18c1de.webp | `?file=umxo57kl4-fd18c1de.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kos-03cd6a8b.webp | `?file=umxo57kos-03cd6a8b.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kse-dd88bb41.webp | `?file=umxo57kse-dd88bb41.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kvi-0aa5d5ba.webp | `?file=umxo57kvi-0aa5d5ba.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kyv-2e8dd81e.webp | `?file=umxo57kyv-2e8dd81e.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57l23-d3a20e70.webp | `?file=umxo57l23-d3a20e70.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-a/watermark` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Към стъпка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Описание на снимката (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Подпис на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Произход на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/recipes/qa-recipe-c/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/qa-recipe-c/translation` | action | Създай чернова на превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/recipes/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/reports` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/seo` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/settings` | action | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/settings` | action | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/settings` | action | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| editor | `/admin/settings` | field | Нова парола (поне 12 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/settings` | field | Текуща парола | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editor | `/admin/settings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/translations` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editor | `/admin/workflow` | action | За преглед | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/workflow` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/categories` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/cuisines` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/duplicates` | action | Сканирай снимките | `data-dup-scan` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/duplicates` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/import` | action | Внеси като чернови | `data-mode` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/import` | action | Сух преглед | `data-mode` | NOT VERIFIED | обход: http-error |
| editorpub | `/admin/import` | field | ZIP файл | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/import` | field | Файл | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/import` | field | Формат | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/import` | field | …или поставете текста | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/import` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/media` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/media/library` | action | Избери umxo5h2yu-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h31x-b76d792f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3km-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3km-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3nw-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3nw-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3qt-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3qt-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3tp-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3tp-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3ws-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3ws-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3zv-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h3zv-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h43f-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h43f-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h471-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4a2-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4a2-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4d3-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4d3-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4fz-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4fz-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4jm-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4jm-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4nj-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4nj-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4qq-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4qq-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4u6-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4u6-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4x6-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h4x6-82c6f89b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h50i-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h50i-b0854536.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h543-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h56y-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h56y-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h59w-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h59w-df13cec6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h5cr-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h5cr-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h5fp-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h5fp-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h5it-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h5it-50666b29.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h5mg-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери umxo5h5mg-b7ae2fe0.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Избери всички на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Копирай | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/media/library` | action | Премести | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/media/library` | action | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | field | В рецепта: | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/media/library` | field | КатегорияВсичкиДесертиМезета и закускиОсновни ястияСупи | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/media/library` | field | Качена/промененаПо всяко времеПоследните 7 дниПоследните 30 дниПоследн | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/media/library` | field | КухняВсичкиАзиатска (всички)БританскаБългарскаВиетнамскаИндийскаИндоне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/media/library` | field | ПодредбаПо рецептаПо име на файлаНай-новиНай-стариНай-големи | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/media/library` | field | Роля / състояниеВсичкиЗаглавниКъм стъпкаСамо в галериятаБез описание в | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/media/library` | field | Търсене | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/media/library` | field | ФорматВсичкиwebp | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/media/library` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/media/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/media?recipe=qa-recipe-a` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/publish` | action | Публикувай промените на сайта | `data-publish-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/publish` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes` | action | Архивирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Архивирай | `data-bulk` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes` | action | Дублирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Избери всички видими | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Избери „Тест архивирана“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Избери „Тест без снимки“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Избери „Тест за масово изтриване 3“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Избери „Тест рецепта А“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Избери „Тест рецепта Б“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Избери „Тест с голяма галерия“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Избери „Тест с една снимка“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Избери „Тест чернова В“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Изчисти избора | `data-bulk` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes` | action | Маркирай за публикуване | `data-bulk` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes` | action | Премахни от сайта | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Премахни от сайта | `data-bulk` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes` | action | Премести | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | action | Премести | `data-bulk` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | field | Категория | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes` | field | Липсва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes` | field | Национална кухня | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes` | field | Подредба | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes` | field | Състояние | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes` | field | Търсене | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes` | link | Плочки | `?view=grid` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes` | link | Списък | `?view=list` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/new` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | action | Създай чернова | `` | NOT VERIFIED | обход: http-error |
| editorpub | `/admin/recipes/new` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Адрес (slug) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/new` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Публикувай рецептата | `data-state` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-no-photo/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Върни | `data-restore` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Премахни от сайта | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Към стъпка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Описание на снимката (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Подпис на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Произход на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/story` | action | Запази разказа | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/story` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | action | Запази превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | action | Преводът е актуален | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | action | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | field | Заглавие (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | field | Описание (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | field | Описание (alt) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | field | Статус на превода | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | field | Съставка (1 л) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | field | Съставка (5 г) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | field | Текст (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | action | Вторичен знак (вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | action | Върни към глобалните | `data-reset` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | action | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5h15v-0c5bf95f.webp | `?file=umxo5h15v-0c5bf95f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5h19x-b76d792f.webp | `?file=umxo5h19x-b76d792f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5h1di-9ddda238.webp | `?file=umxo5h1di-9ddda238.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5h1gt-dbac7fc4.webp | `?file=umxo5h1gt-dbac7fc4.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5h1k0-fd18c1de.webp | `?file=umxo5h1k0-fd18c1de.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5h1nx-03cd6a8b.webp | `?file=umxo5h1nx-03cd6a8b.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5h1sj-dd88bb41.webp | `?file=umxo5h1sj-dd88bb41.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5h1wf-0aa5d5ba.webp | `?file=umxo5h1wf-0aa5d5ba.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5h1zw-2e8dd81e.webp | `?file=umxo5h1zw-2e8dd81e.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5h234-d3a20e70.webp | `?file=umxo5h234-d3a20e70.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Публикувай рецептата | `data-state` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Към стъпка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Описание на снимката (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Подпис на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Произход на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/qa-recipe-c/translation` | action | Създай чернова на превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/recipes/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/reports` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/seo` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/settings` | action | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/settings` | action | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/settings` | action | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| editorpub | `/admin/settings` | field | Нова парола (поне 12 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/settings` | field | Текуща парола | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| editorpub | `/admin/settings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/translations` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| editorpub | `/admin/workflow` | action | За преглед | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/workflow` | action | Изпълни дължимите сега | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/workflow` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| moderator | `/admin` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| moderator | `/admin/comments` | action | Блокирай автора | `data-api data-body data-confirm` | NOT VERIFIED | обход: vanished |
| moderator | `/admin/comments` | action | Изтрий | `data-api data-body data-confirm` | NOT VERIFIED | обход: vanished |
| moderator | `/admin/comments` | action | Одобри | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments` | action | Отхвърли | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments` | action | Публикувай отговора | `` | NOT VERIFIED | обход: hidden |
| moderator | `/admin/comments` | action | Търси | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments` | field | Отговор от редакцията | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| moderator | `/admin/comments` | field | Рецепта (адрес) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| moderator | `/admin/comments` | field | Търсене в текста или автора | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| moderator | `/admin/comments` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| moderator | `/admin/comments?status=approved` | action | Блокирай автора | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | action | Игнорирай жалбите | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | action | Изтрий | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | action | Отговор | `data-reply-toggle` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | action | Публикувай отговора | `` | NOT VERIFIED | обход: hidden |
| moderator | `/admin/comments?status=approved` | action | Скрий | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | action | Търси | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | field | Отговор от редакцията | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| moderator | `/admin/comments?status=approved` | field | Рецепта (адрес) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| moderator | `/admin/comments?status=approved` | field | Търсене в текста или автора | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| moderator | `/admin/comments?status=approved` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| moderator | `/admin/publish` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| moderator | `/admin/ratings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| moderator | `/admin/settings` | action | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/settings` | action | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/settings` | action | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| moderator | `/admin/settings` | field | Нова парола (поне 12 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| moderator | `/admin/settings` | field | Текуща парола | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| moderator | `/admin/settings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin` | action | Изтрий | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin` | action | Отхвърли | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin` | action | Скрий | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/audit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/audit` | link | Напред → | `?page=2` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/backups` | action | Рецепти, превод, таксономия и снимки на сайта | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/backups` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/categories` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/comments` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/comments?status=approved` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/cuisines` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/duplicates` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/import` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/media` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/media-protection` | action | Включен (само при вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/media-protection` | action | Нанасяне на знак върху всички публични снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/media-protection` | action | Светъл/тъмен знак според яркостта на мястото | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/media-protection` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/media/library` | action | Избери всички на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/media/library` | action | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/media/library` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/media/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/media?recipe=qa-recipe-a` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/publish` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/ratings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes` | action | Дублирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes` | link | Плочки | `?view=grid` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes` | link | Списък | `?view=list` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/new` | action | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| owner | `/admin/recipes/new` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-no-photo/edit` | action | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | Върни | `data-restore` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | Премахни от сайта | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/story` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | action | Вторичен знак (вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57k37-0c5bf95f.webp | `?file=umxo57k37-0c5bf95f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57k8d-b76d792f.webp | `?file=umxo57k8d-b76d792f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kcj-9ddda238.webp | `?file=umxo57kcj-9ddda238.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kg1-dbac7fc4.webp | `?file=umxo57kg1-dbac7fc4.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kjz-fd18c1de.webp | `?file=umxo57kjz-fd18c1de.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kne-03cd6a8b.webp | `?file=umxo57kne-03cd6a8b.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kr7-dd88bb41.webp | `?file=umxo57kr7-dd88bb41.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kum-0aa5d5ba.webp | `?file=umxo57kum-0aa5d5ba.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57kxx-2e8dd81e.webp | `?file=umxo57kxx-2e8dd81e.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | umxo57l16-d3a20e70.webp | `?file=umxo57l16-d3a20e70.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-a/watermark` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-c/edit` | action | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | action | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | action | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/qa-recipe-c/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/recipes/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/reports` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/seo` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/settings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/site-settings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/translations` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/users` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| owner | `/admin/workflow` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/categories` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/cuisines` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/duplicates` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/media` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/media/library` | action | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/media/library` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/media/library` | field | КатегорияВсичкиДесертиМезета и закускиОсновни ястияСупи | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/media/library` | field | Качена/промененаПо всяко времеПоследните 7 дниПоследните 30 дниПоследн | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/media/library` | field | КухняВсичкиБългарскаИталианскаЯпонска | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/media/library` | field | ПодредбаПо рецептаПо име на файлаНай-новиНай-стариНай-големи | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/media/library` | field | Роля / състояниеВсичкиЗаглавниКъм стъпкаСамо в галериятаБез описание в | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/media/library` | field | Търсене | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/media/library` | field | ФорматВсичкиwebp | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/media/library` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/media/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/media?recipe=qa-recipe-a` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/publish` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes` | action | Избери всички видими | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | action | Избери „Тест архивирана“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | action | Избери „Тест без снимки“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | action | Избери „Тест за масово изтриване 3“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | action | Избери „Тест рецепта А“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | action | Избери „Тест рецепта Б“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | action | Избери „Тест с голяма галерия“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | action | Избери „Тест с една снимка“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | action | Избери „Тест чернова В“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | action | Изчисти избора | `data-bulk` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | field | Категория | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes` | field | Липсва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes` | field | Национална кухня | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes` | field | Подредба | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes` | field | Състояние | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes` | field | Търсене | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes` | link | Плочки | `?view=grid` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes` | link | Списък | `?view=list` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-no-photo/edit` | action | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | + Съставка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Избери всички | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-no-photo/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-no-photo/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-no-photo/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | + Съставка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Заглавна: снимка 1 | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Избери всички | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Избери снимка 1 | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Направи снимка 2 заглавна | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Още действия за снимка 1 | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Към стъпка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Описание на снимката (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Подпис на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Произход на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/story` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/translation` | action | Запази превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-a/translation` | action | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-a/translation` | field | Заглавие (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/translation` | field | Описание (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/translation` | field | Описание (alt) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/translation` | field | Статус на превода | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/translation` | field | Съставка (1 л) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/translation` | field | Съставка (5 г) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/translation` | field | Текст (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | action | Вторичен знак (вариант C) | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-a/watermark` | action | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5itwv-0c5bf95f.webp | `?file=umxo5itwv-0c5bf95f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5iu0r-b76d792f.webp | `?file=umxo5iu0r-b76d792f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5iu5n-9ddda238.webp | `?file=umxo5iu5n-9ddda238.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5iu9i-dbac7fc4.webp | `?file=umxo5iu9i-dbac7fc4.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5iucq-fd18c1de.webp | `?file=umxo5iucq-fd18c1de.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5iufn-03cd6a8b.webp | `?file=umxo5iufn-03cd6a8b.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5iuii-dd88bb41.webp | `?file=umxo5iuii-dd88bb41.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5iulj-0aa5d5ba.webp | `?file=umxo5iulj-0aa5d5ba.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5iuop-2e8dd81e.webp | `?file=umxo5iuop-2e8dd81e.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5iuss-d3a20e70.webp | `?file=umxo5iuss-d3a20e70.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-a/watermark` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | + Съставка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Заглавна: снимка 1 | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Избери всички | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Избери снимка 1 | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Направи снимка 2 заглавна | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Още действия за снимка 1 | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Към стъпка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Описание на снимката (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Подпис на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Произход на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/recipes/qa-recipe-c/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/qa-recipe-c/translation` | action | Създай чернова на превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-c/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/recipes/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/reports` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/seo` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/settings` | action | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/settings` | action | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/settings` | action | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| translator | `/admin/settings` | field | Нова парола (поне 12 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/settings` | field | Текуща парола | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| translator | `/admin/settings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/translations` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| translator | `/admin/workflow` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/audit` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/audit` | field | Действие (започва с) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/audit` | field | Кой | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/audit` | field | Обект | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/audit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/categories` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/cuisines` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/duplicates` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/media` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/media-protection` | action | Включен (само при вариант C) | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/media-protection` | action | Нанасяне на знак върху всички публични снимки | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/media-protection` | action | Светъл/тъмен знак според яркостта на мястото | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/media-protection` | field | brandText | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | copyrightHolder | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | copyrightYearMode | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | copyrightYearStart | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | domainLabel | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | insetPct | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | mode | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | monogramText | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | position | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | primaryOpacity | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | printOpacityFactor | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | roleMax.card | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | roleMax.gallery | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | roleMax.hero | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | roleMax.lightbox | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | roleMax.print | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | roleMax.schema | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | roleMax.social | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | roleMax.step | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | roleMax.thumb | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | scale | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | secondaryOpacity | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | socialOpacityBoost | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | field | variant | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media-protection` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/media/library` | action | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/media/library` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/media/library` | field | КатегорияВсичкиДесертиМезета и закускиОсновни ястияСупи | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media/library` | field | Качена/промененаПо всяко времеПоследните 7 дниПоследните 30 дниПоследн | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media/library` | field | КухняВсичкиБългарскаИталианскаЯпонска | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media/library` | field | ПодредбаПо рецептаПо име на файлаНай-новиНай-стариНай-големи | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media/library` | field | Роля / състояниеВсичкиЗаглавниКъм стъпкаСамо в галериятаБез описание в | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media/library` | field | Търсене | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media/library` | field | ФорматВсичкиwebp | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/media/library` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/media/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/media?recipe=qa-recipe-a` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/publish` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes` | action | Избери всички видими | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | action | Избери „Тест архивирана“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | action | Избери „Тест без снимки“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | action | Избери „Тест за масово изтриване 3“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | action | Избери „Тест рецепта А“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | action | Избери „Тест рецепта Б“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | action | Избери „Тест с голяма галерия“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | action | Избери „Тест с една снимка“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | action | Избери „Тест чернова В“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | action | Изчисти избора | `data-bulk` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes` | action | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | field | Категория | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes` | field | Липсва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes` | field | Национална кухня | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes` | field | Подредба | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes` | field | Състояние | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes` | field | Търсене | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes` | link | Плочки | `?view=grid` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes` | link | Списък | `?view=list` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | + Съставка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Избери всички | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-no-photo/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | + Съставка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Заглавна: снимка 1 | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Избери всички | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Избери снимка 1 | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Направи снимка 2 заглавна | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Още действия за снимка 1 | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Към стъпка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Описание на снимката (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Подпис на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Произход на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/story` | field | Заглавие на етапа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/story` | field | Описание (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/story` | field | Подпис (английски) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/story` | field | Подпис (български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/story` | field | Стъпка от приготвянето | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/story` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/translation` | action | Запази превода | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/translation` | action | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/translation` | field | Заглавие (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/translation` | field | Описание (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/translation` | field | Описание (alt) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/translation` | field | Статус на превода | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/translation` | field | Съставка (1 л) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/translation` | field | Съставка (5 г) (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/translation` | field | Текст (English) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | action | Вторичен знак (вариант C) | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | action | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | dx | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | dy | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | mode | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | opacity | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | position | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | role | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | field | scale | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5ktls-0c5bf95f.webp | `?file=umxo5ktls-0c5bf95f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5ktpb-b76d792f.webp | `?file=umxo5ktpb-b76d792f.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5ktt2-9ddda238.webp | `?file=umxo5ktt2-9ddda238.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5ktwo-dbac7fc4.webp | `?file=umxo5ktwo-dbac7fc4.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5ku06-fd18c1de.webp | `?file=umxo5ku06-fd18c1de.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5ku33-03cd6a8b.webp | `?file=umxo5ku33-03cd6a8b.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5ku5z-dd88bb41.webp | `?file=umxo5ku5z-dd88bb41.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5ku8v-0aa5d5ba.webp | `?file=umxo5ku8v-0aa5d5ba.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5kubv-2e8dd81e.webp | `?file=umxo5kubv-2e8dd81e.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | umxo5kuex-d3a20e70.webp | `?file=umxo5kuex-d3a20e70.webp` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | + Съставка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | button | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Заглавна: снимка 1 | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Избери всички | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Избери снимка 1 | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | На позиция… | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Направи снимка 2 заглавна | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Още действия за снимка 1 | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | action | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Mise en place (подготовка преди готвене) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Алергени (редакционна индикация – не е проверена) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Вид кухня (свободен текст) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Време (мин, за таймера) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Въведение | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Върни подредба от историята | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Готвене (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Група 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Допълнителни бележки (Markdown, по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Етикети | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Забележка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Заглавие (на български) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Заглавие на стъпката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Заместители | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Защо (по желание) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Избор на снимки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Изрязване на миниатюрите | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Име на съставката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Как разбираш, че е готово | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Какво да се избягва | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Какво се прави | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Категория (вид ястие) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Количество | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Консистенция, текстура и баланс на вкуса | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Контекст (регионален/културен, само ако е сигурен) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Контрол на температурата | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Кратко описание (до 240 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Към стъпка | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Мерна единица | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Начин на готвене (техника) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Описание на снимката (alt) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Основна техника | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Подготовка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Поднасяне в чиния | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Подпис на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Порции | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Почивка (мин) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Произход на снимката | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Раздел | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Размер на снимките | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Редакторски статус | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Сервиране | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Снимка към стъпка 1 | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Съвети от шефа | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Съхранение и претопляне | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Трудност | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | field | Чести грешки | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/recipes/qa-recipe-c/edit` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/qa-recipe-c/translation` | action | Създай чернова на превода | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/translation` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/recipes/trash` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/reports` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/seo` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/settings` | action | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/settings` | action | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/settings` | action | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| viewer | `/admin/settings` | field | Нова парола (поне 12 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/settings` | field | Текуща парола | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/settings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/site-settings` | field | Copyright holder (English) (до 80 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/site-settings` | field | Site description (English) (до 300 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/site-settings` | field | Site name (English) (до 80 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/site-settings` | field | Tagline (English) (до 120 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/site-settings` | field | Автор в структурираните данни (до 80 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/site-settings` | field | Име на сайта (български) (до 80 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/site-settings` | field | Носител на авторските права (български) (до 80 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/site-settings` | field | Описание на сайта (български) (до 300 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/site-settings` | field | Подзаглавие (български) (до 120 знака) | `` | NOT VERIFIED | попълване и запис не са проверени за тази роля/състояние |
| viewer | `/admin/site-settings` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/translations` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |
| viewer | `/admin/workflow` | link | Към съдържанието | `#main` | NOT VERIFIED | котва или външен адрес – не се следва от обхода |

## Пълна матрица (действия)

| Роля | Страница | Контрола | Цел (endpoint / data) | Статус | Доказателство |
|---|---|---|---|---|---|
| admin | `/admin` | Изтрий | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin` | Одобри | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin` | Отхвърли | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin` | Скрий | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/audit` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/backups` | Направи копие | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/backups` | Оригинални снимки (по-голямо) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/backups` | Рецепти, превод, таксономия и снимки на сайта | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | Архив Десерти | `data-cat-archived` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | Архив Мезета и закуски | `data-cat-archived` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | Архив Основни ястия | `data-cat-archived` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | Архив Супи | `data-cat-archived` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | Добави категорията | `` | NOT VERIFIED | обход: no-effect |
| admin | `/admin/categories` | Запази | `data-cat-save` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/categories` | Преименувай / обедини | `data-from data-rename` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments` | Търси | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments?status=approved` | Блокирай автора | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments?status=approved` | Игнорирай жалбите | `data-api` | NOT VERIFIED | обход: vanished |
| admin | `/admin/comments?status=approved` | Изтрий | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments?status=approved` | Отговор | `data-reply-toggle` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments?status=approved` | Публикувай отговора | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/comments?status=approved` | Скрий | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/comments?status=approved` | Търси | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/cuisines` | Архивирай | `data-cu-status data-to` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/cuisines` | Добави кухнята | `` | NOT VERIFIED | обход: no-effect |
| admin | `/admin/cuisines` | Редактирай | `data-cu-edit` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/cuisines` | Слей в… | `data-cu-merge data-name` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/duplicates` | Сканирай снимките | `data-dup-scan` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/import` | Внеси като чернови | `data-mode` | NOT VERIFIED | обход: disabled |
| admin | `/admin/import` | Сух преглед | `data-mode` | NOT VERIFIED | обход: http-error |
| admin | `/admin/media-protection` | Включен (само при вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media-protection` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media-protection` | Нанасяне на знак върху всички публични снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media-protection` | Светъл/тъмен знак според яркостта на мястото | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57lxj-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57m22-b76d792f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57mm0-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57mm0-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57mq6-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57mq6-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57mtl-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57mtl-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57my2-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57my2-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57n1i-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57n1i-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57n55-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57n55-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57n8l-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57n8l-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57nbz-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57nbz-0aa5d5ba.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57nf6-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57nf6-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57nju-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57nju-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57npa-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57npa-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57nts-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57nts-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57ny7-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57ny7-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57o3f-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57o3f-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57o7q-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57o7q-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57oci-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57oci-82c6f89b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57ogc-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57ogc-b0854536.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57okh-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57okh-3d833d97.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57ooe-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57ooe-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57osk-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57osk-df13cec6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57ow9-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57ow9-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57ozf-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57ozf-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57p2j-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери umxo57p5u-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Избери всички на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Копирай | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/media/library` | Премести | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/media/library` | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/media/library` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/publish` | Публикувай промените на сайта | `data-publish-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Архивирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Архивирай | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | Дублирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Избери всички видими | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Изтрий | `data-act data-danger` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Изтрий | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | Изчисти избора | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | Маркирай за публикуване | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | Премахни от сайта | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Премахни от сайта | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | Премести | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes` | Премести | `data-bulk` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/new` | Създай чернова | `` | NOT VERIFIED | обход: http-error |
| admin | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | button | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Изтрий рецептата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Публикувай рецептата | `data-state` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | button | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Върни | `data-restore` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Изтрий рецептата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премахни от сайта | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-a/story` | Запази разказа | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/translation` | Преводът е актуален | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/watermark` | Върни към глобалните | `data-reset` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/watermark` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | button | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Изтрий рецептата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Публикувай рецептата | `data-state` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| admin | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| admin | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/settings` | Направи копие сега | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/settings` | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| admin | `/admin/site-settings` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/workflow` | За преглед | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| admin | `/admin/workflow` | Изпълни дължимите сега | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/duplicates` | Сканирай снимките | `data-dup-scan` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/import` | Внеси като чернови | `data-mode` | NOT VERIFIED | обход: disabled |
| editor | `/admin/import` | Сух преглед | `data-mode` | NOT VERIFIED | обход: http-error |
| editor | `/admin/media/library` | Избери umxo57lz1-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57m3q-b76d792f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57mnr-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57mnr-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57mrr-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57mrr-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57mvk-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57mvk-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57mzs-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57mzs-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57n38-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57n38-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57n6x-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57n6x-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57naa-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57naa-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57ndl-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57ndl-0aa5d5ba.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57nhj-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57nhj-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57nma-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57nma-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57ns8-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57ns8-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57nwz-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57nwz-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57o18-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57o18-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57o5k-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57o5k-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57oan-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57oan-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57oeo-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57oeo-82c6f89b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57oit-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57oit-b0854536.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57on6-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57on6-3d833d97.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57orf-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57orf-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57ov9-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57ov9-df13cec6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57oyp-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57oyp-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57p1m-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57p1m-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57p5f-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери umxo57p8x-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Избери всички на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Копирай | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/media/library` | Премести | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/media/library` | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/media/library` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Дублирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Избери всички видими | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Изчисти избора | `data-bulk` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes` | Премести | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes` | Премести | `data-bulk` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/new` | Създай чернова | `` | NOT VERIFIED | обход: http-error |
| editor | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | button | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | button | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Върни | `data-restore` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-a/story` | Запази разказа | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/translation` | Преводът е актуален | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/watermark` | Върни към глобалните | `data-reset` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/watermark` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | button | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editor | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editor | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editor | `/admin/settings` | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| editor | `/admin/workflow` | За преглед | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/duplicates` | Сканирай снимките | `data-dup-scan` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/import` | Внеси като чернови | `data-mode` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/import` | Сух преглед | `data-mode` | NOT VERIFIED | обход: http-error |
| editorpub | `/admin/media/library` | Избери umxo5h2yu-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h31x-b76d792f.webp от Тест архивирана | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3km-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3km-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3nw-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3nw-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3qt-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3qt-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3tp-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3tp-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3ws-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3ws-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3zv-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h3zv-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h43f-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h43f-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h471-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4a2-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4a2-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4d3-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4d3-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4fz-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4fz-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4jm-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4jm-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4nj-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4nj-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4qq-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4qq-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4u6-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4u6-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4x6-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h4x6-82c6f89b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h50i-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h50i-b0854536.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h543-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h56y-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h56y-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h59w-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h59w-df13cec6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h5cr-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h5cr-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h5fp-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h5fp-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h5it-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h5it-50666b29.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h5mg-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери umxo5h5mg-b7ae2fe0.webp от Тест с голяма галерия (копие) | `data-file data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Избери всички на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Копирай | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/media/library` | Премести | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/media/library` | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/media/library` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/publish` | Публикувай промените на сайта | `data-publish-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Архивирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Архивирай | `data-bulk` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes` | Дублирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Избери всички видими | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Изчисти избора | `data-bulk` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes` | Маркирай за публикуване | `data-bulk` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes` | Премахни от сайта | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Премахни от сайта | `data-bulk` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes` | Премести | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes` | Премести | `data-bulk` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/new` | Създай чернова | `` | NOT VERIFIED | обход: http-error |
| editorpub | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | button | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Публикувай рецептата | `data-state` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | button | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Върни | `data-restore` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премахни от сайта | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-a/story` | Запази разказа | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | Преводът е актуален | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | Върни към глобалните | `data-reset` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | button | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Дублирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Запази | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Публикувай рецептата | `data-state` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| editorpub | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/settings` | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| editorpub | `/admin/workflow` | За преглед | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| editorpub | `/admin/workflow` | Изпълни дължимите сега | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments` | Блокирай автора | `data-api data-body data-confirm` | NOT VERIFIED | обход: vanished |
| moderator | `/admin/comments` | Изтрий | `data-api data-body data-confirm` | NOT VERIFIED | обход: vanished |
| moderator | `/admin/comments` | Одобри | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments` | Отхвърли | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments` | Публикувай отговора | `` | NOT VERIFIED | обход: hidden |
| moderator | `/admin/comments` | Търси | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | Блокирай автора | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | Игнорирай жалбите | `data-api` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | Изтрий | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | Отговор | `data-reply-toggle` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | Публикувай отговора | `` | NOT VERIFIED | обход: hidden |
| moderator | `/admin/comments?status=approved` | Скрий | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/comments?status=approved` | Търси | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| moderator | `/admin/settings` | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| owner | `/admin` | Изтрий | `data-api data-body data-confirm` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin` | Одобри | `data-api data-body` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin` | Отхвърли | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin` | Скрий | `data-api data-body` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/audit` | Филтрирай | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/backups` | Направи копие | `` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/backups` | Оригинални снимки (по-голямо) | `` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/backups` | Рецепти, превод, таксономия и снимки на сайта | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/categories` | Архив Десерти | `data-cat-archived` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/categories` | Архив Мезета и закуски | `data-cat-archived` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/categories` | Архив Основни ястия | `data-cat-archived` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/categories` | Архив Супи | `data-cat-archived` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/categories` | Добави категорията | `` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/categories` | Запази | `data-cat-save` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/categories` | Преименувай / обедини | `data-from data-rename` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/comments` | Търси | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/comments?status=approved` | Блокирай автора | `data-api data-body data-confirm` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/comments?status=approved` | Игнорирай жалбите | `data-api` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/comments?status=approved` | Изтрий | `data-api data-body data-confirm` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/comments?status=approved` | Отговор | `data-reply-toggle` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/comments?status=approved` | Публикувай отговора | `` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/comments?status=approved` | Скрий | `data-api data-body` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/comments?status=approved` | Търси | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/cuisines` | Архивирай | `data-cu-status data-to` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/cuisines` | Добави кухнята | `` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/cuisines` | Редактирай | `data-cu-edit` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/cuisines` | Слей в… | `data-cu-merge data-name` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/duplicates` | Сканирай снимките | `data-dup-scan` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/import` | Внеси като чернови | `data-mode` | PASS | натиска се и резултатът се проверява в zd-scenario-ef |
| owner | `/admin/import` | Сух преглед | `data-mode` | PASS | натиска се и резултатът се проверява в zd-scenario-ef |
| owner | `/admin/media-protection` | Включен (само при вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/media-protection` | Запази | `` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/media-protection` | Нанасяне на знак върху всички публични снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/media-protection` | Светъл/тъмен знак според яркостта на мястото | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/media/library` | Избери umxo57lze-0c5bf95f.webp от Тест архивирана | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57m3z-b76d792f.webp от Тест архивирана | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57mnb-0c5bf95f.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57mnb-0c5bf95f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57mrp-b76d792f.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57mrp-b76d792f.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57mvk-9ddda238.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57mvk-9ddda238.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57mzx-dbac7fc4.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57mzx-dbac7fc4.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57n2z-fd18c1de.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57n2z-fd18c1de.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57n6i-03cd6a8b.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57n6i-03cd6a8b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57n9w-dd88bb41.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57n9w-dd88bb41.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57ndb-0aa5d5ba.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57ndb-0aa5d5ba.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57nh5-2e8dd81e.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57nh5-2e8dd81e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57nm4-d3a20e70.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57nm4-d3a20e70.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57nrh-4b37bb68.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57nrh-4b37bb68.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57nwa-34d6e077.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57nwa-34d6e077.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57o0d-bfff5d75.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57o0d-bfff5d75.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57o4z-8c14f92e.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57o4z-8c14f92e.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57o9v-57fef151.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57o9v-57fef151.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57oeb-82c6f89b.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57oeb-82c6f89b.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57oi6-b0854536.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57oi6-b0854536.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57omf-3d833d97.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57omf-3d833d97.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57or3-8c5cd2fd.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57or3-8c5cd2fd.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57ov2-df13cec6.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57ov2-df13cec6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57oyf-dca21dc6.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57oyf-dca21dc6.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57p1a-f272948a.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57p1a-f272948a.webp от Тест с голяма галерия (копие) | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57p4v-50666b29.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери umxo57p8c-b7ae2fe0.webp от Тест с голяма галерия | `data-file data-slug` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Избери всички на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/media/library` | Копирай | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Премести | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/media/library` | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/media/library` | Филтрирай | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/publish` | Публикувай промените на сайта | `data-publish-start` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/recipes` | Архивирай | `data-act` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Архивирай | `data-bulk` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Дублирай | `data-act` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes` | Избери всички видими | `` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Изтрий | `data-act data-danger` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Изтрий | `data-bulk` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Изчисти избора | `data-bulk` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/recipes` | Маркирай за публикуване | `data-bulk` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Премахни от сайта | `data-act` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Премахни от сайта | `data-bulk` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Премести | `data-act` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Премести | `data-bulk` | PASS | натиска се и резултатът се проверява в v6-bulk |
| owner | `/admin/recipes` | Филтрирай | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/new` | + Нова група съставки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | + Нова стъпка | `data-add-step` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | + Съставка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Изтрий стъпката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Изтрий съставката | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Премести групата нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Преоразм. | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/new` | Създай чернова | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | PASS | натиска се и резултатът се проверява в zd-scenario-a |
| owner | `/admin/recipes/qa-no-photo/edit` | button | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Дублирай | `` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/recipes/qa-no-photo/edit` | Запази | `` | PASS | натиска се и резултатът се проверява в zd-scenario-a |
| owner | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-no-photo/edit` | Изтрий рецептата | `` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | PASS | натиска се и резултатът се проверява в zd-resilience |
| owner | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Публикувай рецептата | `data-state` | PASS | натиска се и резултатът се проверява в zd-scenario-a |
| owner | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | PASS | натиска се и резултатът се проверява в zd-scenario-a |
| owner | `/admin/recipes/qa-recipe-a/edit` | button | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Върни | `data-restore` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | Дублирай | `` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-a/edit` | Запази | `` | PASS | натиска се и резултатът се проверява в zd-scenario-a |
| owner | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Изтрий рецептата | `` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | PASS | натиска се и резултатът се проверява в zd-resilience |
| owner | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премахни от сайта | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-a/story` | Запази разказа | `` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/translation` | Преводът е актуален | `` | PASS | натиска се и резултатът се проверява в zd-scenario-a |
| owner | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-a/watermark` | Върни към глобалните | `data-reset` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/recipes/qa-recipe-a/watermark` | Запази | `` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | PASS | натиска се и резултатът се проверява в zd-scenario-a |
| owner | `/admin/recipes/qa-recipe-c/edit` | button | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Архивирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Дублирай | `` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-c/edit` | Запази | `` | PASS | натиска се и резултатът се проверява в zd-scenario-a |
| owner | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Изтрий рецептата | `` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | PASS | натиска се и резултатът се проверява в zd-resilience |
| owner | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| owner | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | PASS | натиска се и резултатът се проверява в e2e-v5-gallery |
| owner | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Публикувай рецептата | `data-state` | PASS | натиска се и резултатът се проверява в zd-scenario-a |
| owner | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | PASS | натиска се и резултатът се проверява в zd-gallery-extra |
| owner | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | PASS | натиска се и резултатът се проверява в zd-scenario-a |
| owner | `/admin/settings` | Направи копие сега | `data-api` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | PASS | натиска се и резултатът се проверява в zd-destructive |
| owner | `/admin/settings` | Смени паролата | `` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/site-settings` | Запази | `` | PASS | натиска се и резултатът се проверява в zd-fields |
| owner | `/admin/users` | Изключи | `data-to data-user-toggle` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/users` | Може да публикува | `data-user-publish` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/users` | Нова парола | `data-user-pass` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/users` | Прекрати сесиите (0) | `data-user-revoke` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/users` | Създай | `` | PASS | натиска се и резултатът се проверява в zd-forms |
| owner | `/admin/workflow` | За преглед | `data-api` | PASS | натиска се и резултатът се проверява в zd-ops |
| owner | `/admin/workflow` | Изпълни дължимите сега | `data-api` | PASS | натиска се и резултатът се проверява в zd-ops |
| translator | `/admin/media/library` | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/media/library` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | Избери всички видими | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes` | Изчисти избора | `data-bulk` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | button | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | button | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | button | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| translator | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| translator | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| translator | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| translator | `/admin/settings` | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
| viewer | `/admin/audit` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/media-protection` | Включен (само при вариант C) | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/media-protection` | Нанасяне на знак върху всички публични снимки | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/media-protection` | Светъл/тъмен знак според яркостта на мястото | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/media/library` | Технически данни | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/media/library` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | Избери всички видими | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | Избери „Тест архивирана“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | Избери „Тест без снимки“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | Избери „Тест за масово изтриване 3“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | Избери „Тест рецепта А“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | Избери „Тест рецепта Б“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | Избери „Тест с голяма галерия“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | Избери „Тест с една снимка“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | Избери „Тест чернова В“ | `data-slug` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes` | Изчисти избора | `data-bulk` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes` | Филтрирай | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-no-photo/edit` | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | + Съставка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | button | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Избери всички | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-no-photo/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-no-photo/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-no-photo/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-no-photo/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-no-photo/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-no-photo/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | + Съставка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | button | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Заглавна: снимка 1 | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Избери всички | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Избери снимка 1 | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Направи снимка 2 заглавна | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Още действия за снимка 1 | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-a/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-a/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/translation` | Запази превода | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-a/translation` | Преводът е прегледан от автора (скрива бележката „преведено с помощта  | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | Вторичен знак (вариант C) | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-a/watermark` | Собствена настройка за тази снимка (иначе – глобалните настройки) | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-c/edit` | + Нова група съставки | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | + Нова стъпка | `data-add-step` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | + Съставка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | button | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Азиатска (всички) | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Британска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Българска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | В края ⇥ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Виетнамска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Завърти на 90 градуса | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Заглавна снимка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Заглавна: снимка 1 | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Избери всички | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Избери снимка 1 | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Изтрий снимка 1 (в кошчето, може да се върне) | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Изтрий стъпката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Изтрий съставката | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Индийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Индонезийска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Италианска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Китайска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Копирай в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Корейска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | На позиция… | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Направи снимка 2 заглавна | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Описания, подписи, произход и стъпки на всяка снимка | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Опитай отново | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Отделен герой | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Още действия за снимка 1 | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | По-стара подредба от историята | `` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Позволи и вече качени (дублирани) снимки | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Покажи бележка „чернова/чака проверка“ на страницата | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премахни избора | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премахни „празнично“ | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести в друга рецепта | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести групата нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести групата надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести нагоре | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести надолу | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Премести снимка 1 (влачете или ползвайте менюто „Още“) | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Преоразм. | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Препоръчана (показва се на началната страница) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Сингапурска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Снимките са илюстративни (напр. генерирани с изкуствен интелект) | `` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Социална снимка | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Тайландска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Френска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | Японска | `data-cuisine` | NOT VERIFIED | обход: not-clickable |
| viewer | `/admin/recipes/qa-recipe-c/edit` | ↶ Отмени | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-c/edit` | ↷ Върни | `` | NOT VERIFIED | обход: disabled |
| viewer | `/admin/recipes/qa-recipe-c/edit` | ⇤ В началото | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/edit` | 🗑 Изтрий избраните | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/recipes/qa-recipe-c/translation` | Създай чернова на превода | `` | NOT VERIFIED | обход: hidden |
| viewer | `/admin/settings` | Настрой двустепенна защита | `data-mfa-start` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/settings` | Прекрати всички други сесии | `data-sessions-others` | NOT VERIFIED | натиснат при обхода без грешка; резултатът не е проверен |
| viewer | `/admin/settings` | Смени паролата | `` | NOT VERIFIED | обход: no-effect |
