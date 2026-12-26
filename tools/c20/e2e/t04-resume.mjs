// Сценарий T04: готвене, започнато на български, продължено на английски и след затворен раздел – снимка, стъпка, количества и два таймера.
// После същото при отказан микрофон и при недостъпна услуга за разпознаване. Микрофонът и услугата са ПОДМЕНЕНИ (f10-fake.mjs).
import { BASE, eq, ok, start } from './lib.mjs';
import { fakeSpeech } from './f10-fake.mjs';
const R = 'agneshki-kar-s-bilkova-korichka', BG = `/bg/recepti/${R}/`, EN = `/en/recipes/${R}/`, KEY = `cook-session:guest:${R}`;
const t = await start('t04-resume');
await t.context.addInitScript(fakeSpeech);
const P = () => t.page, L = (s) => P().locator(s), txt = async (s) => (await L(s).first().textContent()).trim();
const NOW = '.ck-page:not(.is-old)';
const stored = () => P().evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const stepNo = async () => Number(/\d+/.exec(await txt('.ck-progress'))[0]);
// един и същ кадър идва като avif или webp и в различна ширина: сравнява се самият файл
const photo = () => L(`${NOW} .ck-photo img`).getAttribute('src').then((s) => new URL(s, BASE).pathname.replace(/_[^_/]+\.(avif|webp|jpe?g)$/, ''));
const amounts = async () => (await L('[data-ing] .ing-text').allTextContents()).map((s) => (s.match(/\d+([.,]\d+)?/) ?? [''])[0]);
const goTo = async (i) => { for (let k = 0; k < 40 && (await stepNo()) !== i + 1; k++) await L((await stepNo()) < i + 1 ? '.ck-next' : '.ck-prev').click(); };
/** Затворен раздел: нова страница в същия профил */
const closeTab = async (url) => { const next = await t.context.newPage(); await P().close(); t.page = next; await t.go(url); };
let at, two, shot, qty, timers;

const check = async () => {
  eq(await stepNo(), at + 1, 'стъпка'); eq(await photo(), shot, 'снимка'); eq(await txt('[data-servings]'), '6'); eq(await amounts(), qty, 'количества');
  const s = await stored(); eq(two.map((i) => s.timers[i].end), two.map((i) => timers[i].end), 'краят на двата таймера');
  for (const i of two) { await goTo(i); ok((await txt(`${NOW} .ck-start`)).length > 0); ok(/\d\d:\d\d/.test(await txt(`${NOW} .ck-clock`))); }
  await goTo(at);
};
const resume = async () => { await L('[data-resume-go]').click(); await L('dialog.cook[open]').waitFor(); };

await t.go(BG);
await t.step('на български: 6 порции, два таймера, стъпка със снимка', async () => {
  const d = await P().evaluate(() => JSON.parse(document.getElementById('cook-data').textContent));
  two = d.steps.flatMap((s, i) => (s.time ? [i] : [])).slice(0, 2); eq(two.length, 2);
  while (Number(await txt('[data-servings]')) < 6) await L('[data-plus]').click();
  qty = await amounts(); await L('.recipe-head [data-cook-open]').click();
  for (const i of two) { await goTo(i); await L(`${NOW} .ck-start`).click(); }
  at = two[1]; await L(`${NOW} .ck-photo img`).waitFor(); shot = await photo(); timers = (await stored()).timers; ok(two.every((i) => timers[i].end > Date.now()));
});
await t.step('английската страница продължава: същата снимка, стъпка, количества и таймери', async () => {
  await L('.ck-close').click(); await t.go(EN); await resume(); ok(!/[Ѐ-ӿ]/.test(await txt(`${NOW} .ck-text`))); await check();
});
await t.step('затворен и отворен раздел: всичко е запазено', async () => { await closeTab(EN); await resume(); await check(); });
for (const [name, cfg, re] of [['отказан микрофон', { fail: 'not-allowed' }, /refused/i], ['недостъпна услуга за разпознаване', { fail: 'network' }, /cannot be reached/i]]) {
  await t.step(`${name}: казано е ясно, а снимката, стъпката, количествата и таймерите са същите и след затворен раздел`, async () => {
    await P().evaluate((c) => localStorage.setItem('f10-cfg', JSON.stringify(c)), cfg); await closeTab(EN); await resume();
    await L('.ck-voice').click(); await L('.cv-mic').click(); await L('.cv-on').click();
    await P().waitForFunction((s) => new RegExp(s, 'i').test(document.querySelector('.cv-msg')?.textContent ?? ''), re.source);
    ok(!(await L('.cv-state').isVisible())); await check(); await t.shot(cfg.fail); await closeTab(EN); await resume(); await check();
  });
}
await t.end();
