// F09 „Себестойност и бюджет“ и цената в T03: въвеждане, редакция, порции, изтекла цена, валути, налични, списък „Общо“, износ/внос, достъпност. Цените са измислени.
import { createRequire } from 'node:module'; import fs from 'node:fs';
import { eq, ok, start } from './lib.mjs';
const Y = 'yahniya-ot-zelen-fasul', bg = (s) => `/bg/recepti/${s}/`, en = (s) => `/en/recipes/${s}/`;
const axe = fs.readFileSync(createRequire('/e/package.json').resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('f09-cost');
const P = () => t.page, L = (s) => P().locator(s), flat = (s) => s.replace(/[\s\u00a0\u202f]+/g, ' ').trim(), txt = async (s) => flat(await L(s).first().textContent());
const open = async () => { if (!(await L('[data-cost][open]').count())) await L('[data-cost] > summary').click(); await L('[data-cost][open] .cost-row').first().waitFor(); };
const sum = (k) => txt(`[data-cost] [data-sum="${k}"] dd`);
const row = (key) => L(`[data-cost] .cost-row[data-key="${key}"]`);
const fill = async (key, v) => { await row(key).locator('button').click(); const d = L('.cost-dialog[open]'); await d.waitFor(); for (const [n, value] of Object.entries(v)) await (['unit', 'cur'].includes(n) ? d.locator(`[name=${n}]`).selectOption(value) : d.locator(`[name=${n}]`).fill(value)); await d.locator('button[type=submit]').click(); };
const saved = () => P().evaluate(() => JSON.parse(localStorage.getItem('prices')));
const BEANS = 'n:зелен фасул|g';

await t.go(bg(Y)); await P().evaluate(() => localStorage.clear()); await t.go(bg(Y));
await t.step('кодът на блока се зарежда чак при отваряне; без връзка го казва, след презареждане работи', async () => {
  const got = []; P().on('request', (r) => got.push(r.url())); await P().reload(); await P().waitForTimeout(400); ok(await L('[data-cost]').isVisible());
  const heavy = () => got.filter((u) => /\/_astro\/(cost|nutrition|shopping-local|needs)\./.test(u)).length; eq(heavy(), 0, 'преди отваряне');
  await P().route(/\/_astro\/cost\./, (r) => r.abort()); await L('[data-cost] > summary').click(); await L('[data-panel-fail]').waitFor(); ok(/презаредете страницата/.test(await txt('[data-panel-fail]')));
  await P().unroute(/\/_astro\/cost\./); t.errors.length = 0; await P().reload(); await L('[data-cost] > summary').click(); await L('[data-cost] .cost-row').first().waitFor(); ok(heavy() > 0); eq(await L('[data-panel-fail]').count(), 0); await t.go(bg(Y));
});
await t.step('празно състояние: сгънат блок, всичко е без цена, няма суми; нищо не се записва от само себе си', async () => {
  ok(await L('[data-cost]').isVisible()); await L('[data-cost] > summary').focus(); await P().keyboard.press('Enter'); await L('[data-cost][open] .cost-row').first().waitFor();
  ok(/Още няма въведени цени/.test(await txt('[data-cost-body]'))); eq(await L('[data-cost] [data-sum]').count(), 0); eq(await saved(), null);
});
await t.step('грешни стойности се отказват с обяснение и фокус в полето', async () => {
  await row(BEANS).locator('button').click(); const d = L('.cost-dialog[open]'); await d.locator('[name=qty]').fill('0'); await d.locator('button[type=submit]').click();
  ok(/по-голямо от 0/.test(await d.locator('[role=alert]').textContent())); ok(await d.locator('[name=qty]').evaluate((e) => e === document.activeElement));
  await d.locator('[name=qty]').fill('500'); await d.locator('[name=price]').fill('2,005'); await d.locator('button[type=submit]').click(); ok(/два знака/.test(await d.locator('[role=alert]').textContent()));
  await P().keyboard.press('Escape'); await L('.cost-dialog').waitFor({ state: 'detached' }); ok(await row(BEANS).locator('button').evaluate((e) => e === document.activeElement), 'фокусът се връща'); eq(await saved(), null);
});
await t.step('контролен пример: 600 г от пакет 500 г за 2,00 → 2,40 използвано и 4,00 за покупка; на порция 0,60; сумата е междинна', async () => {
  await fill(BEANS, { qty: '500', price: '2,00', shop: 'Пробен магазин' });
  eq(await sum('used-EUR'), '2,40 €'); eq(await sum('buy-EUR'), '4,00 €'); eq(await sum('portion-EUR'), '0,60 €');
  const s = await txt('[data-cost-body]'); ok(/Известна междинна сума/.test(s) && /Без цена в сметката/.test(s) && /2 опаковки: 4,00 €/.test(s) && /Пробен магазин/.test(s), s);
  eq((await saved()).prices[BEANS].cents, 200);
});
await t.step('порции 4 → 6 → 4; след презареждане цената остава; ръчна корекция и налично количество', async () => {
  await L('[data-plus]').click(); await L('[data-plus]').click(); eq(await sum('used-EUR'), '3,60 €'); eq(await sum('portion-EUR'), '0,60 €');
  await L('[data-reset]').click(); eq(await sum('used-EUR'), '2,40 €');
  await t.go(bg(Y)); await open(); eq(await sum('used-EUR'), '2,40 €');
  await fill(BEANS, { price: '2,50', have: '200' }); eq(await sum('used-EUR'), '3,00 €'); eq(await sum('buy-EUR'), '2,50 €'); ok(/имате 200 г/.test(await row(BEANS).textContent()));
});
await t.step('изтекла цена не се ползва и това се казва', async () => {
  await fill(BEANS, { date: '2020-01-01', until: '2020-01-31' }); eq(await row(BEANS).getAttribute('data-cost-state'), 'expired'); eq(await L('[data-cost] [data-sum]').count(), 0); ok(/не се ползва/.test(await row(BEANS).textContent()));
  await fill(BEANS, { date: '2026-12-01', until: '', price: '2,00', have: '' }); eq(await sum('used-EUR'), '2,40 €');
});
let other;
await t.step('две валути: отделни суми и без обща', async () => {
  other = await L('[data-cost] [data-missing] .cost-row:has(button)').first().getAttribute('data-key');
  await fill(other, { qty: '1000', price: '3', cur: 'BGN' }); ok(/различни валути/.test(await txt('[data-cost-body]'))); eq(await sum('used-EUR'), '2,40 €'); ok(await L('[data-cost] [data-sum="used-BGN"]').count() === 1); eq(await L('[data-cost] [data-sum^="portion"]').count(), 0);
});
await t.step('T03: замяна → цената не се пренася на заместителя; връщане → точно първоначалните суми', async () => {
  const before = await txt('[data-cost-body]');
  await L('[data-ing]').nth(5).locator('.swap-btn').first().click(); await L('[data-swap-dialog][open]').waitFor(); await L('[data-swap-use]').click(); await L('.is-swapped').waitFor(); await open();
  ok((await L('[data-cost] [data-missing]').textContent()).includes('зехтин'), 'заместителят е сред липсващите');
  await L('[data-ing]').nth(5).locator('.swap-actions button:visible').last().click(); await P().waitForFunction(() => !document.querySelector('.is-swapped')); eq(await txt('[data-cost-body]'), before);
});
await t.step('английски: същите суми, без български в бутоните и надписите', async () => {
  await t.go(en(Y)); await open(); eq(await sum('used-EUR'), '€2.40'); eq(await sum('buy-EUR'), '€4.00'); ok(!/Цен|опаковк|Без цена/.test(await txt('[data-cost-body]')));
});
await t.step('списък „Общо“: същата цена, две партиди се събират преди закръгляне към опаковки', async () => {
  await t.go(bg(Y)); await L('[data-add-list]').click(); await P().waitForFunction(() => localStorage.getItem('shopping-list'));
  await P().waitForFunction(() => /добавени/.test(document.querySelector('[data-tools-status]').textContent)); await L('[data-add-list]').click(); // второ натискане: вече е в списъка, предлага се още една партида
  await L('[data-add-batch]:not([hidden])').click(); await P().waitForFunction(() => JSON.parse(localStorage.getItem('shopping-list')).length === 2);
  await t.go('/bg/spisak/'); await L('[data-view-btn="total"]').click(); await open();
  // 2 × 600 г = 1200 г → 3 пакета по 500 г за 2,00; използвани 4,80
  eq(await sum('used-EUR'), '4,80 €'); eq(await sum('buy-EUR'), '6,00 €'); eq(await L('[data-cost] [data-sum^="portion"]').count(), 0);
  eq(await L('[data-status]').count(), 1, 'съобщенията на списъка имат един ред; блокът с цени не ползва неговия атрибут');
});
await t.step('износ, изтриване с потвърждение, внос; повреден файл не променя нищо', async () => {
  const kept = await saved(), [dl] = await Promise.all([P().waitForEvent('download'), L('[data-cost-export]').click()]);
  const file = JSON.parse(fs.readFileSync(await dl.path(), 'utf8')); eq(file, kept);
  await L('[data-cost-clear]').click(); ok((await saved()) !== null, 'първото натискане само пита'); await L('[data-cost-clear]').click(); eq(await saved(), null);
  const input = L('[data-cost] input[type=file]');
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{лошо') }); await P().waitForFunction(() => /повреден/.test(document.querySelector('[data-cost-status]').textContent)); eq(await saved(), null);
  await input.setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) }); await L('[data-cost] [data-sum="used-EUR"]').waitFor(); eq(await saved(), kept);
});
await t.step('повреден запис: блокът работи и го казва', async () => {
  await P().evaluate(() => localStorage.setItem('prices', '{"v":1,"prices":{"a|g":{"qty":-1}},"have":{}}')); await t.go(bg(Y)); await open(); ok(/повредени/.test(await txt('[data-cost-body]')));
});
await t.step('320–1440 px, двете теми, намалено движение: без превъртане, без удебелен текст, копчета ≥ 44 px', async () => {
  await P().evaluate(() => localStorage.clear()); await t.go(bg(Y)); await open(); await fill(BEANS, { qty: '500', price: '2' });
  for (const [w, theme] of [[320, 'light'], [390, 'dark'], [768, 'light'], [1024, 'dark'], [1440, 'light']]) {
    await P().setViewportSize({ width: w, height: 900 }); await P().emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' }); await t.go(bg(Y)); await open(); await L('[data-nutri] > summary').click();
    eq(await P().evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${w}`); eq(await L('[data-cost]').evaluate((e) => e.scrollWidth - e.clientWidth), 0, `блок ${w}`);
    const b = await row(BEANS).locator('button').boundingBox(); ok(b.height >= 44 && b.width >= 44, `${w}: ${b.width}×${b.height}`);
    ok(await L('[data-cost] *').evaluateAll((x) => x.every((e) => Number(getComputedStyle(e).fontWeight) <= 400)), `удебелен текст ${w}`);
    if ([390, 1440].includes(w)) { await L('[data-nutri]').scrollIntoViewIfNeeded(); await t.shot(`panels-${w}`); }
    await row(BEANS).locator('button').click(); eq(await L('.cost-dialog').evaluate((d) => d.scrollWidth - d.clientWidth), 0, `прозорец ${w}`); if (w === 390) await t.shot('dialog-390'); await P().keyboard.press('Escape');
  }
});
await t.step('axe: без сериозни нарушения – блок и прозорец, BG и EN', async () => {
  for (const [u, theme] of [[bg(Y), 'light'], [en(Y), 'dark']]) { await P().setViewportSize({ width: 390, height: 844 }); await P().emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' }); await t.go(u); await open(); await P().evaluate(axe);
    const run = (s) => P().evaluate(async (x) => (await axe.run(x, { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`), s);
    eq(await run('.ingredients'), [], u); await row(BEANS).locator('button').click(); eq(await run('.cost-dialog'), [], `${u} прозорец`); await P().keyboard.press('Escape'); }
});
await t.end();
