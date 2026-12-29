// F03 „Обединен списък“: стари записи, истински рецепти, порции, партиди, ръчни редове, купено/остава, копиране, споделяне, печат, два раздела, без хранилище, достъпност.
import { BASE, BROWSER, eq, ok, start } from './lib.mjs';
import { createRequire } from 'node:module'; import fs from 'node:fs';
const AXE = (() => { for (const p of ['axe-core/axe.min.js']) { try { return fs.readFileSync(createRequire(import.meta.url).resolve(p), 'utf8'); } catch { /* */ } } return null; })();
const T = 'domashni-galushki-s-magdanoz', L = '/bg/spisak/', EN = '/en/shopping-list/';
const t = await start('f03-shopping', { bypassCSP: false });
const P = () => t.page, txt = async (s) => (await P().locator(s).first().innerText()).trim(), vis = (s) => P().locator(s).first().isVisible();
const apis = []; const watch = (p) => p.on('request', (r) => { if (new URL(r.url()).pathname.startsWith('/api/')) apis.push(new URL(r.url()).pathname); });
watch(P());
const get = (k) => P().evaluate((x) => JSON.parse(localStorage.getItem(x)), k);
const set = (o) => P().evaluate((x) => { localStorage.removeItem('shopping-list'); localStorage.removeItem('shopping-checked'); localStorage.removeItem('shopping-extra'); for (const [k, v] of Object.entries(x)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, o);
const view = (v) => P().locator(`[data-view-btn="${v}"]`).click();
const total = () => P().locator('[data-rows] .shop-row').evaluateAll((l) => l.map((n) => [n.querySelector('.shop-name').textContent, n.querySelector('.shop-qty')?.textContent].filter(Boolean).join(' ')));
const row = (name) => P().locator('[data-rows] .shop-row').filter({ has: P().locator('.shop-name', { hasText: new RegExp(`^${name}`) }) }).first();
const openRow = async (name) => { const b = row(name).locator('.shop-toggle'); if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click(); };
const status = () => txt('[data-status]');
const axe = async (name) => { if (!AXE) throw new Error('няма axe-core'); await P().evaluate(AXE); const bad = await P().evaluate(async () => (await axe.run('main', { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`)); eq(bad, [], `axe ${name}`); };
const OLD = [{ slug: T, title: 'Галушки', servings: 4, items: ['200 г масло', '750 мл прясно мляко', '3 яйца', 'сол на вкус', '2–3 скилидки чесън'] },
  { slug: 'agneshki-kar-s-bilkova-korichka', servings: 4, titles: { bg: 'Агнешки кар', en: 'Rack of lamb' }, items: ['0,3 кг масло', '0,5 л прясно мляко', '4 яйца'], itemsByLang: { bg: ['0,3 кг масло', '0,5 л прясно мляко', '4 яйца'], en: ['0.3 kg butter', '0.5 L milk', '4 eggs'] }, raw: [{ n: 'масло', e: 'butter', a: 0.3, u: 'кг' }, { n: 'прясно мляко', e: 'milk', a: 0.5, u: 'л' }, { n: 'яйца', e: 'eggs', a: 4 }], at: 5 }];

await t.go(L);
await t.step('празен списък: съобщение, действията са изключени, ръчен ред може да се добави', async () => { ok(await vis('[data-empty]')); ok(await P().locator('[data-copy-all]').isDisabled()); ok(await vis('#shop-new')); });
await t.step('стари записи: нищо не се губи; 500 г, 1,25 л и 7 яйца; отметката по текст важи', async () => {
  await set({ 'shopping-list': OLD, 'shopping-checked': [`${T}::сол на вкус`] }); await t.go(L);
  eq(await P().locator('.shop-list section').count(), 2); eq(await P().locator('.shop-list .ing-text').count(), 8); eq(await P().locator('.shop-list .ing-check:checked').count(), 1);
  await view('total'); const r = await total(); for (const x of ['масло 500 г', 'прясно мляко 1,25 л', 'яйца 7 бр.', 'сол на вкус', '2–3 скилидки чесън']) ok(r.includes(x), `${x} липсва в ${r}`); eq(r.length, 5);
  ok(await row('сол').locator('.ing-check').isChecked());
  await t.go(EN); ok(await vis('[data-rows]'), 'изгледът се помни'); const e = await total(); for (const x of ['butter 500 g', 'milk 1.25 L', 'eggs 7']) ok(e.includes(x), `${x} липсва в ${e}`);
});
await t.step('произход и дял на всяка рецепта; махане на една запазва другата и ръчния ред', async () => {
  await t.go(L); await P().locator('#shop-new').fill('Кафе'); await P().keyboard.press('Enter'); ok((await total()).includes('Кафе')); eq(await P().evaluate(() => document.activeElement.id), 'shop-new');
  await openRow('масло'); eq(await row('масло').locator('.shop-parts li').allInnerTexts(), ['Галушки: 200 г', 'Агнешки кар: 300 г']);
  await view('recipes'); await P().locator(`.shop-list section[data-batch="${T}"] .link-btn`).last().click(); await view('total'); eq((await total()).sort(), ['Кафе', 'масло 300 г', 'прясно мляко 500 мл', 'яйца 4 бр.'].sort());
});
await t.step('„Отмени“ връща премахнатата рецепта с отметката', async () => {
  await view('recipes'); await P().locator('.shop-list section[data-batch="agneshki-kar-s-bilkova-korichka"] .link-btn').last().click(); eq(await P().locator('.shop-list section[data-batch]').count(), 0); ok(/премахната/.test(await status()));
  await P().locator('[data-undo]').click(); eq(await P().locator('.shop-list section[data-batch]').count(), 1); ok(!(await vis('[data-undo]')));
});
let lines4 = [];
await t.step('истинска рецепта: добавяне, повторен клик без дублиране, порции 4 → 6 → 4', async () => {
  await set({}); await t.go(`/bg/recepti/${T}/`); const add = P().locator('[data-add-list]'), msg = () => txt('[data-tools-status]'); ok(!(await vis('[data-add-batch]')));
  await add.dblclick(); await P().waitForFunction(() => /добавени|вече е в списъка/.test(document.querySelector('[data-tools-status]').textContent)); eq((await get('shopping-list')).length, 1); lines4 = (await get('shopping-list'))[0].items; eq(await P().locator('[data-nav-count="shopping"]').first().textContent(), '1');
  await P().locator('[data-plus]').click(); await P().locator('[data-plus]').click(); await add.click(); await P().waitForFunction(() => /вече е в списъка/.test(document.querySelector('[data-tools-status]').textContent)); ok(/6 порции/.test(await msg()));
  let l = await get('shopping-list'); eq([l.length, l[0].servings], [1, 6]); ok(l[0].items[0].startsWith('450 г'), l[0].items[0]);
  await P().locator('[data-reset]').click(); await add.click(); await P().waitForFunction(() => /за 4 порции/.test(document.querySelector('[data-tools-status]').textContent)); l = await get('shopping-list'); eq(l[0].items, lines4);
});
await t.step('нарочна втора партида: отделен запис, в „Общо“ количеството е двойно', async () => {
  await P().locator('[data-add-batch]').click(); await P().waitForFunction(() => /още една партида/i.test(document.querySelector('[data-tools-status]').textContent)); eq((await get('shopping-list')).map((e) => e.id ?? e.slug), [T, `${T}~2`]);
  await t.go(L); ok(/2\. партида/.test(await P().locator('.shop-list section').nth(1).innerText())); await view('total'); ok((await total()).includes('пшенично брашно 600 г'), String(await total())); await view('recipes'); await P().locator('.shop-list section').nth(1).locator('.link-btn').last().click(); eq((await get('shopping-list')).length, 1);
});
await t.step('порции в списъка 4 → 6 → 4 без натрупано закръгляне', async () => {
  for (const b of ['more', 'more']) await P().locator(`[data-f="${b}:${T}"]`).click(); eq(await txt('.shop-scale p'), 'За 6 порции'); eq(await P().evaluate(() => document.activeElement.dataset.f), `more:${T}`);
  for (const b of ['less', 'less']) await P().locator(`[data-f="${b}:${T}"]`).click(); eq((await get('shopping-list'))[0].items, lines4);
});
await t.step('купени 300 г, после трябват 450: остават 150', async () => {
  await view('total'); await row('пшенично брашно').locator('.ing-check').check(); await view('recipes'); ok(await P().locator('.shop-list .ing-check').first().isChecked());
  for (const b of ['more', 'more']) await P().locator(`[data-f="${b}:${T}"]`).click(); ok(/Купени 300 г, остават 150 г/.test(await P().locator('.shop-list li').first().innerText())); await view('total');
  ok(!(await row('пшенично брашно').locator('.ing-check').isChecked())); eq(await row('пшенично брашно').locator('.shop-left').innerText(), 'Купени 300 г, остават 150 г'); await t.shot('total');
  await P().reload(); eq(await row('пшенично брашно').locator('.shop-left').innerText(), 'Купени 300 г, остават 150 г');
});
await t.step('поправен ред, връщане; скриване, „Покажи отново“; ръчен ред: поправка, отметка, изтриване, отмяна', async () => {
  await openRow('пшенично брашно'); await row('пшенично брашно').locator('[data-f^="edit:"]').click(); eq(await P().evaluate(() => document.activeElement.type), 'text'); await P().keyboard.press('ControlOrMeta+a'); await P().keyboard.type('Козе брашно <b>2</b>'); await P().keyboard.press('Enter');
  ok(/По рецептите: пшенично брашно – 450 г/.test(await row('Козе').innerText())); await row('Козе').getByText('Върни както е в рецептите').click(); ok((await total()).includes('пшенично брашно 450 г'));
  const n = (await total()).length; await openRow('пшенично брашно'); await row('пшенично брашно').locator('[data-f^="hide:"]').click(); eq((await total()).length, n - 1); await P().locator('[data-hidden-rows] summary').click(); await P().locator('[data-hidden-rows] .link-btn').click(); eq((await total()).length, n);
  await P().locator('#shop-new').fill('Салфетки'); await P().keyboard.press('Enter'); await P().locator('#shop-new').fill('салфетки'); await P().keyboard.press('Enter'); eq((await total()).filter((x) => /салфетки/i.test(x)).length, 1);
  await row('Салфетки').locator('.ing-check').check(); await openRow('Салфетки'); await row('Салфетки').locator('[data-f^="del:"]').click(); eq((await total()).filter((x) => /Салфетки/.test(x)).length, 0); await P().locator('[data-undo]').click(); ok(await row('Салфетки').locator('.ing-check').isChecked());
});
await t.step('копиране и споделяне: само некупеното, с остатъка; без споделяне – копие', async () => {
  await P().evaluate(() => { window.__c = []; window.__s = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (x) => { window.__c.push(x); } } }); Object.defineProperty(navigator, 'share', { configurable: true, value: async (x) => { window.__s.push(x); } }); });
  await P().locator('[data-copy-all]').click(); await P().waitForFunction(() => window.__c.length === 1); const c = await P().evaluate(() => window.__c[0]); ok(/^Списък за пазаруване\n\n/.test(c) && c.includes('• пшенично брашно – 150 г') && !c.includes('Салфетки'), c); eq(await status(), 'Списъкът е копиран.');
  await P().locator('[data-share]').click(); await P().waitForFunction(() => window.__s.length === 1); eq(await P().evaluate(() => window.__s[0].text), c);
  await P().evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); }); await P().locator('[data-share]').click(); await P().waitForFunction(() => window.__c.length === 2); ok(/няма споделяне/.test(await status()));
});
await t.step('печат: само списъкът, с квадратчета и кирилица', async () => {
  await P().emulateMedia({ media: 'print' }); for (const s of ['.seg', '.shop-actions', '.shop-add', '.shop-toggle', '.site-header', '.shop-status']) ok(!(await vis(s)), `${s} се печата`); ok(await vis('.shop-total .ing-check')); ok(/пшенично брашно/.test(await P().locator('.shop-total').innerText()));
  if (BROWSER === 'chromium') { const pdf = await P().pdf({ format: 'A4' }); ok(pdf.length > 5000 && pdf.includes('/ToUnicode'), 'PDF без текст'); fs.writeFileSync(`${process.env.OUT}/list.pdf`, pdf); }
  await P().emulateMedia({ media: 'screen' });
});
await t.step('два раздела: промяна в единия се вижда в другия и не връща старо състояние', async () => {
  const a = P(), b = await t.context.newPage(); await b.goto(BASE + L); await b.locator('#shop-new').fill('Лед'); await b.keyboard.press('Enter'); await a.waitForFunction(() => /Лед/.test(document.querySelector('[data-rows]').textContent));
  await a.locator('#shop-new').fill('Свещи'); await a.keyboard.press('Enter'); await b.waitForFunction(() => /Свещи/.test(document.querySelector('[data-rows]').textContent)); ok(/Лед/.test(await b.locator('[data-rows]').innerText())); await b.close();
});
await t.step('клавиатура: превключвател, отметка с интервал и подробности с Enter; фокусът остава', async () => {
  await P().locator('[data-view-btn="recipes"]').focus(); await P().keyboard.press('Enter'); ok(await vis('[data-list] section')); await P().locator('[data-view-btn="total"]').focus(); await P().keyboard.press('Space');
  const c = P().locator('[data-rows] .ing-check').first(), f = await c.getAttribute('data-f'), was = await c.isChecked(); await c.focus(); await P().keyboard.press('Space'); eq(await P().evaluate(() => document.activeElement.dataset.f), f); ok((await P().locator('[data-rows] .ing-check').first().isChecked()) !== was);
  const o = P().locator('[data-rows] .shop-toggle').first(); await o.focus(); await P().keyboard.press('Enter'); ok(await P().locator('[data-rows] .shop-panel').first().isVisible()); eq(await P().evaluate(() => document.activeElement.className), 'shop-toggle');
});
await t.step('достъпност (axe): двата изгледа, светла и тъмна тема', async () => { for (const th of ['light', 'dark']) { await P().evaluate((x) => { document.documentElement.dataset.theme = x; }, th); await P().waitForTimeout(500); for (const v of ['recipes', 'total']) { await view(v); await P().waitForTimeout(400); await axe(`${v} ${th}`); } } await P().evaluate(() => { document.documentElement.dataset.theme = 'light'; }); });
await t.step('320–1440 px: без хоризонтално превъртане, цели ≥ 44 px, без удебелен текст', async () => {
  for (const w of [320, 390, 768, 1024, 1440]) { await P().setViewportSize({ width: w, height: 844 }); for (const v of ['recipes', 'total']) { await view(v); const r = await P().evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('.seg button, .shop-toggle, .shop-area button, .shop-area input[type=text], .shop-actions button')].filter((n) => n.offsetParent && n.getBoundingClientRect().height < 43.5).map((n) => n.className), bold: [...document.querySelectorAll('.shop-area *, .seg *')].filter((n) => Number(getComputedStyle(n).fontWeight) > 400).length })); eq(r, { over: 0, small: [], bold: 0 }, `${w} ${v}`); if (w === 390) await t.shot(`phone-${v}`, { fullPage: true }); } }
  await P().setViewportSize({ width: 1280, height: 900 }); await t.shot('desktop', { fullPage: true });
});
await t.step('английски: без кирилица в общия списък; рецептата води към английската страница', async () => { await t.go(EN); await view('total'); const m = await P().locator('.shop-total, .seg, .shop-actions').allInnerTexts(); ok(!/[Ѐ-ӿ]/.test(m.join(' ').replace(/Кафе|Салфетки|Лед|Свещи/g, '')), m.join(' ').slice(0, 300)); await view('recipes'); eq(await P().locator('.shop-list h2 a').first().getAttribute('href'), `/en/recipes/${T}/`); });
await t.step('гост: никакви заявки към сървъра от списъка', async () => { apis.length = 0; await t.go(L); await P().locator('#shop-new').fill('Хляб'); await P().keyboard.press('Enter'); await P().waitForTimeout(1500); eq(apis, []); });
await t.step('изчистване: пита, изчиства всичко и може да се отмени', async () => { const n = (await get('shopping-list')).length; P().once('dialog', (d) => d.accept()); await P().locator('[data-clear]').click(); ok(await vis('[data-empty]')); eq(await get('shopping-list'), []); await P().locator('[data-undo]').click(); eq((await get('shopping-list')).length, n); await view('total'); ok((await total()).includes('Хляб')); });
await t.step('повредени записи не спират страницата', async () => { for (const bad of [{ 'shopping-list': '{лошо', 'shopping-checked': '7', 'shopping-extra': '[]' }, { 'shopping-list': [null, 5, { slug: T }, { slug: 'x', items: 'не', lines: 3, raw: [null] }, OLD[0]], 'shopping-checked': [1, null], 'shopping-extra': { m: { a: 3, b: { t: { x: 1 } } }, e: null } }]) { await set(bad); for (const v of ['recipes', 'total']) { await t.go(L); await view(v); ok(await vis('#shop-new')); } } ok((await total()).includes('масло 200 г')); });
await t.step('без хранилище: рецептата казва, че не е записано; списъкът работи до затваряне', async () => {
  const ctx = t.context, p = await ctx.newPage(); await p.addInitScript(() => { Storage.prototype.setItem = function () { throw new DOMException('пълно', 'QuotaExceededError'); }; });
  await p.goto(`${BASE}/bg/recepti/${T}/`); await p.locator('[data-add-list]').click(); await p.waitForFunction(() => /не може да бъде запазен/.test(document.querySelector('[data-tools-status]').textContent)); eq(await p.locator('.list-actions .confirm-mark').count(), 0);
  await p.goto(BASE + L); await p.locator('#shop-new').fill('Пробен ред'); await p.keyboard.press('Enter'); ok(/Пробен ред/.test(await p.locator('.shop-area').innerText())); ok(/не позволява запис/.test(await p.locator('[data-status]').innerText())); await p.close();
});
await t.step('дълга дума без интервали не излиза от екрана на 320 px; текстът не обещава „без сървър“', async () => {
  await P().setViewportSize({ width: 320, height: 800 }); await set({ 'shopping-list': [{ slug: T, title: 'Щ'.repeat(40), servings: 4, items: ['200 г масло', `1 ${'Ж'.repeat(40)}`] }] }); await t.go(L);
  for (const v of ['recipes', 'total']) { await view(v); eq(await P().evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, v); }
  ok(/синхронизация/.test(await txt('.page-head'))); ok(!/без сървър/.test(await txt('.page-head'))); await P().setViewportSize({ width: 1280, height: 900 });
});
await t.step('без връзка: страницата на рецептата казва, че списъкът не е променен', async () => { await set({}); await t.go(`/bg/recepti/${T}/`); await t.context.setOffline(true); await P().locator('[data-add-list]').click(); await P().waitForFunction(() => document.querySelector('[data-tools-status]').textContent.trim()); const m = await txt('[data-tools-status]'), n = (await get('shopping-list'))?.length ?? 0; await t.context.setOffline(false); ok(n ? /добавени/.test(m) : /Няма връзка/.test(m), m); });
await t.end();
