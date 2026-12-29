// Езици на публичния сайт и превод на съобщенията на публичния API.
// Сървърът пази съобщенията на български (основният език); когато браузърът изпрати заглавка „x-site-language: en“,
// отговорите на /api/public/* се превеждат тук. Езикът се проверява строго по списък – друга стойност се игнорира.
export const LOCALES = ['bg', 'en'];
export const DEFAULT_LOCALE = 'bg';
export const isLocale = (v) => typeof v === 'string' && LOCALES.includes(v);

/** Език на заявката от заглавката x-site-language (само bg/en; иначе – основният) */
export const requestLocale = (c) => {
  const v = (c.req.header('x-site-language') || '').trim().toLowerCase();
  return isLocale(v) ? v : DEFAULT_LOCALE;
};

const EXACT = {
  'Заявката е твърде голяма.': 'The request is too large.',
  'Невалидна заявка.': 'Invalid request.',
  'Заявката е от друг произход.': 'The request comes from a different origin.',
  'Очаква се JSON.': 'JSON is expected.',
  'Няма такъв период.': 'There is no such period.',
  'Въведете и двете дати във формата ММ-ДД (например 02-01), или оставете и двете празни.': 'Enter both dates as MM-DD (for example 02-01), or leave both empty.',
  'Най-много 40 адреса в едно поле.': 'At most 40 addresses in one field.',
  'Невалиден JSON.': 'Invalid JSON.',
  'Рецептата не е намерена.': 'The recipe was not found.',
  'Проверката срещу автоматични съобщения не успя.': 'The anti-spam check failed.',
  'Благодарим ви! Коментарът ще се покаже, след като бъде одобрен.': 'Thank you! Your comment will appear once it has been approved.',
  'Оценката трябва да е цяло число от 1 до 5.': 'The rating must be a whole number from 1 to 5.',
  'Не можете да оценявате.': 'You cannot leave ratings.',
  'Не можете да коментирате.': 'You cannot comment.',
  'Не можете да отбелязвате.': 'You cannot mark recipes.',
  'Твърде много заявки. Опитайте по-късно.': 'Too many requests. Please try again later.',
  'Твърде много заявки.': 'Too many requests.',
  'Оценката ви е премахната от администратор.': 'Your rating has been removed by an administrator.',
  'Името не може да съдържа връзки или имейл адреси.': 'The name cannot contain links or email addresses.',
  'Коментарът е твърде кратък.': 'The comment is too short.',
  'Коментарите не могат да съдържат връзки.': 'Comments cannot contain links.',
  'Невалиден имейл адрес.': 'Invalid email address.',
  'Коментарът, на който отговаряте, не е наличен.': 'The comment you are replying to is not available.',
  'Достигнато е максималното ниво на отговори.': 'The maximum reply depth has been reached.',
  'Този коментар вече е изпратен.': 'This comment has already been sent.',
  'Изпращате твърде често. Опитайте след малко.': 'You are sending too often. Please try again in a moment.',
  'Коментарът не е намерен.': 'The comment was not found.',
  // ---- Профили ----
  'Не е намерено.': 'Not found.',
  'Възникна вътрешна грешка.': 'An internal error occurred.',
  'Необходим е вход.': 'You need to sign in.',
  'Влезте в профила си, за да продължите.': 'Sign in to your account to continue.',
  'Невалиден или липсващ CSRF токен. Презаредете страницата.': 'Invalid or missing security token. Please reload the page.',
  'Потвърдете имейла си, за да продължите.': 'Confirm your email address to continue.',
  'Потвърдете имейла си, за да коментирате.': 'Confirm your email address to comment.',
  'Регистрацията временно не е налична.': 'Registration is temporarily unavailable.',
  'Изпращането на писма временно не е налично.': 'Sending emails is temporarily unavailable.',
  'Необходимо е да приемете правилата и политиката за поверителност.': 'You need to accept the community rules and the privacy policy.',
  'Твърде много опити. Опитайте по-късно.': 'Too many attempts. Please try again later.',
  'Твърде много неуспешни опити. Опитайте по-късно.': 'Too many failed attempts. Please try again later.',
  'Грешен имейл или парола.': 'Wrong email or password.',
  'Профилът е спрян. Свържете се с редакцията.': 'This account has been suspended. Please contact the editors.',
  'Проверете пощата си: изпратихме писмо с указания.': 'Check your inbox: we have sent you an email with instructions.',
  'Връзката е невалидна или е изтекла.': 'The link is invalid or has expired.',
  'Връзката е невалидна или е изтекла. Поискайте нова.': 'The link is invalid or has expired. Please request a new one.',
  'Имейлът е потвърден.': 'Your email address is confirmed.',
  'Имейлът вече е потвърден.': 'Your email address is already confirmed.',
  'Изпратихме ново писмо за потвърждение.': 'We have sent a new confirmation email.',
  'Ако има профил с този адрес, ще получите писмо с връзка за нова парола.': 'If an account exists for this address, you will receive an email with a link to set a new password.',
  'Паролата е сменена. Влезте с новата парола.': 'Your password has been changed. Sign in with the new password.',
  'Паролата е сменена. Излязохте от другите устройства.': 'Your password has been changed. You have been signed out on your other devices.',
  'Излязохте от другите устройства.': 'You have been signed out on your other devices.',
  'Текущата парола не е вярна.': 'The current password is not correct.',
  'Паролата не е вярна.': 'The password is not correct.',
  'Паролата е твърде дълга.': 'The password is too long.',
  'Паролата не бива да съдържа имейла ви.': 'The password must not contain your email address.',
  'Паролата е твърде проста.': 'The password is too simple.',
  'Невалиден език.': 'Invalid language.',
  'Профилът е изтрит.': 'Your account has been deleted.',
  'Името трябва да е между 2 и 40 знака.': 'The name must be between 2 and 40 characters.',
  'Очаква се списък.': 'A list is expected.',
  'Записът не е намерен.': 'The entry was not found.',
  'Невалидна рецепта.': 'Invalid recipe.',
  'Най-много 10 колекции с имена до 40 знака.': 'At most 10 collections with names of up to 40 characters.',
  'Профилът е сменен. Презаредете страницата.': 'The account has changed. Please reload the page.',
  'Дневникът е пълен.': 'The diary is full.',
  'Снимката вече е към друг запис.': 'The photo already belongs to another entry.',
  'Към един запис се добавят до 4 снимки.': 'An entry can have up to 4 photos.',
  'Достигнат е лимитът от 100 снимки.': 'The limit of 100 photos has been reached.',
  'Снимката е твърде голяма.': 'The photo is too large.',
  'Файлът не е снимка JPEG, PNG или WebP.': 'The file is not a JPEG, PNG or WebP photo.',
  'Снимката не може да се прочете.': 'The photo cannot be read.',
  'Няма свободно място на сървъра.': 'The server has no free space.',
  'Оценката не е намерена.': 'The rating was not found.',
  'Порциите трябва да са цяло число от 1 до 48.': 'Servings must be a whole number from 1 to 48.',
  'Бележката е твърде дълга (най-много 500 знака).': 'The note is too long (at most 500 characters).',
  'Невалидна дата.': 'Invalid date.',
  'Коментарът ви очаква одобрение.': 'Your comment is awaiting approval.',
  'Този коментар не може да се редактира.': 'This comment cannot be edited.',
  'Коментарът е изтрит.': 'The comment has been deleted.',
  'Изберете причина за сигнала.': 'Choose a reason for the report.',
  'Не можете да докладвате собствен коментар.': 'You cannot report your own comment.',
  'Вече сте докладвали този коментар.': 'You have already reported this comment.',
  'Благодарим – ще го прегледаме.': 'Thank you – we will review it.',
  'Нямате права за това действие.': 'You do not have permission for this action.',
  'Непознато действие.': 'Unknown action.',
  'Посочете причина.': 'Please give a reason.',
  'Коментарът е изтрит от автора си.': 'The comment was deleted by its author.',
  'Профилът не е намерен.': 'The account was not found.',
  'Не можете да променяте собствената си роля или статус.': 'You cannot change your own role or status.',
  'Невалидна роля.': 'Invalid role.',
  'Невалиден статус.': 'Invalid status.',
  'Връзката с eBag вече не важи. Свържете профила си отново.': 'The eBag connection is no longer valid. Please connect your account again.',
  'eBag получи твърде много заявки. Изчакайте минута и опитайте отново.': 'eBag has received too many requests. Wait a minute and try again.',
  'eBag не отговаря в момента. Опитайте по-късно.': 'eBag is not responding at the moment. Please try again later.',
  'eBag отговори по непознат начин. Нищо не е променено; можете да копирате списъка и да поръчате в ebag.bg.': 'eBag replied in an unexpected way. Nothing has been changed; you can copy the list and order at ebag.bg.',
  'eBag не изпълни заявката. Опитайте отново.': 'eBag did not complete the request. Please try again.',
  'Връзката с eBag е прекратена.': 'Your eBag account has been disconnected.',
  'Връзката е изтрита от сайта, но eBag не потвърди прекратяването. Проверете „Свързани агенти“ в профила си в eBag.': 'The connection has been deleted from this website, but eBag did not confirm it. Check “Connected agents” in your eBag account.',
  'Количката вече се обновява. Изчакайте малко и проверете отново.': 'The cart is already being updated. Wait a moment and check again.',
  'Изберете поне един продукт.': 'Choose at least one product.',
  'Количката в eBag се е променила. Прегледайте я отново и потвърдете.': 'Your eBag cart has changed. Please review it and confirm again.',
  'Списъкът е твърде голям.': 'The list is too large.',
  'Списъкът е променен от друго устройство.': 'The list was changed on another device.',
  'Достигнат е броят на устройствата. Премахнете някое от профила си.': 'You have reached the maximum number of devices. Remove one from your account.',
  'Устройството не е намерено.': 'The device was not found.',
  'Устройството е премахнато.': 'The device has been removed.',
  'Непознат вид запис.': 'Unknown record type.',
  'Невалиден курсор.': 'Invalid cursor.',
  'Нужно е пълно сравнение.': 'A full comparison is needed.',
  'Липсва съдържание.': 'The content is missing.',
  'Този вид се записва по друг начин.': 'This type of record is saved in a different way.',
  'Този вид не се изтрива – изпратете празно съдържание.': 'This type cannot be deleted – send empty content instead.',
  'Достигнат е лимитът за този вид записи.': 'You have reached the limit for this type of record.',
  'Невалидни данни за този вид запис.': 'Invalid data for this type of record.',
  'Липсва ключ на операцията.': 'The operation key is missing.',
  'Невалиден идентификатор.': 'Invalid identifier.',
  'Ключът вече е ползван за друга операция.': 'This key has already been used for another operation.',
  'Твърде много операции в една заявка.': 'Too many operations in one request.',
  // Помощник в рецептата (F07)
  'Рецептата е променена. Презаредете страницата и попитайте пак.': 'The recipe has changed. Reload the page and ask again.',
  'Въпросът е твърде дълъг.': 'The question is too long.',
  'Заявката трябва да е JSON.': 'The request must be JSON.',
  'По въпроси за безопасност и здраве показваме само написаното в рецептата.': 'For questions about safety and health we show only what the recipe says.',
  'Зададохте много въпроси за кратко време. Опитайте отново след малко.': 'You have asked many questions in a short time. Please try again in a while.',
  'Помощникът е зает в момента. Опитайте отново след малко.': 'The assistant is busy right now. Please try again shortly.',
  'Лимитът на помощника за момента е изчерпан.': 'The assistant has reached its limit for now.',
  'Помощникът не отговори навреме.': 'The assistant did not answer in time.',
  'Помощникът не е достъпен в момента.': 'The assistant is not available right now.',
  'Отговорът не премина проверката и не се показва.': 'The answer did not pass our checks and is not shown.',
};

// Съобщения с числа
const PATTERNS = [
  [/^Няма публикувана рецепта със снимка с адрес „(.+)“\.$/, (m) => `There is no published recipe with a photo at the address “${m[1]}”.`],
  [/^Паролата трябва да е поне (\d+) знака\.$/, (m) => `The password must be at least ${m[1]} characters long.`],
  [/^Действието не е позволено за коментар със статус „(.+)“\.$/, () => 'This action is not allowed for a comment with this status.'],
  [/^Името трябва да е между 2 и (\d+) знака\.$/, (m) => `The name must be between 2 and ${m[1]} characters.`],
  [/^Коментарът е твърде дълъг \(най-много (\d+) знака\)\.$/, (m) => `The comment is too long (at most ${m[1]} characters).`],
];

export function translateMessage(msg, locale) {
  if (locale === 'bg' || typeof msg !== 'string') return msg;
  if (EXACT[msg]) return EXACT[msg];
  for (const [re, fn] of PATTERNS) { const m = re.exec(msg); if (m) return fn(m); }
  return msg;
}

/** Превежда полетата „error“ и „message“ на JSON отговор (по една позиция дълбочина) */
export function translateBody(body, locale) {
  if (locale === 'bg' || !body || typeof body !== 'object') return body;
  const out = { ...body };
  for (const k of ['error', 'message']) if (typeof out[k] === 'string') out[k] = translateMessage(out[k], locale);
  return out;
}
