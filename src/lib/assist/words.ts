// Как се разпознава въпросът (BG и EN). Само познати изрази; останалото е търсене в текста на рецептата.
import { expand } from '../search/concepts.ts';
import { COLLECTIVE, NUMBERS, PEOPLE } from '../search/words.ts';
import { starts, whole } from './risk.ts';
import type { PartKey } from './types.ts';

export const NEXT = starts('какво следва|какво (?:да )?правя (?:сега|после|след това|нататък)|какво (?:после|сега|нататък)|(?:а |и )?(?:сега|после) какво|следващ\\p{L}* стъпк|коя е следващата|whats next|what is next|what comes next|what (?:do|should) i do (?:next|now|after)|what happens next|next step|what now|then what|and then$');
export const STEP = /(?<!\p{L})(?:стъпка|step)\s*(?:номер |no |number )?(\d{1,3})(?!\p{N})|(?<!\p{N})(\d{1,3})\s*(?:-?(?:ва|та|ра|ма|st|nd|rd|th))?\s+(?:стъпка|step)(?!\p{L})/iu;
export const FIRST = whole('първ(?:а|ата) стъпка|откъде (?:да )?започ\\p{L}*|с какво (?:да )?започ\\p{L}*|first step|where do i (?:start|begin)|how do i start');
export const LAST = whole('последн(?:а|ата) стъпка|last step|final step');

export const SWAP = starts('замен|замест|вместо|нямам|нямаме|с какво друго|свърши ми|substitut|replac|swap|instead of|alternative|dont have|do not have|havent got|have no|ran out|run out|something else');
/** „без“ и „пропусна“ са за замяна само когато до тях има продукт от рецептата */
export const SWAP_WEAK = starts('без|пропусна|махна|изпусна|without|skip|leave out|omit|out of');
export const QUANTITY = starts('количеств|порци|удво|утро|преизчисл|увелич|намал|наполовина|двойна доза|quantit|amount|servings?|portions?|scale|scaling|doubl|tripl|halve|half (?:the|of)');
export const HOWMUCH = whole('колко|how much|how many');
/** „колко време“, „колко градуса“ не са за количество */
export const NOT_AMOUNT = starts('колко (?:време|минути|мин|часа|дълго|градуса|дни|дена|калории|струва|трудна|трудно|сложна|силен|силно|топл|гореш|пъти|голям|дебел|тънк|порции)|how much (?:time|does (?:it|this) cost)|how many (?:minutes|hours|days|degrees|calories|times|servings|portions|people)');
export const TIME = starts('колко (?:време|минути|мин|часа|дълго)|за колко време|how long|how many (?:minutes|hours)|how much time');
export const DONE = starts('кога (?:е|са|ще е|става|стават) (?:\\p{L}+ ){0,2}готов|(?:как|по какво) (?:да |ще )?(?:разбера|позная|личи|се познава|се разбира|проверя)|готов\\p{L}* ли|when (?:is|are) (?:\\p{L}+ ){1,3}(?:done|ready)|how (?:do|can|will|should) i (?:know|tell|check)|is it (?:done|ready)');
export const HEAT = starts('температур|градус|колко (?:силен|силно|топл|горещ)|на какъв огън|какъв огън|(?:силен|слаб|среден|умерен) огън|фурна|temperature|degrees|how hot|what heat|(?:high|low|medium) heat|oven');
export const TECH = starts('техник|technique');
export const DEFINE = starts('какво (?:означава|значи|е|представлява)|що е|обясни|как се прави|как се|как да|what does|what is|whats|what are|meaning of|mean|explain|how do (?:i|you)|how to|how is');
export const NUTRITION = starts('калори|хранителн|протеин|белтъч|въглехидрат|ккал|calor|protein|carb|nutrition|kcal|macros');
export const COST = starts('струва|цена|цени|скъп|евтин|себестойност|cost|price|expensive|cheap');
/** Въпроси за цяла част от рецептата */
export const PART_WORDS: [PartKey[], RegExp][] = [
  [['serving', 'plating'], starts('(?:с какво|как) (?:да |се |го |я |ги )*(?:поднес|сервир|поднас)|поднасяне|сервиране|гарнитура|what (?:do|should|can) (?:i|you) serve|serve (?:it|this) with|how (?:do|should) (?:i|you) serve|goes with it|side dish')], [['plating'], starts('(?:как|с какво) (?:да |се |го |я |ги )*(?:украс|подред|аранжир)|plating|how (?:do|should) i plate|garnish')],
  [['mistakes'], starts('грешк|(?:за )?какво (?:да |трябва да )?(?:внимава|пазя|избягва)|къде се греши|mistake|go(?:es)? wrong|watch out|careful (?:with|about|of)|avoid')], [['tips'], starts('съвет|трик|тайна|tips?(?!\\p{L})|advice|trick|secret')], [['swaps'], starts('заместител|substitutions')],
  [['mise'], starts('мизанплас|предварителна подготовка|какво да (?:си )?(?:приготвя|подготвя)|mise en place|prepare (?:first|beforehand)')], [['balance'], starts('какъв (?:е |на )?вкус|на какво прилича|какъв вкус|taste like|flavou?r|texture')],
];
export const HAS = starts('има ли|съдържа ли|съдържа|слага ли|слага|влиза ли|трябва ли|къде|кога (?:се )?(?:слага|добав|слож)|is there|are there|does (?:it|this) (?:have|contain|use|need)|contains?|do i need|where|when do i (?:add|put)');

/** Какво да се замени: „Y вместо X“, „замени X с Y“; иначе целият въпрос */
export function swapTarget(q: string): { x: string; y?: string } {
  const verbs = /^(?:(?:мога|може|можем|ли|да|си|се|сложа|сложим|използвам|използваме|ползвам|ползва|слага|добавя|дали|става|can|could|may|i|we|you|use|put|add|is|it|ok|to|do|if|а|и) )+/iu;
  let m = /^(.*?)(?<!\p{L})(?:вместо|instead of|in place of)\s+(.+)$/iu.exec(q);
  if (m) { const y = m[1].replace(verbs, '').trim(); return { x: m[2], ...(y && !SWAP.test(y) && !/^(?:какво|what|с какво)/iu.test(y) ? { y } : {}) }; }
  m = /(?<!\p{L})(?:замен|замест|replac|substitut|swap)\p{L}*\s+(.+?)\s+(?:с|със|with|for|by)\s+(.+)$/iu.exec(q);
  return m ? { x: m[1], y: m[2] } : { x: q };
}

const num = (w: string) => (/^\d{1,3}$/.test(w) ? Number(w) : NUMBERS.get(w) ?? COLLECTIVE.get(w));
const TWICE = new Set(expand('удво(я|ите|ени|ена|ено|яване)|двойн(о|а|и|ата)|два пъти|double|doubled|twice'));
const HALF = new Set(['наполовина', 'половината', 'halve', 'halved', 'half']);
/** „за 6 души“, „за двама“, „for six“, „6 порции“, „двойна доза“ */
export function servingsIn(q: string, base: number): number | undefined {
  const w = q.split(' ');
  for (let i = 0; i < w.length; i++) {
    const n = num(w[i]!); if (n === undefined) continue;
    if (COLLECTIVE.has(w[i]!) && w[i - 1] === 'за') return n;
    if (PEOPLE.has(w[i + 1] ?? '')) return n;
    if (['за', 'for', 'serve', 'feed'].includes(w[i - 1] ?? '') && (i === w.length - 1)) return n;
  }
  if (w.some((x) => TWICE.has(x)) || /(?:^| )два пъти(?: |$)/.test(q)) return base * 2;
  if (w.some((x) => HALF.has(x))) return base / 2;
  return undefined;
}

/** Как се казва техниката на английски: в registry.ts думите са само български */
export const TECH_EN: Record<string, RegExp> = {
  'Печене': starts('bak(?:e|es|ed|ing)|roast'), 'Запичане': starts('gratin|(?:finish|brown)\\p{L}* in the oven|oven finish'), 'Варене': starts('boil'), 'Къкрене': starts('simmer'), 'Задушаване': starts('brais|stew'),
  'Бавно готвене': starts('slow(?:ly)?[- ](?:cook|brais|roast|simmer)|low heat'), 'Пържене': starts('fry(?!ing[- ]pan)|fried|fries|sauté|saute'), 'Гриловане': starts('grill|barbecue|bbq|char'), 'Мариноване': starts('marinat'), 'Осоляване': starts('salt[- ]cur|cur(?:e|ed|ing)(?!\\p{L})|brin'), 'Сувид': starts('sous[- ]vide'),
};
/** Имената на техниките във въпрос: „печене“ и „варене“ не се хващат от думите за стъпките */
export const TECH_NAME: Record<string, RegExp> = {
  'Печене': starts('печ|изпич|опич'), 'Запичане': starts('запич|запек'), 'Варене': starts('вар(?:я|и|е)|свар|кипва'), 'Къкрене': starts('къкр'), 'Задушаване': starts('задуш'), 'Бавно готвене': starts('бавно готв'), 'Пържене': starts('пърж|запърж|изпърж'),
  'Гриловане': starts('грил|скара'), 'Мариноване': starts('марин'), 'Осоляване': starts('осол|саламур'), 'Сувид': starts('су ?вид|sous vide'),
};

/** Думи, които не казват какво се търси */
export const STOP = new Set([
  ...expand('какво|какъв|каква|какви|как|кога|къде|откъде|накъде|колко|кой|коя|кое|кои|защо|дали|ли|е|са|съм|сме|сте|бъде|беше|си|да|се|ще|на|в|във|с|със|за|от|до|по|при|и|или|а|но|не|ми|ме|го|я|ги|ни|ви|му|им|ѝ|мога|може|можем|трябва|искам|искаме|правя|направя|прави|правим|правите|сложа|сложим|слага|слагам|слагат|добавя|добавям|добавя|добавят|след|преди|после|сега|тук|там|това|този|тази|тези|то|той|тя|те|онова|много|малко|още|също|вече|рецепт(а|ата|и)|ястие|ястието|нещо|имам|има|няма|нужно|нужни|нужен|нужна|означава|значи|представлява|обясни|кажи|каже|моля|че|ако|когато|докато|толкова|точно|всичко|всички|техника|техниката|стъпка|стъпката|продукт|продукти|продуктите|отнема|използва|използвам|ползвам|ползва|ядене|яде|готвя|готви|готвенето|готвене'),
  ...'what whats which who whom when where why how do does did done is are was were be been being can could should would will shall may might must i you we they he she it its the a an to of in on at for with from by into and or but not no my me your our us this that these those there here much many long need needs use used using make makes made making recipe dish have has had get gets put puts add adds added if then than so as about any some more most please tell explain mean means meaning technique step ingredient ingredients take takes go goes want let time cook cooking'.split(' '),
]);
