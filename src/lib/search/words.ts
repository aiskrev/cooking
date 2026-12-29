// Думите на заявките извън продуктите: време, порции, трудност, вид ястие, начин на готвене, отрицания. На двата езика едновременно –
// „chicken до 30 минути“ също се разбира. Скобите се разгъват от expand() (concepts.ts).
import { CONCEPTS, expand } from './concepts.ts';
import type { Diet, Difficulty } from './types.ts';

const table = <T>(rows: Array<[T, string]>): Map<string, T> => new Map(rows.flatMap(([v, p]) => expand(p).map((w) => [w, v] as [string, T])));

export const PRODUCTS = table(CONCEPTS.map((c) => [c.id, c.q] as [string, string]));

export interface Dish { v: string[]; ask?: 'meal' | 'breakfast' }
export const DISHES = table<Dish>([
  [{ v: ['desserts'] }, 'десерт(|и|а|ът|ите)|сладкиш(|и|а|ите)|нещо сладко|dessert(|s)|something sweet'],
  [{ v: ['soups'] }, 'суп(а|и|ата|ите)|soup(|s)'],
  [{ v: ['salads'] }, 'салат(а|и|ата|ите)|salad(|s)'],
  [{ v: ['starters'] }, 'предясти(е|я|ето|ята)|мезе(|та|то|тата)|разядк(а|и)|ордьовър(|и)|starter(|s)|appetizer(|s)|appetiser(|s)|small plate(|s)'],
  [{ v: ['mains'] }, 'основн(о|и|ото|ите) ясти(е|я|ето|ята)|основно|main(|s)|main (course|dish)(|es|s)|main courses'],
  [{ v: ['sides'] }, 'гарнитур(а|и|ата|ите)|side(|s)|side dish(|es)'],
  [{ v: ['pastry'] }, 'тестен(о|и)|печив(о|а)|pastry|pastries'],
  [{ v: ['breakfast'], ask: 'breakfast' }, 'закуск(а|и|ата)|breakfast|brunch'],
  [{ v: ['mains', 'soups'], ask: 'meal' }, 'вечеря(|та)|обяд(|а|ът)|dinner|lunch|supper'],
]);
export const DIFFICULTY = table<Difficulty[]>([
  [['easy'], 'лес(ен|на|но|ни|ното|ната|ните)|лесничк(о|и)|прост(|о|и|а)|простичк(о|и)|за начинаещи|easy|simple|for beginners|beginner'],
  [['medium'], 'средн(а|о|и)|среден|средна трудност|умерен(|о|а)|intermediate|medium|medium difficulty|moderate'],
  [['hard'], 'слож(ен|на|но|ни|ната|ните)|труд(ен|на|но|ни|ната)|предизвикателн(о|и|а)|за напреднали|hard|difficult|advanced|challenging|complex'],
]);
/** Ключовете са slugify() на начините в рецептите; „konfi“ е от етикета и заглавието (discovery.ts) */
export const METHODS = table<string[]>([
  [['pechene'], 'печен(о|а|и|ото|ата|ите)|baked|roast|roasted'],
  [['pechene', 'zapichane'], '(на|във|в) фурна(|та)|oven|oven baked|in the oven'],
  [['grilovane'], 'на (скара|грил|барбекю)(|та)|грилован(|о|а|и)|барбекю|grilled|barbecue|barbecued|bbq|on the grill'],
  [['zadushavane'], 'задушен(|о|а|и)|braised|stewed'],
  [['bavno-gotvene'], 'бавно готвен(|о|а|и|е)|slow cooked|slow cooker|slow cooking'],
  [['varene'], 'варен(|о|а|и)|boiled'],
  [['parzhene'], 'пържен(|о|а|и|ото|ите)|fried|deep fried|pan fried'],
  [['suvid'], 'сувид|су вид|sous vide'],
  [['marinovane'], 'маринован(|о|а|и)|marinated'],
  [['konfi'], 'конфи|confit'],
]);
/** След отрицание: „без печене“ и „без готвене“ са отделни начини в рецептите, останалите се изключват */
export const NOT_METHODS = table<{ is?: string[]; not?: string[] }>([
  [{ is: ['bez-pechene'] }, 'печене|bake|baking'],
  [{ is: ['bez-gotvene'] }, 'готвене|термична обработка|cook|cooking'],
  [{ not: ['pechene', 'zapichane'] }, 'фурна(|та)|(|an |the )oven|печен(о|а|и)|baked|roasted'],
  [{ not: ['parzhene'] }, 'пържене|пържен(|о|а|и)|frying|fry|fried|deep fried'],
  [{ not: ['grilovane'] }, 'скара(|та)|грил|grill|(|a )barbecue|grilled'],
  [{ not: ['varene'] }, 'варене|варен(о|а|и)|boiling|boiled'],
]);
export const DIETS = table<Diet>([
  ['lenten', 'постн(о|а|и|ото|ата|ите)|постен|пости(|те)|lenten|lent|fasting'],
  ['vegetarian', 'вегетарианск(о|а|и|ото|ата|ите)|вегетариан(ец|ци|ка)|vegetarian(|s)|veggie|meatless'],
  ['vegan', 'веган(|и|ски|ско|ска)|vegan(|s)|plant based'],
]);
/** Дума, която сама казва „без“ */
export const NEG_WORDS = table<string>([
  ['gluten', 'безглутенов(|о|а|и|ото|ите)'], ['dairy', 'безмлечн(о|а|и)|безмлечен|безлактозн(о|а|и)|безлактозен'], ['meat', 'безмесн(о|а|и)|безмесен'],
  ['sugar', 'беззахарн(о|а|и)|беззахарен'], ['alcohol', 'безалкохолн(о|а|и)|безалкохолен|alcoholfree'], ['chili', 'mild|нелют(|о|а|и)'],
]);
/** hard – „без“, „without“: каквото и да следва, е изключено; иначе („не“, „not“, „no“) само познат продукт или начин */
export const NEG = table<'hard' | 'soft'>([
  ['hard', 'без|без да има|да няма|няма|да не съдържа|не съдържа|не съдържат|освен|освен с|освен със|с изключение на|изключи|махни|не искам|не обичам|не ям|(алергия|алергичен|алергична) към|никакв(о|а|и)'],
  ['hard', 'without|without any|excluding|except|except for|free of|free from|avoid|avoiding|skip|skip the|hold the|leave out|other than|apart from|(allergic|allergy) to|don\'t want|do not want|don\'t like|(doesn\'t|does not|not) contain(|ing)|minus'],
  ['soft', 'не|но не|но не с|не е|нито|нула|no|not|not too|non|but no|but not|but not with|zero'],
]);
export const QUICK = table<true>([[true, 'бърз(|о|а|и|ото|ата)|набързо|експресн(о|а|и)|quick|quickly|fast|speedy']]);
export const KITCHEN = table<true>([[true, 'кухня(|та)|стил|рецепт(а|и)|ясти(е|я)|cuisine|kitchen|food|style|recipe(|s)|dish(|es)']]);

export type Cmp = 'lt' | 'le' | 'gt' | 'ge' | 'in' | 'about';
export const CMP = table<Cmp>([
  ['lt', 'под|(|за )по-малко от|по малко от|less than|under|below|in under|in less than|for under'],
  ['le', 'до|максимум|макс|най-много|най много|не повече от|не по-дълго от|в рамките на|up to|at most|max|maximum|no more than|not more than|no longer than|not over|within'],
  ['gt', 'над|повече от|over|more than|longer than'],
  ['ge', 'поне|минимум|най-малко|най малко|at least|minimum'],
  ['in', 'за|in|for'],
  ['about', 'около|към|приблизително|за около|about|around|approximately|in about'],
]);
export const MINUTE = new Set(expand('минут(а|и|ата|ите|ки|ки|на|но|ни|ен)|мин|мину|min|mins|minute|minutes|m'));
export const HOUR = new Set(expand('час(|а|ове|ов|ова|ово|ови)|ч|h|hr|hrs|hour|hours'));
export const PEOPLE = new Set(expand('души(|те)|човек(|а)|човека|хора(|та)|порци(я|и)|персон(а|и)|гост(и|а)|гости|people|person(|s)|serving(|s)|portion(|s)|guest(|s)|adults|diners'));
export const SERVES = new Set(['serves', 'serving', 'feeds', 'за', 'for', 'порции', 'servings']);
export const NUMBERS: ReadonlyMap<string, number> = new Map(Object.entries({
  един: 1, една: 1, едно: 1, два: 2, две: 2, три: 3, четири: 4, пет: 5, шест: 6, седем: 7, осем: 8, девет: 9, десет: 10, единайсет: 11, единадесет: 11, дванайсет: 12, дванадесет: 12,
  петнайсет: 15, петнадесет: 15, двайсет: 20, двадесет: 20, трийсет: 30, тридесет: 30, четирийсет: 40, четиридесет: 40, петдесет: 50, шейсет: 60, шестдесет: 60, деветдесет: 90, сто: 100,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90, hundred: 100,
}));
/** „за двама“ – сами по себе си са хора */
export const COLLECTIVE: ReadonlyMap<string, number> = new Map(Object.entries({ двама: 2, двамата: 2, двете: 2, трима: 3, тримата: 3, четирима: 4, петима: 5, шестима: 6, седмина: 7, осмина: 8, деветима: 9, десетима: 10, десетина: 10, дузина: 12 }));

export const WITH = new Set(['с', 'със', 'от', 'with', 'of', 'containing', 'using', 'including']);
export const AND = new Set(['и', 'плюс', 'and', 'plus']);
export const OR = new Set(['или', 'or']);
/** Не носят условие; махат се само когато заявката има условия */
export const STOP = new Set(expand('(на|в|във|но|за|а|е|да|не|си|ми|ни|се|това|което|която|които|много|малко|моля)|нещо|рецепт(а|и|ата|ите)|ястие|ястия|ястието|ядене|манджа|храна|готвя|сготвя|сготвим|приготвя|приготвяне|готвене|искам|търся|покажи|дай|идея|идеи|за готвене|време|общо|бърже|трудност|деня|днес|довечера|the|a|an|to|for|in|on|is|it|my|me|i|we|us|some|something|anything|recipe(|s)|dish|dishes|meal(|s)|food|ideas|idea|cook|cooking|make|want|need|show|find|give|please|time|total|tonight|today|but|that|which|very|any|difficulty|too|max|минути|minutes'));
/** Пред числото няма значение на условие, но е част от него */
export const FILLER = new Set(['никакъв', 'никакво', 'никаква', 'никакви', 'добавен', 'добавена', 'добавено', 'всякакви', 'any', 'the', 'a', 'an', 'added']);
/** „hard-boiled“, „medium-rare“ не са трудност */
export const NOT_DIFFICULTY = new Set(expand('hard boiled|hard cheese|medium rare|simple syrup|средн(о|а|и) изпечен(о|а|и)|средна големина'));
