# Приложението от Windows

Нужни са само Docker Desktop и PowerShell 7. Node, Java и Android Studio не се инсталират.

## Сложи го на телефона (без компютър)
1. Прати си файла `apps\mobile\artifacts\moderna-kuhnya-1.0.0-preview-release.apk` – през кабел, OneDrive или имейл.
2. Отвори го на Android телефона и разреши „Инсталиране от този източник“, когато телефонът попита.
3. Името е „Модерна кухня (тест)“. Не му трябва компютър, а за готовите рецепти – и интернет.

**Проба без интернет:** включи самолетен режим, отвори „Тиквеник“, натисни „Започни готвене“, мини на стъпка 3, затвори приложението напълно и го отвори пак: долу стои „Продължи от стъпка 3“.

## Команди
Първа подготовка (около 14 GB):
```powershell
./scripts/mobile/setup.ps1 -AcceptAndroidLicense -WithEmulator
```
Самостоятелен APK:
```powershell
./scripts/mobile/build-android.ps1
```
Нов каталог от рецептите в проекта:
```powershell
./scripts/mobile/content.ps1 -Recipes <копие на сайта>\src\content\recipes -Overlay .live-content
```
`-Recipes` е папката с рецептите от пълно и актуално копие на сайта, със снимките, а `-Overlay` – рецепти, редактирани на живо в администрацията. Скриптът спира, ако снимките липсват, и сверява бройката с живия `sitemap`: непълен каталог не може да влезе в приложението.

Всички проверки без емулатор – общи правила със сайта, типове, тестове, настройки и пакети за Android и iOS в трите варианта (около 5 минути):
```powershell
./scripts/mobile/verify.ps1
```
Резултатът е в `reports/mobile-verify/verify.csv`; провалена проверка връща код 1.

Живият каталог и файловете за връзките, само четене:
```powershell
docker run --rm -v ${PWD}/scripts/mobile:/s:ro --entrypoint node cooking-mobile-android /s/check-live.mjs
```

Емулатор и тестове:
```powershell
./scripts/mobile/emulator.ps1 start
```
```powershell
./scripts/mobile/emulator.ps1 install
```
```powershell
./scripts/mobile/e2e.ps1
```
Само един сценарий: `./scripts/mobile/e2e.ps1 -Flow 02-first-flow`. Сценариите с тестов сървър (нова, спряна и повредена рецепта, офлайн пакети) искат отделен вариант:
```powershell
./scripts/mobile/build-android.ps1 -Abi x86_64 -ContentBase http://10.0.2.2:8099
```
```powershell
./scripts/mobile/emulator.ps1 install moderna-kuhnya-1.0.0-preview-release-fixture.apk
```
```powershell
./scripts/mobile/e2e.ps1 -Fixture
```

## iPhone и облачно компилиране
На Mac с Xcode 26.4 или по-нов: `bash scripts/mobile/ios-simulator.sh` компилира, инсталира и пуска приложението на малък и голям симулатор. Същото прави `.github/workflows/mobile-ios.yml`, който се пуска само ръчно от GitHub → Actions, след като влезе в основния клон.

На собствен iPhone с безплатен Apple профил: в `apps/mobile` се пуска `IOS_PERSONAL_TEAM=1 APP_VARIANT=development npx expo run:ios --device --configuration Release` (с `Release` не му трябва компютър след инсталирането). Не е изпробвано, защото няма Mac. Изтича след 7 дни и връзките от сайта не отварят приложението.

Какво би пътувало към EAS Build (нищо не се качва):
```powershell
./scripts/mobile/archive.ps1
```
Самото качване иска разрешение от собственика и профил в Expo.

## Подписано издание за Google Play
Ключът стои извън проекта и никога не влиза в Git. Файлът `upload.env` до него съдържа `UPLOAD_STORE_PASSWORD`, `UPLOAD_KEY_ALIAS` и `UPLOAD_KEY_PASSWORD`.
```powershell
./scripts/mobile/build-android.ps1 -Variant production -Kind aab -KeystorePath <папка>\upload.jks -KeystoreEnvFile <папка>\upload.env
```

## Разработка с Metro
`-Variant development -Mode debug` прави APK, който чака Metro. На включения емулатор го пуска:

```powershell
./scripts/mobile/metro.ps1
```

Спира се с `./scripts/mobile/metro.ps1 -Stop`. От емулатора компютърът е на `10.0.2.2`; истински телефон ползва адреса на компютъра в домашната мрежа: `-ContentBase http://192.168.x.x:8080`. Такъв адрес се приема само в пробните варианти; изданието за магазина го отказва.
