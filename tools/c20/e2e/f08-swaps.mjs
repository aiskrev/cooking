// F08 „Замени“ и T03: избор, преглед, връщане, порции, език, готвене, списък за пазаруване, „Какво имам“, кръгови замени, повреден запис, без запис, два раздела, профил, достъпност.
import { createRequire } from 'node:module'; import fs from 'node:fs';
import { BASE, eq, ok, start } from './lib.mjs';
const M = 'mekitsi', K = 'kartofeno-pyure-po-frenski', bg = (s) => `/bg/recepti/${s}/`, en = (s) => `/en/recipes/${s}/`, KEY = `recipe-swaps:guest:${M}`;
const axe = fs.readFileSync(createRequire('/e/package.json').resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('f08-swaps');
const P = () => t.page, L = (s) => P().locator(s), txt = async (s) => (await L(s).first().textContent()).replace(/\s+/g, ' ').trim(), ing = (i) => txt(`[data-ing] >> nth=${i} >> .ing-text`), li = (i) => L('[data-ing]').nth(i);
const store = (k) => P().evaluate((x) => JSON.parse(localStorage.getItem(x)), k), clear = () => P().evaluate(() => localStorage.clear());
const raw = async (u) => (await P().request.get(BASE + u)).text(), status = (re) => P().waitForFunction((r) => new RegExp(r).test(document.querySelector('[data-swap-status]').textContent), re.source);
const openRow = async (i) => { await li(i).locator('.swap-btn').first().click(); await L('[data-swap-dialog][open]').waitFor(); };
const swapYeast = async () => { await openRow(3); await L('[data-swap-use]').click(); await P().waitForFunction(() => document.querySelector('.is-swapped')); };
const total = async (l = 'bg') => { await t.go(l === 'bg' ? '/bg/spisak/' : '/en/shopping-list/'); await L('[data-view-btn="total"]').click(); return L('[data-rows] .shop-row').evaluateAll((x) => x.map((n) => [n.querySelector('.shop-name').textContent, n.querySelector('.shop-qty')?.textContent].filter(Boolean).join(' '))); };
const addList = async (n) => { await L('[data-add-list]').click(); await P().waitForFunction(() => /добавени|вече е в списъка/i.test(document.querySelector('[data-tools-status]').textContent)); eq((await store('shopping-list')).length, n); };

await t.go(bg(M)); await clear(); await t.go(bg(M));
const writes = []; t.context.on('request', (r) => { if (!['GET', 'HEAD'].includes(r.method())) writes.push(`${r.method()} ${new URL(r.url()).pathname}`); });
const html = {}, urls = [bg(M), en(M), bg(K), '/mobile/v1/manifest.json', '/bg/kitchen.json', `/kitchen/${M}.json`]; for (const u of urls) html[u] = await raw(u);
await t.step('страницата: „Замени“ само където има с какво; оригиналът е непроменен; без JavaScript няма празни бутони', async () => {
  eq(await ing(3), '7 г суха мая'); ok(await li(3).locator('.swap-btn').first().isVisible()); eq(await li(5).locator('.swap-btn').count(), 0, 'сол'); ok(await L('[data-swap-open]').isVisible()); ok(!(await L('[data-swap-mine]').isVisible()));
  ok(/data-swap[^>]* hidden/.test(html[bg(M)]) && !/class="[^"]*swap-btn/.test(html[bg(M)]));
});
await t.step('преглед: преди и след, източник, количество, стъпките със стария продукт; отказът не променя нищо', async () => {
  await openRow(3); const p = await txt('.swap-preview'); for (const re of [/По рецепта ?7 г суха мая/, /След замяната ?1 ч\. л\. сода бикарбонат \(вместо 7 г суха мая\)/, /„Бърз вариант без мая/, /Количеството е от рецептата/, /Стъпки 1 и 2 все още споменават „суха мая“/, /проверявайте етикета/]) ok(re.test(p), `${re} в ${p}`);
  eq(await txt('.swap-opt small'), 'От самата рецепта'); await P().keyboard.press('Escape'); eq(await ing(3), '7 г суха мая'); eq(await store(KEY), null);
  ok(await li(3).locator('.swap-btn').first().evaluate((b) => b === document.activeElement), 'фокусът се връща на бутона');
});
await t.step('замяна: редът е отбелязан, стъпките получават бележка, текстът им е същият; записът е за тази рецепта', async () => {
  const before = await L('.step-text').allTextContents(); await swapYeast(); eq(await ing(3), '1 ч. л. сода бикарбонат (вместо 7 г суха мая)'); eq(await L('.is-swapped').count(), 1);
  eq(await L('.step-body .swap-note').allTextContents(), Array(2).fill('Във Вашия вариант: сода бикарбонат вместо суха мая.')); eq(await L('.step-text').allTextContents(), before);
  ok(await L('[data-swap-mine]').isVisible()); const s = await store(KEY); eq([s.v, s.items.length, s.items[0].i, s.items[0].to.bg, s.items[0].a], [1, 1, 3, 'сода бикарбонат', 1]); await status(/Заменихте „суха мая“ с „сода бикарбонат“/);
});
await t.step('порции 6 → 12 → 6 след замяна', async () => {
  for (let i = 0; i < 6; i++) await L('[data-plus]').click(); eq(await ing(3), '2 ч. л. сода бикарбонат (вместо 14 г суха мая)'); await L('[data-reset]').click(); eq(await ing(3), '1 ч. л. сода бикарбонат (вместо 7 г суха мая)');
});
await t.step('смяна на езика и презареждане: същият избор, текстът е на езика на страницата', async () => {
  await t.go(en(M)); await L('.is-swapped').waitFor(); eq(await ing(3), '1 tsp bicarbonate of soda (instead of 7 g dry yeast)'); ok(!/[а-я]/i.test(await txt('[data-swap-mine]'))); ok(!/[а-я]/i.test((await L('.swap-note').allTextContents()).join()));
  await openRow(3); ok(!/[а-я]/i.test(await txt('[data-swap-dialog]')), await txt('[data-swap-dialog]')); eq(await txt('[data-swap-use]'), 'Swap in use'); ok(await L('[data-swap-use]').isDisabled()); await L('[data-swap-close]').click(); await t.go(bg(M)); await L('.is-swapped').waitFor();
});
await t.step('режим „готвене“: продуктите и стъпката показват замяната', async () => {
  await L('[data-cook-open]').first().click(); await L('.ck-ing-toggle').click(); ok((await L('.ck-ings .ing-text').allTextContents()).includes('1 ч. л. сода бикарбонат (вместо 7 г суха мая)')); ok(/Във Вашия вариант: сода бикарбонат/.test(await txt('.ck-notes')));
  await P().keyboard.press('Escape'); if (await L('dialog[open]').count()) await P().keyboard.press('Escape');
});
let withSoda;
await t.step('T03: списъкът получава новия продукт, „Общо“ го сумира, „Върни оригинала“ връща и списъка', async () => {
  await P().evaluate(() => { for (const k of Object.keys(localStorage)) if (/^(shopping|recipe-swaps|cook)/.test(k)) localStorage.removeItem(k); }); await t.go(bg(M)); await addList(1); const plain = (await store('shopping-list'))[0]; ok(plain.items.includes('7 г суха мая'));
  await swapYeast(); await status(/Обновихме и списъка за пазаруване/); let e = (await store('shopping-list'))[0]; ok(e.items.includes('1 ч. л. сода бикарбонат')); ok(!e.items.some((x) => /мая/.test(x))); eq(e.items.length, plain.items.length); eq(e.servings, plain.servings);
  withSoda = await total(); ok(withSoda.some((x) => /^сода/.test(x) && /1 ч\. л\./.test(x)), String(withSoda)); ok(!withSoda.some((x) => /мая/.test(x))); await L('[data-view-btn="recipes"]').click(); ok(/суха мая/.test(await txt('.shop-list li:has(.shop-more)')), 'личи вместо какво е');
  await t.go(bg(M)); await L('.is-swapped').waitFor(); await L('[data-swap-list] .link-btn').click(); await status(/Върнахме „суха мая“\. Обновихме и списъка/); eq(await ing(3), '7 г суха мая'); eq(await L('.is-swapped, .swap-note').count(), 0); eq(await store(KEY), null);
  e = (await store('shopping-list'))[0]; eq([e.items, e.raw, e.itemsByLang], [plain.items, plain.raw, plain.itemsByLang]); ok((await total()).some((x) => /^мая|суха мая/.test(x)));
});
await t.step('T03: публичният HTML, мобилният експорт и данните на рецептата са същите байт по байт', async () => {
  eq(writes, [], 'замяната и връщането не изпращат нищо към администрацията'); for (const u of urls) ok((await raw(u)) === html[u], u); });
await t.step('половината продукт: остава половината, новият е отделно и в „Общо“; алергенът, който го няма в рецептата, се казва', async () => {
  await clear(); await t.go(bg(K)); await openRow(0); const p = await txt('.swap-preview'); ok(/Тези алергени ги няма в оригиналната рецепта: целина/.test(p), p); ok(/Източникът не дава количество/.test(p)); await L('[data-swap-use]').click(); await L('.is-swapped').waitFor();
  eq(await ing(0), '400 г брашнести картофи, еднакви по размер и корен от целина (вместо останалото количество)'); ok(/Новите продукти съдържат: целина/.test(await txt('[data-swap-allergens]'))); await addList(1);
  const r = await total(); ok(r.some((x) => /картофи.* 400 г/.test(x)), String(r)); ok(r.some((x) => /целина/.test(x)));
});
await t.step('техника: маслото в козунака не се заменя с олио и страницата казва защо; без надежден заместител го казва', async () => {
  await clear(); await t.go(bg('kozunak')); await L('[data-swap-open]').click(); await L('[data-swap-product]').selectOption('3'); ok(/Нямаме надеждна замяна за „масло“/.test(await txt('.swap-none'))); ok(/Не са подходящи тук ?олио – В тестото/.test(await txt('.swap-not')), await txt('.swap-not')); ok(!(await L('[data-swap-use]').isVisible()));
  await L('[data-swap-product]').selectOption('7'); eq(await L('.swap-opt small').allTextContents(), ['От самата рецепта', 'Предложение – чака редактор']); await L('.swap-opt input').nth(1).check(); ok(/Това е обща насока\. Не сме я проверили/.test(await txt('.swap-preview'))); await L('[data-swap-close]').click();
});
await t.step('кръгова замяна се отказва с обяснение, а след връщане е възможна', async () => {
  // в малкия набор няма рецепта с такава двойка: към данните на страницата се добавя ТЕСТОВА обратна възможност
  const u = bg(M), add = (h) => h.replace(/(id="swap-data">)([^<]*)/, (_, a, j) => { const d = JSON.parse(j), y = d.rows.find((r) => r.i === 3), s = d.rows.find((r) => r.i === 5); s.key = 'soda'; s.opts = [{ id: 'soda>yeast', to: { key: y.key, bg: 'ТЕСТ мая', en: 'TEST yeast' }, al: [], st: 'suggestion' }]; return a + JSON.stringify(d); });
  await clear(); await P().route(`**${u}`, async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, body: add(await x.text()) }); }); await t.go(u); await swapYeast(); await openRow(5); await L('[data-swap-use]').click(); ok(/Първо върнете онзи продукт/.test(await txt('[data-swap-error]'))); ok(await L('[data-swap-dialog][open]').count());
  eq((await store(KEY)).items.length, 1); await L('[data-swap-close]').click(); await li(3).locator('.swap-btn').nth(1).click(); await openRow(5); await L('[data-swap-use]').click(); await status(/ТЕСТ мая/); eq((await store(KEY)).items.map((x) => x.i), [5]); await P().unroute(`**${u}`);
  await t.go(u); await status(/Една Ваша замяна отпадна/); eq(await store(KEY), null, 'отпадналата възможност не се прилага'); eq(await ing(5), '1 ч. л. сол');
});
await t.step('„Какво имам в хладилника“: търси се новият продукт, а не старият', async () => {
  await clear(); await t.go(bg(M)); await swapYeast(); await t.go('/bg/kakvo-imam/').catch(() => {}); if (!(await L('#pan-q').count())) { await t.go('/bg/'); await t.go(await L('a[href*="hlad"], a[href*="imam"]').first().getAttribute('href')); }
  await L('[data-pantry][data-ready]').waitFor(); await L('#pan-q').fill('брашно, кисело мляко, яйца, сода бикарбонат'); await L('[data-submit]').click(); const c = L(`[data-id="${M}"]`); await c.waitFor(); const s = (await c.textContent()).replace(/\s+/g, ' ');
  ok(/С Вашата замяна: сода бикарбонат вместо суха мая/.test(s), s); ok(/сода бикарбонат/.test(await c.locator('.is-yes').textContent())); ok(!/мая/.test((await c.locator('.is-no').count()) ? await c.locator('.is-no').textContent() : ''));
});
await t.step('повреден запис, друг раздел и друг профил', async () => {
  for (const v of ['{', '[]', '{"v":1,"items":[null,{"i":3}]}', '{"v":9}']) { await P().evaluate(([k, x]) => localStorage.setItem(k, x), [KEY, v]); await t.go(bg(M)); await L('.swap-btn').first().waitFor(); eq(await ing(3), '7 г суха мая', v); }
  await clear(); await t.go(bg(M)); const two = await P().context().newPage(); await two.goto(BASE + bg(M)); await swapYeast(); await two.locator('.is-swapped').waitFor(); await two.locator('[data-swap-list] .link-btn').click(); await P().waitForFunction(() => !document.querySelector('.is-swapped')); await two.close();
  await swapYeast(); const as = (d) => P().evaluate((x) => document.dispatchEvent(new CustomEvent('account:change', { detail: x })), d); await as({ id: 5, displayName: 'ТЕСТ', email: 'test@example.invalid' }); eq(await ing(3), '7 г суха мая', 'чужд профил'); await swapYeast(); ok(await store(`recipe-swaps:u5:${M}`)); await as(null); eq(await L('.is-swapped').count(), 1); eq((await store(KEY)).items.length, 1);
});
await t.step('без място за запис: замяната работи до затваряне и страницата го казва', async () => {
  await clear(); await P().addInitScript(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (sessionStorage.getItem('full') && String(k).startsWith('recipe-swaps')) throw new DOMException('full', 'QuotaExceededError'); return o.call(this, k, v); }; }); await P().evaluate(() => sessionStorage.setItem('full', '1')); await t.go(bg(M));
  await swapYeast(); await status(/не позволява запис/); await L('[data-plus]').click(); ok(/сода/.test(await ing(3))); await li(3).locator('.swap-btn').nth(1).click(); eq(await ing(3), '8 г суха мая'); await P().evaluate(() => sessionStorage.removeItem('full'));
});
await t.step('клавиатура: Tab, Enter, стрелки, Escape', async () => {
  await clear(); await t.go(bg('kozunak')); await L('[data-ing]').nth(10).locator('.ing-check').focus(); if ((process.env.BROWSER ?? '') === 'webkit') await L('[data-ing]').nth(10).locator('.swap-btn').first().focus(); else await P().keyboard.press('Tab');
  ok(await P().evaluate(() => document.activeElement.matches('.swap-btn'))); await P().keyboard.press('Enter'); await L('[data-swap-dialog][open]').waitFor(); ok(await P().evaluate(() => document.activeElement.matches('.swap-opt input:checked')), 'фокусът е върху избора'); ok((await P().evaluate(() => getComputedStyle(document.activeElement).outlineStyle)) !== 'none');
  await P().keyboard.press('ArrowDown'); ok(/сладко от смокини/.test(await txt('.swap-preview dd >> nth=1'))); await L('[data-swap-use]').focus(); await P().keyboard.press('Enter'); await L('.is-swapped').waitFor(); ok(/сладко от смокини/.test(await ing(10)));
});
await t.step('320–1440 px, светла и тъмна тема: нищо не излиза встрани – ред, лични замени и прозорец', async () => {
  for (const [w, h, theme] of [[320, 700, 'light'], [390, 844, 'dark'], [768, 1024, 'light'], [1024, 768, 'dark'], [1440, 900, 'light']]) for (const u of [bg(M), en(M)]) {
    await P().setViewportSize({ width: w, height: h }); await P().emulateMedia({ colorScheme: theme }); await t.go(u); if (!(await store(KEY))) await swapYeast(); await L('.is-swapped').waitFor(); const over = () => P().evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); eq(await over(), 0, `${u} ${w}`);
    const b = await li(3).locator('.swap-btn').first().boundingBox(); ok(b.height >= 44 && b.width >= 44, `${w}: бутон ${b.width}×${b.height}`); if (u === bg(M) && [390, 1440].includes(w)) { await L('#sastavki').scrollIntoViewIfNeeded(); await L('[data-swap-mine]').scrollIntoViewIfNeeded(); await t.shot(`page-${w}`); }
    await openRow(3); eq(await over(), 0); eq(await L('[data-swap-dialog]').evaluate((d) => d.scrollWidth - d.clientWidth), 0, `прозорец ${w}`); ok(!(await P().evaluate(() => [...document.querySelectorAll('[data-swap] *, .swap-btn, .swap-note')].some((e) => Number(getComputedStyle(e).fontWeight) > 400))), 'удебелен текст'); if (u === bg(M) && [390, 1440].includes(w)) await t.shot(`dialog-${w}`); await L('[data-swap-close]').click();
  }
});
await t.step('axe: без сериозни нарушения – страница и прозорец, BG и EN', async () => {
  for (const [u, theme] of [[bg(M), 'light'], [en(M), 'dark']]) { await P().setViewportSize({ width: 390, height: 844 }); await P().emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' }); await t.go(u); await L('.is-swapped').waitFor(); await P().evaluate(axe);
    const run = (s) => P().evaluate(async (x) => (await axe.run(x, { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`), s); eq(await run('.ingredients'), [], u); await openRow(3); eq(await run('[data-swap-dialog]'), [], `${u} прозорец`); }
});
await t.end();
