# Среда за „20 функции“

На компютъра няма Node: всичко върви в контейнери от образа `recipes-cms:lenta-kuhni`, а съдържанието (текстове и снимки) е в том `c20-content` и се чете само за четене. Работната папка не се променя от командите, освен `docs/roadmap/cooking-20/STATUS_BG.md` и `reports/` (извън Git).

| Команда | Какво прави |
|---|---|
| `bash tools/c20/unit.sh tests/x.test.mjs …` | тестове на логика (секунди); без аргументи – всички |
| `bash tools/c20/build.sh mini` | сглобява сайта с 36 рецепти в том `c20-dist-<папка>` (≈ 45 s); `full` – с всички (≈ 8 мин, само едно наведнъж на компютъра) |
| `bash tools/c20/e2e.sh tools/c20/e2e/<име>.mjs chromium` | сценарий в браузър срещу последното сглобяване (`firefox`, `webkit`, `all`); отказва, ако кодът е променен след него |
| `bash tools/c20/dev.sh 4330` | сървър за разработка на http://localhost:4330/bg/; спиране: `docker stop c20-dev-4330` |
| `bash tools/c20/record.sh -j 3 <тест> <тест> …` | пуска тестове от регистъра и записва доказателството им; `--task F04` – всички на функцията |
| `bash tools/c20/record.sh --check [--strict]` | проверява регистъра и пише STATUS_BG.md |

## Правила за кода

- Чистата логика е в `src/lib/<функция>/` без браузър и без Astro – тества се с `node --test`. Внасянията между .ts файлове там са с разширение само ако файлът се ползва и от мобилното приложение.
- Текстовете на функцията са в `src/i18n/features/<функция>.ts` (`texts({ bg, en })`), не в общите речници, които се зареждат на всяка страница.
- Записите в браузъра минават през `src/scripts/keep.ts`; всяко име се описва в `src/lib/consent/inventory.ts` и после `docs/COOKIE-INVENTORY.md` се обновява с `scripts/cookie-inventory.mjs`.
- Без външни заявки (CSP `default-src 'self'`), без inline стилове от скрипт през `setAttribute('style')`, без innerHTML с данни на посетителя.
- Без удебелен текст (най-много 400), без брой рецепти в интерфейса, обръщение на „Вие“, копчета поне 44 px, видим фокус, работа само с клавиатура, 320–1440 px, светла и тъмна тема.
- Продуктов ключ: `productOf()` от `src/lib/shopping/needs.ts` (еднакъв на двата езика); единици: `src/lib/kitchen/units.ts`; компактен индекс на рецептите: `/bg/kitchen.json` (`src/lib/kitchen/index-build.ts`, четене с `src/scripts/kitchen-data.ts`).
- Порции и отметки на отворена рецепта: `src/scripts/recipe-state.ts` (`recipe:scaled`, `recipe:checked`); завършено готвене: събитие `cook:finished`.
