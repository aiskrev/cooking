// Сценарий T02: две рецепти с общ продукт в два дни → порциите се сменят само във втория ден → първият се изтрива.
// Количество, цена, ръчен ред и печат/PDF следват промяната. Числата са сметнати на ръка от рецептите: 250 г и 300 г краставица за 4 порции.
import { BROWSER, OUT, eq, ok, start } from './lib.mjs';
import fs from 'node:fs';
const A = 'aguachile-verde-ot-skaridi', B = 'aguachile-verde-s-hrupkava-tostada', D1 = '2026-12-28.dinner', D2 = '2026-12-30.dinner', MENU = '/bg/sedmichno-menyu/', LIST = '/bg/spisak/';
const t = await start('t02-shared');
const P = () => t.page, L = (s, o) => P().locator(s, o), flat = (s) => s.replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const slots = () => P().evaluate(() => JSON.parse(localStorage.getItem('week-menu'))?.slots ?? {});
const batches = () => P().evaluate(() => JSON.parse(localStorage.getItem('shopping-list') ?? '[]').map((e) => [e.slug, e.servings]).sort());
const ready = async () => { await L('[data-mn-days] .mn-day').first().waitFor(); await P().waitForFunction(() => ![...document.querySelectorAll('.mn-title')].some((x) => x.textContent === '…')); };
const add = async (id, day, people) => { await t.go(`/bg/recepti/${id}/`); await L('.recipe-head [data-menu-open]').click(); const d = L('dialog[data-mn-adder]'); await d.waitFor(); await d.locator('select[name="day"]').selectOption(day.slice(0, 10)); await d.locator('select[name="meal"]').selectOption('dinner'); await d.locator('input[name="people"]').fill(String(people)); await d.locator('button[type="submit"]').click(); await d.locator('[role="status"]', { hasText: 'Добавено' }).waitFor(); };
const send = async (want) => { await L('[data-mn-send]').click(); await P().waitForFunction((w) => JSON.stringify(JSON.parse(localStorage.getItem('shopping-list') ?? '[]').map((e) => [e.slug, e.servings]).sort()) === w, JSON.stringify(want)); };
const total = async () => { await t.go(LIST); await L('[data-view-btn="total"]').click(); return (await L('[data-rows] .shop-row').evaluateAll((l) => l.map((n) => [n.querySelector('.shop-name').textContent, n.querySelector('.shop-qty')?.textContent].filter(Boolean).join(' ')))).map(flat); };
const cucumber = (rows) => rows.filter((r) => /^краставиц/i.test(r));
const cost = async (k) => { if (!(await L('[data-cost][open]').count())) await L('[data-cost] > summary').click(); return flat(await L(`[data-cost] [data-sum="${k}-EUR"] dd`).textContent()); };
const printed = async (name) => { await P().emulateMedia({ media: 'print' }); const s = flat(await L('main').innerText()); if (BROWSER === 'chromium') { const pdf = await P().pdf({ format: 'A4' }); ok(pdf.includes('/ToUnicode')); fs.writeFileSync(`${OUT}/t02-${name}.pdf`, pdf); } await P().emulateMedia({ media: 'screen' }); return s; };

await P().clock.setFixedTime(new Date('2026-12-28T10:00:00+02:00'));
await t.step('двете рецепти в два дни, по 4 души: 250 + 300 = 550 г краставица в един ред', async () => {
  await add(A, D1, 4); await add(B, D2, 4); await t.go(MENU); await ready(); await send([[A, 4], [B, 4]]); const r = await total(); eq(cucumber(r), ['краставици 550 г'], r.join(' ; '));
});
await t.step('ръчен ред и цена: 500 г за 2,00 → използвано 2,20, за покупка 4,00', async () => {
  await L('#shop-new').fill('Кафе'); await P().keyboard.press('Enter'); if (!(await L('[data-cost][open]').count())) await L('[data-cost] > summary').click();
  await L('[data-cost] .cost-row', { hasText: /краставиц/i }).first().locator('button').click(); const d = L('.cost-dialog[open]'); await d.locator('[name=qty]').fill('500'); await d.locator('[name=price]').fill('2,00'); await d.locator('button[type=submit]').click(); await d.waitFor({ state: 'detached' });
  eq([await cost('used'), await cost('buy')], ['2,20 €', '4,00 €']); ok((await printed('predi')).includes('550 г'));
});
await t.step('8 души само във втория ден: 250 + 600 = 850 г; първият ден е същият; ръчният ред остава', async () => {
  await t.go(MENU); await ready(); const plus = L(`[data-mn-slot="${D2}"] button`, { hasText: '+' }); for (let n = 5; n <= 8; n++) { await plus.click(); await P().waitForFunction(([k, v]) => JSON.parse(localStorage.getItem('week-menu')).slots[k].n === v, [D2, n]); }
  eq((await slots())[D1].n, 4); ok(await L('[data-mn-changed]').isVisible(), 'менюто казва, че списъкът е остарял'); await send([[A, 4], [B, 8]]);
  const r = await total(); eq(cucumber(r), ['краставици 850 г']); ok(r.includes('Кафе')); eq([await cost('used'), await cost('buy')], ['3,40 €', '4,00 €']);
});
await t.step('първият ден е изтрит: 600 г; използвано 2,40; ръчният ред остава; печатът и PDF показват новото', async () => {
  await t.go(MENU); await ready(); const d = L(`[data-mn-slot="${D1}"] details`); await d.locator('summary').click(); await L(`[data-mn-f="remove:${D1}"]`).click(); eq((await slots())[D1], undefined); await send([[B, 8]]);
  const r = await total(); eq(cucumber(r), ['краставици 600 г']); ok(r.includes('Кафе')); eq([await cost('used'), await cost('buy')], ['2,40 €', '4,00 €']);
  const s = await printed('sled'); ok(s.includes('600 г') && s.includes('Кафе') && !s.includes('850 г') && !s.includes('550 г'), s.slice(0, 400));
});
await t.step('след презареждане всичко е същото; повторно изпращане не удвоява', async () => {
  await t.go(MENU); await ready(); await L('[data-mn-send]').click(); await P().waitForTimeout(700); eq(await batches(), [[B, 8]]); eq(cucumber(await total()), ['краставици 600 г']);
});
await t.end();
