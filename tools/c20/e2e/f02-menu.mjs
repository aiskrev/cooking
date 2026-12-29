// F02 „Седмично меню“: добавяне (меню, рецепта, любими, търсене, изненада), всички действия с бутони и с влачене, остатъци, подбор,
// списък за пазаруване без дубликати, цена и бюджет, печат/PDF, повреден запис, без хранилище, клавиатура, размери, теми, axe.
import { BASE, BROWSER, OUT, eq, ok, start } from './lib.mjs';
import { createRequire } from 'node:module'; import fs from 'node:fs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('f02-menu', { bypassCSP: false });
const P = () => t.page, loc = (s, o) => P().locator(s, o), txt = async (s) => (await loc(s).first().innerText()).trim();
const URL_BG = '/bg/sedmichno-menyu/';
const menu = () => P().evaluate(() => JSON.parse(localStorage.getItem('week-menu') ?? 'null'));
const slots = async () => (await menu())?.slots ?? {};
const list = () => P().evaluate(() => JSON.parse(localStorage.getItem('shopping-list') ?? '[]').filter((e) => e.id?.startsWith('menu:')).map((e) => ({ id: e.id, slug: e.slug, s: e.servings })).sort((a, b) => (a.id < b.id ? -1 : 1)));
const slot = (k) => loc(`[data-mn-slot="${k}"]`);
const act = async (k, name, to) => { const d = slot(k).locator('details'); if (!(await d.evaluate((x) => x.open))) await d.locator('summary').click(); if (to) await slot(k).locator('select').selectOption(to); await slot(k).locator(`[data-mn-f="${name}:${k}"]`).click(); };
const status = () => txt('[data-mn-status]');
const ready = async () => { await loc('[data-mn-days] .mn-day').first().waitFor(); await P().waitForFunction(() => ![...document.querySelectorAll('.mn-title')].some((x) => x.textContent === '…')); };
const open = async (u = URL_BG) => { await t.go(u); await ready(); };
const seed = async (entries, extra = {}) => { await P().evaluate(([s, e]) => localStorage.setItem('week-menu', JSON.stringify({ v: 1, start: 1, extra: 0, people: { breakfast: 2, lunch: 2, dinner: 2, extra: 2 }, sent: {}, ...e, slots: s })), [entries, extra]); await P().reload(); await ready(); };
const axe = async (sel, n) => { await P().evaluate(AXE); eq(await P().evaluate(async (s) => (await axe.run(s, { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((x) => x.target).join(' | ')}`), sel), [], `axe ${n}`); };
let K, recipes, A, B, C;
const week = (from) => Array.from({ length: 7 }, (_, i) => new Date(Date.parse(from) + i * 86400000).toISOString().slice(0, 10));
const W1 = week('2026-12-28'), W2 = week('2027-01-04');

await P().clock.setFixedTime(new Date('2026-12-28T10:00:00+02:00'));
await t.step('празно меню: седем дни от понеделник, обяд и вечеря и закуска, noindex', async () => {
  await open(); eq(await loc('.mn-day').count(), 7); eq(await loc('.mn-day').first().getAttribute('data-mn-date'), W1[0]); eq(await loc('.mn-day').first().locator('.mn-slot').count(), 3);
  ok(/28 декември.*3 януари 2027/.test(await txt('[data-mn-week]')), await txt('[data-mn-week]')); eq(await loc('meta[name="robots"]').getAttribute('content'), 'noindex, nofollow'); ok(await loc('[data-mn-send]').isDisabled());
  K = await P().evaluate(async () => (await fetch('/bg/kitchen.json')).json()); recipes = new Map(K.recipes.map((r) => [r.i, r]));
  const full = K.recipes.filter((r) => r.f.dish.some((d) => d === 'mains' || d === 'soups') && r.l.every((l) => !l || l[1] > 0)); ok(full.length >= 2, 'две рецепти с всички количества'); [A, B] = full; C = K.recipes.find((r) => r.f.dish.includes('desserts'));
});
await t.step('начален ден неделя и смяна на седмица през месец и година', async () => {
  await loc('[data-mn-start]').selectOption('0'); eq(await loc('.mn-day').first().getAttribute('data-mn-date'), '2026-12-27'); await loc('[data-mn-start]').selectOption('1'); eq(await loc('.mn-day').first().getAttribute('data-mn-date'), W1[0]);
  await loc('[data-mn-next]').click(); eq(await loc('.mn-day').first().getAttribute('data-mn-date'), W2[0]); await loc('[data-mn-prev]').click(); await loc('[data-mn-prev]').click(); eq(await loc('.mn-day').first().getAttribute('data-mn-date'), '2026-12-21'); await loc('[data-mn-this]').click(); eq(await loc('.mn-day').first().getAttribute('data-mn-date'), W1[0]);
});
await t.step('добавяне от менюто само с клавиатура: търсене, избор, фокус и съобщение', async () => {
  const k = `${W1[0]}.lunch`, b = slot(k).locator('.mn-add'); await b.focus(); await P().keyboard.press('Enter'); await loc('[data-mn-picker][open]').waitFor(); await P().keyboard.type(A.n.split(' ').slice(0, 3).join(' '));
  const pick = loc(`[data-mn-f="pick:${A.i}"]`); await pick.waitFor(); await pick.focus(); await P().keyboard.press('Enter');
  eq((await slots())[k], { r: A.i, n: 2 }); ok((await status()).includes('е добавено')); eq(await P().evaluate(() => document.activeElement?.getAttribute('data-mn-f')), `actions:${k}`);
});
await t.step('добавяне от страницата на рецептата; заета позиция се заменя само изрично, заключена – никак', async () => {
  await t.go(B.u); await loc('.recipe-head [data-menu-open]').click(); const box = loc('dialog[data-mn-adder]'); await box.waitFor();
  await box.locator('select[name="day"]').selectOption(W1[0]); await box.locator('select[name="meal"]').selectOption('lunch'); await box.locator('button[type="submit"]').click(); await box.locator('[role="status"]', { hasText: 'вече е' }).waitFor(); eq((await slots())[`${W1[0]}.lunch`].r, A.i);
  await box.locator('select[name="meal"]').selectOption('dinner'); await box.locator('input[name="people"]').fill('4'); await box.locator('button[type="submit"]').click(); await box.locator('[role="status"]', { hasText: 'Добавено' }).waitFor(); eq((await slots())[`${W1[0]}.dinner`], { r: B.i, n: 4 });
  await box.locator('select[name="meal"]').selectOption('lunch'); await box.locator('button[type="submit"]').click(); await box.locator('button[type="submit"]', { hasText: 'Замени' }).click(); await box.locator('[role="status"]', { hasText: 'Добавено' }).waitFor(); eq((await slots())[`${W1[0]}.lunch`].r, B.i);
  await P().keyboard.press('Escape'); await box.waitFor({ state: 'detached' });
});
await t.step('добавяне от любими и от резултатите в търсенето', async () => {
  await P().evaluate((id) => localStorage.setItem('favorites', JSON.stringify([id])), C.i); await t.go('/bg/lyubimi/'); await loc(`[data-fav-item]:not([hidden]) [data-menu-open="${C.i}"]`).click();
  const box = loc('dialog[data-mn-adder]'); await box.locator('select[name="day"]').selectOption(W1[1]); await box.locator('select[name="meal"]').selectOption('extra'); await box.locator('button[type="submit"]').click(); await box.locator('[role="status"]', { hasText: 'Добавено' }).waitFor(); eq((await slots())[`${W1[1]}.extra`].r, C.i); eq((await menu()).extra, 1);
  await t.go(`/bg/tursene/?q=${encodeURIComponent(A.n)}`); const b = loc(`#search-results [data-menu-open="${A.i}"]`); await b.first().waitFor(); await b.first().click(); await box.locator('select[name="day"]').selectOption(W1[1]); await box.locator('select[name="meal"]').selectOption('lunch'); await box.locator('button[type="submit"]').click(); await box.locator('[role="status"]', { hasText: 'Добавено' }).waitFor(); eq((await slots())[`${W1[1]}.lunch`].r, A.i);
});
await t.step('преместване, копиране, размяна, премахване и отмяна с бутони', async () => {
  const a = `${W1[0]}.lunch`, b = `${W1[2]}.dinner`, c = `${W1[3]}.lunch`; await open();
  await act(a, 'move', b); eq((await slots())[b].r, B.i); eq((await slots())[a], undefined); ok((await status()).includes('преместено'));
  await act(b, 'copy', c); eq((await slots())[c].r, B.i); await act(c, 'move', b); ok(/вече има ястие/.test(await status())); eq((await slots())[c].r, B.i);
  await act(c, 'swap', `${W1[1]}.lunch`); eq([(await slots())[c].r, (await slots())[`${W1[1]}.lunch`].r], [A.i, B.i]);
  await act(c, 'remove'); eq((await slots())[c], undefined); await loc('[data-mn-undo]').click(); eq((await slots())[c].r, A.i); ok(/отменена/.test(await status()));
});
await t.step('заключената позиция не се мести, маха или променя', async () => {
  const k = `${W1[3]}.lunch`; await act(k, 'lock'); eq((await slots())[k].lock, 1); ok(await slot(k).locator('.mn-lock').isVisible()); ok(await slot(k).locator('.round-btn').first().isDisabled());
  await act(k, 'remove'); ok(/заключена/.test(await status())); await act(k, 'move', `${W1[4]}.lunch`); eq((await slots())[k].r, A.i); eq(await slot(k).getAttribute('draggable'), null);
});
await t.step('влачене на компютър: преместване и размяна', async () => {
  await P().setViewportSize({ width: 1280, height: 2200 }); const from = `${W1[2]}.dinner`, to = `${W1[4]}.dinner`; await slot(from).dragTo(slot(to), { sourcePosition: { x: 12, y: 8 }, targetPosition: { x: 12, y: 8 } }); eq((await slots())[to]?.r, B.i); eq((await slots())[from], undefined);
  await slot(to).dragTo(slot(`${W1[1]}.lunch`), { sourcePosition: { x: 12, y: 8 }, targetPosition: { x: 12, y: 8 } }); eq([(await slots())[to].r, (await slots())[`${W1[1]}.lunch`].r], [B.i, B.i]); await P().setViewportSize({ width: 1280, height: 900 });
});
await t.step('различни порции в два дни и остатъци, които се готвят веднъж', async () => {
  await seed({ [`${W1[0]}.dinner`]: { r: A.i, n: 2 }, [`${W1[1]}.dinner`]: { r: B.i, n: 2 } });
  for (let i = 0; i < 4; i++) await slot(`${W1[1]}.dinner`).locator(`[data-mn-f="more:${W1[1]}.dinner"]`).click(); eq((await slots())[`${W1[1]}.dinner`].n, 6);
  await act(`${W1[0]}.dinner`, 'leftover', `${W1[2]}.lunch`); eq((await slots())[`${W1[2]}.lunch`].from, `${W1[0]}.dinner`); ok(/Остатъци от/.test(await slot(`${W1[2]}.lunch`).innerText())); ok(/Пригответе за 4/.test(await slot(`${W1[0]}.dinner`).innerText()));
});
await t.step('към списъка: партида за всяко готвене, повторно изпращане без дубликати, промяна след изпращане', async () => {
  await loc('[data-mn-send]').click(); await loc('[data-mn-sendout]', { hasText: 'в списъка' }).waitFor();
  eq(await list(), [{ id: `menu:2026-W53:${W1[0]}.dinner`, slug: A.i, s: 4 }, { id: `menu:2026-W53:${W1[1]}.dinner`, slug: B.i, s: 6 }]);
  await loc('[data-mn-send]').click(); await P().waitForTimeout(500); eq((await list()).length, 2); eq(await loc('[data-mn-changed]').isVisible(), false);
  await act(`${W1[1]}.dinner`, 'remove'); ok(await loc('[data-mn-changed]').isVisible()); eq(await txt('[data-mn-send]'), 'Обнови списъка'); await loc('[data-mn-send]').click(); await loc('[data-mn-changed]').waitFor({ state: 'hidden' }); eq((await list()).map((x) => x.slug), [A.i]);
  await loc('[data-mn-next]').click(); eq(await txt('[data-mn-send]'), 'Добави в списъка за пазаруване'); await slot(`${W2[0]}.lunch`).locator('.mn-add').click(); await loc('[data-mn-fav]').check(); await loc(`[data-mn-f="pick:${C.i}"]`).click(); await loc('[data-mn-send]').click(); await loc('[data-mn-sendout]', { hasText: 'в списъка' }).waitFor();
  eq((await list()).map((x) => x.id), [`menu:2026-W53:${W1[0]}.dinner`, `menu:2027-W01:${W2[0]}.lunch`]); await loc('[data-mn-prev]').click();
});
await t.step('неделна седмица засяга две ISO седмици без загуба и дубликати', async () => {
  await loc('[data-mn-start]').selectOption('0'); await loc('[data-mn-send]').click(); await loc('[data-mn-sendout]', { hasText: /списък/ }).waitFor(); await P().waitForTimeout(500);
  eq((await list()).map((x) => x.id), [`menu:2026-W53:${W1[0]}.dinner`, `menu:2027-W01:${W2[0]}.lunch`]); await loc('[data-mn-start]').selectOption('1');
});
await t.step('общ списък и цена: без цени – казва го; с пълни цени – сума; бюджетът ги ползва', async () => {
  await seed({ [`${W1[0]}.dinner`]: { r: A.i, n: 2 } }); await loc('[data-mn-list]').click(); await loc('[data-mn-listbox] li').first().waitFor(); ok(/нямате въведени цени/i.test(await txt('[data-mn-costtext]')));
  await loc('[data-mn-gen] summary').click(); await loc('[name="budget"]').fill('100'); await loc('[data-mn-genform] button[type="submit"]').click(); await loc('[data-mn-genout]', { hasText: /Бюджетът не може.*въведени цени/ }).waitFor(); eq(Object.keys(await slots()).length, 1);
  await loc('[data-mn-send]').click(); await loc('[data-mn-sendout]', { hasText: 'списък' }).waitFor(); await t.go('/bg/spisak/'); await loc('[data-view-btn="total"]').click(); await loc('[data-cost] > summary').click(); await loc('[data-cost] .cost-row').first().waitFor();
  const keys = await loc('.cost-row').evaluateAll((l) => l.map((x) => x.getAttribute('data-key')));
  await P().evaluate((ks) => localStorage.setItem('prices', JSON.stringify({ v: 1, have: {}, prices: Object.fromEntries(ks.map((k) => [k, { qty: 1000000, unit: k.slice(k.lastIndexOf('|') + 1), cents: 100, cur: 'EUR', date: '2026-12-01' }])) })), keys);
  await open(); await loc('[data-mn-cost][data-mn-complete="true"]').waitFor(); ok(/Използвани продукти:.*€.*За купуване/.test(await txt('[data-mn-costtext]')), await txt('[data-mn-costtext]'));
  await loc('[data-mn-gen] summary').click(); await loc('[name="budget"]').fill('0,01'); await loc('[data-mn-genform] button[type="submit"]').click(); await loc('[data-mn-genout]', { hasText: /бюджет/i }).waitFor(); eq(Object.keys(await slots()).length, 1);
});
await t.step('неизтекли цени: изтекла цена спира бюджета и се посочва', async () => {
  await P().evaluate(() => { const s = JSON.parse(localStorage.getItem('prices')); const k = Object.keys(s.prices)[0]; s.prices[k].until = '2026-12-01'; localStorage.setItem('prices', JSON.stringify(s)); }); await open(); await loc('[data-mn-cost][data-mn-complete="false"]').waitFor(); ok(/изтекла цена/.test(await txt('[data-mn-costtext]')));
  await loc('[data-mn-gen] summary').click(); await loc('[name="budget"]').fill('100'); await loc('[data-mn-genform] button[type="submit"]').click(); await loc('[data-mn-genout]', { hasText: 'Бюджетът не може' }).waitFor(); await P().evaluate(() => localStorage.removeItem('prices'));
});
await t.step('подбор: само празните, заключената остава, без повторения, 14 хранения', async () => {
  await seed({ [`${W1[0]}.lunch`]: { r: A.i, n: 3, lock: 1 }, [`${W1[3]}.dinner`]: { r: B.i, n: 5 } });
  await loc('[data-mn-gen] summary').click(); await loc('[data-mn-genform] button[type="submit"]').click(); await loc('[data-mn-genout]', { hasText: 'Попълнихме' }).waitFor();
  const s = await slots(); eq(s[`${W1[0]}.lunch`], { r: A.i, n: 3, lock: 1 }); eq(s[`${W1[3]}.dinner`], { r: B.i, n: 5 }); eq(Object.keys(s).length, 14); eq(new Set(Object.values(s).map((x) => x.r)).size, 14);
  for (const v of Object.values(s)) ok(recipes.get(v.r).f.dish.some((d) => d === 'mains' || d === 'soups'), v.r);
  await loc('[data-mn-send]').click(); await loc('[data-mn-sendout]', { hasText: 'в списъка' }).waitFor(); eq((await list()).filter((x) => x.id.includes('W53')).length, 14); await loc('[data-mn-send]').click(); await P().waitForTimeout(600); eq((await list()).filter((x) => x.id.includes('W53')).length, 14);
});
await t.step('промяна, докато подборът или изпращането тече, не се губи; двойно натискане не пуска втори подбор', async () => {
  const a = `${W1[0]}.lunch`; await seed({ [a]: { r: A.i, n: 3 } });
  let hold; const wait = new Promise((r) => { hold = r; }); await P().route('**/bg/search.json', async (r) => { await wait; await r.continue(); });
  await loc('[data-mn-gen] summary').click(); const go = loc('[data-mn-genform] button[type="submit"]'); await go.click(); await go.click();
  await act(a, 'remove'); eq(Object.keys(await slots()).length, 0); hold(); await loc('[data-mn-genout]', { hasText: 'Попълнихме' }).waitFor(); await P().unroute('**/bg/search.json');
  const s = await slots(); eq(s[a], undefined, 'махнатото ястие не се връща'); eq(Object.keys(s).length, 13);
  let free; const until = new Promise((r) => { free = r; }); await P().route('**/kitchen/*.json', async (r) => { await until; await r.continue(); });
  await P().reload(); await ready(); await loc('[data-mn-send]').click(); const b = `${W1[1]}.dinner`; await act(b, 'remove'); free(); await loc('[data-mn-sendout]', { hasText: 'в списъка' }).waitFor(); await P().unroute('**/kitchen/*.json');
  eq((await slots())[b], undefined); ok(await loc('[data-mn-changed]').isVisible(), 'промяната след изпращането се брои за неизпратена');
});
await t.step('изключен продукт не се разхлабва; ограничаващото условие се назовава; непрочетена дума спира подбора', async () => {
  await seed({}); await loc('[data-mn-gen] summary').click(); const go = () => loc('[data-mn-genform] button[type="submit"]').click();
  await loc('[name="pref"]').fill('без лук'); await go(); await loc('[data-mn-genout]', { hasText: /Попълнихме|Не намерихме/ }).waitFor(); ok(/алергия/.test(await txt('[data-mn-genout]')));
  const lines = await P().evaluate(async () => { const s = await (await fetch('/bg/search.json')).json(); return Object.fromEntries(Object.entries(s.r).map(([id, v]) => [id, v[0].map((n) => s.l[n][0])])); });
  for (const v of Object.values(await slots())) ok(!lines[v.r].some((x) => /(?<![а-я])лук(?![а-я])|шалот/i.test(x.replace(/праз лук/gi, 'праз'))), v.r);
  await seed({}); await loc('[data-mn-gen] summary').click(); await loc('input[name="meal"][value="breakfast"]').check(); await loc('input[name="meal"][value="lunch"]').uncheck(); await loc('input[name="meal"][value="dinner"]').uncheck(); await loc('[name="pref"]').fill('без яйца, без мляко, без брашно'); await loc('[name="time"]').selectOption('20'); await go(); await loc('[data-mn-genout]', { hasText: 'Закуска:' }).waitFor();
  await loc('input[name="meal"][value="lunch"]').check(); const before = Object.keys(await slots()).length; await loc('[name="pref"]').fill('нещо съвсем цветно'); await go(); await loc('[data-mn-genout]', { hasText: 'Не разбрахме' }).waitFor(); eq(Object.keys(await slots()).length, before);
  await loc('[name="pref"]').fill(''); await loc('[name="time"]').selectOption(''); await loc('[name="pantry"]').check(); await go(); await loc('[data-mn-genout]', { hasText: 'Нямате записани' }).waitFor(); ok(await loc('[data-mn-pantrynone]').isVisible());
});
await t.step('печат и PDF: кирилица, порции и линкове, без бутоните', async () => {
  await seed({ [`${W1[0]}.lunch`]: { r: A.i, n: 2 }, [`${W1[5]}.dinner`]: { r: B.i, n: 6 } }); await P().evaluate(() => { window.print = () => { window.printed = true; }; }); await loc('[data-mn-print]').click(); await P().waitForFunction(() => window.printed);
  await P().emulateMedia({ media: 'print' }); const sheet = await txt('[data-mn-sheet]'); ok(sheet.includes(A.n) && sheet.includes(B.n) && /порции: 6/.test(sheet) && sheet.includes('Общ списък') && sheet.includes(B.u), sheet.slice(0, 300)); ok(!(await loc('[data-mn-send]').isVisible())); ok(!(await loc('.mn-days').isVisible()));
  if (BROWSER === 'chromium') { const pdf = await P().pdf({ path: `${OUT}/f02-menu.pdf`, format: 'A4' }); ok(pdf.length > 15000); ok(pdf.includes('/URI') && pdf.includes(B.u)); }
  await t.shot('f02-print', { fullPage: true }); await P().emulateMedia({ media: 'screen' });
});
await t.step('преглед по дни', async () => {
  await loc('[data-mn-view="day"]').click(); eq(await loc('.mn-day').count(), 1); await loc('[data-mn-day]').selectOption(W1[5]); ok((await txt('.mn-day')).includes(B.n)); await loc('[data-mn-view="week"]').click(); eq(await loc('.mn-day').count(), 7);
});
await t.step('T02: общ продукт в два дни – смяна на порциите във втория и изтриване на първия', async () => {
  const gram = (r) => new Map(r.l.filter((l) => l && l[1] > 0 && l[2] === 'g' && l[3]).map((l) => [l[0], l[1]]));
  let one, two, product;
  for (const a of K.recipes) { for (const b of K.recipes) { if (a === b) continue; const g = gram(a), h = gram(b), p = [...g.keys()].find((k) => h.has(k) && b.l.filter((l) => l && l[0] === k).length === 1); if (p !== undefined) { one = a; two = b; product = p; break; } } if (one) break; }
  ok(one, 'две рецепти с общ продукт в грамове');
  await P().evaluate(() => localStorage.clear()); await P().reload(); await ready(); await seed({ [`${W1[0]}.dinner`]: { r: one.i, n: one.s }, [`${W1[2]}.dinner`]: { r: two.i, n: two.s } });
  await loc('[data-mn-send]').click(); await loc('[data-mn-sendout]', { hasText: 'в списъка' }).waitFor();
  await t.go('/bg/spisak/'); await loc('[data-manual] input').fill('салфетки'); await loc('[data-manual] button[type="submit"]').click();
  await open(); for (let i = 0; i < two.s; i++) await slot(`${W1[2]}.dinner`).locator(`[data-mn-f="more:${W1[2]}.dinner"]`).click(); await act(`${W1[0]}.dinner`, 'remove'); await loc('[data-mn-send]').click(); await loc('[data-mn-changed]').waitFor({ state: 'hidden' });
  eq(await list(), [{ id: `menu:2026-W53:${W1[2]}.dinner`, slug: two.i, s: two.s * 2 }]);
  // ръчна сметка: количеството на общия продукт е само от втората рецепта, при двойни порции
  const grams = gram(two).get(product) * 2, shown = grams >= 1000 ? `${String(grams / 1000).replace('.', ',')} кг` : `${String(grams).replace('.', ',')} г`, name = K.products[product].n;
  await t.go('/bg/spisak/'); await loc('[data-view-btn="total"]').click(); const rows = await txt('[data-rows]'); ok(rows.includes(shown), `${name} ${shown}: ${rows.slice(0, 400)}`); ok(rows.includes('салфетки'), 'ръчният ред остава');
  await open(); await loc('[data-mn-list]').click(); await loc('[data-mn-listbox] li').first().waitFor(); ok((await txt('[data-mn-listbox]')).includes(shown));
  await P().evaluate(() => { window.print = () => { window.printed = true; }; }); await loc('[data-mn-print]').click(); await P().waitForFunction(() => window.printed); ok((await loc('[data-mn-sheet]').textContent()).includes(shown));
});
await t.step('T03: заместител и връщане – списъкът на менюто следва, рецептата на сайта не се променя', async () => {
  const u = '/bg/recepti/mekitsi/', raw = async () => (await P().request.get(BASE + u)).text(), before = await raw();
  await P().evaluate(() => localStorage.clear()); await P().reload(); await ready(); await seed({ [`${W1[0]}.lunch`]: { r: 'mekitsi', n: 4 } });
  const shown = async () => { await open(); await loc('[data-mn-list]').click(); await loc('[data-mn-listbox] li').first().waitFor(); return txt('[data-mn-listbox]'); };
  const plain = await shown(); ok(!/сода бикарбонат/i.test(plain) && /суха мая/i.test(plain));
  await t.go(u); await loc('[data-ing]').nth(3).locator('.swap-btn').first().click(); await loc('[data-swap-use]').click(); await loc('.is-swapped').waitFor();
  const swapped = await shown(); ok(/сода бикарбонат/i.test(swapped) && !/суха мая/i.test(swapped), swapped.slice(0, 300));
  await t.go(u); await loc('[data-swap-list] .link-btn').click(); await loc('.is-swapped').waitFor({ state: 'detached' });
  eq(await shown(), plain); eq(await raw(), before);
});
await t.step('два раздела виждат едно меню', async () => {
  const other = await t.context.newPage(); await other.clock.setFixedTime(new Date('2026-12-28T10:00:00+02:00')); await other.goto(BASE + URL_BG); await other.locator('.mn-title').first().waitFor();
  await act(`${W1[0]}.lunch`, 'remove'); await other.waitForFunction((k) => !document.querySelector(`[data-mn-slot="${k}"] .mn-title`), `${W1[0]}.lunch`); await other.close();
});
await t.step('повреден запис: предупреждава и работи', async () => {
  await P().evaluate(() => localStorage.setItem('week-menu', '{счупено')); await P().reload(); await ready(); ok(await loc('[data-mn-warn]').isVisible()); eq(await loc('.mn-title').count(), 0);
});
await t.step('английски', async () => {
  await seed({ [`${W1[0]}.lunch`]: { r: A.i, n: 2 } }); await open('/en/weekly-menu/'); ok(/Lunch/.test(await txt('.mn-day'))); ok(!/[а-я]/i.test(await txt('[data-mn]')), (await txt('[data-mn]')).match(/.{0,40}[а-я].{0,40}/i)?.[0]); await loc('[data-mn-list]').click(); await loc('[data-mn-listbox] li').first().waitFor(); ok(!/[а-я]/i.test(await txt('[data-mn-listbox]')));
});
for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) await t.step(`${w} px: без хоризонтално превъртане, цели поне 44 px`, async () => {
  await P().setViewportSize({ width: w, height: h }); await open(); await slot(`${W1[0]}.lunch`).locator('summary').click(); await loc('[data-mn-gen] summary').click(); ok(await P().evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'преливане');
  eq(await loc('[data-mn] button:visible, [data-mn] summary:visible, [data-mn] select:visible').evaluateAll((l) => l.filter((x) => x.getBoundingClientRect().height < 43.5).map((x) => x.outerHTML.slice(0, 80))), []);
  await slot(`${W1[0]}.dinner`).locator('.mn-add').click(); ok(await loc('[data-mn-picker]').evaluate((d) => { const b = d.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 0.5 && d.scrollWidth <= d.clientWidth + 1; })); await P().keyboard.press('Escape');
});
await t.step('тъмна и светла тема, axe на страницата и прозореца; снимки', async () => {
  await seed({ [`${W1[0]}.lunch`]: { r: A.i, n: 2 }, [`${W1[0]}.dinner`]: { r: B.i, n: 4, lock: 1 }, [`${W1[2]}.lunch`]: { r: C.i, n: 2 } });
  await P().emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' }); await P().setViewportSize({ width: 390, height: 844 }); await open(); await slot(`${W1[0]}.lunch`).locator('summary').click(); await axe('[data-mn]', 'тъмна'); await t.shot('f02-telefon');
  await P().emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' }); await P().setViewportSize({ width: 1280, height: 900 }); await open(); await axe('[data-mn]', 'светла'); await t.shot('f02-kompyutar', { fullPage: true });
  await slot(`${W1[1]}.lunch`).locator('.mn-add').click(); await loc('[data-mn-fav]').check(); await axe('[data-mn-picker]', 'прозорец');
});
await t.step('без localStorage менюто работи и казва, че не се записва', async () => {
  await t.context.addInitScript(() => { for (const f of ['getItem', 'setItem']) Storage.prototype[f] = () => { throw new DOMException('no', 'SecurityError'); }; }); const n = t.errors.length; await open();
  await slot(`${W1[0]}.lunch`).locator('.mn-add').click(); await loc('[data-mn-q]').fill(A.n); await loc(`[data-mn-f="pick:${A.i}"]`).click(); ok(/не позволява запис/.test(await status())); ok((await txt('.mn-title')).includes(A.n)); t.errors.splice(n);
});
await t.end();
