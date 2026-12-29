// Пълен списък на това, което сайтът записва в браузъра. Единствен източник за страницата „Политика за бисквитките“, за
// docs/COOKIE-INVENTORY.md и за теста, който сравнява списъка с кода (tests/consent-inventory.test.mjs).
// Нов запис в браузъра = нов ред тук; без него тестът не минава.
import type { StorageItem } from './types.ts';

const own = { bg: 'Този сайт', en: 'This website' };
const cf = { bg: 'Cloudflare, Inc. (САЩ)', en: 'Cloudflare, Inc. (USA)' };
const untilCleared = { bg: 'Докато го изтриете от сайта или от браузъра', en: 'Until you delete it on the website or in your browser' };
const tab = { bg: 'До затваряне на раздела в браузъра', en: 'Until you close the browser tab' };
const n = 'necessary' as const;

export const inventory: StorageItem[] = [
  // ---- Всички посетители ----
  {
    name: 'cookie-notice-v2', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Помни, че сте затворили известието за бисквитките (само датата).', en: 'Remembers that you have closed the cookie notice (the date only).' },
    duration: { bg: 'Важи 365 дни; след това известието се показва отново', en: 'Valid for 365 days; the notice is then shown again' },
    when: { bg: 'Когато натиснете „Разбрах“', en: 'When you select “Understood”' },
  },
  {
    name: 'cookie-consent-v1', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Помни избора ви за незадължителните технологии: категории, версия на политиката, дата и срок.', en: 'Remembers your choice about optional technologies: categories, policy version, date and expiry.' },
    duration: { bg: '180 дни', en: '180 days' },
    when: { bg: 'Когато направите избор в настройките на бисквитките', en: 'When you make a choice in the cookie settings' },
  },
  {
    name: 'theme', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Помни избраната от вас светла или тъмна тема.', en: 'Remembers the light or dark theme you have chosen.' },
    duration: untilCleared,
    when: { bg: 'Когато натиснете бутона за тема', en: 'When you select the theme button' },
  },
  {
    name: 'motion', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Помни избора ви за анимациите: пълни, намалени или изключени.', en: 'Remembers your choice about motion: full, reduced or off.' },
    duration: untilCleared,
    when: { bg: 'Когато изберете „Анимации“ в долния край на страницата; „Системни“ изтрива записа', en: 'When you choose “Motion” at the bottom of the page; “System” deletes the entry' },
  },
  {
    name: 'favorites', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Списъкът с любимите ви рецепти, когато не сте влезли в профил. При вход рецептите се добавят в профила ви.', en: 'Your list of favourite recipes when you are not signed in. When you sign in, the recipes are added to your account.' },
    duration: untilCleared,
    when: { bg: 'Когато запазите рецепта в любими', en: 'When you save a recipe to favourites' },
  },
  {
    name: 'shopping-list', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Вашият списък за пазаруване: рецептите, порциите и купените количества.', en: 'Your shopping list: the recipes, servings and amounts already bought.' },
    duration: untilCleared,
    when: { bg: 'Когато добавите продукти в списъка', en: 'When you add ingredients to the list' },
  },
  {
    name: 'shopping-checked', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Кои продукти от списъка сте отметнали.', en: 'Which items on the list you have ticked.' },
    duration: untilCleared,
    when: { bg: 'Когато отметнете продукт', en: 'When you tick an item' },
  },
  {
    name: 'cook-session:*', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Помни докъде сте стигнали в режим „готвене“: стъпка, порции, отметнати продукти и таймери. Към профила се изпраща само ако включите синхронизацията, и то без таймерите. Отделен запис за всяка рецепта; ако сте влезли в профил, името съдържа номера му.', en: 'Remembers where you are in cooking mode: step, servings, ticked ingredients and timers. It is sent to your account only if you turn on sync, and without the timers. One entry per recipe; if you are signed in, the name contains your account number.' },
    duration: { bg: 'До „Завърши“, най-много 30 дни от последната промяна', en: 'Until you select “Finish”, at most 30 days after the last change' },
    when: { bg: 'Когато отворите режим „готвене“ в рецепта', en: 'When you open cooking mode in a recipe' },
  },
  {
    name: 'profile-sync', kind: 'localStorage', category: n, scope: 'account', provider: own, sent: false,
    purpose: { bg: 'Помни, че сте включили синхронизацията с профила в този браузър, и какво сте избрали. Съдържа номера на профила.', en: 'Remembers that you turned on sync with your account in this browser and what you chose. Contains the account number.' },
    duration: { bg: 'Докато спрете синхронизацията или изтриете профила', en: 'Until you turn sync off or delete the account' },
    when: { bg: 'Когато включите синхронизацията в настройките на профила', en: 'When you turn on sync in your account settings' },
  },
  {
    name: 'profile-sync-data:*', kind: 'localStorage', category: n, scope: 'account', provider: own, sent: false,
    purpose: { bg: 'Копие на избраното от профила (меню, дневник, бележки, последни стъпки, любими) и промените, които чакат връзка. Името завършва с номера на профила. Чакащите промени се изпращат само до Вашия профил на този сайт.', en: 'A copy of what you chose from your account (menu, diary, notes, last steps, favourites) and the changes waiting for a connection. The name ends with the account number. Waiting changes are sent only to your account on this site.' },
    duration: { bg: 'До изход или спиране на синхронизацията. Ако при изход има неизпратени промени, само те остават до следващия Ви вход.', en: 'Until you sign out or turn sync off. If some changes have not been sent when you sign out, only those stay until you sign in again.' },
    when: { bg: 'Докато синхронизацията е включена', en: 'While sync is on' },
  },
  {
    name: 'cooking-diary', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Личният кулинарен дневник на гост: кои рецепти сте готвили, дата, порции, лична оценка, бележки и колекции. Изпраща се към профил само ако сами изберете да го прехвърлите.', en: 'The personal cooking diary of a guest: which recipes you cooked, the date, servings, your own rating, notes and collections. It is sent to an account only if you choose to move it there.' },
    duration: untilCleared,
    when: { bg: 'Когато натиснете „Сготвих“ без профил или промените запис в дневника', en: 'When you select “I cooked it” without an account or change a diary entry' },
  },
  {
    name: 'cooking-diary-damaged', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Копие на дневника, ако записът в браузъра се окаже повреден, за да не се изгуби при следващата промяна.', en: 'A copy of the diary if the stored entry turns out to be damaged, so that the next change does not lose it.' },
    duration: untilCleared,
    when: { bg: 'Само при повреден запис на дневника', en: 'Only when the stored diary is damaged' },
  },
  {
    name: 'cooking-diary', kind: 'indexedDB', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Вашите снимки към записите в дневника (намалени и без данни за мястото и апарата). Изпращат се към профил само ако сами изберете. При включена синхронизация на снимки тук чакат и добавените без връзка.', en: 'Your photos attached to diary entries (resized, without location or camera data). They are sent to an account only if you choose so. With photo sync turned on, photos added offline also wait here.' },
    duration: untilCleared,
    when: { bg: 'Когато добавите снимка в дневника без профил', en: 'When you add a photo to the diary without an account' },
  },
  {
    name: 'week-menu', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Вашето седмично меню: кои рецепти, за кой ден и хранене и за колко души. Изпраща се към профила Ви само ако включите синхронизацията.', en: 'Your weekly menu: which recipes, for which day and meal, and for how many people. It is sent to your account only if you turn on sync.' },
    duration: { bg: 'Дните, по-стари от 120 дни, се махат; иначе докато изтриете данните в браузъра', en: 'Days older than 120 days are removed; otherwise until you clear the browser data' },
    when: { bg: 'Когато добавите или промените нещо в менюто', en: 'When you add or change something in the menu' },
  },
  {
    name: 'cooking-plan', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Графикът за готвене: ястията, часът на сервиране, кухнята, задачите, започнатото и приключеното.', en: 'The cooking plan: the dishes, serving time, kitchen, tasks, and what has been started and finished.' },
    duration: { bg: 'Докато изчистите графика или данните в браузъра', en: 'Until you clear the plan or the browser data' },
    when: { bg: 'Когато добавите ястие в графика', en: 'When you add a dish to the plan' },
  },
  {
    name: 'surprise-recent', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Последните предложения от „Изненадай ме“, за да не се повтарят (до 40 рецепти).', en: 'The latest suggestions from “Surprise me”, so that they do not repeat (up to 40 recipes).' },
    duration: untilCleared,
    when: { bg: 'Когато поискате предложение от „Изненадай ме“', en: 'When you ask “Surprise me” for a suggestion' },
  },
  {
    name: 'recipe-swaps:*', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Помни кои продукти сте заменили в рецептата. Отделен запис за всяка рецепта; ако сте влезли в профил, името съдържа номера му.', en: 'Remembers which ingredients you swapped in the recipe. One entry per recipe; if you are signed in, the name contains your account number.' },
    duration: { bg: 'Докато върнете оригинала или изтриете данните в браузъра', en: 'Until you restore the original or clear the browser data' },
    when: { bg: 'Когато замените продукт в рецепта', en: 'When you swap an ingredient in a recipe' },
  },
  {
    name: 'prices', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Цените на продуктите, които сте въвели за „Себестойност и бюджет“, и колко от тях имате вкъщи.', en: 'The ingredient prices you entered for “Cost and budget” and how much of them you have at home.' },
    duration: { bg: 'Докато ги изтриете от блока „Себестойност“ или изтриете данните в браузъра', en: 'Until you delete them in the “Cost” panel or clear the browser data' },
    when: { bg: 'Само когато запазите цена или внесете цени', en: 'Only when you save or import a price' },
  },
  {
    name: 'pantry', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Продуктите, които сте написали в „Какво имам в хладилника“, и кои основни продукти не се броят.', en: 'The ingredients you typed in “What’s in my fridge” and which basics are not counted.' },
    duration: { bg: 'Докато махнете отметката „Запомни в този браузър“ или изтриете данните в браузъра', en: 'Until you untick “Remember in this browser” or clear the browser data' },
    when: { bg: 'Само ако сложите отметка „Запомни в този браузър“', en: 'Only if you tick “Remember in this browser”' },
  },
  {
    name: 'shopping-extra', kind: 'localStorage', category: n, scope: 'public', provider: own, sent: false,
    purpose: { bg: 'Продуктите, които сте написали сами в списъка за пазаруване, редовете, които сте поправили или скрили, и избраният изглед („По рецепти“ или „Общо“).', en: 'Items you typed into the shopping list yourself, lines you changed or hid, and the chosen view (“By recipe” or “Combined”).' },
    duration: untilCleared,
    when: { bg: 'Когато добавите свой продукт, поправите или скриете ред или смените изгледа на списъка', en: 'When you add your own item, change or hide a line, or switch the list view' },
  },
  // ---- Само с профил ----
  {
    name: '__Host-msid', kind: 'cookie', category: n, scope: 'account', provider: own, sent: true,
    purpose: { bg: 'Поддържа входа в профила ви. Съдържа случаен код; недостъпна е за скриптове (HttpOnly), изпраща се само по HTTPS и само към този сайт.', en: 'Keeps you signed in to your account. It holds a random code, is not readable by scripts (HttpOnly) and is sent over HTTPS to this website only.' },
    duration: { bg: 'До затваряне на браузъра; с отметка „Запомни ме“ – до 30 дни. Входът спира да важи и след 14 дни без активност.', en: 'Until you close the browser; with “Remember me” ticked – up to 30 days. Signing in also expires after 14 days without activity.' },
    when: { bg: 'Когато влезете в профила си', en: 'When you sign in' },
  },
  {
    name: 'mstate', kind: 'cookie', category: n, scope: 'account', provider: own, sent: true,
    purpose: { bg: 'Подсказва на страниците, че има вход, и дали е избрано „Запомни ме“. Стойността е само „1“ или „2“.', en: 'Tells the pages that you are signed in and whether “Remember me” was chosen. The value is only “1” or “2”.' },
    duration: { bg: 'Колкото бисквитката за вход', en: 'Same as the sign-in cookie' },
    when: { bg: 'Когато влезете в профила си', en: 'When you sign in' },
  },
  {
    name: 'favorites-synced:*', kind: 'localStorage', category: n, scope: 'account', provider: own, sent: false,
    purpose: { bg: 'Помни кои любими от браузъра вече са добавени в профила, за да не се връщат премахнатите. Името завършва с номера на профила.', en: 'Remembers which favourites from the browser are already in your account, so that removed ones do not come back. The name ends with the account number.' },
    duration: { bg: 'До изтриване на профила от този браузър или на данните в браузъра', en: 'Until you delete the account in this browser or clear the browser data' },
    when: { bg: 'При вход, ако имате любими в браузъра', en: 'When you sign in with favourites saved in the browser' },
  },
  {
    name: 'shopping-sync', kind: 'localStorage', category: n, scope: 'account', provider: own, sent: false,
    purpose: { bg: 'Помни кои рецепти от списъка за пазаруване вече са в профила ви, за да не се връщат премахнатите. Съдържа номера на профила.', en: 'Remembers which recipes on the shopping list are already in your account, so that removed ones do not come back. Contains the account number.' },
    duration: { bg: 'До изтриване на профила от този браузър или на данните в браузъра', en: 'Until you delete the account in this browser or clear the browser data' },
    when: { bg: 'Когато сте влезли и списъкът се синхронизира с профила', en: 'When you are signed in and the shopping list syncs with your account' },
  },
  {
    name: 'flash', kind: 'sessionStorage', category: n, scope: 'account', provider: own, sent: false,
    purpose: { bg: 'Пренася кратко съобщение към следващата страница (например „Профилът е изтрит“).', en: 'Carries a short message to the next page (for example “Account deleted”).' },
    duration: { bg: 'До показване на съобщението или затваряне на раздела', en: 'Until the message is shown or you close the tab' },
    when: { bg: 'След вход или изтриване на профил', en: 'After signing in or deleting an account' },
  },
  // ---- Само за администраторите на сайта ----
  {
    name: '__Host-rsid', kind: 'cookie', category: n, scope: 'admin', provider: own, sent: true,
    purpose: { bg: 'Вход на администраторите на сайта.', en: 'Signs in the website administrators.' },
    duration: { bg: 'До изхода или изтичане на сесията', en: 'Until sign-out or session expiry' },
    when: { bg: 'При вход в администрацията', en: 'When an administrator signs in' },
  },
  {
    name: 'rlc', kind: 'cookie', category: n, scope: 'admin', provider: own, sent: true,
    purpose: { bg: 'Защитава формата за вход в администрацията от подправени заявки.', en: 'Protects the administration sign-in form from forged requests.' },
    duration: { bg: '1 час', en: '1 hour' },
    when: { bg: 'При отваряне на страницата /admin', en: 'When the /admin page is opened' },
  },
  {
    name: 'rdev', kind: 'cookie', category: n, scope: 'admin', provider: own, sent: true,
    purpose: { bg: 'Разпознава устройство, от което администратор вече е влизал, за да не го заключват чужди грешни опити. Не дава вход без парола.', en: 'Recognises a device an administrator has already signed in from, so that other people’s failed attempts do not lock it out. It does not sign anyone in without a password.' },
    duration: { bg: '180 дни', en: '180 days' },
    when: { bg: 'При вход в администрацията', en: 'When an administrator signs in' },
  },
  ...(['acs-draft:*', 'acs-recipes-prefs', 'acs-gal-size', 'acs-gal-fit'].map((name): StorageItem => ({
    name, kind: 'localStorage', category: n, scope: 'admin', provider: own, sent: false,
    purpose: name === 'acs-draft:*' ? { bg: 'Незаписана чернова на рецепта в администрацията.', en: 'An unsaved recipe draft in the administration.' } : { bg: 'Изглед на списъците в администрацията.', en: 'How lists are shown in the administration.' },
    duration: untilCleared, when: { bg: 'При работа в администрацията', en: 'When working in the administration' },
  }))),
  ...(['acs-restore:*', 'acs-flash', 'publishWatching'].map((name): StorageItem => ({
    name, kind: 'sessionStorage', category: n, scope: 'admin', provider: own, sent: false,
    purpose: { bg: 'Пренася състояние между страниците на администрацията.', en: 'Carries state between administration pages.' },
    duration: tab, when: { bg: 'При работа в администрацията', en: 'When working in the administration' },
  }))),
  // ---- Възможни от мрежата пред сайта; при проверката на 16.12.2026 не са наблюдавани ----
  {
    name: '__cf_bm', kind: 'cookie', category: n, scope: 'infra', provider: cf, sent: true,
    purpose: { bg: 'Разпознава автоматизирани заявки и пази сайта от атаки.', en: 'Detects automated requests and protects the website from attacks.' },
    duration: { bg: 'До 30 минути', en: 'Up to 30 minutes' },
    when: { bg: 'Само ако защитата на Cloudflare се задейства', en: 'Only if Cloudflare’s protection is triggered' },
  },
  {
    name: 'cf_clearance', kind: 'cookie', category: n, scope: 'infra', provider: cf, sent: true,
    purpose: { bg: 'Помни, че проверката за сигурност на Cloudflare е премината.', en: 'Remembers that Cloudflare’s security check has been passed.' },
    duration: { bg: 'Според настройката за защита в Cloudflare', en: 'As set in the Cloudflare protection settings' },
    when: { bg: 'Само ако Cloudflare ви покаже проверка', en: 'Only if Cloudflare shows you a check' },
  },
];

/** Записи от предишни версии: вече не се създават и се изтриват автоматично. */
export const retired: { name: string; kind: StorageItem['kind'] }[] = [
  { name: 'rguest', kind: 'cookie' },
  { name: 'cookie-notice-v1', kind: 'localStorage' },
  { name: 'lang', kind: 'localStorage' },
];
