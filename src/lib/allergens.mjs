// Алергени: разпознаване по съставките и заявки „без глутен“ / „gluten-free“.
// Ползва се от търсенето (рецептата се скрива, ако съставка подсказва алергена) и от scripts/validate-recipes.mjs
// (предупреждение за вероятно пропуснат алерген). Разпознаването е помощно: не доказва, че ястието е без алерген.

// \b в JavaScript не познава кирилицата; тук ‹ и › означават начало и край на дума на всяка азбука.
const re = (s) => new RegExp(s.replace(/‹/g, '(?<![\\p{L}\\p{N}])').replace(/›/g, '(?![\\p{L}\\p{N}])'), 'iu');

// [алерген, английски, български, изключения]; имената са тези от полето allergens в рецептите
const SURE = [
  ['Глутен', '‹flour(?!y)|(?<!sweet)bread|panko|crumbs|‹pasta›(?! water)|spaghet|linguin|tagliat|pappard|macaroni|rigaton|‹penne|‹noodle|couscous|bulgur|semolina|vermicelli|blini|fideu|phyllo|filo|pastry|dough|biscuit|‹buns?›|brioche|baguette|ciabatta|crouton|fregola|‹orzo|ravioli|gnocchi|kadai|kataif|ladyfinger|savoiard|‹pitta?›|graham|‹beer|stout|‹ale›|lager|cracker|wafer|lasagn|cavatell|orecchiett|bucatini|trofie|fusilli|roti›|naan|‹barley|‹rye›|‹oats?›|oatmeal|(?<!buck)wheat|spelt|malt|seitan|farro|freekeh|pancake|toast(?!ed)|cake',
    'брашн|хляб|трохи|галет|панко|юфка|кус-?кус|булгур|‹грис(?!ини)|фиде|‹кори›|тесто|бисквит|бишкот|‹бира|малц|ечеми|ръжен|овес|пшени|спелта|лимец|бриош|багет|крутон|удон|рамен|кадаиф|палачинк|питк|козунак',
    'floury|брашнест|corn ?flour|rice flour|царевично брашно|оризово брашно|rice noodle|оризов[иоа]? (?:фиде|нудл|спагет|юфк)|chickpea flour|нахутено брашно|almond flour|бадемово брашно|rice vermicelli|glass noodle|crab cake|rice paper|rice cake|buckwheat flour|tapioca flour|potato flour|masa harina'],
  ['Мляко и млечни продукти', 'butter(?!flied|nut)|‹milk|‹cream|‹cheese|parmes|parmig|pecorino|‹grana›|mozzarel|ricotta|mascarpone|cheddar|gruy|emment|roquefort|gorgonz|‹feta|halloumi|comt[eé]|‹brie›|camembert|curd|yogh?urt|whey|cr[eè]me fra|ghee|milk chocolate|white chocolate|kaymak|dulce de leche|burrata|manchego|taleggio|caciocavallo|fior di latte|crema›|queso|quesillo|cotija|paneer|stracciat|fontina|kashkaval|sirene|ayran',
    '‹масло(?! от)|мляко|млечн|сметан|сирен|кашкавал|пармезан|пекорино|моцарел|рикота|маскарпоне|извара|бял шоколад|каймак|айрян|мътеница|катък|сладолед',
    'coconut|кокос|peanut butter|фъстъчено масло|cocoa butter|какаово масло|almond milk|бадемово мляко|soy milk|соево мляко|oat milk|‹masa›|cream of tartar|butter beans|butter lettuce|растително масло|неутрално масло|масло за пържене|масло с ачиоте|^(?!.*butter).*‹oil›'],
  ['Яйца', '‹eggs?›|‹yolk|mayonn|meringue|brioche|savoiard|ladyfinger|‹al?ioli', 'яйц|яйч|жълтъ(?:к|ц)|белтъ|майонез|меренг|бишкот|савоярди', 'egg-?free'],
  ['Риба', '‹fish(?!er)|salmon|trout|sea ?bass|bream|‹cod›|anchov|sardin|mackerel|‹tuna|bonito|‹eels?›|‹sole›|turbot|halibut|mullet|caviar|‹roe›|carp›|‹pike›|sturgeon|herring|dashi|katsuobushi|worcester|hake|kokotxas|monkfish|haddock|snapper|branzino|‹skate›|‹dory|grouper|garum|bottarga|plaice|swordfish|perch|zander',
    '‹риба(?!й)|‹риби›|‹рибе?н|сьомг|пъстърв|лаврак|ципур|треска|аншоа|хамси|сардин|скумри|змиорк|калкан|морски език|барбун|хайвер|цаца|паламуд|шаран|‹щук|есетр|херинг|бонито|даши|уорчест|пикша|катсуобуши|мерлуза', 'oyster|without roe|sea.urchin|морски таралеж'],
  ['Ракообразни', 'shrimp|prawn|lobster|‹crab|crayfish|langoust|scampi|crustac|shellfish|krill', 'скарид|омар|краб|скампи|лангуст|‹раци›|речни рак|черупчест', 'lobster mushroom|омарови гъби'],
  ['Мекотели', 'mussel|oyster(?! mushroom)|squid|octopus|cuttlefish|scallop|clam|cockle|vongole|snail|whelk|calamar|chipiron|abalone|escargot|razor', '‹мид[иа]|стрид|калмар|октопод|сепи|вонголе|охлюв|рапан|морски гребен|морски ножчета|сърцевидк', 'oyster mushroom|кладница|стридово гъб'],
  ['Ядки', 'almond|walnut|hazelnut|pistach|cashew|pecan|macadam|frangipan|marzipan|pralin|amarett|brazil nut|‹nuts›|gianduja|dukkah|nougat', 'бадем|‹орех|лешни|шам-?фъстък|кашу|пекан|макадам|франгипан|марципан|амарет', 'nutmeg|мускатов|орехче|pine nut|кедрови|ginkgo|гинко'],
  ['Фъстъци', 'peanut|groundnut', '(?<!шам)(?<!шам-)фъстъ'],
  ['Сусам', 'sesame|tahini|furikake|za.?atar|dukkah|gomasio|halva|shichimi|togarashi', 'сусам|тахан|тахини|заатар'],
  ['Соя', '‹soy|‹miso|tofu|edamame|doenjang|gochujang|ssamjang|tamari›|tempeh|hoisin|ponzu|teriyaki|natto|fermented (?:black )?bean|doubanjiang', '‹соя|‹соев|‹мисо|тофу|едамаме|гочуджан|самджанг|тамари›|хойсин'],
  ['Целина', 'celer', 'целин'],
  ['Горчица', 'mustard', 'горчиц|горчич|синап'],
  ['Сулфити (вино)', '‹wine(?! vinegar)|champagne|prosecco|‹cava›|marsala|madeira|‹port›|sherry(?! vinegar)|vermouth|barolo|vin jaune|‹cider(?! vinegar)', '‹вин[оа]›|шампанск|просеко|марсала|мадейра|вермут|портвайн|‹порто›|херес|сайдер'],
].map(([k, en, bg, no]) => [k, re(en), re(bg), no ? re(no) : null]);

// Обикновено съдържат алергена, но зависи от марката: търсенето „без …“ ги скрива, проверката на рецептите не ги отбелязва.
const USUAL = [
  ['Глутен', 'soy sauce|hoisin|‹miso›|doubanjiang|gochujang|curry paste|massaman paste|asafoetida|sausage|chorizo|morcilla|mortadella', 'соев сос|хойсин|‹мисо›|дубан|гочуджан|къри паста|паста (?:за |„)?(?:къри|масаман)|асафетида|наденица|суджук|кървавица|чоризо|морсиля|мортадела|колбас'],
  ['Мляко и млечни продукти', 'chocolate|sausage|puff pastry', 'шоколад|наденица|бутер'], ['Соя', 'chocolate|sausage|chorizo|mortadella', 'шоколад|наденица|суджук|чоризо|мортадела'],
  ['Ракообразни', 'curry paste|massaman paste|chilli paste', 'къри паста|паста (?:за |„)?(?:къри|масаман)|чили паста'], ['Горчица', 'mayonnaise|curry powder', 'майонеза|къри на прах'],
  ['Целина', '‹stock›|‹broth›|bouillon|curry powder', 'бульон|фонд›|къри на прах'], ['Сулфити (вино)', 'vinegar|raisin|prune|dried (?:apricot|pear|apple|fig|fruit)', 'оцет|стафиди|сушени (?:сливи|кайсии|круши|ябълки|смокини|плодове)'],
].map(([k, en, bg]) => [k, re(en), re(bg)]);

const scan = (rules, hit, bg, en) => {
  const out = new Map();
  for (let i = 0; i < Math.max(bg.length, en.length); i++) {
    const b = bg[i] ?? '', e = en[i] ?? '';
    for (const r of rules) if (hit(r, b, e)) out.set(r[0], [...(out.get(r[0]) ?? []), b || e]);
  }
  return out;
};
/** Съставка, която сама е алергенът: Map(алерген → съставки). Двата списъка са в един и същ ред. */
export const sureAllergens = (bg, en = []) => scan(SURE, ([, rEn, rBg, no], b, e) => (rEn.test(e) || rEn.test(b) || rBg.test(b)) && !no?.test(`${b} ${e}`), bg, en);

/** Имената на съставките от полето ingredients (с бележките в скоби). */
export const ingredientNames = (groups) => (groups ?? []).flatMap((g) => g.items.map((i) => (typeof i === 'string' ? i : `${i.name}${i.note ? ` (${i.note})` : ''}`)));

/** Всичко, което рецептата съдържа или може да съдържа: посочените алергени + разпознатите по съставките. */
export function possibleAllergens(declared, bg, en = []) {
  const usual = scan(USUAL, ([, rEn, rBg], b, e) => rEn.test(e) || rEn.test(b) || rBg.test(b), bg, en);
  return [...new Set([...(declared ?? []), ...sureAllergens(bg, en).keys(), ...usual.keys()])];
}

// ---------- Заявки „без …“ ----------
const WORDS = {
  bg: [['Глутен', 'глутен'], ['Мляко и млечни продукти', 'мляко|млечни(?: продукти)?|млечно|лактоза'], ['Яйца', 'яйца|яйце'], ['Риба', 'риба'], ['Ракообразни', 'ракообразни|скариди'], ['Мекотели', 'мекотели|миди'],
    ['Фъстъци', 'фъстъци'], ['Ядки', 'ядки'], ['Сусам', 'сусам'], ['Соя', 'соя'], ['Целина', 'целина'], ['Горчица', 'горчица'], ['Сулфити (вино)', 'сулфити|вино']],
  en: [['Глутен', 'gluten'], ['Мляко и млечни продукти', 'milk|dairy|lactose'], ['Яйца', 'eggs?'], ['Риба', 'fish'], ['Ракообразни', 'crustaceans?|shellfish|prawns?|shrimps?'], ['Мекотели', 'molluscs?|mollusks?|mussels?'],
    ['Фъстъци', 'peanuts?'], ['Ядки', '(?:tree )?nuts?'], ['Сусам', 'sesame'], ['Соя', 'soya?'], ['Целина', 'celery'], ['Горчица', 'mustard'], ['Сулфити (вино)', 'sulphites?|sulfites?|wine']],
};
const ANY = { bg: WORDS.bg.map((w) => w[1]).join('|'), en: WORDS.en.map((w) => w[1]).join('|') };
const LIST = (a, sep) => `(?:${a})(?:(?:\\s*,\\s*|\\s+${sep}\\s+)(?:${a}))*`;
const NEG = [
  re(`‹без\\s+(${LIST(ANY.bg, '(?:и|или)(?:\\s+без)?')})›`),
  re(`‹(?:without|no)\\s+(${LIST(ANY.en, '(?:and|or)')})›`),
  re(`‹(${ANY.en})[-\\s]free›`),
];
/** „супа без глутен и мляко“ → { rest: 'супа', without: ['Глутен', 'Мляко и млечни продукти'] } */
export function parseWithout(q) {
  let rest = String(q ?? ''); const found = new Set();
  for (const n of NEG) for (let m; (m = n.exec(rest)); ) {
    for (const part of m[1].split(/\s*,\s*|\s+(?:и|или|and|or)(?:\s+без)?\s+/iu)) for (const [k, w] of [...WORDS.bg, ...WORDS.en]) if (re(`^(?:${w})$`).test(part.trim())) found.add(k);
    rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`;
  }
  // „ядки“ за много хора включва и фъстъците: по-добре излишно скрита, отколкото показана рецепта
  if (found.has('Ядки')) found.add('Фъстъци');
  return { rest: rest.replace(/\s+/g, ' ').replace(/^[\s,]+|[\s,]+$/g, ''), without: [...found] };
}
