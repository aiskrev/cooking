// F10 „Гласово управление“: режим „Готвене“ с ПОДМЕНЕНИ SpeechRecognition и speechSynthesis. Проверява поведението на сайта
// (съгласие, команди, потвърждения, спиране, собствен глас), но НЕ доказва, че браузър разпознава глас от микрофон: истински микрофон и глас не са пробвани.
import { eq, ok, start, BASE } from './lib.mjs';
import fs from 'node:fs'; import { createRequire } from 'node:module';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const R = 'agneshki-kar-s-bilkova-korichka', BG = `/bg/recepti/${R}/`, EN = `/en/recipes/${R}/`, KEY = `cook-session:guest:${R}`;
const t = await start('f10-voice');

/** Подмяната: настройките са в localStorage „f10-cfg“, дневникът – в window.__v */
await t.context.addInitScript(() => {
  let cfg = {}; try { cfg = JSON.parse(localStorage.getItem('f10-cfg') || '{}'); } catch { /* */ }
  const v = (window.__v = { cfg, spoken: [], cancels: 0, starts: 0, aborts: 0, installs: 0, speakMs: 40, rec: null, recs: [] });
  class Utterance { constructor(text) { this.text = text; } }
  let timer;
  const synth = {
    getVoices: () => (cfg.voices ?? [{ lang: 'bg-BG', localService: true }, { lang: 'en-US', localService: true }]),
    speak(u) { v.spoken.push(u.text); timer = setTimeout(() => u.onend?.(), v.speakMs); },
    cancel() { v.cancels++; clearTimeout(timer); },
    addEventListener() {}, removeEventListener() {},
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true, writable: true });
  class Rec {
    static async available() { return cfg.local ?? 'unavailable'; }
    static async install() { v.installs++; return cfg.install !== false; }
    start() {
      v.starts++; v.rec = this; v.recs.push(this); this.results = []; this.dead = false;
      if (cfg.fail) setTimeout(() => { this.onerror?.({ error: cfg.fail }); this.onend?.(); }, 20);
    }
    abort() { v.aborts++; this.dead = true; if (v.rec === this) v.rec = null; setTimeout(() => this.onend?.(), 0); }
    stop() { this.abort(); }
  }
  for (const name of ['SpeechRecognition', 'webkitSpeechRecognition']) Object.defineProperty(window, name, { value: cfg.none ? undefined : Rec, configurable: true, writable: true });
  /** Една разпозната фраза; twice – браузърът повтаря същия резултат и после го дава като нов */
  window.__say = (text, confidence = 0.92, twice = false) => {
    const r = v.rec; if (!r) return false;
    const item = Object.assign([{ transcript: text, confidence }], { isFinal: true });
    const at = r.results.push(item) - 1; r.onresult?.({ resultIndex: at, results: r.results });
    if (twice) { r.onresult?.({ resultIndex: at, results: r.results }); const again = r.results.push(item) - 1; r.onresult?.({ resultIndex: again, results: r.results }); }
    return true;
  };
});

const P = () => t.page, L = (s) => P().locator(s), vis = (s) => L(s).isVisible(), txt = async (s) => (await L(s).first().textContent()).trim();
const v = (k) => P().evaluate((k) => window.__v[k], k);
const stepNo = async () => Number(/\d+/.exec(await txt('.ck-progress'))[0]);
const timers = () => P().evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}').timers ?? {}, KEY);
const say = async (text, confidence, twice) => { ok(await P().evaluate(([a, b, c]) => window.__say(a, b, c), [text, confidence, twice]), `не слуша, когато казваме „${text}“`); };
const listening = () => P().waitForFunction(() => window.__v.rec && !window.__v.rec.dead);
const msg = (re) => P().waitForFunction((s) => new RegExp(s, 'i').test(document.querySelector('.cv-msg')?.textContent ?? ''), re.source, { timeout: 8000 }).catch(async () => { throw new Error(`съобщение ${re}: „${await txt('.cv-msg')}“`); });
const wait = (ms) => P().waitForTimeout(ms);
const setCfg = async (cfg) => { await P().evaluate((c) => localStorage.setItem('f10-cfg', JSON.stringify(c)), cfg); };
const axe = async (name) => { await wait(400); await P().evaluate(AXE); eq(await P().evaluate(async () => (await window.axe.run('dialog.cook', { resultTypes: ['violations'] })).violations.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`)), [], `axe ${name}`); };
const openCook = async () => { await L('.recipe-head [data-cook-open]').click(); await L('dialog.cook[open]').waitFor(); };
const openVoice = async () => { if (!(await vis('.cv'))) await L('.ck-voice').click(); await L('.cv-read').waitFor(); };
const enable = async () => { await openVoice(); await L('.cv-mic').click(); if (await L('.cv-ask').waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) await L('.cv-on').click(); await listening(); };
/** Нова страница с дадени настройки на подмяната и отворен режим „Готвене“ от стъпка 1 */
const fresh = async (url = BG, cfg = {}) => { await t.go(url); await P().evaluate((k) => localStorage.removeItem(k), KEY); await setCfg(cfg); await P().reload(); await openCook(); };

const requests = [];
t.context.on('request', (r) => requests.push({ url: r.url(), method: r.method(), body: r.postData() ?? '' }));
let steps, timerStep;

await t.go(BG);
await t.step('нищо от гласа не се тегли преди натискане на „Глас“; режимът „Готвене“ е същият', async () => {
  await openCook(); await wait(400);
  steps = await P().evaluate(() => JSON.parse(document.getElementById('cook-data').textContent).steps);
  timerStep = steps.findIndex((s, i) => i > 0 && s.time);
  ok(!requests.some((r) => /cook-voice/.test(r.url)), 'кодът на гласа е изтеглен преждевременно');
  eq(await L('.cv').count(), 0); eq(await v('starts'), 0); ok(await vis('.ck-voice'));
});
await t.step('четене на глас без микрофон: стъпката на езика на страницата; „Спри четенето“; смяна на стъпка спира', async () => {
  await openVoice(); ok(requests.some((r) => /cook-voice/.test(r.url)));
  await P().evaluate(() => { window.__v.speakMs = 60000; });
  await L('.cv-read').click(); await P().waitForFunction(() => window.__v.spoken.length);
  ok((await v('spoken'))[0].startsWith((steps[0].title || steps[0].text).slice(0, 15)), (await v('spoken'))[0]);
  await L('.cv-hush').click(); eq(await v('cancels'), 1); ok(!(await vis('.cv-hush')));
  await L('.cv-read').click(); await L('.cv-hush').waitFor(); await L('.ck-next').click(); await P().waitForFunction(() => window.__v.cancels === 2); ok(!(await vis('.cv-hush')));
  eq(await v('starts'), 0, 'четенето не пуска микрофона'); await L('.ck-prev').click();
});
await t.step('преди микрофона има обяснение; „Не сега“ не пуска нищо', async () => {
  await L('.cv-mic').click(); await L('.cv-ask').waitFor();
  const text = await txt('.cv-ask'); ok(/услуга на доставчика на браузъра/.test(text) && /напусне устройството/.test(text) && /не получава и не записва звук/.test(text), text);
  ok(!(await vis('.cv-install'))); eq(await v('starts'), 0); await L('.cv-later').click(); ok(!(await vis('.cv-ask'))); eq(await v('starts'), 0);
});
await t.step('включване: индикатор „Слушам“, български, без твърдение за локално разпознаване', async () => {
  await enable(); ok(await vis('.cv-state')); eq(await txt('.cv-state-text'), 'Слушам'); ok(await vis('.cv-stop')); ok(!(await vis('.cv-mic')));
  eq(await P().evaluate(() => [window.__v.rec.lang, window.__v.rec.processLocally ?? false]), ['bg-BG', false]);
  ok(/услугата на браузъра/.test(await txt('.cv-where')));
});
await t.step('команди: следваща, предишна, продукти; краищата са обяснени', async () => {
  await wait(900); // малко преди това сайтът е чел на глас – паузата след гласа още тече
  await say('следваща стъпка'); eq(await stepNo(), 2); await say('предишна стъпка'); eq(await stepNo(), 1);
  await wait(2100); await say('предишна стъпка'); await msg(/първата стъпка/); eq(await stepNo(), 1);
  await say('покажи продуктите'); ok(await vis('.ck-panel')); await say('скрий продуктите'); ok(!(await vis('.ck-panel')));
});
await t.step('шум, разговор, отрицание и чужд език не правят нищо', async () => {
  await wait(2100);
  for (const s of ['мамо къде е солта', 'аааа', 'не искам следваща стъпка', 'следващата седмица ще го сготвя пак за гости', 'next step', 'start the timer']) await say(s);
  await msg(/Не разпознах/); eq(await stepNo(), 1); eq(await timers(), {}); ok(!(await vis('.cv-confirm'))); ok(!(await vis('.ck-panel')));
});
await t.step('дублиран резултат от разпознаването се изпълнява веднъж', async () => {
  await say('следваща стъпка', 0.9, true); eq(await stepNo(), 2);
});
await t.step('несигурна команда чака потвърждение: „не“ я отхвърля, „да“ я изпълнява, бутоните също', async () => {
  await wait(2100); await say('следваща стъпка', 0.35); await msg(/Да мина ли на следващата/); eq(await stepNo(), 2); ok(await vis('.cv-yes'));
  await say('не'); await msg(/нищо не е променено/); eq(await stepNo(), 2); ok(!(await vis('.cv-confirm')));
  await say('виж следваща стъпка'); await say('да'); eq(await stepNo(), 3);
  await wait(2100); await say('предишна стъпка', 0.3); await L('.cv-yes').click(); eq(await stepNo(), 2);
  await say('да'); eq(await stepNo(), 2, '„да“ без въпрос не прави нищо');
});
await t.step('таймер с глас: минути с думи, пауза, продължаване, замяна и отмяна с потвърждение', async () => {
  await P().keyboard.press('ArrowRight'); const at = (await stepNo()) - 1;
  await wait(2100); await say('пусни таймер за десет минути'); await msg(/Таймерът тече/); eq((await timers())[at].total, 600); ok((await timers())[at].end);
  await say('пауза'); await msg(/на пауза/); ok(!(await timers())[at].end);
  await say('продължи таймера'); await msg(/тече/); ok((await timers())[at].end);
  await say('пусни таймер за двайсет и пет минути'); await msg(/заменя/); eq((await timers())[at].total, 600); await say('да'); eq((await timers())[at].total, 1500);
  await wait(2100); await say('спри таймера'); await msg(/на пауза\?/); ok((await timers())[at].end, 'преди потвърждение таймерът тече'); await say('не'); ok((await timers())[at].end);
  await say('отмени таймера'); await msg(/Да отменя ли/); ok((await timers())[at]); await say('да'); await msg(/отменен/); eq((await timers())[at], undefined);
});
await t.step('таймер на друга стъпка: „пауза“ пита и после отива там', async () => {
  await say('таймер половин час'); const at = (await stepNo()) - 1; await msg(/тече/); eq((await timers())[at].total, 1800);
  await say('следваща стъпка'); eq(await stepNo(), at + 2); await wait(2100);
  await say('пауза'); await msg(new RegExp(`стъпка ${at + 1}`)); eq(await stepNo(), at + 2); ok((await timers())[at].end);
  await say('да'); eq(await stepNo(), at + 1); ok(!(await timers())[at].end); await L('.ck-page:not(.is-old) .ck-reset').click();
});
await t.step('собственият глас не командва: при четене микрофонът е спрян и се връща след пауза', async () => {
  await P().evaluate(() => { window.__v.speakMs = 1200; }); const n = await stepNo(), starts = await v('starts'), aborts = await v('aborts');
  await wait(2100); await say('прочети'); await P().waitForFunction((a) => window.__v.aborts > a, aborts);
  eq(await txt('.cv-state-text'), 'Не слушам, докато чета'); eq(await P().evaluate(() => window.__say('следваща стъпка')), false);
  // закъснял резултат от стария обект не се приема
  await P().evaluate(() => { const r = window.__v.recs.at(-1); const item = Object.assign([{ transcript: 'следваща стъпка', confidence: 0.9 }], { isFinal: true }); r.onresult({ resultIndex: 0, results: [item] }); });
  eq(await stepNo(), n); await P().waitForFunction(() => !document.querySelector('.cv-hush:not([hidden])'));
  eq(await v('starts'), starts, 'още е в паузата след гласа'); await listening(); eq(await txt('.cv-state-text'), 'Слушам');
});
await t.step('прекъсване: след тишина слушането тръгва пак; „Спри слушането“ спира и не тръгва', async () => {
  const starts = await v('starts'); await wait(1100);
  await P().evaluate(() => { const r = window.__v.rec; window.__v.rec = null; r.onerror({ error: 'no-speech' }); r.onend(); });
  await P().waitForFunction((s) => window.__v.starts > s && window.__v.rec, starts); await wait(2100); await say('следваща стъпка');
  await L('.cv-stop').click(); ok(!(await vis('.cv-state'))); const after = await v('starts'); await wait(900); eq(await v('starts'), after); eq(await v('rec'), null);
});
await t.step('скрит раздел спира слушането и четенето; затварянето на „Готвене“ също; при ново отваряне е изключено', async () => {
  await enable(); await P().evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await msg(/скрита/); eq(await v('rec'), null); ok(!(await vis('.cv-state')), 'индикаторът стои');
  await P().evaluate(() => { delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); }); await wait(600); eq(await v('rec'), null, 'не тръгва само');
  await enable(); await P().evaluate(() => { window.__v.speakMs = 60000; }); await L('.cv-read').click(); await L('.cv-hush').waitFor();
  const cancels = await v('cancels'), starts = await v('starts'); await L('.ck-close').click(); await wait(1200);
  eq(await v('rec'), null); ok((await v('cancels')) > cancels, 'четенето не е спряно'); eq(await v('starts'), starts);
  await openCook(); ok(!(await vis('.cv')), 'панелът е отворен'); eq(await L('.ck-voice').getAttribute('aria-expanded'), 'false');
  await enable(); await L('.ck-voice').click(); await L('.cv').waitFor({ state: 'hidden' }); await wait(300); eq(await v('rec'), null, 'затворен панел – изключен микрофон');
  await enable(); await P().evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide'))); eq(await v('rec'), null);
});
await t.step('изборът не се пази: след презареждане микрофонът е изключен и обяснението е пак тук', async () => {
  await P().reload(); await openCook(); await openVoice(); eq(await v('starts'), 0); await L('.cv-mic').click(); await L('.cv-ask').waitFor(); eq(await v('starts'), 0);
  const keys = await P().evaluate(() => Object.keys(localStorage).filter((k) => /voice|speech|mic/i.test(k))); eq(keys, []);
});
await t.step('отказан микрофон: ясно съобщение, без нов опит; бутоните и четенето работят', async () => {
  await fresh(BG, { fail: 'not-allowed' }); await openVoice(); await L('.cv-mic').click(); await L('.cv-on').click(); await msg(/отказан/);
  await wait(900); eq(await v('starts'), 1); ok(!(await vis('.cv-state'))); ok(await vis('.cv-mic'));
  await L('.ck-next').click(); eq(await stepNo(), 2); await L('.cv-read').click(); await P().waitForFunction(() => window.__v.spoken.length);
});
await t.step('услугата за разпознаване не е достъпна: спира и казва защо', async () => {
  await fresh(BG, { fail: 'network' }); await openVoice(); await L('.cv-mic').click(); await L('.cv-on').click(); await msg(/не е достъпна/); await wait(900); eq(await v('starts'), 1);
  await L('.ck-next').click(); eq(await stepNo(), 2);
});
await t.step('без поддръжка на разпознаване: обяснено; четенето и ръчното управление работят', async () => {
  await fresh(BG, { none: true }); await openVoice(); await L('.cv-mic').click(); await msg(/не поддържа гласови команди/); ok(!(await vis('.cv-ask')));
  await L('.cv-read').click(); await P().waitForFunction(() => window.__v.spoken.length);
});
await t.step('без глас за езика: ясно съобщение, нищо не се чете', async () => {
  await fresh(BG, { voices: [{ lang: 'de-DE', localService: true }] }); await openVoice(); await L('.cv-read').click(); await msg(/няма български глас/); eq(await v('spoken'), []);
});
await t.step('глас от услуга на доставчика: казано е, че текстът отива там', async () => {
  await fresh(BG, { voices: [{ lang: 'bg-BG', localService: false }] }); await openVoice(); await L('.cv-read').click(); await L('.cv-note').waitFor(); ok(/изпраща там/.test(await txt('.cv-note')));
});
await t.step('разпознаване на устройството, когато браузърът го предлага', async () => {
  await fresh(BG, { local: 'available' }); await openVoice(); await L('.cv-mic').click(); await L('.cv-ask').waitFor();
  ok(/на самото устройство/.test(await txt('.cv-how'))); ok(!/може да напусне/.test(await txt('.cv-ask'))); await L('.cv-on').click(); await listening();
  eq(await P().evaluate(() => window.__v.rec.processLocally), true); eq(await txt('.cv-where'), 'Разпознаване на устройството.');
});
await t.step('езиков пакет по избор: подготовка с бутон; при неуспех не се минава мълчаливо към услугата', async () => {
  await fresh(BG, { local: 'downloadable', install: false }); await openVoice(); await L('.cv-mic').click(); await L('.cv-ask').waitFor();
  ok(/напусне устройството/.test(await txt('.cv-how'))); await L('.cv-install').click(); await msg(/Нищо не е включено/); eq(await v('starts'), 0);
  await fresh(BG, { local: 'downloadable' }); await openVoice(); await L('.cv-mic').click(); await L('.cv-install').click(); await listening();
  eq(await v('installs'), 1); eq(await P().evaluate(() => window.__v.rec.processLocally), true);
});
await t.step('английски: команди и минути с думи; българска команда не се изпълнява', async () => {
  await fresh(EN); await enable(); eq(await P().evaluate(() => window.__v.rec.lang), 'en-US'); eq(await txt('.cv-state-text'), 'Listening');
  await say('next step'); eq(await stepNo(), 2); await say('следваща стъпка'); await msg(/did not recognise/); eq(await stepNo(), 2);
  await say('set a timer for twenty five minutes'); await msg(/running/); eq((await timers())[1].total, 1500);
  await say('pause the timer'); await msg(/paused/); await say('cancel the timer'); await say('yes'); await msg(/cancelled/); eq((await timers())[1], undefined);
  await say('read'); await P().waitForFunction(() => window.__v.spoken.length);
});
await t.step('само с клавиатура: „Глас“, обяснение, включване и спиране', async () => {
  await fresh(); await L('.ck-voice').focus(); await P().keyboard.press('Enter'); await L('.cv-read').waitFor();
  ok(await P().evaluate(() => document.activeElement.classList.contains('cv-read'))); await L('.cv-mic').focus(); await P().keyboard.press('Enter'); await L('.cv-ask').waitFor();
  ok(await P().evaluate(() => document.activeElement.classList.contains('cv-ask'))); await P().keyboard.press('Tab');
  if (!(await P().evaluate(() => document.activeElement.classList.contains('cv-on')))) await L('.cv-on').focus(); // WebKit прескача бутони с Tab
  await P().keyboard.press('Enter'); await listening(); ok(await P().evaluate(() => document.activeElement.classList.contains('cv-stop'))); await P().keyboard.press('Enter'); ok(!(await vis('.cv-state')));
});
await t.step('44 px, 320 px без хоризонтално превъртане, бутоните на стъпката остават видими; двете теми; axe', async () => {
  for (const [w, h, scheme] of [[320, 640, 'light'], [390, 844, 'dark'], [768, 1024, 'light'], [1024, 768, 'dark'], [1440, 900, 'light']]) {
    await P().setViewportSize({ width: w, height: h }); await P().emulateMedia({ colorScheme: scheme }); await fresh(); await openVoice();
    await L('.cv-mic').click(); await L('.cv-ask').waitFor(); await t.shot(`ask-${w}`);
    await L('.cv-on').click(); await listening(); await say('следваща стъпка', 0.3); await L('.cv-yes').waitFor(); await t.shot(`listen-${w}`);
    const bad = await P().evaluate(() => ({ who: [...document.querySelectorAll("dialog.cook *")].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 6).map((e) => `${e.tagName}.${e.className}:${Math.round(e.getBoundingClientRect().right)}`), small: [...document.querySelectorAll('.cv button, .cv summary, .ck-voice')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.className), wide: document.querySelector('dialog.cook').scrollWidth - innerWidth, foot: document.querySelector('.ck-foot').getBoundingClientRect().bottom - innerHeight, main: document.querySelector('.ck-main').getBoundingClientRect().height }));
    eq(bad.small, [], `${w}: ниски копчета`); ok(bad.wide <= 0, `${w}: по-широко с ${bad.wide}: ${bad.who}`); ok(bad.foot <= 1, `${w}: долната лента излиза с ${bad.foot}`); ok(bad.main > 120, `${w}: за стъпката остават ${bad.main} px`);
    if (w === 390 || w === 1440) await axe(`${w} ${scheme}`);
  }
  await P().emulateMedia({ colorScheme: 'light' }); await P().setViewportSize({ width: 1280, height: 900 });
});
await t.step('към сайта не тръгва нищо с глас или текст от него: само GET, само собственият адрес', async () => {
  const own = new URL(BASE).host;
  ok(requests.length > 20);
  eq(requests.filter((r) => r.method !== 'GET' && !/\/api\//.test(r.url)).map((r) => r.method + ' ' + r.url), []);
  eq(requests.filter((r) => r.method !== 'GET' || r.body), [], 'заявки с тяло');
  eq(requests.filter((r) => /^https?:/.test(r.url) && new URL(r.url).host !== own).map((r) => r.url), []);
  eq(requests.filter((r) => /солта|гости|%D1%81%D0%BB%D0%B5%D0%B4%D0%B2|следваща|next%20step|twenty/i.test(r.url)).map((r) => r.url), []);
});
await t.end();
