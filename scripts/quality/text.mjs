// Сравняване на думи в българския текст на рецептите: само за съмнения, никога за доказана грешка.
import { cleanName, productOf } from '../../src/lib/shopping/needs.ts';

export const words = (s) => String(s ?? '').toLowerCase().match(/[а-яa-zà-ÿ]+/g) ?? [];
// Прилагателни, части от имена на съставки и общи думи: сами не казват кой е продуктът
const WEAK = new Set(('пресен прясна прясно пресни сух суха сухо сухи бял бяла бяло бели червен червена червено червени зелен зелена зелено зелени черен черна черно черни жълт жълта жълто жълти малък малка малко малки голям голяма голямо големи среден средна средно средни '
  + 'цял цяла цяло цели едър едра едро едри дребен дребна дребно дребни млад млада младо млади мек мека меко меки студен студена студено студени топъл топла топло топли твърд твърда твърдо домашен домашна домашно домашни качествен качествена качествено хубав хубава хубаво '
  + 'френски френско италиански италианско испански японски японска българска българско краве краве овче козе или със без под над при към върху между около още малко по на от за да се до в с и а о у не то те тя той като който която което които').split(' '));
export const stem = (w) => w.length <= 4 ? w.slice(0, 3) : w.length <= 6 ? w.slice(0, 4) : w.slice(0, Math.min(7, w.length - 3));
const has = (tokens, w) => { const s = stem(w); return tokens.some((t) => t.startsWith(s)); };

// Как се казва продуктът в хода на готвенето, когато не е по име
const ALIAS = {
  salt: /сол|посол|овкус|подправ/, 'black-pepper': /пипер|овкус|подправ/, 'white-pepper': /пипер|овкус|подправ/, sugar: /захар|подслад|карамел|сироп/, 'icing-sugar': /захар|наръс|поръс/, 'brown-sugar': /захар|карамел/,
  oil: /олио|мазнин|пърж|маслен|намаж/, 'olive-oil': /зехтин|мазнин|олио/, butter: /масло|маслен|намасл|намаж/, ghee: /масло|мазнин|гхи/, lard: /мас|мазнин/, eggs: /яйц|яйч|белт|жълт/, flour: /браш|тест|набраш/, yeast: /мая|квас|закваск/, soda: /сода|набухв|сух/, 'baking-powder': /бакпулвер|набухв|сух/,
  onion: /лук/, 'red-onion': /лук/, 'spring-onion': /лук/, shallot: /шалот|лук/, garlic: /чесн|чесън|чеснов/, milk: /мляк|млечн/, yogurt: /мляк|кисел/, cream: /сметан/, 'white-cheese': /сирен/, 'red-pepper': /чушк|пипер/, 'green-pepper': /чушк|пипер/, tomato: /домат/, 'tomato-canned': /домат/, 'cherry-tomato': /домат/, 'tomato-paste': /домат|пюре|паста/,
  potato: /картоф/, carrot: /морков|зеленчу/, celery: /целин|зеленчу/, celeriac: /целин|зеленчу/, leek: /праз/, lemon: /лимон|цитрус/, lime: /лайм|цитрус/, orange: /портокал|цитрус/, parsley: /магданоз|билк|зелени/, dill: /копър|копар|билк/, thyme: /мащерк|билк/, rosemary: /розмарин|билк/, bay: /дафин|подправ/, basil: /босил|билк/, mint: /мент|джодж|билк/,
  paprika: /пипер|паприк|подправ/, 'smoked-paprika': /пипер|паприк|подправ/, 'hot-paprika': /пипер|подправ|лют/, cumin: /кимион|подправ/, oregano: /риган|подправ|билк/, savory: /чубриц|подправ/, coriander: /кориандър|кориандр|подправ/, 'cilantro-fresh': /кориандър|кориандр|билк|листа/, cinnamon: /канел|подправ/, cloves: /карамфил|подправ/, nutmeg: /орехче|подправ/,
  walnuts: /орех|ядк/, almonds: /бадем|ядк/, hazelnuts: /лешни|ядк/, 'chicken-stock': /бульон|фон|теч/, 'veal-stock': /бульон|фон|теч/, 'vegetable-stock': /бульон|фон|теч/, 'fish-stock': /бульон|фон|теч|фюме/, 'dark-stock': /бульон|фон|теч/, 'poultry-stock': /бульон|фон|теч/, 'white-wine': /вин/, 'red-wine': /вин/, 'wine-vinegar': /оцет/, 'cider-vinegar': /оцет/, 'rice-vinegar': /оцет/, balsamic: /балсам|оцет/, soy: /соев|сос/, minced: /кайм/, rice: /ориз/, cornflour: /нишест/, breadcrumbs: /галет|панк|трохи/, honey: /мед/, mustard: /горчиц/, mushroom: /печурк|гъб/, parmesan: /пармез|пармидж|сирен/,
};
export const names = (d) => (d.ingredients ?? []).flatMap((g, gi) => (g.items ?? []).map((it, ii) => ({ gi, ii, group: g.title ?? '', name: typeof it === 'string' ? it : it?.name ?? '', note: typeof it === 'string' ? '' : it?.note ?? '', amount: typeof it === 'string' ? undefined : it?.amount, unit: typeof it === 'string' ? undefined : it?.unit, scale: typeof it === 'string' ? undefined : it?.scale, plain: typeof it === 'string' })));
/** Целият текст, в който продуктът може да е споменат: стъпки, предварителна подготовка, поднасяне, съвети */
export const methodText = (d) => [...(d.steps ?? []).flatMap((s) => [s?.title, s?.text, s?.why, s?.cue, s?.avoid]), ...(d.mise ?? []), d.technique, d.temperature, d.balance, d.plating, d.serving, ...(d.tips ?? []), d.intro, d.description].filter((x) => typeof x === 'string').join(' \n ').toLowerCase();
// „Смесете всички продукти“, „добавете подправките“, „останалите съставки“: групата е спомената, без да е изброена
const ALL = /всичк[а-я]+ (?:[а-я]+ )?(?:продукт|състав|подправ|зеленч|сухи|билк|останал)|останал[а-я]+ (?:[а-я]+ )?(?:продукт|състав|подправ|зеленч)|(?:продуктите|съставките|подправките|сухите|билките|зеленчуците|ароматите|марината|сос[аъ]т?|глазура|плънка|пълнеж|тестото|заливка|гарнитура|дресинг|салса|кремът|крема|бульон)/;

/** Споменат ли е продуктът: „yes“, „group“ (само общо – „подправките“, „плънката“) или „no“ */
export function mentioned(ing, text, tokens = words(text)) {
  const clean = cleanName(ing.name), p = productOf(ing.name);
  if (!p) return 'yes'; // вода, лед, празен ред
  if (ALIAS[p.key]?.test(text)) return 'yes';
  const list = words(clean).filter((w) => w.length > 2 && !WEAK.has(w));
  if ((list.length ? list : words(clean)).some((w) => has(tokens, w))) return 'yes';
  const group = words(ing.group).filter((w) => w.length > 3 && !WEAK.has(w));
  return group.some((w) => has(tokens, w)) || ALL.test(text) ? 'group' : 'no';
}

// Продукти, които се бъркат в свободен текст („масло“ за всяка мазнина, „пипер“ за всеки пипер): едно семейство
const FAMILY = [['butter', 'oil', 'olive-oil', 'ghee', 'lard', 'sesame-oil', 'coconut-oil', 'truffle-oil', 'chili-oil', 'achiote-oil', 'peanut-butter', 'cocoa-butter'], ['onion', 'red-onion', 'spring-onion', 'shallot', 'chives', 'leek'], ['black-pepper', 'white-pepper', 'paprika', 'smoked-paprika', 'hot-paprika', 'red-pepper', 'green-pepper'],
  ['milk', 'yogurt', 'buttermilk', 'coconut-milk', 'condensed-milk', 'evaporated-milk', 'cream', 'sour-cream', 'coconut-cream', 'mascarpone'], ['tomato', 'cherry-tomato', 'tomato-canned', 'tomato-paste'], ['chicken-stock', 'veal-stock', 'fish-stock', 'vegetable-stock', 'dark-stock', 'poultry-stock'], ['white-wine', 'red-wine', 'rice-wine'],
  ['wine-vinegar', 'cider-vinegar', 'rice-vinegar', 'balsamic'], ['white-cheese', 'feta', 'goat-cheese', 'cream-cheese', 'comte', 'kashkaval', 'parmesan', 'mozzarella'], ['flour', 'rye-flour', 'corn-flour', 'buckwheat-flour', 'semolina', 'breadcrumbs'], ['potato', 'sweet-potato', 'sunchoke'], ['cabbage', 'savoy', 'red-cabbage', 'chinese-cabbage', 'sauerkraut'],
  ['sugar', 'icing-sugar', 'brown-sugar'], ['cornflour', 'potato-starch'], ['eggs', 'quail-eggs'], ['coriander', 'cilantro-fresh'], ['celery', 'celeriac'], ['beetroot', 'beet-juice'], ['walnuts', 'nutmeg'], ['orange', 'blossom-water'], ['salt', 'soy', 'fish-sauce']];
const familyOf = new Map(FAMILY.flatMap((f, i) => f.map((k) => [k, i])));
const memo = new Map();
const ruled = (s) => { if (!memo.has(s)) { const p = productOf(s); memo.set(s, p && !p.key.startsWith('x:') ? p : null); } return memo.get(s); };
// думи с друго значение в готварския текст
const NOT_FOOD = /^(?:сол[ие]|мас[аиу]|мента|мед[а-я]+|грис[аио]|чиста|вино[а-я]+)$/;

/** Познати продукти в текста на стъпките, които ги няма в списъка: [{ product, step, phrase }]; сравнява семейства, за да не гърми за „масло“ */
export function missingProducts(d) {
  const list = names(d), raw = list.map((i) => `${i.name} ${i.note} ${i.group}`).join(' ').toLowerCase(), rawTokens = words(raw);
  const have = new Set(list.map((i) => productOf(i.name)?.key).filter(Boolean)), fam = new Set([...have].map((k) => familyOf.get(k)).filter((x) => x !== undefined)), out = new Map();
  (d.steps ?? []).forEach((s, i) => {
    const t = words(s?.text);
    t.forEach((w, k) => {
      // „не добавяйте бакпулвер“, „без масло“, „вместо сметана“ не са пропуснат продукт
      if (w.length < 3 || NOT_FOOD.test(w) || t.slice(Math.max(0, k - 4), k).some((x) => /^(?:не|без|вместо|нито|като)$/.test(x)) || !ruled(w)) return;
      // „кисело мляко“, „черен пипер“: по-точното име е с думата преди
      const p = (k && ruled(`${t[k - 1]} ${w}`)) || ruled(w), f = familyOf.get(p.key);
      if (have.has(p.key) || (f !== undefined && fam.has(f)) || rawTokens.some((x) => x.startsWith(stem(w))) || out.has(p.key)) return;
      out.set(p.key, { product: p, step: i + 1, phrase: t.slice(Math.max(0, k - 3), k + 3).join(' ') });
    });
  });
  return [...out.values()];
}

/** Дял общи думи (по основа) между два текста – 0…1 спрямо по-късия */
export function overlap(a, b) {
  const set = (s) => new Set(words(s).filter((w) => w.length > 3 && !WEAK.has(w)).map(stem)), x = set(a), y = set(b);
  if (!x.size || !y.size) return null;
  // „картофи“ и „картофите“ имат основа с различна дължина: стига едната да е начало на другата
  let n = 0; for (const w of x) if (y.has(w) || [...y].some((v) => v.startsWith(w) || w.startsWith(v))) n++;
  return n / Math.min(x.size, y.size);
}
