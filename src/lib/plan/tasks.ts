// От стъпките на рецептата към задачи за графика. Видът и времето са ПРЕДЛОЖЕНИЕ по текста: човекът ги вижда и може да ги смени.
// steps.time е таймерът на една стъпка, не цялата работа. Всяко време носи откъде е дошло (src); само 'step' е записано в стъпката.
// Време на изчакване никога не се скъсява: взема се по-голямото от таймера и казаното в текста.
export const KINDS = ['active', 'stove', 'simmer', 'oven', 'preheat', 'chill', 'marinate', 'rest'] as const;
export type Kind = (typeof KINDS)[number];
export type Src = 'step' | 'text' | 'recipe' | 'guess' | 'user';
export interface Task {
  id: string; // „<ястие>:<стъпка>[a]“
  dish: string; step: number; // –1: добавена (загряване, почивка), няма такава стъпка в рецептата
  kind: Kind; minutes: number; src: Src;
  temp?: number; // само за фурна; без стойност – неизвестна температура
  after: string[];
}
export interface PlanStep { title?: string; text: string; time?: number }
export interface PlanRecipe {
  id: string; servings: number; prep: number; cook: number; rest: number;
  titles: Partial<Record<'bg' | 'en', string>>; urls: Partial<Record<'bg' | 'en', string>>;
  steps: Partial<Record<'bg' | 'en', PlanStep[]>>;
}
/** Какво заема задача от този вид */
export const NEEDS: Record<Kind, { person: boolean; burner: boolean; oven: boolean; vessel: boolean }> = {
  active: { person: true, burner: false, oven: false, vessel: false },
  stove: { person: true, burner: true, oven: false, vessel: true },
  simmer: { person: false, burner: true, oven: false, vessel: true },
  oven: { person: false, burner: false, oven: true, vessel: true },
  preheat: { person: false, burner: false, oven: true, vessel: false },
  chill: { person: false, burner: false, oven: false, vessel: true },
  marinate: { person: false, burner: false, oven: false, vessel: true },
  rest: { person: false, burner: false, oven: false, vessel: false },
};
export const PASSIVE_WAIT: readonly Kind[] = ['chill', 'marinate', 'rest'];
export const PREHEAT_MINUTES = 15, ACTIVE_GUESS = 10, OVERNIGHT = 480, MAX_MINUTES = 3 * 24 * 60;

const has = (t: string, re: RegExp) => re.test(t);
/** Изреченията за съхранение („приберете остатъка“, „може да престои до“) не са изчакване в графика */
export const cooking = (text: string): string => text.split(/(?<=[.!?])\s+/).filter((s) => !/съхран(?!явайте[^.]*хладилник[^.]* за \d)|приготвя се до|може да се приготви (?:до|предварително)|остатък(?:а|ът)? в хладилник|консумирайте/i.test(s) && !(/размраз/i.test(s) && !/^\s*размразете/i.test(text) && !/\d\s*(?:час|мин)/i.test(s)) && !(/^\s*съхранявайте/i.test(text) && /размраз|замраз/i.test(s))).join(' ');
const OVEN = /фурн|реотан|\d{3}\s*(?:°|градуса)/;
const BAKE = /(?:^|[^а-я])(?:печете|изпечете|запечете|допечете|опечете|пече се|печете се|да се изпече)/;
const PREHEAT = /(?:за|на)грейте[^.]{0,30}фурн|фурната[^.]{0,30}(?:да (?:за|на)грее|предварително)|предварително (?:за|на)грята фурна[^.]{0,0}$/;
const MARINATE = /маринов[^.]{0,120}(?:час|мин|нощ|хладилник|оставете)|оставете[^.]{0,80}(?:в|да се) маринат|да се маринова/;
const CHILL = /хладилник|охладете|да се охлади|изстуд|фризер|да стегне/;
const REST = /(?:да )?втас|да (?:си )?почин|отпочин|да отлеж|да отдъхне|да (?:пре)?стои|оставете[^.]{0,60}(?:за \d+ (?:мин|час)|почив|покрит)/;
const SIMMER = /къкр|(?:^|[^а-я])(?:варете|сварете|задушете|задушавайте|бланширайте)|на (?:тих|слаб) огън|да (?:заври|ври|къкри)/;
const STOVE = /запържете|изпържете|пържете|сотирайте|запечатайте|тиган|котлон|на (?:силен|среден) огън|загрейте[^.]{0,40}(?:олио|масло|мазнина|тенджера)|карамелизирайте|разтопете/;

// „Поставете съда във фурната. Гответе 4 часа и 30 минути.“ – печене, казано в две изречения. Само заповедна форма: „преди поставянето във фурната“
// и „съд, подходящ за фурна“ не са. Условното („Ако…“, „При необходимост…“, „За повторно затопляне…“) не заема фурната.
const PUT = /(?:^|[^а-я])(?:постав(?:ете|яйте)|върнете|сложете|прехвърлете|преместете|пъхнете|изсушете|гответе|запечете|допечете|довършете|завършете)(?![а-я])[^.!?]{0,90} в(?:ъв)? [^.!?,;]{0,45}фурна|продължете (?:с )?печенето|изключете фурната[.;,]? (?:и )?оставете/;
const IFFY = /^(?:ако|при нужда|при необходимост|за (?:повторно|претоп)|алтернатив|по желание)|при необходимост|ако желаете|затоп|претопл|не (?:го |я |ги )?постав|празна|преди поставянето/;
/** Работата преди и след слагането във фурната; без такова изречение – undefined */
function intoOven(text: string): { before: string; after: string } | undefined {
  const ss = text.split(/(?<=[.!?])\s+/);
  for (let i = 0; i < ss.length; i++) {
    const s = ss[i].toLowerCase(), m = PUT.exec(ss.slice(i, i + 2).join(' ').toLowerCase());
    if (m && m.index < s.length && !IFFY.test(s) && !BAKE.test(ss.slice(0, i).join(' ').toLowerCase())) return { before: [...ss.slice(0, i), s.slice(0, m.index)].join(' ').trim(), after: [ss[i].slice(m.index), ...ss.slice(i + 1)].join(' ') };
  }
}
// „1 ч. л. сол“ и „30 мин. на слаб огън“ не са край на изречение
const split = (text: string): string[] => text.split(/(?<=[.!?])(?<!(?:^|[^а-яА-Я])(?:ч|с|л|г|мин|бр)\.)\s+/)
  // „След 5 минути сложете картофите и варете още 15 минути“: началото е кога, а варенето след него се брои
  .map((s) => s.replace(/^(\s*)[Сс]лед [^.]*?\d[^.]*? (?=и (?:варете|печете|гответе) още)/, '$1'));
/** Кога се проверява, а не колко трае: „След 45 минути проверете…“, „Обръщайте на всеки 20 минути“ */
const CHECK = /^\s*(?:след (?:приблизително |около |общо |първите |първия |още )?(?:\d|час|половин)|проверявайте|проверете|(?:обръщайте|обърнете|разбърквайте)[^.]*(?:на всеки|през|след) |започнете провер|започнете да провер|извадете [^.]*след |през първите)/;
// „още 30 минути, общо 2 часа и 30 минути“: второто число е сборът, а не още време
const TOTAL = /общото (?:основно |финално )?време|общо(?:то)? време|още \d[^.]{0,40}[,(–] ?общо (?:приблизително |около )?\d/, MORE = /(?:^|[^а-я])още (?:приблизително |около |поне )?\d/;
/** Почивката след печенето, казана в същото изречение, не е печене */
const noRest = (s: string): string => s.replace(/(?:минимум |поне |около )?\d+(?:\s*[–-]\s*\d+)? (?:минути|часа) (?:почивка|да си почин|да почин)[а-я]*|(?:почине|починат|почивка)[^.]{0,40}\d+[^.]*/g, ' ');
/** Колко трае печенето или варенето: „още 30–45 минути“ се добавя, „общото време е…“ и проверките – не */
function spanOf(sentences: readonly string[]): number {
  let sum = 0, more = 0, total = 0;
  // „не отваряйте през първите 25 минути“ не е време, щом друго изречение казва колко се пече
  const timed = sentences.some((x) => !/през първите/i.test(x) && !CHECK.test(x.toLowerCase()) && textMinutes(x) > 0);
  // „Печете 15 минути на 200 °C, след това 25–30 минути на 180 °C“ – двете части се събират
  for (const [k, raw] of sentences.flatMap((x) => [...x.split(/, (?:а )?(?:след това|после) (?=(?:печете |още )?(?:приблизително |около )?\d)/).entries()])) {
    const s = noRest(raw.toLowerCase()), n = textMinutes(s);
    if (!n || CHECK.test(s) || IFFY.test(s) || (timed && /през първите/.test(s))) continue;
    if (TOTAL.test(s)) total = Math.max(total, n); else if (k || MORE.test(s)) more += n; else sum = Math.max(sum, n);
  }
  return Math.min(sum ? Math.max(sum + more, total) : more || total, MAX_MINUTES);
}
/** Печенето свършва, когато ястието отиде в тенджера или излезе от фурната; после идват котлонът или изстиването */
const OUT = /(?:прехвърлете|изсипете|поставете|върнете)[^.]{0,80}(?:тенджера|касерола)|извадете[^.]{0,40}(?:фурната|тавата|тавите|формата|панетон|сладкиш|хляб)/;
function ovenPhases(text: string): { oven: number; simmer: number; rest: number } {
  const ss = split(text), from = ss.findIndex((s) => BAKE.test(s.toLowerCase()) || PUT.test(s.toLowerCase()) || /печенето/.test(s)), cut = /изключете фурната/i.test(text) ? -1 : ss.findIndex((s, i) => i > Math.max(from, 0) && OUT.test(s.toLowerCase()) && !/фурна(?:та)? (?:при|на|за)|във фурна/.test(s.toLowerCase()));
  if (cut < 0) return { oven: spanOf(ss), simmer: 0, rest: 0 };
  const tail = ss.slice(cut), hot = tail.filter((s) => SIMMER.test(s.toLowerCase()) || /гответе|кипене/i.test(s)), cold = tail.filter((s) => !hot.includes(s)).map(ownMinutes);
  return { oven: spanOf(ss.slice(0, cut)), simmer: spanOf(hot), rest: Math.max(0, ...cold) };
}
/** Времето, казано за самата стъпка: без проверките и без условното („Ако…“); размразяването важи и когато е условно */
export const ownMinutes = (text: string): number => Math.max(0, ...split(text.toLowerCase()).filter((s) => /размраз/.test(s) || (!CHECK.test(s) && !IFFY.test(s))).map(textMinutes));

const WORDS: Record<string, number> = { един: 1, една: 1, два: 2, две: 2, три: 3, четири: 4, пет: 5, шест: 6, осем: 8, десет: 10, дванадесет: 12 };
/** „1 час и 30 минути“ → „90 минути“, „час и половина“ → „90 минути“: иначе се вижда само по-голямото от двете числа */
function joined(text: string): string {
  const num = (s: string) => Number(s.replace(',', '.')), min = (a: string, b: number) => `${Math.round(num(a) * 60 + b)} минути`;
  return text.toLowerCase().replace(/\u00a0/g, ' ').replace(/в рамките на \d+(?:\s*[–-]\s*\d+)? (?:минути|часа?)/g, ' ').replace(/(\d)\s*½/g, '$1.5').replace(/½/g, '0.5').replace(/след [^.,;]{0,25}(?:час|минут)[а-я]* (?:готвене|печене|варене)/g, ' ') // „запазва формата си и след пет часа готвене“
    .replace(/(^|[^а-я])(един|една|два|две|три|четири|пет|шест|осем|десет|дванадесет)(?=\s+(?:час|минут|денонощ))/g, (_, p: string, w: string) => `${p}${WORDS[w]}`)
    .replace(/(^|[^а-я])половин час/g, '$130 минути')
    .replace(/(^|[^а-я\d]\s*|[^\d\s,.–-]\s+)час и половина/g, '$190 минути')
    .replace(/(\d+(?:[.,]\d+)?)\s*часа? и половина/g, (_, h: string) => min(h, 30))
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:часа?|ч\.?)(?![а-я]|\s*л\.)\s*(?:и\s*)?(\d+)(?:\s*[–-]\s*(\d+))?\s*мин(?:ути|ута|\.)?(?![а-я])/g, (_, h: string, a: string, b?: string) => min(h, Number(b ?? a)));
}
/** Най-дългото време, казано в текста, в минути („2–3 часа“ → 180, „1 час и 30 минути“ → 90) */
export function textMinutes(text: string): number {
  let best = 0;
  for (const m of joined(text).matchAll(/(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(минут|мин(?![а-я])|часа|час(?![а-я])|ч\.(?!\s*л)|денонощ)/g)) {
    const n = Number((m[2] ?? m[1]).replace(',', '.'));
    best = Math.max(best, Math.round(n * (m[3].startsWith('ч') ? 60 : m[3].startsWith('ден') ? 1440 : 1)));
  }
  if (/(?:за|през) (?:цяла(?:та)? |една )?нощ|от предния ден/.test(text.toLowerCase())) best = Math.max(best, OVERNIGHT);
  return Math.min(best, MAX_MINUTES);
}
/** „След 90 минути проверете цвета“: време от началото на печенето или варенето, а не още 90 минути работа */
const ELAPSED = /^\s*след (?:приблизително |около |общо |първите |първия )?(?:\d|час|половин)/;
/** Стъпката продължава същото печене, варене или чакане */
const same = (a: Kind, b: Kind) => a === b || a === 'active' || a === 'stove' || (PASSIVE_WAIT.includes(a) && PASSIVE_WAIT.includes(b));
/** Дълга стъпка, в която готвачът не стои през цялото време */
const LONG = 45, DIRECT = /(?:^|[^а-я])жар(?:та|ава)?(?![а-я])|скара|(?:на|върху) шиш|тиган|грил/, COLD = /замразе|0–4 °|хладилник/, LOW = /сушете[^.]{0,60}\d{2,3}\s*°/;
const WAIT = /ферментира|накиснете|да кисне|сушете|на топло|да се (?:оттек|стегн|охлажда)|оставете[^.]{0,80}(?:\d|час|нощ)/, COOK = /гответе|готвенето|задушава|поширайте|варете|къкр|кипене|77 °/;
const HOT = /на (?:умерен|силен|среден|слаб|тих) огън/;
const AT_DEGREES = /(?:гответе|задушавайте|задушете)[^.]{0,80}\d{3}\s*(?:°|градуса)|гратинирайте/;
/** Стъпка, която започва направо с печене или чакане – преди тях няма отделна ръчна работа */
const STRAIGHT = /^\s*(?:(?:след това|после)\s+)?(?:печете|сушете|накиснете|продължете|поддържайте|варете|изпечете|запечете|допечете|опечете|гответе|оставете|охладете|приберете|покрийте|мариновайте|изчакайте)/;
/** Ръчната или котлонна работа в текста (без печенето и чакането) */
function handsOf(t: string): Kind { return SIMMER.test(t) ? 'simmer' : STOVE.test(t) ? 'stove' : 'active'; }
function waitOf(t: string): Kind | null {
  if (MARINATE.test(t)) return 'marinate';
  if (CHILL.test(t)) return 'chill';
  return REST.test(t) ? 'rest' : null;
}
export function kindOf(text: string, minutes = ownMinutes(cooking(text))): Kind {
  const t = cooking(text).toLowerCase().trim();
  if (intoOven(cooking(text))) return 'oven';
  // „Загрейте фурната на 180°.“ – само загряване; дълга стъпка с друга работа не е
  if (PREHEAT.test(t) && !BAKE.test(t) && /^(?:за|на)грейте/.test(t) && t.length < 80) return 'preheat';
  if ((BAKE.test(t) && OVEN.test(t) && !(HOT.test(t) && temperature(t) === undefined)) || AT_DEGREES.test(t) || (/^(?:печете|изпечете|запечете)/.test(t) && !HOT.test(t) && !/тиган|скара/.test(t))) return 'oven';
  const wait = waitOf(t), hands = handsOf(t);
  // „Гответе 45–65 минути. Оставете да изстине.“: дългото е варенето, а не почивката
  if (minutes >= LONG && split(t).some((s) => COOK.test(s) && !CHECK.test(s) && !DIRECT.test(s) && !WAIT.test(s) && textMinutes(s) === minutes)) return PREHEAT.test(t) && !/котлон|огън|къкр|кипене|тенджера/.test(t) ? 'oven' : 'simmer';
  if (wait || hands === 'simmer' || minutes < LONG || ELAPSED.test(t)) return wait ?? hands;
  if (COLD.test(t)) return 'chill';
  if ((BAKE.test(t) || LOW.test(t) || /печенето|сушенето/.test(t)) && !DIRECT.test(t)) return 'oven';
  return WAIT.test(t) ? 'rest' : COOK.test(t) ? 'simmer' : hands;
}
export const temperature = (text: string): number | undefined => {
  const m = /(\d{2,3})\s*(?:°|градуса)/.exec(text), n = m ? Number(m[1]) : 0;
  return n >= 50 && n <= 300 ? n : undefined;
};

/** Задачите на едно ястие, по реда на стъпките; всяка чака предишната */
export function tasksOf(r: PlanRecipe, dish: string = r.id): Task[] {
  const steps = r.steps.bg ?? r.steps.en ?? [], out: Task[] = [];
  let oven: number | undefined, heated: number | undefined | null = null; // null – фурната още не е загрявана
  const add = (t: Omit<Task, 'after' | 'dish'>) => { out.push({ ...t, dish, after: out.length ? [out[out.length - 1].id] : [] }); };
  let run: Kind | undefined, spent = 0; // текущото печене, варене или чакане и колко от него вече е в графика
  const RUNS: readonly Kind[] = ['oven', 'simmer', ...PASSIVE_WAIT];
  let placed = -1; // стъпката, в която ястието само влиза във фурната
  const goesOn = (k: Kind) => k === run || (run !== undefined && PASSIVE_WAIT.includes(k) && PASSIVE_WAIT.includes(run));
  steps.forEach((s, i) => {
    const low = cooking(s.text).toLowerCase(), full = Math.max(textMinutes(low), s.time ?? 0), own = Math.max(ownMinutes(low), s.time ?? 0);
    const kind = kindOf(s.text, own), cooks = spanOf(split(low).filter((x) => !TOTAL.test(x))); // cooks – собствено време на печене или варене в тази стъпка
    // „След 2 часа проверете“, „общото време е 3 часа“: в графика влиза само това, което още не е отброено
    if (run && full >= LONG && !s.time && !cooks && (TOTAL.test(low) || ELAPSED.test(low)) && same(kind, run)) {
      const left = full - spent;
      if (left > 0) { out.push({ id: `${dish}:${i}`, dish, step: i, kind: run, minutes: left, src: 'text', ...(run === 'oven' ? { temp: oven } : {}), after: out.length ? [out[out.length - 1].id] : [] }); spent = full; return; }
      add({ id: `${dish}:${i}`, step: i, kind: handsOf(low), minutes: ACTIVE_GUESS, src: 'guess' }); return;
    }
    const put = kind === 'oven' ? intoOven(cooking(s.text)) : undefined, id = `${dish}:${i}`;
    const phases = kind === 'oven' ? ovenPhases(put ? put.after : cooking(s.text)) : undefined;
    const told = phases ? phases.oven || (phases.simmer || phases.rest ? 0 : textMinutes(noRest(put ? put.after.toLowerCase() : low))) : (kind === 'simmer' && spanOf(split(low))) || ownMinutes(low) || (kind === 'active' || kind === 'stove' ? 0 : textMinutes(low)), here = (put && temperature(put.after)) ?? temperature(s.text);
    // „Продължете…, общото време е 3 часа“: от общото се вади вече отброеното
    const said = TOTAL.test(low) && RUNS.includes(kind) && goesOn(kind) && told > cooks ? Math.max(cooks, told - spent) : told;
    if (kind === 'oven' || kind === 'preheat') oven = here ?? oven;
    const best = (guess: number, from: Src = 'guess'): [number, Src] => (said > (s.time ?? 0) ? [said, 'text'] : s.time ? [s.time, 'step'] : [guess, from]);
    if (kind === 'preheat') { heated = oven; add({ id, step: i, kind, minutes: s.time ?? PREHEAT_MINUTES, src: s.time ? 'step' : 'guess', temp: oven }); return; }
    if (kind === 'oven' || PASSIVE_WAIT.includes(kind)) {
      // ръчната работа преди печенето или чакането е отделна задача, за да не остане без човек
      const work = put ? put.before.length > 12 : !STRAIGHT.test(low), hands = put && !ELAPSED.test(put.before.toLowerCase()) ? textMinutes(put.before) : 0;
      if (kind === 'oven' && (heated === null || (oven !== undefined && heated !== oven))) { add({ id: `${id}h`, step: -1, kind: 'preheat', minutes: PREHEAT_MINUTES, src: 'guess', temp: oven }); heated = oven; }
      if (work) add({ id: `${id}a`, step: i, kind: handsOf(put ? put.before.toLowerCase() : low), minutes: hands || ACTIVE_GUESS, src: hands ? 'text' : 'guess' });
      // „Поставете в студена фурна.“ и чак следващата стъпка казва колко: едно слагане, едно печене
      const last = out.findLast((t) => t.kind === 'oven');
      if (kind === 'oven' && last?.src === 'guess' && last.step === i - 1 && placed === i - 1 && (put || STRAIGHT.test(low)) && (oven === undefined || last.temp === undefined || last.temp === oven)) { last.kind = 'active'; last.minutes = ACTIVE_GUESS; delete last.temp; }
      if (put && !said && !BAKE.test(low)) placed = i;
      const [minutes, src] = best(30);
      add({ id, step: i, kind, minutes, src, ...(kind === 'oven' ? { temp: oven } : {}) }); spent = goesOn(kind) ? spent + minutes : minutes; run = kind;
      if (phases && phases.simmer >= 10) add({ id: `${id}s`, step: i, kind: 'simmer', minutes: phases.simmer, src: 'text' });
      if (phases && phases.rest >= LONG) add({ id: `${id}r`, step: i, kind: 'rest', minutes: phases.rest, src: 'text' });
      return;
    }
    const [minutes, src] = best(kind === 'simmer' ? 30 : ACTIVE_GUESS);
    if (kind === 'simmer' && minutes >= LONG && !STRAIGHT.test(low)) add({ id: `${id}a`, step: i, kind: STOVE.test(low) ? 'stove' : 'active', minutes: ACTIVE_GUESS, src: 'guess' });
    add({ id, step: i, kind, minutes, src });
    if (RUNS.includes(kind)) { spent = goesOn(kind) ? spent + minutes : minutes; run = kind; } else if (minutes >= LONG) run = undefined;
  });
  // времената на рецептата (печене, почивка) са общи за всички такива стъпки: не се дават на всяка поотделно
  spread(out, (t) => t.kind === 'oven', r.cook);
  spread(out, (t) => PASSIVE_WAIT.includes(t.kind), r.rest);
  // рецептата посочва почивка, а никоя стъпка не изглежда като изчакване: тя не се губи
  if (r.rest > 0 && out.length && !out.some((t) => PASSIVE_WAIT.includes(t.kind))) {
    const last = out[out.length - 1], rest: Task = { id: `${dish}:r`, dish, step: -1, kind: 'rest', minutes: r.rest, src: 'recipe', after: [...last.after] };
    last.after = [rest.id]; out.splice(out.length - 1, 0, rest);
  }
  return out;
}
/** Без време в стъпката: ако е само една такава, получава остатъка от времето на рецептата; иначе остатъкът отива в последната. Никога не скъсява. */
function spread(tasks: Task[], of: (t: Task) => boolean, total: number): void {
  const all = tasks.filter(of), open = all.filter((t) => t.src === 'guess'), last = open[open.length - 1];
  if (!last || !total) return;
  const left = total - all.filter((t) => t !== last).reduce((s, t) => s + t.minutes, 0);
  if (open.length === 1 ? left > 0 : left > last.minutes) { last.minutes = left; last.src = 'recipe'; }
}
/** Общото време по рецептата е забележимо повече от сбора на задачите: нещо вероятно липсва */
export const shortBy = (r: PlanRecipe, tasks: readonly Task[]): { tasks: number; recipe: number } | null => {
  const sum = tasks.reduce((s, t) => s + t.minutes, 0), total = r.prep + r.cook + r.rest;
  return sum < total * 0.85 ? { tasks: sum, recipe: total } : null;
};
