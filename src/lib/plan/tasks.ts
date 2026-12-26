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
export const cooking = (text: string): string => text.split(/(?<=[.!?])\s+/).filter((s) => !/съхран|приготвя се до|може да се приготви (?:до|предварително)|остатък(?:а|ът)? в хладилник/i.test(s)).join(' ');
const OVEN = /фурн|реотан|\d{3}\s*(?:°|градуса)/;
const BAKE = /(?:^|[^а-я])(?:печете|изпечете|запечете|допечете|опечете|пече се|печете се|да се изпече)/;
const PREHEAT = /(?:за|на)грейте[^.]{0,30}фурн|фурната[^.]{0,30}(?:да (?:за|на)грее|предварително)|предварително (?:за|на)грята фурна[^.]{0,0}$/;
const MARINATE = /маринов[^.]{0,120}(?:час|мин|нощ|хладилник|оставете)|оставете[^.]{0,80}(?:в|да се) маринат|да се маринова/;
const CHILL = /хладилник|охладете|да се охлади|изстуд|фризер|да стегне/;
const REST = /(?:да )?втас|да (?:си )?почин|отпочин|да отлеж|да отдъхне|да (?:пре)?стои|оставете[^.]{0,60}(?:за \d+ (?:мин|час)|почив|покрит)/;
const SIMMER = /къкр|(?:^|[^а-я])(?:варете|сварете|задушете|задушавайте|бланширайте)|на (?:тих|слаб) огън|да (?:заври|ври|къкри)/;
const STOVE = /запържете|изпържете|пържете|сотирайте|запечатайте|тиган|котлон|на (?:силен|среден) огън|загрейте[^.]{0,40}(?:олио|масло|мазнина|тенджера)|карамелизирайте|разтопете/;

/** Най-дългото време, казано в текста, в минути („2–3 часа“ → 180) */
export function textMinutes(text: string): number {
  let best = 0;
  for (const m of text.toLowerCase().matchAll(/(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(минут|мин(?![а-я])|часа|час(?![а-я])|ч\.|денонощ)/g)) {
    const n = Number((m[2] ?? m[1]).replace(',', '.'));
    best = Math.max(best, Math.round(n * (m[3].startsWith('ч') ? 60 : m[3].startsWith('ден') ? 1440 : 1)));
  }
  if (/(?:за|през) (?:цяла(?:та)? |една )?нощ|от предния ден/.test(text.toLowerCase())) best = Math.max(best, OVERNIGHT);
  return Math.min(best, MAX_MINUTES);
}
const HOT = /на (?:умерен|силен|среден|слаб|тих) огън/;
const AT_DEGREES = /(?:гответе|задушавайте|задушете)[^.]{0,80}\d{3}\s*(?:°|градуса)|гратинирайте/;
/** Стъпка, която започва направо с печене или чакане – преди тях няма отделна ръчна работа */
const STRAIGHT = /^\s*(?:(?:след това|после)\s+)?(?:печете|изпечете|запечете|допечете|опечете|гответе|оставете|охладете|приберете|покрийте|мариновайте|изчакайте)/;
/** Ръчната или котлонна работа в текста (без печенето и чакането) */
function handsOf(t: string): Kind { return SIMMER.test(t) ? 'simmer' : STOVE.test(t) ? 'stove' : 'active'; }
function waitOf(t: string): Kind | null {
  if (MARINATE.test(t)) return 'marinate';
  if (CHILL.test(t)) return 'chill';
  return REST.test(t) ? 'rest' : null;
}
export function kindOf(text: string): Kind {
  const t = cooking(text).toLowerCase().trim();
  // „Загрейте фурната на 180°.“ – само загряване; дълга стъпка с друга работа не е
  if (PREHEAT.test(t) && !BAKE.test(t) && /^(?:за|на)грейте/.test(t) && t.length < 80) return 'preheat';
  if ((BAKE.test(t) && OVEN.test(t) && !(HOT.test(t) && temperature(t) === undefined)) || AT_DEGREES.test(t) || (/^(?:печете|изпечете|запечете)/.test(t) && !HOT.test(t) && !/тиган|скара/.test(t))) return 'oven';
  return waitOf(t) ?? handsOf(t);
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
  steps.forEach((s, i) => {
    const kind = kindOf(s.text), said = textMinutes(cooking(s.text)), here = temperature(s.text), id = `${dish}:${i}`;
    if (kind === 'oven' || kind === 'preheat') oven = here ?? oven;
    const best = (guess: number, from: Src = 'guess'): [number, Src] => (said > (s.time ?? 0) ? [said, 'text'] : s.time ? [s.time, 'step'] : [guess, from]);
    if (kind === 'preheat') { heated = oven; add({ id, step: i, kind, minutes: s.time ?? PREHEAT_MINUTES, src: s.time ? 'step' : 'guess', temp: oven }); return; }
    if (kind === 'oven' || PASSIVE_WAIT.includes(kind)) {
      // ръчната работа преди печенето или чакането е отделна задача, за да не остане без човек
      const low = cooking(s.text).toLowerCase(), work = !STRAIGHT.test(low);
      if (kind === 'oven' && (heated === null || (oven !== undefined && heated !== oven))) { add({ id: `${id}h`, step: -1, kind: 'preheat', minutes: PREHEAT_MINUTES, src: 'guess', temp: oven }); heated = oven; }
      if (work) add({ id: `${id}a`, step: i, kind: handsOf(low), minutes: ACTIVE_GUESS, src: 'guess' });
      const [minutes, src] = best(30);
      add({ id, step: i, kind, minutes, src, ...(kind === 'oven' ? { temp: oven } : {}) }); return;
    }
    const [minutes, src] = best(kind === 'simmer' ? 30 : ACTIVE_GUESS);
    add({ id, step: i, kind, minutes, src });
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
