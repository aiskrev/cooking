// Текстове за приложението: лентата в края на всяка страница (AppBand.astro) и страницата с упътването (AppPage.astro).
import type { Locale } from '../i18n';

const bg = {
  nav: 'Мобилно приложение',
  band: {
    title: 'Рецептите на телефона ви',
    lead: 'Насочете камерата на телефона към кода или използвайте бутона.',
    android: { title: 'За Android', text: 'Безплатно приложение. Рецептите се четат и без интернет. Сваля се от този сайт, не от Google Play.', button: ['Свалете за', 'Android'], qr: 'QR код за сваляне на приложението за Android' },
    iphone: { title: 'За iPhone', text: 'Добавете сайта като икона на началния екран. Не се сваля нищо и не е нужен App Store.', button: ['Добавете на', 'iPhone'], qr: 'QR код към упътването за iPhone' },
  },
  title: 'Рецептите на телефона ви',
  description: 'Как да сложите „Модерна кухня с Мишлен щрих“ на телефона си: безплатно приложение за Android и икона на началния екран за iPhone.',
  descriptionIphone: 'Как да добавите „Модерна кухня с Мишлен щрих“ като икона на началния екран на iPhone.',
  android: {
    lead: 'Приложението е безплатно, без реклами и без регистрация. Рецептите се четат и без интернет, а готвенето стъпка по стъпка има таймери и продължава оттам, докъдето сте стигнали. Сваля се направо оттук, не от Google Play.',
    facts: { version: 'Версия', size: 'Размер', needs: 'Изисква', needsValue: 'Android 7.0 или по-нова версия', date: 'Публикувана' },
    stepsTitle: 'Как се инсталира',
    steps: [
      'Натиснете бутона от телефона си и отворете сваления файл.',
      'Телефонът ще предупреди, че файлът не идва от Google Play, и може да поиска разрешение за браузъра. Разрешете го само за тази инсталация.',
      'Потвърдете инсталирането. След това можете да изключите разрешението от настройките на телефона.',
    ],
    notesTitle: 'Добре е да знаете',
    notes: [
      'Новите рецепти идват сами, когато отворите приложението с интернет.',
      'Нова версия на самото приложение не се инсталира сама. Свалете я оттук и я инсталирайте върху старата; любимите и списъкът остават.',
      'Снимките на повечето рецепти се зареждат от интернет. С „Запази офлайн“ ги сваляте предварително за избрана рецепта.',
      'Ако премахнете приложението, любимите, колекциите и списъкът в него се изтриват.',
      'Файлът се намира в GitHub, затова при свалянето телефонът ви се свързва с тази услуга.',
    ],
    verify: 'Проверка на файла', verifyText: 'За хора, които искат да се уверят, че файлът е нашият:', file: 'SHA-256 на файла', cert: 'SHA-256 на сертификата',
  },
  iphone: {
    lead: 'За iPhone няма отделно приложение за сваляне. Добавете сайта като икона на началния екран: отваря се на цял екран и иска интернет.',
    stepsTitle: 'Как се добавя',
    steps: [
      'Отворете този сайт в Safari.',
      'Натиснете бутона за споделяне и изберете „Добавяне към началния екран“ (Add to Home Screen). В по-новите версии споделянето е в менюто с трите точки.',
      'Потвърдете с „Добавяне“ (Add).',
    ],
    note: 'Любимите и списъкът за пазаруване в иконата се пазят отделно от тези в Safari. Ако влезете в профила си, любимите са едни и същи и на двете места.',
  },
  privacy: 'Как обработваме данните в приложението',
};
const en: typeof bg = {
  nav: 'Mobile app',
  band: {
    title: 'The recipes on your phone',
    lead: 'Point your phone’s camera at the code or use the button.',
    android: { title: 'For Android', text: 'A free app. You can read the recipes offline too. You download it from this site, not from Google Play.', button: ['Download for', 'Android'], qr: 'QR code that downloads the Android app' },
    iphone: { title: 'For iPhone', text: 'Add the site as an icon on your home screen. There is nothing to download and no App Store needed.', button: ['Add to', 'iPhone'], qr: 'QR code to the instructions for iPhone' },
  },
  title: 'The recipes on your phone',
  description: 'How to put the site on your phone: a free app for Android and a home screen icon for iPhone.',
  descriptionIphone: 'How to add the site as an icon on the home screen of your iPhone.',
  android: {
    lead: 'The app is free, with no advertising and no account. You can read the recipes offline, and step-by-step cooking has timers and carries on from where you stopped. You download it directly from here, not from Google Play.',
    facts: { version: 'Version', size: 'Size', needs: 'Requires', needsValue: 'Android 7.0 or later', date: 'Published' },
    stepsTitle: 'How to install it',
    steps: [
      'Tap the button on your phone and open the downloaded file.',
      'The phone will warn you that the file does not come from Google Play and may ask for a permission for the browser. Allow it only for this installation.',
      'Confirm the installation. You can then switch the permission off in the phone settings.',
    ],
    notesTitle: 'Good to know',
    notes: [
      'New recipes arrive by themselves when you open the app with an internet connection.',
      'A new version of the app itself is not installed automatically. Download it here and install it over the old one; your favourites and list stay.',
      'The photos of most recipes load from the internet. “Save offline” downloads them in advance for a recipe you choose.',
      'If you remove the app, the favourites, collections and list saved in it are deleted.',
      'The file is hosted on GitHub, so your phone connects to that service when you download it.',
    ],
    verify: 'Check the file', verifyText: 'For people who want to make sure the file is ours:', file: 'SHA-256 of the file', cert: 'SHA-256 of the certificate',
  },
  iphone: {
    lead: 'There is no separate app to download for iPhone. Add the site as an icon on the home screen: it opens full screen and needs an internet connection.',
    stepsTitle: 'How to add it',
    steps: [
      'Open this site in Safari.',
      'Tap the share button and choose “Add to Home Screen”. In newer versions, sharing is in the menu with the three dots.',
      'Confirm with “Add”.',
    ],
    note: 'The favourites and shopping list in the icon are kept separately from those in Safari. If you sign in to your account, your favourites are the same in both places.',
  },
  privacy: 'How we process data in the app',
};
export const appPage: Record<Locale, typeof bg> = { bg, en };
