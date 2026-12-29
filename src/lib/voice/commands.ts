// Гласови команди за режим „готвене“: чист разбор на разпознатия текст (BG и EN). Тества се без браузър и без микрофон.
// Правилото е „цялата фраза или нищо“: изречение, в което командата само се споменава, не изпълнява нищо само по себе си.

export type VoiceLang = 'bg' | 'en';
export type VoiceAction = 'next' | 'prev' | 'repeat' | 'read' | 'ingredients' | 'ingredients-hide' | 'timer-start' | 'timer-pause' | 'timer-reset' | 'yes' | 'no';
/** confirm: несигурна или двусмислена команда – изпълнява се само след потвърждение */
export interface VoiceCommand { action: VoiceAction; minutes?: number; confirm?: boolean }

/** Под тази увереност на разпознаването командата се потвърждава (0 значи „браузърът не казва“) */
export const SURE = 0.6;
const MAX_MINUTES = 24 * 60;

const BG_NUM: Record<string, number> = {
  един: 1, една: 1, едно: 1, два: 2, две: 2, три: 3, четири: 4, пет: 5, шест: 6, седем: 7, осем: 8, девет: 9, десет: 10,
  единадесет: 11, единайсет: 11, дванадесет: 12, дванайсет: 12, тринадесет: 13, тринайсет: 13, четиринадесет: 14, четиринайсет: 14, петнадесет: 15, петнайсет: 15,
  шестнадесет: 16, шестнайсет: 16, седемнадесет: 17, седемнайсет: 17, осемнадесет: 18, осемнайсет: 18, деветнадесет: 19, деветнайсет: 19,
  двадесет: 20, двайсет: 20, тридесет: 30, трийсет: 30, четиридесет: 40, четирийсет: 40, петдесет: 50, педесет: 50, шестдесет: 60, шейсет: 60,
  седемдесет: 70, осемдесет: 80, деветдесет: 90, сто: 100,
};
const EN_NUM: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

interface Words {
  num: Record<string, number>; and: string; hour: RegExp; minute: RegExp; second: RegExp; half: string[]; one: string[]; fill: Set<string>;
  not: Set<string>; full: [VoiceAction, RegExp, boolean?][]; timer: RegExp[]; loose: [string, VoiceAction][];
}

const BG: Words = {
  num: BG_NUM, and: 'и', hour: /^(час|часа|часове)$/, minute: /^(минута|минути|мин)$/, second: /^(секунда|секунди|сек)$/,
  half: ['половин', 'половина'], one: [], fill: new Set(['моля', 'сега', 'хайде', 'ами']), not: new Set(['не', 'недей', 'без', 'няма']),
  full: [
    ['yes', /^(да|потвърди|потвърждавам|точно така)$/],
    ['no', /^(не|отказ|недей)$/],
    ['next', /^((към )?следваща(та)?( стъпка(та)?)?|напред|нататък)$/],
    ['next', /^продължи$/, true],
    ['prev', /^((към )?(предишна|предходна|предна)(та)?( стъпка(та)?)?|назад|върни( се)?( назад)?)$/],
    ['repeat', /^(повтори( стъпката| я| го)?|още веднъж|кажи пак)$/],
    ['read', /^(прочети|чети)( ми)?( стъпката| текста| я)?$/],
    ['ingredients', /^((покажи|отвори)( ми)? )?(продуктите|продукти|съставките|съставки)$/],
    ['ingredients-hide', /^(скрий|затвори|махни) (продуктите|съставките)$/],
    ['timer-reset', /^(отмени|откажи|нулирай|изтрий|махни|изчисти) таймер(а)?$/],
    ['timer-pause', /^(пауза|(сложи )?таймер(а)? на пауза|пауза на таймер(а)?|спри таймер(а)? на пауза)$/],
    ['timer-pause', /^(спри|стоп)( таймер(а)?)?$/, true],
    ['timer-start', /^(продължи|поднови) таймер(а)?$/],
  ],
  // „глагол [таймер] [за] [време]“, „таймер [за] [време]“ или „[време] таймер“
  timer: [
    /^(?<verb>пусни|стартирай|включи|засечи|сложи|нагласи|старт на|старт)( ми)?(?<timer> таймер(а)?)?( (за|на))?( (?<dur>.+))?$/,
    /^(?<timer>таймер(а)?)( (за|на))?( (?<dur>.+))?$/,
    /^(?<dur>.+?) (?<timer>таймер)$/,
  ],
  loose: [
    ['следваща стъпка', 'next'], ['следващата стъпка', 'next'], ['предишна стъпка', 'prev'], ['предишната стъпка', 'prev'], ['прочети стъпката', 'read'],
    ['покажи продуктите', 'ingredients'], ['пусни таймера', 'timer-start'], ['отмени таймера', 'timer-reset'],
  ],
};

const EN: Words = {
  num: EN_NUM, and: 'and', hour: /^(hours?|hrs?)$/, minute: /^(minutes?|mins?)$/, second: /^(seconds?|secs?)$/,
  half: ['half'], one: ['a', 'an'], fill: new Set(['please', 'the', 'now', 'ok', 'okay', 'hey']), not: new Set(['no', 'not', "don't", 'dont', 'never', 'without']),
  full: [
    ['yes', /^(yes|yeah|yep|confirm|correct)$/],
    ['no', /^(no|nope|cancel|never mind)$/],
    ['next', /^((go (to )?)?next( step)?|go forward|forward)$/],
    ['next', /^continue$/, true],
    ['prev', /^((go (to )?)?previous( step)?|(go |step )?back( one step)?)$/],
    ['repeat', /^(repeat( that| step| it)?|again|say (that |it )?again)$/],
    ['read', /^read( me)?( this)?( step| it| text)?( aloud| out| out loud)?$/],
    ['ingredients', /^((show|open)( me)? )?ingredients$/],
    ['ingredients-hide', /^(hide|close) ingredients$/],
    ['timer-reset', /^(cancel|reset|clear|delete|remove) (my )?timer$/],
    ['timer-pause', /^(pause|pause (my )?timer)$/],
    ['timer-pause', /^stop( (my )?timer)?$/, true],
    ['timer-start', /^(resume|continue) (my )?timer$/],
  ],
  timer: [
    /^(?<verb>start|set|begin|run)(?<timer>( a| an| my)? timer)?( (for|of))?( (?<dur>.+))?$/,
    /^(?<timer>timer)( (for|of))?( (?<dur>.+))?$/,
    /^(?<dur>.+?) (?<timer>timer)$/,
  ],
  loose: [['next step', 'next'], ['previous step', 'prev'], ['read step', 'read'], ['show ingredients', 'ingredients'], ['start timer', 'timer-start'], ['cancel timer', 'timer-reset']],
};

export const normalize = (text: string): string =>
  text.toLowerCase().replace(/’/g, "'").replace(/(\d)[,.](\d)/g, '$1d$2').replace(/(\d)([^\d\sd.,:])/g, '$1 $2').replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/(\d)d(\d)/g, '$1.$2').replace(/\s+/g, ' ').trim();

/** Число от думи или цифри, започващо от i: [стойност, следващата позиция] */
function number(w: string[], i: number, L: Words): [number, number] | null {
  if (/^\d+(\.\d+)?$/.test(w[i] ?? '')) return [Number(w[i]), i + 1];
  let v = L.num[w[i]];
  if (v === undefined) return null;
  let j = i + 1;
  // „двайсет и пет“, „сто и двайсет“, „twenty five“, „one hundred and twenty“
  if (w[j] === 'hundred') { v *= 100; j++; }
  if (v >= 20) {
    const k = w[j] === L.and ? j + 1 : j;
    const tail = L.num[w[k]];
    if (tail !== undefined && tail < (v >= 100 ? 100 : 10)) {
      const rest = number(w, k, L)!;
      if (rest[0] < (v >= 100 ? 100 : 10)) return [v + rest[0], rest[1]];
    }
  }
  return [v, j];
}

/** „половин час“, „час и половина“, „1 час и 20 минути“, „an hour and a half“. unit: false – чуто е само число. null – не е време. */
export function parseDuration(text: string, lang: VoiceLang): { minutes: number; unit: boolean } | null {
  const L = lang === 'bg' ? BG : EN;
  const w = normalize(text).split(' ').filter(Boolean);
  const unit = (x: string | undefined) => (x === undefined ? 0 : L.hour.test(x) ? 60 : L.minute.test(x) ? 1 : L.second.test(x) ? 1 / 60 : 0);
  const isHalf = (x: string | undefined) => !!x && L.half.includes(x);
  /** „и половина“ / „and a half“ → позицията след него */
  const andHalf = (i: number) => {
    if (w[i] !== L.and) return 0;
    const k = L.one.includes(w[i + 1]) ? i + 2 : i + 1;
    return isHalf(w[k]) ? k + 1 : 0;
  };
  let i = 0, total = 0, bare = false;
  while (i < w.length) {
    if (i && w[i] === L.and) i++;
    const k = L.one.includes(w[i]) ? i + 1 : i; // „a half hour“, „an hour“, „a quarter of an hour“
    if (isHalf(w[k])) { // половин час, half an hour
      let u = k + 1; if (L.one.includes(w[u])) u++;
      if (!unit(w[u])) return null;
      total += unit(w[u]) / 2; i = u + 1; continue;
    }
    if (w[k] === 'четвърт' || w[k] === 'quarter') {
      let u = k + 1; while (w[u] === 'of' || L.one.includes(w[u])) u++;
      if (unit(w[u]) !== 60) return null;
      total += 15; i = u + 1; continue;
    }
    if (unit(w[k])) { // „час“, „минута“, „an hour“ – без число значи едно
      const u = unit(w[k]); total += u; i = k + 1;
      const h = andHalf(i); if (h) { total += u / 2; i = h; }
      continue;
    }
    const n = number(w, i, L);
    if (!n) return null;
    let [v, j] = n;
    const h = andHalf(j); // „one and a half hours“
    if (h && unit(w[h])) { v += 0.5; j = h; }
    const u = unit(w[j]);
    if (!u) { if (j !== w.length || total) return null; total = v; bare = true; break; }
    total += v * u; i = j + 1;
    const after = andHalf(i); if (after) { total += u / 2; i = after; }
  }
  return total > 0 && total <= MAX_MINUTES ? { minutes: Math.round(total * 60) / 60, unit: !bare } : null;
}

function full(s: string, lang: VoiceLang): VoiceCommand | null {
  const L = lang === 'bg' ? BG : EN;
  for (const [action, re, confirm] of L.full) if (re.test(s)) return confirm ? { action, confirm } : { action };
  for (const re of L.timer) {
    const g = re.exec(s)?.groups;
    if (!g) continue;
    if (!g.dur) {
      if (!g.timer) continue; // само „пусни“ не казва какво
      return g.verb ? { action: 'timer-start' } : { action: 'timer-start', confirm: true };
    }
    const d = parseDuration(g.dur, lang);
    if (!d) continue;
    return d.unit ? { action: 'timer-start', minutes: d.minutes } : { action: 'timer-start', minutes: d.minutes, confirm: true };
  }
  return null;
}

/** null – не е команда и нищо не се изпълнява. confidence е увереността от разпознаването (0 или липсва – неизвестна). */
export function parseCommand(text: string, lang: VoiceLang, confidence = 0): VoiceCommand | null {
  const L = lang === 'bg' ? BG : EN;
  const words = normalize(text).split(' ').filter((x) => x && !L.fill.has(x));
  if (!words.length || words.length > 10) return null;
  const s = words.join(' ');
  let c = full(s, lang);
  if (!c && words.length <= 5 && !words.some((x) => L.not.has(x))) {
    const hit = L.loose.find(([phrase]) => ` ${s} `.includes(` ${phrase} `));
    if (hit) c = { action: hit[1], confirm: true };
  }
  if (c && confidence > 0 && confidence < SURE && c.action !== 'no') c = { ...c, confirm: true };
  return c;
}
