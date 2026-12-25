// Отдели в магазина за обединения списък. Познатите продукти са по ключа от needs.ts, останалите – по думи в българското име.
// Непознат продукт отива в „Друго“: редът никога не изчезва. Чиста логика.
import { productOf } from './needs.ts';

export const DEPARTMENTS = ['produce', 'meat', 'fish', 'dairy', 'bakery', 'dry', 'nuts', 'spices', 'oils', 'jars', 'sweet', 'drinks', 'other', 'water'] as const;
export type Department = (typeof DEPARTMENTS)[number];

const KNOWN: Partial<Record<Department, string>> = {
  produce: 'verbena sunchoke chives chinese-cabbage savoy beet-juice potato garlic shallot spring-onion red-onion leek onion celeriac celery carrot sweet-potato cherry-tomato tomato cucumber red-pepper green-pepper aubergine courgette cauliflower red-cabbage cabbage spinach mushroom ginger beetroot lemon lime orange apple pear parsley dill cilantro-fresh thyme rosemary basil mint sage',
  meat: 'minced pork-shoulder pork-belly',
  dairy: 'feta comte cream-cheese goat-cheese butter quail-eggs eggs yogurt buttermilk milk sour-cream cream mascarpone mozzarella parmesan white-cheese kashkaval',
  bakery: 'puff-pastry breadcrumbs',
  dry: 'potato-starch corn-flour rye-flour buckwheat-flour cornflour semolina flour yeast rice',
  nuts: 'walnuts almonds hazelnuts',
  spices: 'hot-paprika black-pepper white-pepper smoked-paprika paprika cumin cloves cinnamon nutmeg savory oregano bay saffron coriander salt',
  oils: 'chili-oil coconut-oil sesame-oil truffle-oil achiote-oil peanut-butter ghee olive-oil oil lard balsamic cider-vinegar rice-vinegar wine-vinegar soy fish-sauce mustard',
  jars: 'anchovy tuna sauerkraut dark-stock poultry-stock chicken-stock veal-stock fish-stock vegetable-stock tomato-paste tomato-canned coconut-cream coconut-milk',
  sweet: 'condensed-milk evaporated-milk vanilla baking-powder soda icing-sugar brown-sugar sugar cocoa cocoa-butter honey blossom-water',
  drinks: 'rice-wine red-wine white-wine',
};
const BY_KEY = new Map(Object.entries(KNOWN).flatMap(([d, keys]) => keys.split(' ').map((k) => [k, d as Department] as const)));

// Редът има значение: по-точните са преди по-общите. Гледа се цялото име с малки букви, с интервал отпред и отзад.
const WORDS: [Department, RegExp][] = [
  ['other', /хартия|фолио|канап|конец|клечк|шишчета|дървени шиш|торбичк|найлон|златни листчета|пластина|съдове/],
  ['jars', /бульон|дивечов фон| фон | jus |fumet|фюме|есенция|консоме|демиглас|печенето|задушаването|сварения|даши|туршия|мариновани? |консерв|компот|лютеница|маслини|каперс|кисели краставич|корнишон|сушени домати|пелати|хайвер от патладжан| stock|bisque|мостарда|умебоши/],
  ['spices', /(?:сушен|сух)[аои]? (?:[а-яa-z]+ )?(?:мащерка|джоджен|риган|oregano|майоран|босилек|чубрица|лавандула|лайка|розмарин|копър|магданоз|билк)|(?:сушен|печен)[аи]? .*(?:chil|чил|pepper|чушк)|chile? flakes|чили (?:люспи|на люспи|на прах)|cayenne|кайен|бахар|allspice|berries|куркума|хвойна|кардамон|анасон|анато| ким |подправк|синап|fleur de sel|сумак|къри|гарам|тонка|звездан|пипер|шафран|горчично семе|копърово семе|семена? (?:от )?(?:резене|копър|целина|кориандър)| сол |peppercorn|canela|хибискус|лавандула|лайка|полен|сминдух|карамфил|рас ел ханут|хвойн|jeera|baharat|asafoetida|cardamom|fennel powder|anise|сансьо|recado|флор дьо|канелена|galangal|галангал|див пелин/],
  ['oils', /мазнина|олио|зехтин| мас |оцет|vinegar| сос |сосът|горчица|майонеза|кетчуп|мисо|мирин|тахан|гочуджанг|дуенджанг|хойсин|хариса|табаско|тамаринд|уорчест|worcester|песто|паста от|chutney|чътни|truffle oil|mayonnaise|adobo|niter kibbeh|уасаби|shio koji|browning/],
  ['fish', /риба|рибн|сьомг|треск|пъстърв|лаврак|ципур|калкан|скумри|барбун| хек |морски дявол|морски език|скарид| миди| мидите|октопод|калмар|стрид|гребенч|гребенк|омар|лангустин|сепия|хайвер|краб| раци|змиорк|сардин|таралеж|ножчета|clams|shrimp|катсуобуши|тюрбо|писия|руй|мерлуз|monkfish|squid|crabs?[ ]|bonito|tuna|branzino|dover sole|шаран|пикша|скампи|свети петър|сърцевидк|абалон|охлюв|kokotxa/],
  ['drinks', /вино|мадейра|madeira| порто |коняк|cognac|бренди| ром |ракия|уиски|водка|бира| саке |шампан|champagne|ликьор|marnier|киршвасер|арманяк|сайдер|кафе|еспресо| чай |ябълков сок|газиран|минерална|тоник|мастика|вермут|калвадос|марсала|шери|содена|кокосова вода|сотерн|sauternes|vin jaune|brandy|кампари|портвайн|barolo|espresso|sherry|ruby port|айрян|marsala/],
  ['bakery', /хляб|хлеб|филии |багет|бриош|питк| пита |питки|кори |корите|точени|тесто|тортил|tortilla|tostada|лаваш|трохи|кроасан|бисквит|блатове|крутон|арепи|палачинк|бишкоти|savoiardi/],
  ['sweet', /шоколад|chocolate|valrhona|куверт|глюкоз|желатин|агар|марципан|фондан|ванил|vanilla|захаросан|пралин|меренг|какао|конфитюр|мармалад| сладко |желе от|сироп|меласа|розова вода|бадемов екстракт|захар|карамел|изомалт|тесто за|marrons|feuilletine|cacao/],
  ['nuts', /ядк|орех|бадем|лешни|фъстъ|шамфъст|кашу|кестен|сусам|семки|pepitas|маково семе|стафид|фурм| чия |ленено|кокосови стърг|сушен[аи]? (?:[а-я]+ )?(?:слив|кайси|смокин|боровин|вишн|плод|ябълк|круш|череш)|пекан|pecan|макадам|гинко|джуджубе/],
  ['meat', /месо|месни|телешк|говежд|свинск|агнешк|агне |овнешк|пилешк| пиле |кокош|пуйк|пуешк|патешк|патица|гъша|гъск|заеш|заек|еленск| елен |сърнешк|глиган|дивеч|фазан|гълъб|токач|пъдпъдъ[кц]|яребиц|кайма|кебапч|кюфте|наденица|суджук|луканка|шунка|прошуто|jam[oó]n|бекон|сланина|панчета|гуанчале|чоризо|кървавица|салам|мортадела| дроб|дробчета|сърца|черва|ребра|джолан|плешка|бутче|бутчета|кокал| кости |костите|костен мозък|опашка|козя|козе месо|ярешк|бизон|щраус|foie gras|контрафиле|beef|pork|chicken|lamb|steak|ribs|chuck|carne|chorizo|morcilla|prosciutto|mortadella|sausage|guanciale|marrow|капон|капун|прасенце|suckling pig|пастърма|наденич|вагю|фоа гра|cochinita/],
  ['dairy', /мляко|сирене|кашкавал|сметана|рикота|извара|моцарел|бурат|пармез|пекорино|pecorino|грюер|gruy|comt|cheese|queso|crema|маскарпоне|йогурт|яйц|суроватк|caciocavallo|рокфор|чедър|ементал|гауда| бри |камембер|халуми|катък|масло|ricotta|комте|mascarpone|parmesan|fior di latte|бешамел/],
  ['dry', /брашн|flour|ориз|rice|паста|spaghetti|макарон|фиде|нудъл|нудли|спагети|тальятел|лазан|ризото|булгур|кускус|киноа|ечемик|овес|овесен| (?:бял|зрял|сух|едър|черен|червен|сварен) (?:[а-я]+ )?(?:боб|фасул)| боб |beans|леща|нахут|полента|masa|маса от|hominy|нишесте| мая |закваск|madre|тофу|нори|комбу|водорасл|елда|сушени (?:[а-я]+ )?(?:гъби|манатарки|шийтаке|смръчкул)|cornstarch|semolina|linguine|bucatini|rigatoni|trofie|fideu|арпаджик|царевични зърна|мунг|frijol|garrof|пшенични зърна/],
  ['produce', /лук|чесън|домат|tomatillo|чушк|чушл|чили|chile|chili|капия|пипер[кч]|лют|краставиц|картоф|морков|целина|пащърнак|ряпа|ряпи|репич|алабаш|цвекло|цвекла|тикв|зеле|зелев|карфиол|броколи|спанак|киселец|лапад|коприва|марул|салат|рукол|ендиви|цикори|радич|резене|фенел|аспержи|аспержа|артишок|патладжан|бамя|грах|фасул|царевиц|кълнове|дайкон|хрян|джинджифил|гъб|манатарк|венерк|печурк|шийтаке|смръчкул|лисичк|трюфел|пачи крак|авокадо|avocado|ябълк|круш|слив|кайси|праскова|праскови|череш|вишн|грозд|ягод|малин|боровин|къпин|касис|смокин|дюл|нар |нарове|маракуя|маракуи|мандарин|портокал|лимон|лайм|грейпфрут|юзу|бергамот|ананас|банан|banana|манго|киви|пъпеш|диня|кумкуат|кокос|магданоз|копър|мента|джоджен|босилек|мащерка|розмарин|естрагон|тарагон|кервел|майоран|риган|чубър|градински чай|салвия|шисо|epazote|билки|цветя|връхче|листа|микро|кресон|девесил|лимонена трева|кладница|calabac|padr[oó]n|плодове|гранат|шушулк|artichoke|брюква|топинамбур|томатило|чайвс|пандан|хикама|romeritos|plantain|nopal|bajoqueta|черен корен|облепиха|кулантро|женшен| лима|цитрусов|морели|цветчета| рози/],
];

/** „За плънката:“ – подзаглавие, попаднало сред продуктите; не се купува */
export const isHeading = (bgName: string): boolean => /^\s*за .*:\s*$/i.test(bgName);

/** Отделът на продукта по българското му име */
export function departmentOf(bgName: string): Department {
  const p = productOf(bgName);
  const low = ` ${bgName.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/,\s.*$/, ' ').replace(/[„“”"]/g, '').replace(/ без (?:семки|костилки|кост|кожа)(?=$|[^а-я])/g, ' ').replace(/\s+/g, ' ').trim()} `;
  const known = p && BY_KEY.get(p.key);
  if (known) return known;
  if (isHeading(bgName)) return 'other';
  if (/ (?:вода|лед|water|ice) /.test(low) && !/розова|цвят|кокосова|содена|газиран|минерална|тоник/.test(low)) return 'water';
  return WORDS.find(([, r]) => r.test(low))?.[0] ?? 'other';
}
