# Правила на магазините (проверени на 24 и 25.12.2026; страниците не показват дата на промяна, затова се повтарят непосредствено преди подаване)

| Правило | Източник | Приложение | Състояние |
| --- | --- | --- | --- |
| Нови приложения целят Android 16 (API 36) | support.google.com/googleplay/android-developer/answer/11926878 | да | изпълнено: `targetSdk` 36 в готовия APK |
| Страници на паметта 16 KB за 64-битови устройства | developer.android.com/guide/practices/page-sizes | да, има C++ код | изпълнено: `zipalign -P 16` и всички 64-битови библиотеки. От 01.02.2027 Google Play не пуска и обновявания без това |
| Личен профил след 13.11.2023: 12 тестери, 14 поредни дни | …/answer/14151465 | зависи от профила | неизвестно |
| Data safety се попълва и без събиране на данни; иска политика за поверителност | …/answer/10787469 | да | чернова; собственикът публикува |
| Име до 30, кратко до 80, пълно до 4000 знака | …/answer/9859152 | да | проверено |
| Икона 512×512 PNG до 1 MB; банер 1024×500 без прозрачност; 2–8 снимки | …/answer/9866151 | да | икона и банер готови |
| Име и икона без класации и чужди марки | …/answer/9898842 и /9866151 | да | името, иконата и текстовете са без „Мишлен“ и звезда. **За решение:** воден знак „Модерна кухня с Мишлен щрих“ има върху самите снимки на рецептите и се вижда в екранните снимки |
| Точни аларми: `USE_EXACT_ALARM` е само за будилници, таймери и календари и иска декларация; `SCHEDULE_EXACT_ALARM` се дава от човека и не е включена по подразбиране при Android 14+ | support.google.com/googleplay/android-developer/answer/13161072 и developer.android.com/develop/background-work/services/alarms/schedule | да | изпълнено: ползва се само вторият вид, по избор |
| Xcode 26 и iOS 26 SDK (от 28.04.2026) | developer.apple.com/news/upcoming-requirements | да | Expo SDK 58 иска Xcode 26.4 или по-нов; само на Mac: собствен, безплатният `macos-26` на GitHub или EAS |
| Новите въпроси за възрастова оценка (от 31.01.2026) | същият | да | попълва ги собственикът |
| Минимум iOS 13 | същият | да | изискването на Expo SDK 58 е по-високо |
| Политика за поверителност в магазина **и в приложението** (5.1.1) | developer.apple.com/app-store/review/guidelines | да | връзка в „Настройки“ |
| Повече от опакован сайт (4.2) | същият | да | собствен интерфейс, работа без интернет, таймери |
| Без чужди марки (2.3.7, 5.2.1) | същият | да | виж по-горе |
| Причини за системни функции (privacy manifest) | developer.apple.com/documentation/bundleresources | да | C617.1, E174.1, 35F9.1, CA92.1 в `app.config.ts` |
| Снимки за iPhone 1179×2556 или 1206×2622, до 10 | developer.apple.com/help/app-store-connect | да | липсват; само от iPhone |
| Ключови думи до 100 байта; име и подзаглавие до 30 | същият | да | проверено |
| **Български не е сред езиците на страницата в App Store** (руски, хърватски, румънски има) | developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations | да | страницата в App Store излиза на английски (`listing.en-US.md`). Самото приложение остава на български и английски; Google Play има български |
| Безплатен Apple профил: проба на собствен iPhone през Xcode; до 3 устройства, 3 приложения и 10 App ID, всичко изтича след 7 дни | developer.apple.com/support/compare-memberships | само за проба | `IOS_PERSONAL_TEAM=1` в `app.config.ts` |
| Associated Domains липсва при безплатния профил; има го при платения | developer.apple.com/help/account/reference/supported-capabilities-ios | само за проба | връзките от сайта към приложението не се проверяват с безплатен профил |
| Apple Developer Program: 99 USD на година; освобождават се само организации с нестопанска цел, учебни заведения и държавни институции | developer.apple.com/programs и …/support/fee-waiver | за TestFlight и App Store | решение на собственика |
| Google Play Console: 25 USD еднократно | support.google.com/googleplay/android-developer/answer/6112435 | за Google Play | решение на собственика |
| Статут на търговец в ЕС: без него приложението не се разпространява в ЕС | developer.apple.com/help/app-store-connect (Digital Services Act) | да | попълва го собственикът; данните се показват публично |
| Проверка на разработчика при инсталиране извън Google Play: от 30.09.2026 за Бразилия, Индонезия, Сингапур и Тайланд, за останалите страни от 2027 | developer.android.com/developer-verification | за APK извън магазина | България не е посочена с дата; проверява се отново в началото на 2027 |
| Безплатни стандартни машини на GitHub за публично хранилище, включително `macos-26` | docs.github.com/en/actions/reference/runners/github-hosted-runners | за iOS без Mac | подготвено: `.github/workflows/mobile-ios.yml`, пуска се само ръчно |

Състоянието на профилите на собственика в Apple, Google и Expo е **непотвърдено**: няма достъп до тях.
