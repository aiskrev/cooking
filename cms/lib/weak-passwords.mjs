// Чести пароли: познават се и след дописани цифри и знаци („Password2026!“) и обичайните замени (pa$$w0rd).
const WORDS = ('password passw0rd passwort parola parolata qwerty qwertyuiop qwertyuiopasdfghjkl asdfghjkl zxcvbnm azerty letmein welcome iloveyou monkey dragon football baseball sunshine princess superman batman '
  + 'master shadow michael jennifer charlie jordan liverpool chelsea arsenal barcelona levski cska trustno secret changeme change default admin administrator root owner user login guest test testtest demo hello whatever '
  + 'abc abcd abcdef abcdefgh abcdefghijkl computer internet google facebook samsung iphone summer winter spring autumn bulgaria balgaria sofia plovdiv varna burgas obicham obichamte slanchice lyubov '
  + 'recipe recipes cooking kitchen recepti recepta gotvene kuhnya коледа парола паролата рецепти рецепта готвене кухня българия софия пловдив варна обичам обичамте любов слънчице админ собственик').split(' ');
const SET = new Set(WORDS);
const ROWS = ['01234567890123456789', '98765432109876543210', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiopasdfghjklzxcvbnm', 'qazwsxedcrfvtgbyhnujmikolp', '1qaz2wsx3edc4rfv5tgb6yhn', 'явертъуиопасдфгхйклзьцжбнм', 'абвгдежзийклмнопрстуфхцчшщъьюя'];
const plain = (s) => s.replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't');

/** Вярно, ако паролата е честа дума (и повторена или с дописани цифри), ред от клавиатурата, поредица или кратко повторение. */
export function isCommonPassword(pw) {
  const low = String(pw).toLowerCase();
  if (/^(.{1,4})\1+$/u.test(low)) return true; // abcabcabcabc, 121212121212
  const bare = low.replace(/[\s\d!@#$%^&*()_+\-=.,?;:'"<>/\\|~`[\]{}]+$/u, '').replace(/^[\s\d!#%^&*()_+\-=.,?;:'"<>/\\|~`[\]{}]+/u, '');
  if (!bare) return /^\d+$/.test(low) ? (ROWS.some((r) => r.includes(low)) || new Set(low).size < 5) : new Set(low).size < 5;
  for (const c of [bare, plain(bare), plain(low).replace(/[^\p{L}]+$/u, '')]) {
    if (SET.has(c)) return true;
    for (let n = 2; n <= 4; n++) if (c.length % n === 0 && SET.has(c.slice(0, c.length / n)) && c === c.slice(0, c.length / n).repeat(n)) return true;
  }
  // ред от клавиатурата, дълъг поне колкото останалата част: „qwertyuiop12“
  return ROWS.some((r) => bare.length >= 6 && r.includes(bare) && bare.length * 2 >= low.length) || ROWS.some((r) => r.includes(low));
}
