// Страниците за продукти и техники. Списъкът е подбран на ръка: адресите са постоянни и не зависят от каталога – не ги променяйте,
// след като са публикувани (tests/guides.test.mjs пази и двата езика). Дали страницата съществува, решава прагът в catalog.ts.
export interface Subject {
  /** ключът на продукта от productOf() (src/lib/shopping/needs.ts) или българското име на техниката */
  key: string;
  bg: string; en: string;
  /** името, както е на страницата; без него (техники) – от таксономията */
  name?: { bg: string; en: string };
  /** коя дума в българския текст говори за него; английският текст е от същото поле в превода */
  stem: RegExp;
  /** рецепти с тези продукти се пропускат при търсене на съвети – думата там може да значи друго */
  not?: string[];
}
const P = (key: string, bg: string, en: string, nameBg: string, nameEn: string, stem: string, not?: string[]): Subject => ({ key, bg, en, name: { bg: nameBg, en: nameEn }, stem: new RegExp(`(?<![а-я])(?:${stem})`, 'i'), ...(not ? { not } : {}) });
const T = (key: string, bg: string, en: string, stem: string): Subject => ({ key, bg, en, stem: new RegExp(`(?<![а-я])(?:${stem})`, 'i') });

export const PRODUCTS: Subject[] = [
  P('garlic', 'chesan', 'garlic', 'Чесън', 'Garlic', 'чесън'),
  P('onion', 'luk', 'onions', 'Лук', 'Onions', 'лук(?:а|ът)?(?![а-я])', ['leek', 'spring-onion', 'red-onion', 'chives', 'shallot']),
  P('shallot', 'shalot', 'shallots', 'Шалот', 'Shallots', 'шалот'),
  P('spring-onion', 'zelen-luk', 'spring-onions', 'Зелен лук', 'Spring onions', 'зелен(?:ия|ият)? лук'),
  P('leek', 'praz', 'leeks', 'Праз', 'Leeks', 'праз(?:а|ът)?(?![а-я])'),
  P('butter', 'krave-maslo', 'butter', 'Краве масло', 'Butter', 'масло(?:то)?(?! от)(?![а-я])'),
  P('olive-oil', 'zehtin', 'olive-oil', 'Зехтин', 'Olive oil', 'зехтин'),
  P('eggs', 'yaytsa', 'eggs', 'Яйца', 'Eggs', 'яйц'),
  P('milk', 'pryasno-mlyako', 'milk', 'Прясно мляко', 'Milk', '(?:прясно(?:то)? )?мляко', ['yogurt', 'coconut-milk']),
  P('yogurt', 'kiselo-mlyako', 'yogurt', 'Кисело мляко', 'Yogurt', '(?:кисело(?:то)? )?мляко', ['milk', 'coconut-milk']),
  P('cream', 'smetana', 'cream', 'Сметана', 'Cream', 'сметан', ['sour-cream']),
  P('white-cheese', 'byalo-sirene', 'white-brined-cheese', 'Бяло саламурено сирене', 'White brined cheese', 'сирене'),
  P('parmesan', 'parmezan', 'parmesan', 'Пармезан', 'Parmesan', 'парм'),
  P('flour', 'brashno', 'flour', 'Брашно', 'Flour', 'брашно'),
  P('yeast', 'maya', 'yeast', 'Мая', 'Yeast', 'мая(?:та)?(?![а-я])'),
  P('rice', 'oriz', 'rice', 'Ориз', 'Rice', 'ориз'),
  P('potato', 'kartofi', 'potatoes', 'Картофи', 'Potatoes', 'картоф'),
  P('carrot', 'morkovi', 'carrots', 'Моркови', 'Carrots', 'морков'),
  P('celeriac', 'tselina', 'celeriac', 'Целина (глава)', 'Celeriac', 'целина'),
  P('beetroot', 'tsveklo', 'beetroot', 'Цвекло', 'Beetroot', 'цвекло'),
  P('tomato', 'domati', 'tomatoes', 'Домати', 'Tomatoes', 'домат'),
  P('red-pepper', 'cherveni-chushki', 'red-peppers', 'Червени чушки', 'Red peppers', 'чушк'),
  P('aubergine', 'patladzhan', 'aubergines', 'Патладжан', 'Aubergines', 'патладжан'),
  P('cucumber', 'krastavitsi', 'cucumbers', 'Краставици', 'Cucumbers', 'краставиц'),
  P('cabbage', 'zele', 'cabbage', 'Зеле', 'Cabbage', 'зеле(?:то)?(?![а-я])', ['sauerkraut']),
  P('sauerkraut', 'kiselo-zele', 'sauerkraut', 'Кисело зеле', 'Sauerkraut', '(?:кисело(?:то)? )?зеле(?:то)?(?![а-я])'),
  P('spinach', 'spanak', 'spinach', 'Спанак', 'Spinach', 'спанак'),
  P('mushroom', 'pechurki', 'mushrooms', 'Печурки', 'Mushrooms', 'печурк|гъби'),
  P('pork-shoulder', 'svinska-pleshka', 'pork-shoulder', 'Свинска плешка', 'Pork shoulder', 'плешк|свинско'),
  P('pork-belly', 'svinski-gardi', 'pork-belly', 'Свинска гърда', 'Pork belly', 'гърди|гърда|свинско'),
  P('minced', 'kayma', 'minced-meat', 'Кайма', 'Minced meat', 'кайма'),
  P('lemon', 'limoni', 'lemons', 'Лимони', 'Lemons', 'лимон'),
  P('lime', 'laym', 'limes', 'Лайм', 'Limes', 'лайм'),
  P('orange', 'portokali', 'oranges', 'Портокали', 'Oranges', 'портокал'),
  P('apple', 'yabalki', 'apples', 'Ябълки', 'Apples', 'ябълк(?!ов)'),
  P('pear', 'krushi', 'pears', 'Круши', 'Pears', 'круш'),
  P('almonds', 'bademi', 'almonds', 'Бадеми', 'Almonds', 'бадем'),
  P('walnuts', 'orehi', 'walnuts', 'Орехи', 'Walnuts', 'орехи|ореховите ядки|ядките', ['almonds', 'hazelnuts']),
  P('hazelnuts', 'leshnitsi', 'hazelnuts', 'Лешници', 'Hazelnuts', 'лешни'),
  P('honey', 'med', 'honey', 'Мед', 'Honey', 'мед(?:а|ът)?(?![а-я])'),
  P('ginger', 'dzhindzhifil', 'ginger', 'Джинджифил', 'Ginger', 'джинджифил'),
  P('parsley', 'magdanoz', 'parsley', 'Магданоз', 'Parsley', 'магданоз'),
  P('dill', 'kopar', 'dill', 'Копър', 'Dill', 'копър'),
  P('mint', 'menta', 'mint', 'Мента', 'Mint', 'мента'),
  P('thyme', 'mashterka', 'thyme', 'Мащерка', 'Thyme', 'мащерк'),
  P('basil', 'bosilek', 'basil', 'Босилек', 'Basil', 'босилек|босилка'),
  P('rosemary', 'rozmarin', 'rosemary', 'Розмарин', 'Rosemary', 'розмарин'),
  P('coconut-milk', 'kokosovo-mlyako', 'coconut-milk', 'Кокосово мляко', 'Coconut milk', 'кокосово(?:то)? мляко'),
];
export const TECHNIQUES: Subject[] = [
  T('Печене', 'pechene', 'baking-and-roasting', '(?:из|о)?печ(?:ете|е(?![а-я])|ени|ено|ен(?![а-я]))'),
  T('Запичане', 'zapichane', 'oven-finishing', 'запеч|запич'),
  T('Варене', 'varene', 'boiling', '(?:с|о)?вар(?:ете|и(?![а-я])|ени|ено|ен(?![а-я]))'),
  T('Къкрене', 'kakrene', 'simmering', 'къкр'),
  T('Задушаване', 'zadushavane', 'braising', 'задуш'),
  T('Бавно готвене', 'bavno-gotvene', 'slow-cooking', 'бавно(?:то)? (?:готв|печ|вар|къкр|задуш)|(?:слаб|тих) огън'),
  T('Пържене', 'parzhene', 'frying', '(?:из|за)?пърж'),
  T('Гриловане', 'grilovane', 'grilling', 'грил|скара|жарта'),
  T('Мариноване', 'marinovane', 'marinating', 'марин'),
  T('Осоляване', 'osolyavane', 'salt-curing', 'осол|посол|саламур'),
  T('Сувид', 'suvid', 'sous-vide', 'сувид|вакуум'),
];
