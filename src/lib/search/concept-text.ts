// Кои понятия (concepts.ts) има в текста на една съставка, по българското и английското име заедно. Само при сглобяване и в тестовете:
// в браузъра отива готовият резултат (search.json). Разпознаването е помощно – като при алергените, не доказва, че нещо липсва.
import { CONCEPTS } from './concepts.ts';
import { sureAllergens } from '../allergens.mjs';
import { productOf } from '../shopping/needs.ts';

/** 3 – самият продукт; 2 – в състава му (бульон, мазнина, сос); 1 – възможно: по желание, „или“, готов продукт с неизвестен състав */
export type Level = 1 | 2 | 3;

const re = (s: string) => new RegExp(s.replace(/‹/g, '(?<![\\p{L}\\p{N}])').replace(/›/g, '(?![\\p{L}\\p{N}])'), 'iu');
const all = (s: string) => new RegExp(re(s).source, 'giu');

/** sure – продуктът; no – изрази, които приличат, но не са; may – възможно съдържание; made – производно от него (ниво 2) */
interface Rule { sure: string; no?: string; may?: string; made?: string }
const MADE = 'бульон|‹фон›|фюме|есенция|мазнин|‹мас›|‹лой›|желе›|stock|broth|fumet|‹jus›|essence|‹fat›|dripping|lard|tallow';

const CHICKEN = '‹пиле(?:то|та)?›|пилешк|кокошк|петел|петле|‹chicken|‹hen›|rooster|cockerel';
const TURKEY = 'пуйк|пуешк|‹turkey', DUCK = 'патиц|патешк|‹duck|canard', GOOSE = '‹гъск|‹гъш|‹goose(?!berr)|фоа ?гра|foie ?gras';
const BIRDS = 'пъдпъдъ[кц]|токачк|гълъб|фазан|капон|‹quails?›(?! eggs?)|guinea.?fowl|pigeon|squab|pheasant|‹capon›|птич|poultry';
const PORK = 'свинск|прасе|сланина|бекон|‹шунк|прошут|хамон|панчет|гуанчале|‹pork|‹pigs?›|suckling pig|‹ham›|bacon|guanciale|pancetta|panceta|prosciutto|jam[óo]n|chorizo|чоризо|кървавиц|морсил|morcilla|мортадел|mortadella|‹lard›|ib[ée]rico|cochinita|carnitas|fatback';
const BEEF = 'телешк|говежд|вагю|‹beef|‹veal|wagyu|бизон|bison|волск|oxtail|ox tail|tallow|t-bone|porterhouse|arrachera|tasajo|suadero|тимус|sweetbread|костен мозък|bone marrow|ossobuco|осо ?буко';
const LAMB = 'агнешк|‹агне›|шилешк|овнешк|‹lamb|mutton', GOAT = 'козе месо|ярешк|goat meat|kid goat', GAME = 'дивеч|еленск|‹елен›|глиган|фазан|щраус|venison|wild boar|pheasant|ostrich|‹game (?:stock|jus|meat)|‹game›|бизон|bison';
const RABBIT = '‹заек|‹заешк|‹rabbit|‹hare›', FROG = 'жабешк|frog';
const OFFAL = 'дробчет|‹дроб›|бъбре[кц]|шкембе|дреболи|воденичк|пилешки сърц|giblet|gizzard|‹livers?›|kidney|tripe|фоа ?гра|foie ?gras';
const SAUSAGE = 'наден(?:иц|ичк)|суджук|луканк|салам(?!ур)|кренвирш|франкфуртер|колбас|кебапче|кюфте|пастърма|пастърмат|sausage|sujuk|salami|frankfurter|klob[áa]sa|kie[łl]basa|longani[zs]a|nadenitsa|kebapche|kyufte|meatball|pastarma|pastrami';
const MEAT = [CHICKEN, TURKEY, DUCK, GOOSE, BIRDS, PORK, BEEF, LAMB, GOAT, GAME, RABBIT, FROG, OFFAL, SAUSAGE, '‹мес(?:о|ото|ен|ни|на)›|кайма|‹meats?›|‹mince›|minced (?:meat|pork|beef|veal|lamb)|тъмен бульон|dark (?:brown )?stock'].join('|');
const NOTMEAT = 'пъдпъдъч[а-я]* яйц[а-я]*|quail(?:\'s)? eggs?|патешк[а-я]* яйц[а-я]*|пилешки яйца|гълъбов[а-я]* (?:сив|цвят)[а-я]*|гъшк?[а-я]* (?:пера|четк)[а-я]*|oyster mushrooms?|артишоков[а-я]* сърц[а-я]*|artichoke hearts?|птич[а-я]* гнезд[а-я]*|vegetarian|вегетариан[а-я]*|meaty|хлебн[а-я]* мес[а-я]*|от (?:месо|свинско|телешко)$';
const FISH = '‹риба(?!й)|‹риби›|‹рибн|‹рибен|сьомг|пъстърв|лаврак|ципур|‹треск|аншоа|хамси|сардин|скумри|змиорк|калкан|морски (?:език|дявол|костур|вълк)|барбун|хайвер|цаца|паламуд|тунец|шаран|‹щук|есетр|херинг|бонито|пикша|мерлуз|‹хек›|‹fish(?!er)|salmon|trout|sea ?bass|bream|‹cod›|bacalao|anchov|sardin|mackerel|‹tuna|bonito|‹eels?›|‹sole›|turbot|halibut|mullet|caviar|‹roe›|‹carp›|‹pike›|sturgeon|herring|hake|kokotxas|monkfish|haddock|snapper|branzino|‹skate›|‹dory›|grouper|plaice|swordfish';

const RULES: Record<string, Rule> = {
  meat: { sure: MEAT, no: NOTMEAT, may: 'желатин|gelatin|(?<!зеленчуков |гъбен |рибен )бульон|(?<!vegetable |mushroom |fish |shrimp |seafood )(?:stock|broth)', made: MADE },
  poultry: { sure: [CHICKEN, TURKEY, DUCK, GOOSE, BIRDS].join('|'), no: NOTMEAT, made: MADE },
  chicken: { sure: CHICKEN, no: NOTMEAT, may: '‹птичи? бульон|poultry stock', made: MADE },
  turkey: { sure: TURKEY, no: NOTMEAT, may: '‹птичи? бульон|poultry stock', made: MADE },
  duck: { sure: DUCK, no: NOTMEAT, may: '‹птичи? бульон|poultry stock', made: MADE },
  goose: { sure: GOOSE, no: NOTMEAT, made: MADE },
  game: { sure: `${GAME}|${RABBIT}`, no: `${NOTMEAT}|game chips`, made: MADE },
  rabbit: { sure: RABBIT, made: MADE },
  pork: { sure: PORK, no: 'морски прасета|патешк[а-я]* (?:бекон|прошут)[а-я]*|duck (?:ham|bacon|prosciutto)|turkey (?:ham|bacon)|телешк[а-я]* бекон', may: `кайма|minced meat|‹mince›|${SAUSAGE}`, made: MADE },
  beef: { sure: BEEF, no: 'beef(?:steak)? tomato(?:es)?', may: `кайма(?!.*свинск)|minced meat|тъмен бульон|dark (?:brown )?stock|${SAUSAGE}`, made: MADE },
  lamb: { sure: LAMB, may: 'кайма(?! от (?:свинско|телешко))|minced meat', made: MADE },
  minced: { sure: 'кайма|‹mince›|minced (?:meat|pork|beef|veal|lamb)|ground (?:meat|pork|beef|veal|lamb)|смлян[а-я]* (?:телешк|свинск|агнешк|говежд)[а-я]*' },
  sausage: { sure: `${SAUSAGE}|чоризо|chorizo|морсил|morcilla|мортадел|mortadella|кървавиц|прошут|prosciutto|хамон|jam[óo]n|‹шунк|‹ham›|бекон|bacon|панчет|pancetta|panceta|гуанчале|guanciale`, no: 'кюфтета?|meatballs?|кебапче[а-я]*' },
  fish: { sure: FISH, no: 'морски таралеж|sea.?urchin|рибай', made: `${MADE}|рибен сос|fish sauce|(?:рибни|fish) (?:кости|bones)|даши|dashi|уорчест|worcester|катсуобуши|katsuobushi` },
  salmon: { sure: 'сьомг|salmon|гравлакс|gravlax' },
  seafood: { sure: 'скарид|омар(?!ови гъб)|‹краб|скампи|лангуст|‹раци›|карабинеро|черупчест|‹мид[иа]|стрид(?!ово гъб)|калмар|октопод|‹сепи|вонголе|морск[а-я]+ (?:гребен|ножч|дарове)|гребенк|сърцевидк|абалон|shrimp|prawn|lobster(?! mushroom)|‹crab|crayfish|langoust|scampi|shellfish|mussel|oyster(?! mushroom| sauce)|squid|octopus|cuttlefish|scallop|‹clams?›|cockle|vongole|calamar|chipiron|abalone|razor shell|seafood', made: MADE },
  shrimp: { sure: 'скарид|карабинеро|скампи|лангустин|shrimp|prawn|carabinero|scampi|langoustine', made: MADE },
  mussels: { sure: '‹мид[иа]|‹mussel|‹clams?›|вонголе|vongole', no: 'миди Сен Жак', made: MADE },
  eggs: { sure: 'яйц|жълтъ(?:к|ц)|белтъ(?!чин)|‹eggs?›|‹yolk', no: 'яйчен[а-я]* (?:нудл|паст|фиде)[а-я]*|egg noodles?|egg pasta' },
  dairy: { sure: 'мляко|сметан|сирен|кашкавал|пармез|пармиджано|пекорино|моцарел|рикот|маскарпоне|извара|айрян|мътеница|‹milk|‹cream›|cr[eè]me fra|‹cheese|yogh?urt|parmes|parmig|ricotta|mascarpone', no: 'кокосов[а-я]* (?:мляко|сметана)|бадемово мляко|соево мляко|овесено мляко|coconut (?:milk|cream)|almond milk|soy milk|oat milk|cream of tartar' },
  butter: { sure: '‹масло(?:то)?›|‹маслен(?:о|а)?›|‹гхи›|butter|ghee', no: '(?:фъстъчено|кокосово|какаово|растително|трюфелово|чили|сусамово|лешниково|маслиново) масло|масло с ачиоте|какаов[а-я]* масл[а-я]*|peanut butter|cocoa butter|coconut butter|butter ?beans?|butter lettuce|butterfl[a-z]+|butternut|buttermilk', may: 'бутер|puff pastry|бешамел|b[ée]chamel|‹кроасан|croissant|бриош|brioche' },
  cream: { sure: 'сметан|крем фреш|‹cream(?!y)|cr[eè]me fra|crema (?:mexicana|[áa]cida)', no: 'кокосов[а-я]* сметана|coconut cream|cream of tartar|cream cheese|крем[а-я]* сирене|ice.?cream', may: 'сладолед|ice.?cream|бешамел|b[ée]chamel|ganache|ганаш' },
  cheese: { sure: 'сирен|кашкавал|пармез|пармиджано|пекорино|моцарел|рикот|маскарпоне|‹извара|‹фета›|‹комт?те|‹конте›|грюер|рокфор|чедър|горгондзол|‹cheese|parmes|parmig|pecorino|mozzarel|ricotta|mascarpone|cheddar|gruy|comt[ée]|roquefort|gorgonz|‹feta›|edam|queso|quesillo|cotija|caciocavallo|stracciat|burrata|kashkaval|izvara|kesong puti', may: '‹песто|‹pesto' },
  yogurt: { sure: 'кисело мляко|цедено мляко|yogh?urt|айрян|ayran' },
  flour: { sure: 'брашн[оаи]|‹flour(?!y)', may: 'хляб|хлебч|‹тесто|‹кори|галет|панко|бисквит|бишкот|бриош|багет|крутон|тортил|юфка|спагет|талятел|bread|dough|pastry|filo|breadcrumb|panko|biscuit|brioche|baguette|crouton|tortilla|pasta(?! water)|spaghetti|noodle|tagliatelle' },
  walnuts: { sure: '‹орех(?!ч)|walnut', no: 'кокосов[а-я]* орех[а-я]*|мускатов[а-я]* орех[а-я]*', may: '‹(?:смесени |натрошени |печени |сурови )?ядки›(?! от)|‹(?:mixed |crushed |chopped )?nuts›|нуга|nougat|туррон|turr[óo]n' },
  almonds: { sure: 'бадем|almond|амарет|amarett|марципан|marzipan|мар[чц]ипан|marcona|франжипан|frangipan', may: '‹ядки›|‹nuts›|пралин|pralin|нуга|nougat|туррон|turr[óo]n' },
  hazelnuts: { sure: 'лешни[кц]|лешников|hazelnut|джандуя|gianduja', no: 'лешниково масло', may: '‹ядки›|‹nuts›|пралин|pralin|нуга|nougat' },
  wine: { sure: '‹вин(?:о|ото|а)›|винен (?:сос|редукц)|шампанск|просеко|игристо|марсала|мадейра|портвайн|‹порто›|‹шери›|херес|вермут|сотерн|‹wines?›(?! vinegar)|champagne|prosecco|‹cava›|marsala|madeira|‹port›|sherry(?! vinegar)|vermouth|barolo|pinot noir|merlot|sauternes|albari[ñn]o', no: 'вин[а-я]+ оцет|винен оцет|(?:wine|sherry|champagne) vinegar|(?:шери|хересов[а-я]*) оцет|оцет от (?:вино|шери|херес)' },
  alcohol: { sure: '‹вин(?:о|ото|а)›|винен (?:сос|редукц)|шампанск|просеко|игристо|марсала|мадейра|портвайн|‹порто›|‹шери›|херес|вермут|сотерн|‹wines?›(?! vinegar)|champagne|prosecco|‹cava›|marsala|madeira|‹port›|sherry(?! vinegar)|vermouth|barolo|pinot noir|merlot|sauternes|‹бира|‹лагер›|стаут|‹beer|stout|‹ale›|‹lager|бренди|brandy|коняк|cognac|арманяк|armagnac|ракия|rakia|‹ром›|‹rum›|уиски|whisk|бърбън|bourbon(?! vanilla)|лик[ьй]ор|liqueur|калвадос|calvados|кирш|kirsch|водка|vodka|текила|tequila|мескал|mezcal|мирин|mirin|‹саке›|‹sake›|pernod|пастис|pastis|кампари|campari|‹джин›|‹gin›|сайдер|cider(?! vinegar)|eau-de-vie|grand marnier|cointreau|оризово вино|rice wine|shaoxing|‹амарето›|amaretto', no: 'вин[а-я]+ оцет|(?:wine|sherry|champagne|cider) vinegar|(?:шери|хересов[а-я]*) оцет|оцет от (?:вино|шери|херес|сайдер)|bourbon vanilla|ванилия бърбън', may: 'екстракт (?:от )?ванилия|ванилов екстракт|vanilla extract' },
  mushrooms: { sure: '‹гъб[аие]|печурк|манатарк|шийтаке|кладниц|смръчкул|‹лисичк|кантарел|шампиньон|портобел|дюксел|mushroom|porcini|boletus|‹morels?›|chanterelle|cremini|portobello|shiitake|duxelles|‹c[èe]pes?›|huitlacoche', no: 'гъбест[а-я]*', may: 'трюфел|truffle|tuber (?:melanosporum|magnatum|aestivum)', made: MADE },
  onion: { sure: '‹лук(?:а|ът|чета|че)?›|шалот|арпаджик|onion|shallot|scallion|cebol', no: 'праз лук|див лук|лук резанка', may: 'праз|див лук|лук резанка|‹leeks?›|chives?›', made: MADE },
  garlic: { sure: 'чесън|чеснов|garlic|айоли|al?ioli' },
  chili: { sure: 'чили|‹лют(?!ениц)|халапень|хабанеро|чушки? серано|кайен|гочуджан|хариса|дубан|чипотле|chill?i|chile›|chiles›|cayenne|jalape|habanero|serrano(?! ham)|[áa]rbol|harissa|gochujang|doubanjiang|sriracha|peperoncin|guindilla|chipotle|siling labuyo|hot paprika|hot pepper|scotch bonnet|piment d.espelette', no: 'jam[óo]n serrano|хамон серано|сладк[а-я]* чили', may: 'гуахильо|анчо|guajillo|ancho|pasilla|пасиля|mulato|poblano|поблано|лютениц|lyutenits|къри|curry|харис|суджук|чоризо|chorizo|kimchi|кимчи|джинджифил' },
  peppers: { sure: 'чушк|чушл|‹капия|пикийо|пиперк|‹peppers?›(?!corn)|piquillo|poblano|padr[óo]n|chiles?›', no: '(?:black|white|pink|sichuan|green|cracked|ground|freshly ground(?: black)?|cayenne|hot red) pepper›|salt and pepper|peppercorns?', may: 'лютениц|lyutenits|хариса|harissa|ромеско|romesco' },
  tomato: { sure: 'домат|tomato(?!illo)|пасата|passata|кетчуп|ketchup', may: 'лютениц|lyutenits|ромеско|romesco' },
  potato: { sure: 'картоф|potato|‹papas›', no: 'картофено нишесте|potato starch|картофено брашно|potato flour' },
  cabbage: { sure: '‹зеле(?:то)?›|зелев|cabbage|sauerkraut|кейл|‹kale›' },
  rice: { sure: '‹ориз(?:а|ът)?›|арборио|карнароли|басмати|жасминов|‹rice›|arroz|arborio|carnaroli|basmati', no: 'rice (?:vinegar|wine|flour|noodles?|paper|vermicelli)|оризов[а-я]* (?:оцет|вино|брашно|фиде|нудли)' },
  pasta: { sure: 'спагет|талятел|тальолин|талиолин|макарон|фиде|нудл|лазан|равиол|юфка|ригатон|пап?ардел|фетучин|лингуин|букатин|трофие|‹удон|‹соба›|‹рамен|паста (?:за (?:лазаня|супа)|от твърда)|spaghetti|tagliatelle|macaroni|vermicelli|noodle|lasagn|ravioli|rigatoni|pappardelle|fettuc|linguin|bucatini|trofie|fideu|‹fideos|udon|‹soba›|ramen|orzo|tajarin|‹pasta›(?! water)', no: '(?:tomato|curry|chill?i|truffle|bean|miso|anchovy|achiote|almond|tamarind|vanilla|red|green|garlic|chocolate|recado|mole|adobo|saffron|olive|walnut|hazelnut|pistachio) paste' },
  beans: { sure: '‹боб(?:а|ът)?›|бобен|‹фасул|‹beans?›|fabes|frijol|garrof[óo]', no: '(?:vanilla|coffee|cocoa|cacao|soy|soya|tonka|mung) beans?|(?:какаов|кафеен|соев)[а-я]* (?:боб|зърн)[а-я]*|тонка боб|bean sprouts?|fermented (?:black )?beans?' },
  corn: { sure: 'царевиц|царевич|‹corn(?!flour|starch|ichon)|sweetcorn|‹masa›|hominy|никстамализ|nixtamal|elote|polenta|полента|тортил|tortilla|пуканк', no: 'царевично нишесте|corn ?(?:starch|flour)|нишесте|cornichons?', may: 'царевично нишесте|corn ?starch|cornflour' },
  olives: { sure: 'маслин[аи]|‹olives›|каламат|kalamata|tapenade|тапенад', no: 'маслиново олио' },
  coriander: { sure: 'кориандър|cilantro|coriander|culantro|кулантро', may: 'гарам масала|garam masala|къри|curry (?:powder|paste)' },
  sugar: { sure: 'захар(?!осан)|sugar|piloncillo|jaggery|panela|папелон|papel[óo]n|мусковадо|muscovado', may: 'захаросан|candied|сироп|syrup|меласа|molasses|treacle|карамел|caramel|дулсе|dulce de leche|конфитюр|‹сладко›|мармалад|‹jam›|шоколад|chocolate|кондензирано мляко|condensed milk|‹мед›|honey|agave|агаве|бисквит|biscuit|бишкот|ladyfinger|меренг|пралин|praline|марципан|marzipan|ликьор|liqueur' },
  honey: { sure: '‹мед(?:а|ът)?›|‹меден(?! съд)|honey(?!dew)', no: 'medjool' },
  chocolate: { sure: 'шоколад|chocolate|кувертюр|couverture|gianduja|джандуя|cacao nibs', may: 'какао|cocoa|какаов' },
  coconut: { sure: 'кокос|coconut' },
  gelatine: { sure: 'желатин|gelatin' },
};
// понятията само по алергена и „зеленчуци“ (само фасет) нямат правило по-горе
const compiled = CONCEPTS.map((c) => {
  const r = RULES[c.id];
  return { c, sure: r && re(r.sure), no: r?.no ? all(r.no) : undefined, may: r?.may ? re(r.may) : undefined, made: r?.made ? re(r.made) : undefined };
});

const lower = (s: string) => s.normalize('NFC').toLowerCase();
/** „без кожа“, „не се добавя захар“, „no added sugar“ не са съдържание */
const NEGATED = /(?<!\p{L})(?:не се (?:добавят?|използват?)[^.;)]*|не съдържа[^.;)]*|без (?:добавен[аио]? |видим[аи]? )?[\p{L}-]+|(?:do(?:es)? not|not) (?:add|contain|use)[^.;)]*|no added [\p{L}-]+|no [^.;)]* (?:is|are) added|without (?:added |any |visible )?[\p{L}-]+)/giu;
export const ingredientText = (s: string) => lower(s).replace(NEGATED, ' ').replace(/\s+/g, ' ').trim();
const OPTIONAL = /по желание|незадължител|по избор|optional/iu;
const branches = (s: string) => s.split(/\s+(?:и\/или|или|and\/or|or)\s+/iu);

export interface Reading { /** „по желание“ */ optional: boolean; /** „масло или олио“ – два различни продукта */ either: boolean; levels: Map<number, Level> }
/** Прочит на един ред от съставките. levels: номер на понятието в CONCEPTS → ниво. */
export function readIngredient(bg: string, en = ''): Reading {
  const b = ingredientText(bg), e = ingredientText(en), full = `${b} ¦ ${e}`;
  const optional = OPTIONAL.test(bg) || OPTIONAL.test(en);
  const hit = (k: (typeof compiled)[number], s: string) => !!k.sure?.test(k.no ? s.replace(k.no, ' ') : s);
  const known = (s: string) => /(?<!\p{L})(?:вода|бульон)(?!\p{L})/u.test(s) || compiled.some((k) => hit(k, s)) || /^(?!x:)/.test(productOf(s)?.key ?? 'x:');
  const bb = branches(b), eb = branches(e), either = bb.length > 1 && bb.every(known);
  // „плешка, с умерена мазнина“ е месо, „свинска мазнина“ – производно: гледа се само името, без уточнението след него
  const head = `${b.split(/[,(;]| със? /)[0]} ¦ ${e.split(/[,(;]| with /)[0]}`;
  const levels = new Map<number, Level>();
  const sureA = sureAllergens([b], [e]) as Map<string, string[]>;
  compiled.forEach((k, i) => {
    // масло на български може да е „олио“ в превода („билково масло“ – herb oil): двата текста се четат заедно, както при алергените
    const oil = k.c.id === 'butter' && /(?<!\p{L})oil(?!\p{L})/iu.test(e) && !/butter/iu.test(e);
    let lvl: Level | 0 = !oil && hit(k, full) ? (k.made?.test(head) ? 2 : 3) : 0;
    if (!lvl && !k.sure && k.c.a?.some((a) => sureA.has(a))) lvl = 3;
    if (!lvl && k.may?.test(full)) lvl = 1;
    if (lvl > 1 && optional) lvl = 1;
    if (lvl > 1 && either) { const inBg = bb.filter((s) => hit(k, s)).length, inEn = eb.filter((s) => hit(k, s)).length; if ((inBg && inBg < bb.length) || (!inBg && inEn && inEn < eb.length)) lvl = 1; }
    if (lvl) levels.set(i, lvl);
  });
  return { optional, either, levels };
}
/** Понятията в заглавие или етикет: думата там значи, че продуктът е в ястието */
export const readTitle = (bg: string, en = ''): Map<number, Level> => new Map([...readIngredient(bg, en).levels].filter(([, l]) => l > 1).map(([i]) => [i, 2 as Level]));
