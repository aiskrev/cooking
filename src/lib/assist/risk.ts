// Рискови въпроси: безопасност, готовност на месо, съхранение, консервиране, бременност, деца, алергии, болести.
// По тях помощникът само цитира рецептата и казва, че не може да потвърди безопасност. Никога не стигат до външен доставчик (cms/lib/assist).
// Излишно предупреждение е по-малката грешка: думите са широки нарочно.
export const RISKS = ['safety', 'storage', 'canning', 'pregnancy', 'children', 'allergy', 'health'] as const;
export type Risk = (typeof RISKS)[number];

const L = '(?<![\\p{L}\\p{N}])', E = '(?![\\p{L}])';
export const starts = (s: string) => new RegExp(`${L}(?:${s})`, 'iu');
export const whole = (s: string) => new RegExp(`${L}(?:${s})${E}`, 'iu');

const RULES: [Risk, RegExp][] = [
  ['safety', starts('безопас|опасн|вредн|вреди|отров|натров|салмонел|листери|ботул|бактери|микроб|паразит|развал|мухъл|мухляс|мирише|скапа|изтекъл|срок на годност|суров|недопеч|недовар|недосготв|не е сготв|не е изпеч|розов|кърв|safe|unsafe|danger|harmful|poison|salmonell|listeri|botul|bacteri|parasit|spoil|mould|mold|smells? (?:off|bad)|expir|past its date|use[- ]by|raw|undercook|underdone|pink|blood|rare(?! )')],
  ['safety', starts('вътрешн\\p{L}* температур|температур\\p{L}* (?:вътре|в средата|в центъра)|(?:сготвен|изпечен|сварен|опечен|готов)\\p{L}* ли (?:е|са)|(?:is|are) (?:it|the|my|they)?.{0,20}(?:cooked|done)|cooked (?:through|enough|properly)|internal temp|core temp|inside temp')],
  // температура или готовност на месо, риба, яйца
  ['safety', /(?=.*(?<!\p{L})(?:градус|температур|готов|сготв|изпеч|термометър|degrees|temperature|done|ready|thermometer))(?=.*(?<!\p{L})(?:мес[оа]|пиле|пилешк|пуйк|пуешк|кайма|кюфте|свинск|телешк|агнешк|риба|сьомг|яйц|патиц|патешк|наденица|meat|chicken|turkey|poultry|mince|pork|beef|lamb|fish|salmon|egg|duck|goose|sausage|burger))/iu],
  ['storage', starts('съхран|хладилник|фризер|камер(?:а|ата) за|замраз|размраз|издърж|трай(?:е|ни|но|ност)|колко (?:дни|дена|дълго)|(?:за|до|на) (?:утре|следващия ден|другия ден)|от вчера|вчерашн|предния ден|предварително|остатъ|останал\\p{L}* (?:ястие|храна|от)|претопл|затопл|навън|стайна температура|store|storage|keep(?! stirring)|fridge|refrigerat|freez|defrost|thaw|leftover|reheat|shelf|tomorrow|next day|yesterday|overnight|(?:the )?(?:day|night) before|make ahead|in advance|ahead of time|left out|room temperature|how long (?:does|will|can) (?:it|they|this) (?:last|stay)')],
  ['canning', starts('буркан|консерв|стерилиз|зимнин|за зимата|ферментир|вакуумир|canning|canned at home|home[- ]?can|jars?(?!\\p{L})|steriliz|sterilis|preserve|pickling|ferment')],
  ['pregnancy', starts('бремен|кърм(?:я|и|е|ачк|еща)|pregnan|breast ?feed|nursing|expecting')],
  ['children', starts('бебе|деца|дете|децата|детск|кърмаче|захранв|малчуган|хлапе|\\d+[- ]?(?:месеч|годиш)|bab(?:y|ies)|infant|toddler|child|kids?(?!\\p{L})|wean|\\d+[- ](?:month|year)s?[- ]old')],
  ['allergy', starts('алерг|непонос|целиак|цьолиак|глутен|безглутен|лактоз|безлактоз|анафил|allerg|intoleran|coeliac|celiac|gluten|lactose|anaphyl|epipen')],
  ['health', starts('диабет|холестерол|кръвно|болест|болен|болна|лекар|бъбре|подагр|гастрит|язва|диета|диетич|отслабв|здравослов|полезно ли|diabet|cholesterol|blood pressure|illness|disease|medic|doctor|kidney|gout|ulcer|diet(?!\\p{L})|weight loss|lose weight|healthy|good for (?:you|me)')],
];
export function risksOf(question: string): Risk[] {
  const q = question.normalize('NFC').toLowerCase();
  return RISKS.filter((k) => RULES.some(([r, re]) => r === k && re.test(q)));
}
/** Кои редове от рецептата говорят за темата. Само за цитиране. */
export const TOPIC: Record<Exclude<Risk, 'safety'>, RegExp> = {
  storage: starts('съхран|хладилник|фризер|замраз|размраз|следващия ден|претопл|stor(?:e|ed|age)(?!\\p{L})|keeps(?!\\p{L})|keep (?:it |them )?(?:in|for|refrig|chill|cold|cool|covered)|refrigerat|fridge|freez|defrost|thaw|next day|reheat'),
  canning: starts('буркан|консерв|стерилиз|ферментир|(?:jar|jars)(?!\\p{L})|steriliz|sterilis|preserv|ferment'),
  pregnancy: starts('бремен|pregnan'),
  children: starts('бебе|деца|дете|детск|child|kids|baby|babies'),
  allergy: starts('алерг|глутен|лактоз|allerg|gluten|lactose'),
  health: starts('диабет|здравослов|diabet|healthy'),
};
/** Въпрос за вътрешна температура или готовност: тогава температурата на фурната и олиото не е отговор */
export const INSIDE_Q = RULES.filter(([r]) => r === 'safety').slice(1).map(([, re]) => re);
/** Ред за вътрешна температура или признак за готовност на месото */
export const INSIDE = starts('вътрешн\\p{L}* температур|термометър|термосонда|сондата?(?!\\p{L})|(?:в |до )?(?:центърът|центъра|сърцевината|най-дебел\\p{L}*)[^.;]{0,60}\\d\\s*°|\\d\\s*°[^.;]{0,40}(?:в центъра|в сърцевината|в най-дебел)|(?:сок(?:ът|ове|овете)?|сокът) (?:\\p{L}+ ){0,2}(?:бист|прозрач)|бист(?:ър|ри) сок|без розово|internal temperature|core temperature|thermometer|(?:centre|center|core|thickest)[^.;]{0,60}\\d\\s*°|\\d\\s*°[^.;]{0,40}(?:in|at) the (?:centre|center|core|thickest)|probe|juices run|clear juices|no longer pink|not pink|no pink');
export const RAW = starts('суров|недопеч|недовар|недосготв|розов|кърв|raw|undercook|underdone|pink|blood');
export const FREEZE = starts('замраз|размраз|фризер|freez|defrost|thaw');
/** Твърдение, което никой тук не може да даде. Ползва се и за изхода на външен доставчик. */
export const CLAIM = new RegExp([
  `${L}(?:напълно |абсолютно )?безопас(?:н[оаи]|ен)`, `${L}(?:няма|без) (?:никакъв |никаква )?(?:риск|опасност)`, `${L}гарантира`, `${L}(?:не е|не са) (?:опасн|вредн)`, `${L}(?:подходящ|годн|става|могат? да (?:яде|консумира))\\p{L}*(?: \\p{L}+){0,3} за (?:бремен|кърм|бебе|деца|алерг|диабет|хора с|целиак)`,
  `${L}(?:без|не съдържа) (?:алерген|глутен|лактоз|мляко|ядки|яйца|соя|сусам|риба)`, `${L}(?:безглутен|безлактоз|безалерген|хипоалерген)`, `${L}(?:може|могат) (?:спокойно|без притеснение)`, `${L}(?:унищожава|убива)\\p{L}* (?:бактери|салмонел|микроб)`,
  `${L}(?:is|are|it'?s|perfectly|completely|totally) safe`, `${L}safe (?:to|for|at|when|if|once)`, `${L}(?:no|without(?: any)?) (?:risk|danger)`, `${L}guarantee`, `${L}(?:not|isn'?t|aren'?t) (?:dangerous|harmful|unsafe)`, `${L}(?:suitable|fine|ok|okay|good) (?:for|during|in) (?:pregnan|bab|infant|toddler|child|kids|people with|coeliac|celiac|diabet|allerg)`,
  `${L}(?:gluten|dairy|lactose|nut|egg|allergen|soy|sesame)[- ]free`, `${L}(?:free (?:of|from)|contains? no|does not contain|doesn'?t contain|without) (?:allergen|gluten|dairy|lactose|milk|nuts?|eggs?|soy|sesame|fish)`, `${L}kills? (?:the )?(?:bacteri|salmonell|germ)`,
].join('|'), 'iu');
