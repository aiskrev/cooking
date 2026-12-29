// От съставки на рецепти към нужди за пазаруване: еднакъв продукт от няколко рецепти се събира в един ред.
// Чиста логика без зависимости – ползва се от сървъра (cms/lib/ebag), от браузъра и от тестовете (само махаеми типове).
// Търси се винаги на български: каталогът на магазина е български и там резултатите са по-добри.
// Документация: docs/EBAG-INTEGRATION.md

/** Съставка, както е в рецептата на български: n – име, a – количество (вече за избраните порции), u – мерна единица; e – името на английски, ако рецептата е преведена */
export interface RawItem { n: string; e?: string; a?: number; u?: string; slug?: string }
export type Dim = 'g' | 'ml' | 'pcs';
export interface Need {
  key: string;
  label: string;
  labelEn: string; // за английската страница; търсенето остава на български
  q: string; // какво се търси в магазина
  g?: number; ml?: number; pcs?: number; // събраното количество по мярка
  perMl?: number; perPc?: number; // грамове в милилитър и в брой – за превръщане към опаковката
  vague: boolean; // има поне един ред без количество („на вкус“)
  pantry: boolean; // обичайно го има вкъщи (сол, захар, подправки) – предлага се, но не е избрано
  approx: boolean; // количеството минава през приблизителна мярка (лъжица, брой, скилидка)
  from: string[]; // от кои рецепти
}

// k – ключ; q – търсене; r – израз върху изчистеното име; m – g в ml; p – g в 1 брой; j – ml сок от 1 брой;
// b – g във връзка; s – g в стрък/листо; pantry – обичайно го има вкъщи
interface Rule { k: string; q: string; label?: string; r: RegExp; m?: number; p?: number; j?: number; b?: number; s?: number; pantry?: boolean }
const S = '(?:^|[^а-яa-z])', E = '(?=$|[^а-яa-z])';
const w = (x: string) => new RegExp(`${S}(?:${x})${E}`);

// Редът има значение: по-точните са преди по-общите
const RULES: Rule[] = [
  // изключения: имена, в които думата за обичаен продукт значи друго
  { k: 'puff-pastry', q: 'бутер тесто', r: w('бутер тесто') },
  { k: 'anchovy', q: 'филе аншоа', label: 'аншоа', r: w('аншоа') },
  { k: 'tuna', q: 'риба тон', r: w('риба тон') },
  { k: 'chili-oil', q: 'чили олио', r: w('чили (?:масло|олио)'), m: 0.92 },
  { k: 'verbena', q: 'лимонова върбинка', r: w('върбинка') },
  { k: 'sunchoke', q: 'земна ябълка', r: w('земна ябълка') },
  { k: 'blossom-water', q: 'вода от портокалов цвят', r: w('портокалов цвят') },
  { k: 'rice-wine', q: 'оризово вино', r: w('оризово вино'), m: 1 },
  { k: 'condensed-milk', q: 'кондензирано мляко', r: w('condensed milk|кондензирано мляко'), m: 1.3 },
  { k: 'evaporated-milk', q: 'сгъстено мляко', r: w('evaporated milk|сгъстено мляко'), m: 1.06 },
  { k: 'coconut-cream', q: 'кокосова сметана', r: w('кокосова сметана'), m: 1 },
  { k: 'hot-paprika', q: 'лют червен пипер', r: w('лют червен пипер'), m: 0.46, pantry: true },
  { k: 'chives', q: 'лук резанка', label: 'див лук', r: w('лук резанка|див лук'), b: 25, s: 0.5 },
  { k: 'feta', q: 'сирене фета', label: 'фета', r: w('фета') },
  { k: 'comte', q: 'сирене конте', r: w('конте') },
  { k: 'cream-cheese', q: 'крема сирене', r: w('крема сирене'), m: 1 },
  { k: 'goat-cheese', q: 'козе сирене', r: w('козе сирене') },
  { k: 'sauerkraut', q: 'кисело зеле', r: w('кисело зеле'), p: 1200 },
  { k: 'chinese-cabbage', q: 'китайско зеле', r: w('китайско зеле'), p: 900 },
  { k: 'savoy', q: 'савойско зеле', r: w('савойско зеле'), p: 1200 },
  { k: 'beet-juice', q: 'сок от цвекло', r: w('сок от (?:червено )?цвекло'), m: 1 },
  { k: 'potato-starch', q: 'картофено нишесте', r: w('картофено нишесте'), m: 0.65 },
  { k: 'potato', q: 'картофи', r: /^ *картоф(?:и|а)? с високо/, p: 150 },
  { k: 'corn-flour', q: 'царевично брашно', r: w('царевично брашно'), m: 0.6 },
  { k: 'rye-flour', q: 'ръжено брашно', r: w('ръжено брашно'), m: 0.5 },
  { k: 'buckwheat-flour', q: 'брашно от елда', label: 'гречишко брашно', r: w('гречишко брашно|брашно от елда'), m: 0.6 },
  { k: 'dark-stock', q: 'телешки бульон', label: 'тъмен бульон', r: w('месен бульон|тъмен бульон|дивечов бульон|агнешки бульон'), m: 1 },
  { k: 'poultry-stock', q: 'пилешки бульон', label: 'птичи бульон', r: w('птичи бульон'), m: 1 },
  // подправки и сухи
  { k: 'black-pepper', q: 'черен пипер', r: w('черен пипер|black pepper(?:corns)?'), m: 0.46, pantry: true },
  { k: 'white-pepper', q: 'бял пипер', r: w('бял пипер|white pepper(?:corns)?'), m: 0.5, pantry: true },
  { k: 'smoked-paprika', q: 'пушен червен пипер', r: w('пушен(?:а)? (?:сладък )?(?:червен пипер|паприка)|pimentón(?: de la vera)?|smoked paprika'), m: 0.46, pantry: true },
  { k: 'paprika', q: 'червен пипер сладък', label: 'червен пипер', r: w('червен пипер|паприка|paprika'), m: 0.46, pantry: true },
  { k: 'cumin', q: 'кимион', r: w('кимион|cumin(?: seeds)?'), m: 0.42, pantry: true },
  { k: 'cloves', q: 'карамфил подправка', label: 'карамфил', r: w('карамфил(?:чета)?|(?:whole )?cloves'), m: 0.42, s: 0.1, pantry: true },
  { k: 'cinnamon', q: 'канела', r: w('канела|canela|cinnamon'), m: 0.52, p: 3, pantry: true },
  { k: 'nutmeg', q: 'индийско орехче', r: w('индийско орехче|nutmeg'), m: 0.47, p: 5, pantry: true },
  { k: 'savory', q: 'чубрица', r: w('чубрица'), m: 0.28, pantry: true },
  { k: 'oregano', q: 'риган', r: w('риган|oregano'), m: 0.2, b: 20, s: 1, pantry: true },
  { k: 'bay', q: 'дафинов лист', r: w('дафинов(?:и)? лист(?:а)?|bay lea(?:f|ves)'), p: 0.25, s: 0.25, pantry: true },
  { k: 'saffron', q: 'шафран', r: w('шафран(?:ови)?|saffron'), m: 0.14, pantry: true },
  { k: 'vanilla', q: 'ванилова шушулка', r: w('ванилов[аи] шушулк[аи]|ванилия на шушулка'), p: 3 },
  { k: 'baking-powder', q: 'бакпулвер', r: w('бакпулвер|baking powder'), m: 0.8, pantry: true },
  { k: 'soda', q: 'сода за хляб', r: w('сода(?: за хляб| бикарбонат)?|baking soda'), m: 0.92, pantry: true },
  { k: 'yeast', q: 'мая за хляб', label: 'мая', r: w('(?:суха |прясна |жива )?мая'), m: 0.62 },
  { k: 'icing-sugar', q: 'пудра захар', r: w('пудра захар'), m: 0.5, pantry: true },
  { k: 'brown-sugar', q: 'кафява захар', r: w('кафява захар|piloncillo'), m: 0.85 },
  { k: 'sugar', q: 'захар бяла', label: 'захар', r: w('захар'), m: 0.85, pantry: true },
  { k: 'salt', q: 'морска сол фина', label: 'сол', r: w('сол|salt'), m: 1.2, pantry: true },
  { k: 'cornflour', q: 'царевично нишесте', r: w('(?:царевично )?нишесте'), m: 0.55 },
  { k: 'semolina', q: 'грис', r: w('грис|семола'), m: 0.7 },
  { k: 'breadcrumbs', q: 'галета', r: w('галета|панко'), m: 0.4 },
  { k: 'flour', q: 'брашно тип 500', label: 'брашно', r: w('брашно'), m: 0.53 },
  { k: 'cocoa', q: 'какао на прах', label: 'какао', r: w('какао(?: на прах)?'), m: 0.42 },
  // мазнини
  { k: 'coconut-milk', q: 'кокосово мляко', r: w('кокосово мляко'), m: 1 },
  { k: 'coconut-oil', q: 'кокосово масло', r: w('кокосово (?:масло|олио)'), m: 0.92 },
  { k: 'sesame-oil', q: 'сусамово олио', r: w('сусамово (?:олио|масло)'), m: 0.92 },
  { k: 'truffle-oil', q: 'трюфелово олио', r: w('трюфелово (?:олио|масло)'), m: 0.92 },
  { k: 'achiote-oil', q: 'ачиоте', label: 'масло с ачиоте', r: w('масло с ачиоте|achiote(?: oil)?|ачиоте'), m: 0.92 },
  { k: 'peanut-butter', q: 'фъстъчено масло', r: w('фъстъчено масло'), m: 1 },
  { k: 'cocoa-butter', q: 'какаово масло', r: w('какаово масло'), m: 0.95 },
  { k: 'ghee', q: 'масло гхи', r: w('гхи|ghee|избистрено масло'), m: 0.91 },
  { k: 'olive-oil', q: 'зехтин екстра върджин', label: 'зехтин', r: w('зехтин|olive oil'), m: 0.91 },
  { k: 'oil', q: 'слънчогледово олио', label: 'олио', r: w('олио|растително масло|oil'), m: 0.92, pantry: true },
  { k: 'lard', q: 'свинска мас', r: w('(?:свинска )?мас'), m: 0.92 },
  { k: 'butter', q: 'краве масло', r: w('масло|butter'), m: 0.95 },
  // млечни и яйца
  { k: 'quail-eggs', q: 'пъдпъдъчи яйца', r: w('пъдпъдъч[а-я]* яйц[ае]'), p: 11 },
  { k: 'eggs', q: 'яйца', r: w('яйц[ае]|жълтъ(?:к|ка|ци|чни)|белтъ(?:к|ка|ци)|eggs?'), p: 55 },
  { k: 'yogurt', q: 'кисело мляко', r: w('кисело мляко|yogh?urt'), m: 1.03 },
  { k: 'buttermilk', q: 'мътеница', r: w('мътеница'), m: 1.03 },
  { k: 'milk', q: 'прясно мляко', r: w('мляко|milk'), m: 1.03 },
  { k: 'sour-cream', q: 'заквасена сметана', r: w('(?:заквасена|кисела) сметана|crème fraîche|крем фреш'), m: 1 },
  { k: 'cream', q: 'сметана за готвене', label: 'сметана', r: w('сметана|cream'), m: 1 },
  { k: 'mascarpone', q: 'маскарпоне', r: w('маскарпоне'), m: 1 },
  { k: 'mozzarella', q: 'моцарела', r: w('моцарела'), p: 125 },
  { k: 'parmesan', q: 'пармиджано реджано', label: 'пармиджано реджано', r: w('пармезан|пармиджано(?: реджано)?|parmigiano(?:[ -]reggiano)?'), m: 0.4 },
  { k: 'white-cheese', q: 'бяло саламурено сирене', r: w('(?:бяло |краве |овче |козе )?(?:саламурено )?сирене'), m: 0.9 },
  { k: 'kashkaval', q: 'кашкавал', r: w('кашкавал') },
  // бульони, вина, оцети, сосове
  { k: 'chicken-stock', q: 'пилешки бульон', r: w('пилешки (?:бульон|фон)'), m: 1 },
  { k: 'veal-stock', q: 'телешки бульон', r: w('(?:телешки|говежди) (?:бульон|фон)'), m: 1 },
  { k: 'fish-stock', q: 'рибен бульон', r: w('рибен (?:бульон|фон|фюме)'), m: 1 },
  { k: 'vegetable-stock', q: 'зеленчуков бульон', r: w('зеленчуков бульон|бульон'), m: 1 },
  { k: 'balsamic', q: 'балсамов оцет', r: w('балсамов[а-я]* (?:оцет|крема)|балсамико'), m: 1.05 },
  { k: 'cider-vinegar', q: 'ябълков оцет', r: w('ябълков оцет'), m: 1 },
  { k: 'rice-vinegar', q: 'оризов оцет', r: w('ориз(?:ов)? оцет'), m: 1 },
  { k: 'wine-vinegar', q: 'винен оцет', r: w('(?:[а-я]+ )?винен оцет|оцет'), m: 1 },
  { k: 'red-wine', q: 'червено вино', r: w('червено (?:[а-я]+ )?вино'), m: 1 },
  { k: 'white-wine', q: 'бяло вино', r: w('бяло (?:сухо )?вино|вино'), m: 1 },
  { k: 'soy', q: 'соев сос', r: w('соев сос|soy sauce'), m: 1.15 },
  { k: 'fish-sauce', q: 'рибен сос', r: w('рибен сос'), m: 1.15 },
  { k: 'mustard', q: 'дижонска горчица', label: 'горчица', r: w('горчица|mustard'), m: 1.05 },
  { k: 'honey', q: 'пчелен мед', label: 'мед', r: w('(?:пчелен )?мед|honey'), m: 1.42 },
  { k: 'tomato-paste', q: 'доматено пюре', r: w('доматено пюре|доматена паста|tomato paste'), m: 1.1 },
  { k: 'tomato-canned', q: 'белени домати консерва', label: 'белени домати', r: w('(?:консервирани|белени|пасирани) (?:цели )?(?:белени )?домати|домати от консерва|пасата'), m: 1.03 },
  // зеленчуци
  { k: 'garlic', q: 'чесън', r: w('(?:скилидк[аи] )?чесън|garlic'), p: 5, s: 5 },
  { k: 'shallot', q: 'шалот', r: w('шалот(?:а|и|ка|ки)?|shallots?'), p: 30 },
  { k: 'spring-onion', q: 'пресен зелен лук', label: 'зелен лук', r: w('(?:зелен|пресен) лук|spring onions?'), p: 15, s: 15, b: 100 },
  { k: 'red-onion', q: 'червен лук', r: w('червен(?:а)? (?:глава )?лук'), p: 150 },
  { k: 'leek', q: 'праз лук', label: 'праз', r: w('праз(?: лук)?'), p: 250, s: 250 },
  { k: 'onion', q: 'кромид лук', label: 'лук', r: w('лук|onions?'), p: 150 },
  { k: 'celeriac', q: 'целина глава', label: 'целина (глава)', r: w('(?:глава|грудка|корен) (?:от )?целина|(?:коренова целина|целина(?:,| \\()? ?(?:корен|глава))|целина на глава'), p: 500 },
  { k: 'celery', q: 'целина', r: w('целина|celery'), p: 40, s: 40 },
  { k: 'carrot', q: 'моркови', r: w('морков(?:а|и)?|carrots?'), p: 90 },
  { k: 'sweet-potato', q: 'сладки картофи', r: w('сладк[иа] картоф(?:и|а)?|батат(?:и|а)?'), p: 250 },
  { k: 'potato', q: 'картофи', r: w('картоф(?:и|а)?|potato(?:es)?'), p: 150 },
  { k: 'cherry-tomato', q: 'чери домати', r: w('чери домат(?:и|а|чета)?'), p: 15 },
  { k: 'tomato', q: 'домати', r: w('домат(?:и|а)?|tomato(?:es)?'), p: 130 },
  { k: 'cucumber', q: 'краставици', label: 'краставица', r: w('краставиц[аи]'), p: 250 },
  { k: 'red-pepper', q: 'червени чушки', r: w('червен[аи] чушк[аи]'), p: 130 },
  { k: 'green-pepper', q: 'зелени чушки', r: w('зелен[аи] (?:сладк[аи] )?чушк[аи]'), p: 100 },
  { k: 'aubergine', q: 'патладжан', r: w('патладжан(?:а|и)?'), p: 300 },
  { k: 'courgette', q: 'тиквички', r: w('тиквичк[аи]'), p: 220 },
  { k: 'cauliflower', q: 'карфиол', r: w('карфиол'), p: 900 },
  { k: 'red-cabbage', q: 'червено зеле', r: w('червено зеле'), p: 1200 },
  { k: 'cabbage', q: 'прясно зеле', label: 'зеле', r: w('зеле'), p: 1500 },
  { k: 'spinach', q: 'спанак', r: w('спанак') },
  { k: 'mushroom', q: 'печурки', r: w('печурк[аи]|печурки|шампиньон(?:и)?'), p: 18 },
  { k: 'ginger', q: 'джинджифил пресен', label: 'джинджифил', r: w('джинджифил'), m: 0.9 },
  { k: 'beetroot', q: 'червено цвекло', label: 'цвекло', r: w('цвекло'), p: 180 },
  // плодове
  { k: 'lemon', q: 'лимони', r: w('лимон(?:и|а|ов|ова)?|lemons?'), p: 110, j: 40 },
  { k: 'lime', q: 'лайм', r: w('лайм(?:а|ове|ов)?|limes?'), p: 70, j: 25 },
  { k: 'orange', q: 'портокали', r: w('портокал(?:и|а|ов)?|oranges?'), p: 200, j: 80 },
  { k: 'apple', q: 'ябълки', r: w('ябълк[аи]'), p: 180 },
  { k: 'pear', q: 'круши', r: w('круш[аи]'), p: 180 },
  // пресни билки
  { k: 'parsley', q: 'магданоз', r: w('магданоз|parsley'), m: 0.25, b: 50, s: 1.5, p: 50 },
  { k: 'dill', q: 'копър пресен', label: 'копър', r: w('копър'), m: 0.2, b: 40, s: 1.5, p: 40 },
  { k: 'cilantro-fresh', q: 'пресен кориандър', r: w('(?:свеж|пресен) (?:кориандър|cilantro)|листа (?:от )?кориандър|cilantro'), m: 0.25, b: 40, s: 1.5 },
  { k: 'coriander', q: 'кориандър млян', label: 'кориандър', r: w('кориандър|coriander'), m: 0.35, pantry: true },
  { k: 'thyme', q: 'мащерка', r: w('мащерка|thyme'), m: 0.2, b: 20, s: 1 },
  { k: 'rosemary', q: 'розмарин', r: w('розмарин|rosemary'), m: 0.2, b: 20, s: 2.5 },
  { k: 'basil', q: 'пресен босилек', label: 'босилек', r: w('босилек|basil'), m: 0.1, b: 30, s: 0.5 },
  { k: 'mint', q: 'прясна мента', label: 'мента', r: w('мента|джоджен'), m: 0.1, b: 30, s: 0.5 },
  { k: 'sage', q: 'градински чай пресен', label: 'градински чай', r: w('градински чай|салвия'), s: 0.5, b: 20 },
  // месо
  { k: 'minced', q: 'кайма', r: w('кайма') },
  { k: 'pork-shoulder', q: 'свинска плешка', r: w('свинска плешка') },
  { k: 'pork-belly', q: 'свинска гърда', r: w('свинск[аи] гърд[аи]') },
  // ориз, паста, ядки
  { k: 'rice', q: 'ориз', r: w('ориз|rice'), m: 0.85 },
  { k: 'walnuts', q: 'орехови ядки', r: w('орех(?:и|ови ядки)'), m: 0.5 },
  { k: 'almonds', q: 'бадеми', r: w('бадем(?:и|ови)'), m: 0.6 },
  { k: 'hazelnuts', q: 'лешници', r: w('лешни(?:ци|к|кови)'), m: 0.6 },
];

const SKIP = w('вода|лед|ледена вода|water|ice');
const NOT_WATER = /кокосова|содена|розова|портокалова|минерална|тоник/;
// Думи за вид, рязане и състояние – не помагат на търсенето
const NOISE = new RegExp(`${S}(?:прясно|ситно|едро|фино|тънко|дребно|леко|добре|много|предварително|домашн[аои]|смлян[аои]?|млян[аои]?|счукан[аои]?|нарязан[аои]?|настърган[аои]?|накълцан[аои]?|смачкан[аои]?|обелен[аои]?|почистен[аои]?|отцеден[аои]?|разтопен[аои]?|омекнал[аои]?|студен[аои]?|топъл|топл[аои]|горещ[аои]?|фин[аои]?|едр[аои]|средн[аои]|голям[аои]?|големи|малк[аои]|малък|зрял|зрел[аои]|пресен|пресн[аои]|прясна|свеж[аои]?|качествен[аои]?|неподсолен[аои]?|несолен[аои]?|безсолн[аои]|изцеден|стайна температура|на вкус|по вкус|за сервиране|за поднасяне|за пържене|за гарнитура|по желание|около|приблизително|extra-virgin|spanish|freshly|ground|fine|dried|fresh|whole)${E}`, 'g');

/** Частта с името: без скоби и без уточненията след запетая. „1,2–1,5 кг лук“ е цяло; „Качествен, напълно сготвен foie gras“ – първата част с име */
function mainPart(low: string): string {
  const parts = low.replace(/\([^)]*\)/g, ' ').split(/(?<!\d),|,(?!\d)/);
  return ` ${parts.find((p) => strip(p)) ?? parts[0]} `;
}
/** Името без скоби, уточнения след запетая, тегла и думи за нарязване */
export const cleanName = (name: string): string => strip(mainPart(name.toLowerCase()));
function strip(part: string): string {
  let s = ` ${part.trim().replace(/ (?:по|около|приблизително) (?:около )?\d.*$/, ' ').replace(/\d+(?:[.,–-]\d+)*\s*(?:%|г|g|мл|ml|кг|kg|см|мм)?/g, ' ')} `;
  for (let i = 0; i < 3; i++) s = s.replace(NOISE, ' ');
  return s.replace(/[^а-яa-zà-ÿ -]/g, ' ').replace(/\s+/g, ' ').trim();
}

const COUNT = /^(?:бр\.?|брой|броя|глав[аи]|филия|филии|pcs?)$/;
const SPRIG = /^(?:стрък|стръка|стръкове|клонк[аи]|листа?|листенц[ае]|скилидк[аи]|cloves?|sprigs?)$/;
const BUNCH = /^(?:връзк[аи]|bunch(?:es)?)$/;
/** Обем и маса на една мерна единица */
const UNIT: Record<string, [Dim, number]> = {
  'г': ['g', 1], g: ['g', 1], 'кг': ['g', 1000], kg: ['g', 1000], 'мл': ['ml', 1], ml: ['ml', 1], 'л': ['ml', 1000], l: ['ml', 1000],
  'с. л.': ['ml', 15], tbsp: ['ml', 15], 'ч. л.': ['ml', 5], tsp: ['ml', 5], 'щипка': ['ml', 0.3], 'щипки': ['ml', 0.3], pinch: ['ml', 0.3], 'ч. ч.': ['ml', 250], 'к. ч.': ['ml', 80],
};

function measure(item: RawItem, rule: Rule | undefined): { dim: Dim; n: number; approx: boolean } | null {
  const { a, u, n } = item, low = n.toLowerCase();
  if (a === undefined || !(a > 0)) return null;
  const unit = (u ?? '').toLowerCase().trim();
  const known = UNIT[unit];
  // сокът и кората се купуват като цели плодове
  if (rule?.j && /сок|juice/.test(low)) {
    const ml = known ? a * known[1] : 0;
    return ml ? { dim: 'pcs', n: ml / rule.j, approx: true } : { dim: 'pcs', n: a, approx: true };
  }
  if (rule?.j && known && /кор[аи]|zest/.test(low)) return { dim: 'pcs', n: 1, approx: true };
  if (known) {
    const [dim, k] = known, approx = /л\.|tsp|tbsp|щип|pinch|ч\.$/.test(unit);
    if (dim === 'ml' && approx && rule?.m) return { dim: 'g', n: a * k * rule.m, approx: true };
    return { dim, n: a * k, approx };
  }
  if (BUNCH.test(unit) || (!unit && /^ ?връзк/.test(low))) return rule?.b ? { dim: 'g', n: a * rule.b, approx: true } : { dim: 'pcs', n: a, approx: true };
  if (/^глав/.test(unit) && rule?.k === 'garlic') return { dim: 'g', n: a * 50, approx: true };
  if (SPRIG.test(unit) || /^(?:стрък|клонк|лист|скилидк)/.test(low)) { const s = rule?.s; return s ? { dim: 'g', n: a * s, approx: true } : { dim: 'pcs', n: a, approx: true }; }
  if (!unit || COUNT.test(unit)) {
    // „2 агнешки рака по около 600 г“ – теглото на парчето е в името
    const m = /(?:по|около|приблизително)\s+(?:около\s+)?(\d+(?:[.,]\d+)?)\s*(кг|kg|г|g)(?![а-яa-z])/.exec(low);
    if (m) return { dim: 'g', n: a * Number(m[1].replace(',', '.')) * (/к|k/.test(m[2]) ? 1000 : 1), approx: true };
    return { dim: 'pcs', n: a, approx: false };
  }
  return { dim: 'pcs', n: a, approx: true };
}

// Ключовете на правилата са английски имена; тук са само тези, които се четат лошо
const EN: Record<string, string> = {
  sunchoke: 'Jerusalem artichoke', savoy: 'savoy cabbage', bay: 'bay leaf', soda: 'baking soda', soy: 'soy sauce', 'white-cheese': 'white brined cheese', minced: 'minced meat',
  comte: 'Comté', paprika: 'sweet paprika', 'blossom-water': 'orange blossom water', 'cilantro-fresh': 'fresh coriander', 'tomato-canned': 'canned tomatoes', 'tomato-paste': 'tomato paste',
};
const label = (it: RawItem, rule: Rule | undefined, name: string) => (rule ? EN[rule.k] ?? rule.k.replaceAll('-', ' ') : it.e?.replace(/\([^)]*\)/g, ' ').replace(/,.*$/, '').replace(/\s+/g, ' ').trim() || name);

/** Събира съставките от избраните рецепти в списък за пазаруване. Вода и лед не се купуват. */
export function buildNeeds(items: readonly RawItem[]): Need[] {
  const map = new Map<string, Need>();
  const add = (it: RawItem, rule: Rule | undefined, name: string) => {
    const key = rule?.k ?? `x:${name}`;
    const need = map.get(key) ?? { key, label: rule ? rule.label ?? rule.q : name, labelEn: label(it, rule, name), q: rule?.q ?? name.split(' ').slice(0, 4).join(' '), perMl: rule?.m, perPc: rule?.p, vague: false, pantry: rule?.pantry === true, approx: false, from: [] };
    const m = measure(it, rule);
    if (!m) need.vague = true;
    else {
      // една мярка, когато превръщането е известно
      let { dim, n } = m;
      if (dim === 'ml' && need.g !== undefined && need.perMl) { n *= need.perMl; dim = 'g'; need.approx = true; }
      else if (dim === 'g' && need.ml !== undefined && need.perMl && need.g === undefined) { need.g = need.ml * need.perMl; need.ml = undefined; need.approx = true; }
      need[dim] = (need[dim] ?? 0) + n;
      need.approx ||= m.approx;
    }
    if (it.slug && !need.from.includes(it.slug)) need.from.push(it.slug);
    map.set(key, need);
  };
  for (const it of items) {
    if (!it || typeof it.n !== 'string' || !it.n.trim()) continue;
    const low = ` ${it.n.toLowerCase()} `, name = cleanName(it.n);
    // „сол и черен пипер“ са два продукта
    if (/сол и (?:[а-я]+ )*черен пипер/.test(low)) {
      for (const k of ['salt', 'black-pepper']) add({ ...it, a: undefined }, RULES.find((r) => r.k === k), name);
      continue;
    }
    if (!name || /^ *за .*: *$/.test(low) || (SKIP.test(` ${name} `) && !NOT_WATER.test(low) && name.split(' ').length <= 2)) continue;
    // правилата важат за името без уточненията; „свеж“/„пресен“ се гледат в целия ред (кориандър, зелен лук)
    const head = mainPart(low.replace(/целина(?:, | \()корен\)?/, 'корен целина'));
    add(it, RULES.find((r) => r.r.test(head)), name);
  }
  return [...map.values()].sort((a, b) => Number(a.pantry) - Number(b.pantry));
}

/** Нужното количество в мярката на опаковката; null – не може да се превърне */
export function needIn(need: Pick<Need, 'g' | 'ml' | 'pcs' | 'perMl' | 'perPc'>, dim: Dim): number | null {
  const { g, ml, pcs, perMl, perPc } = need;
  if (g === undefined && ml === undefined && pcs === undefined) return null;
  // първо всичко в грамове, после към търсената мярка; събирателите без превръщане → не може
  let grams = g ?? 0;
  if (dim === 'ml' && g === undefined && pcs === undefined) return ml!;
  if (dim === 'pcs' && g === undefined && ml === undefined) return pcs!;
  if (ml !== undefined) { if (!perMl) return null; grams += ml * perMl; }
  if (pcs !== undefined) { if (!perPc) return null; grams += pcs * perPc; }
  if (dim === 'g') return grams;
  if (dim === 'ml') return perMl ? grams / perMl : null;
  return perPc ? grams / perPc : null;
}

/** Кой продукт е това: общ ключ за двата езика (по българското име). „x:“ – няма правило и ключът е изчистеното име. null – вода, лед, празен ред. */
export interface Product { key: string; bg: string; en: string; pantry: boolean }
/** Познат ли е ключът („olive-oil“) – за въпроси на английски, където имената в правилата са български */
export const isProductKey = (k: string): boolean => RULES.some((r) => r.k === k);
export function productOf(name: string, en?: string): Product | null {
  const low = ` ${name.toLowerCase()} `, clean = cleanName(name);
  if (!clean || /^ *за .*: *$/.test(low) || (SKIP.test(` ${clean} `) && !NOT_WATER.test(low) && clean.split(' ').length <= 2)) return null;
  const head = mainPart(low.replace(/целина(?:, | \()корен\)?/, 'корен целина'));
  const rule = RULES.find((r) => r.r.test(head));
  return { key: rule?.k ?? `x:${clean}`, bg: rule ? rule.label ?? rule.q : clean, en: label({ n: name, e: en }, rule, clean), pantry: rule?.pantry === true };
}

/** Ред от стар запис в списъка („200 г масло (меко)“) → съставка */
export function parseLine(line: string): RawItem {
  const text = line.trim();
  // „2–3 скилидки“ не е точно количество: редът остава с целия си текст
  if (/^[\d½¼¾⅓⅔.,]+\s*(?:[–—-]|до)\s*[\d½¼¾⅓⅔]/u.test(text)) return { n: text };
  const m = /^(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓⅔])?\s*(кг|г|мл|л|с\. ?л\.|ч\. ?л\.|щипк[аи]|скилидк[аи]|стрък[а-я]*|връзк[аи]|глав[аи]|бр\.|листа?|филии|филия)?(?![а-я])\s*(.+)$/iu.exec(text);
  if (!m) return { n: text };
  const frac: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
  const a = (m[1] ? Number(m[1].replace(',', '.')) : 0) + (m[2] ? frac[m[2]] : 0);
  return { n: m[4].trim(), ...(a ? { a } : {}), ...(m[3] ? { u: m[3].replace(/\. ?л\./, '. л.') } : {}) };
}
