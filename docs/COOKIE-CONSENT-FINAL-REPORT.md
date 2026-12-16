# Бисквитки и съгласие: краен отчет

Към 16.12.2026 г. Клон `feature/cookie-consent`, https://github.com/aiskrev/cooking/pull/124. **Не е качено на живия сайт.**

## 1. Накратко

Сайтът записва само строго необходими неща, затова показва известие, а не иска съгласие. Известието, двете политики и „Настройки за бисквитките“ са готови на български и английски. Пълният център за съгласие също е готов и проверен, но се включва чак когато се добави незадължителна услуга.

Всички 60 теста от заданието минават. Един ред от изискванията е **FAIL** (срок за резервните копия), два са **BLOCKED** (договори с Cloudflare и Hetzner), останалите отворени точки са за юрист.

## 2. и 3. Какво имаше преди и какво липсваше

Таблицата „намерено → направено“ е в [PRIVACY-COMPLIANCE-REVIEW.md](PRIVACY-COMPLIANCE-REVIEW.md#какво-имаше-преди). Най-важното: нямаше политика за бисквитките, входът се помнеше 30 дни без избор, липсваха данни за администратора, хостинга и журналите.

## 4. Архитектура

Собствен код без нови зависимости: [COOKIE-CONSENT-ARCHITECTURE.md](COOKIE-CONSENT-ARCHITECTURE.md).

## 5. Режим на работа

**Известие (режим А).** Няма статистика, реклама или чуждо съдържание, а записите попадат в изключението по чл. 4а, ал. 4 от ЗЕТ. Искането на съгласие за тях би заблудило посетителя, че има избор.

## 6. Променени файлове

- Сървър: `cms/app.mjs`, `cms/lib/community.mjs`, `cms/lib/http.mjs`, `cms/routes/account.mjs`, `cms/routes/public.mjs`, `cms/test/accounts.test.mjs`
- Сайт: `src/layouts/Base.astro`, `src/views/AuthPage.astro`, `src/views/PrivacyPage.astro`, `src/views/ProfilePage.astro`, `src/scripts/account.ts`, `src/scripts/cookie-notice.ts`, `src/styles/global.css`, `src/i18n/index.ts`, `src/i18n/ui/bg.ts`, `src/i18n/ui/en.ts`
- Проверки: `package.json`, `qa/discovery/e2e.mjs`, `qa/discovery/shots.mjs`, `tools/qa/e2e-audit.mjs`, `tools/qa/lib.mjs`, `tools/qa/public-i18n.mjs`
- Документи: `docs/ACCOUNTS_COMMUNITY.md`, `docs/LOCAL_RUNBOOK.md`, `docs/RATINGS_COMMENTS_DESIGN.md`

## 7. Нови файлове

- `src/lib/consent/` – `fixture.ts`, `inventory.ts`, `manager.ts`, `registry.ts`, `state.ts`, `types.ts`; `src/lib/controller.ts`
- `src/components/consent/` – `ConsentManager.astro`, `ControllerInfo.astro`, `CookieNotice.astro`, `StorageTable.astro`
- `src/scripts/` – `bottom-card.ts`, `cookie-consent.ts`, `cookies.ts`, `storage-cleanup.ts`; `src/styles/consent.css`
- `src/views/CookiePolicyPage.astro`, `src/pages/bg/biskvitki.astro`, `src/pages/en/cookies.astro`
- `scripts/cookie-inventory.mjs`, `tests/consent-inventory.test.mjs`, `tests/consent-state.test.mjs`, `tools/qa/consent-e2e.mjs`
- `docs/COOKIE-*.md` и `docs/PRIVACY-COMPLIANCE-REVIEW.md`

## 8. Бисквитки и записи

[COOKIE-INVENTORY.md](COOKIE-INVENTORY.md). Прави се от кода; нов запис без описание спира тестовете.

## 9. Правни изисквания

Таблицата с доказателство и статус за всяко изискване е в [PRIVACY-COMPLIANCE-REVIEW.md](PRIVACY-COMPLIANCE-REVIEW.md#изисквания).

## 10. Сигурност

[COOKIE-CONSENT-SECURITY-REVIEW.md](COOKIE-CONSENT-SECURITY-REVIEW.md). Политиката за съдържание (CSP) не е разхлабена. По време на работата беше намерено и поправено, че Firefox зарежда чакащи снимки преди съгласието.

## 11. – 14. Скорост, достъпност и тестове

[COOKIE-CONSENT-TEST-REPORT.md](COOKIE-CONSENT-TEST-REPORT.md).

| Проверка | Резултат | Статус |
|---|---|---|
| 60-те теста от заданието, в Chromium, Firefox и WebKit | 123/123 и 108/108 във всеки браузър | PASS |
| Единични и сървърни тестове | 56/56 и 280/280 | PASS |
| Скорост на начална страница и рецепта | без промяна, оценка 100 | PASS |
| Достъпност с axe (WCAG 2.2 AA) | без нарушения | PASS |
| Одит с пълния набор рецепти (`e2e-audit.mjs`) | не е пускан | BLOCKED |
| Проверка на типове и линтер | няма такива в хранилището | NOT APPLICABLE |

## 15. – 19. Снимки на екраните

`consent-e2e.mjs` снима двата режима на български и английски, в светла и тъмна тема, на компютър, таблет и телефон (375 и 320 px) в папка `OUT/consent/`. Не са в хранилището; изпратени са на собственика.

## 20. Мрежа

Преди действие на посетителя: 0 бисквитки, 0 записи и 0 заявки към чужди адреси, в трите браузъра. Пълните списъци са в `results.json` на всяко пускане.

## 21. Ограничения

- Живият сайт зад Cloudflare не е проверен с новия код.
- Няма сървърен запис на съгласията. Днес не е нужен; да се реши преди първата незадължителна услуга.
- Проверен е WebKit на Playwright, а не Safari на истинско устройство. Няма проверка с човек, който ползва екранен четец.
- Не успяхме да прочетем насоки на КЗЛД от официалния ѝ сайт.

## 22. За собственика и за юрист

Седемте действия са в [PRIVACY-COMPLIANCE-REVIEW.md](PRIVACY-COMPLIANCE-REVIEW.md#какво-трябва-да-направи-собственикът). Първото е да се реши колко време се пазят резервните копия.

## 23. Качване и връщане назад

[COOKIE-CONSENT-OPERATIONS.md](COOKIE-CONSENT-OPERATIONS.md#качване-и-връщане). Датата на двете политики се сменя с деня на качването. Няма миграция на базата.

## 24. Git

Клон `feature/cookie-consent`, върху `54b546d`. Без force-push и без промяна в рецепти, снимки или настройки на сървъра.
