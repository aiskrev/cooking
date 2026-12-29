// F07 „Въпрос за рецептата“ без доставчик: помощ по правила и търсене в рецептата. Нито една заявка към /api/assist и нито дума за AI.
import { eq, ok, start, BASE } from './lib.mjs';
import fs from 'node:fs'; import { createRequire } from 'node:module';
const AXE = fs.readFileSync(createRequire('/e/package.json').resolve('axe-core/axe.min.js'), 'utf8');
const BG = '/bg/recepti/mekitsi/', EN = '/en/recipes/mekitsi/', t = await start('f07-assist'), sent = [];
const P = () => t.page, L = (s) => P().locator(s), item = () => L('.as-item').first(), text = async (l) => (await l.innerText()).replace(/\s+/g, ' ');
t.context.on('request', (r) => sent.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`));
const open = async (url) => { await t.go(url); await L('[data-assist] > summary').click(); await L('.as').waitFor(); };
const quick = (n) => L('.as-quick').first().locator('button').nth(n), last = async () => text(item());
const q = async (s) => { await L('#as-q').fill(s); await L('#as-q').press('Enter'); };
const axe = async (sel, name) => { await P().waitForTimeout(400); await P().evaluate(AXE); eq(await P().evaluate(async (s) => (await window.axe.run(s, { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`), sel), [], `axe ${name}`); };
const noWide = async (name) => eq(await P().evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `хоризонтално превъртане ${name}`);

// Снимка на част от страницата през t.shot: в WebKit самото снимане вгражда стил, който CSP отказва, и t.shot не го брои за грешка на сайта
const part = async (l, name) => { const clip = await l.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; }); await t.shot(name, { fullPage: true, clip }); };

await t.step('кодът се зарежда чак при отваряне; етикетът е „Помощ по правила“ и никъде не пише AI', async () => {
  sent.length = 0; await t.go(BG); eq(sent.filter((r) => /assist/i.test(r)).length, 0, 'заявки преди отваряне');
  await L('[data-assist] > summary').click(); await L('.as').waitFor(); ok((await text(L('.as'))).startsWith('Помощ по правила'), await text(L('.as')));
  const all = await P().evaluate(() => `${document.querySelector('.assist').textContent} ${document.getElementById('assist-data').textContent}`); ok(!/\bAI\b|изкуствен интелект|artificial|Claude|Anthropic/i.test(all), 'дума за AI');
});
await t.step('четирите въпроса: факти с връзка към стъпка или продукт; избор на продукт и порции', async () => {
  await quick(1).click(); let s = await last(); ok(/Готвенето още не е започнало/.test(s) && /От рецептата/.test(s), s); eq(await item().locator('a').first().getAttribute('href'), '#stapka-1');
  await quick(0).click(); ok(/Пържене/.test(await last()), await last());
  await quick(2).click(); ok(/За кой продукт/.test(await last())); await item().locator('.as-chip').filter({ hasText: 'мая' }).click(); s = await last(); ok(/Извън рецептата/.test(s) || /По рецептата/.test(s), s);
  await quick(3).click(); await item().locator('.as-chip').filter({ hasText: '12' }).click(); s = await last(); ok(/Сметнато за Вас/.test(s) && /1000 г брашно/.test(s), s);
  await item().locator('a').first().click(); ok(/#produkt-\d+$/.test(P().url()), P().url()); ok(await L(P().url().replace(/^.*#/, '#')).isVisible());
});
await t.step('търсене: намерено, липсващо, несъществуващ продукт, празно; с клавиатура', async () => {
  await open(BG); await q('кога е готово'); ok(/личи/.test(await last())); await q('с какво да заменя сметаната'); ok(/няма продукт „сметана“/.test(await last()), await last());
  await q('как да си сменя гумите'); let s = await last(); ok(/Няма го в тази рецепта/.test(s), s); eq(await item().locator('li').count(), 0);
  await L('#as-q').press('Enter'); eq(await L('#as-error').innerText(), 'Напишете какво търсите.'); eq(await L('.as-item').count(), 3); eq(await L('#as-q').getAttribute('aria-invalid'), 'true');
  await q('<img src=x onerror=alert(1)>'); eq(await L('.as img').count(), 0); ok((await last()).includes('<img src=x'));
  for (let i = 0; i < 4; i++) await P().keyboard.press('Shift+Tab'); ok(await P().evaluate(() => document.activeElement.matches('.as-quick button')), 'назад с Tab до бързите въпроси'); await P().keyboard.press('Enter'); eq(await L('.as-item').count(), 5);
});
await t.step('рисков въпрос: предупреждение и само написаното', async () => {
  await q('каква температура да е месото вътре'); let s = await last(); ok(/не може да потвърди/.test(s), s); ok(!/°/.test(s), s);
  await q('може ли за бременни'); s = await last(); ok(/Попитайте лекар/.test(s) && /не дава указания/.test(s), s); ok(await item().locator('.as-warn').first().isVisible());
});
await t.step('смяна на порциите и замяна по средата: старите отговори се отбелязват, „Попитай пак“ дава новите числа', async () => {
  await open(BG); await q('колко брашно'); ok(/500 г брашно/.test(await last())); await L('[data-plus]').click(); let s = await last(); ok(/Отговорът е за друго състояние: 6 порции/.test(s) && /Сега е: 7 порции/.test(s), s);
  await L('[data-minus]').click(); ok(!/друго състояние/.test(await last()), 'при връщане отговорът пак важи'); await L('[data-plus]').click();
  await item().locator('.as-old button').click(); s = await last(); ok(/585 г брашно|583 г брашно|580 г брашно/.test(s) && !/друго състояние/.test(s), s); ok(await P().evaluate(() => document.activeElement.matches('.as-item h3')));
  await L('.swap-btn').first().click(); await L('[data-swap-dialog][open]').waitFor(); await L('[data-swap-use]').click(); await P().waitForTimeout(200); s = await last(); ok(/1 замяна/.test(s), s);
  await quick(3).click(); await P().evaluate(() => 0); await L('.as-item').first().waitFor(); s = await last(); ok(/Количества за 7 порции/.test(s), s); await t.shot('f07-old', { fullPage: false });
});
await t.step('друга рецепта и друг език започват празни; нищо не остава в браузъра', async () => {
  const keys = await P().evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })); ok(!/брашно за|колко брашно|assist/i.test(keys), keys.slice(0, 300));
  await open('/bg/recepti/banska-kapama/'); eq(await L('.as-item').count(), 0); await open(EN); eq(await L('.as-item').count(), 0); await P().goBack(); await L('[data-assist]').waitFor(); eq(await L('.as-item').count(), 0);
});
await t.step('режим „готвене“: същият разговор, текущата стъпка, връзка към стъпка, гласът и таймерите не се пречат', async () => {
  await open(BG); await q('колко сол'); await L('.recipe-head [data-cook-open]').click(); await L('dialog.cook[open]').waitFor(); await L('.ck-next').click(); await L('.ck-assist').click(); await L('dialog.cook .as').waitFor();
  eq(await L('.ck-assist').getAttribute('aria-expanded'), 'true'); eq(await L('.as-item').count(), 1); ok(/друго състояние.*преди началото.*стъпка 2/.test(await last()), await last());
  await quick(1).click(); ok(/След стъпка 2 следва/.test(await last()), await last()); await t.shot('f07-cook'); await axe('dialog.cook', 'готвене');
  await item().locator('a[href^="#stapka-"]').first().click(); ok(/3/.test(await L('.ck-progress').innerText())); ok(!/#stapka/.test(P().url())); ok(/друго състояние/.test(await last()));
  const step = await L('.ck-progress').innerText(); await L('#as-q').press('ArrowRight'); eq(await L('.ck-progress').innerText(), step, 'стрелките в полето не сменят стъпката');
  await L('.ck-voice').click(); await L('.cv').waitFor(); ok(await L('dialog.cook .as').isVisible()); const start = L('.ck-page:not(.is-old) .ck-start'); if (await start.isVisible()) { await start.click(); await start.click(); }
  await L('.ck-close').click(); await L('[data-assist-body] .as').waitFor(); eq(await L('.as-item').count(), 2); await L('.recipe-head [data-cook-open]').click(); await L('.ck-assist').click(); await L('dialog.cook .as').waitFor(); await L('.ck-assist').click(); eq(await L('.ck-assist-panel').isVisible(), false); await L('.ck-close').click();
});
await t.step('английски: същото поведение, без български думи', async () => {
  await t.go(EN); await P().evaluate(() => localStorage.clear()); await open(EN); for (let i = 0; i < 4; i++) await quick(i).click(); for (const s of ['how much flour for 12', 'can I freeze it', 'what can I use instead of cream', 'how do I change a tyre']) await q(s);
  const s = await text(L('.as')); ok(!/[а-я]/i.test(s), /.{0,30}[а-я]+.{0,30}/i.exec(s)?.[0]); ok(/Rule-based help/.test(s) && /cannot confirm that food is safe/.test(s) && /1000 g/.test(s), s.slice(0, 900)); await axe('[data-assist]', 'EN');
});
await t.step('пет ширини и двете теми: без хоризонтално превъртане, бутони поне 44 px, axe', async () => {
  for (const theme of ['light', 'dark']) for (const w of [320, 390, 768, 1024, 1440]) {
    await P().setViewportSize({ width: w, height: 850 }); await P().emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' }); await open(BG); await P().evaluate((d) => { document.documentElement.dataset.theme = d; }, theme);
    await quick(3).click(); await q('с какво да заменя маята'); await q('може ли да се замрази'); await noWide(`${w} ${theme}`);
    eq(await P().evaluate(() => [...document.querySelectorAll('.as :is(button, input), .as li a')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.outerHTML.slice(0, 80))), [], `ниски бутони ${w}`);
    eq(await P().evaluate(() => [...document.querySelectorAll('.as *')].filter((e) => Number(getComputedStyle(e).fontWeight) > 400).map((e) => e.className)), [], 'удебелен текст');
    if (w === 390 || w === 1440) { await axe('[data-assist]', `${w} ${theme}`); await part(L('[data-assist]'), `f07-${w}-${theme}`); }
    if (w <= 390) { await L('.recipe-head [data-cook-open]').click(); await L('.ck-assist').click(); await L('dialog.cook .as').waitFor(); ok(await P().evaluate(() => { const d = document.querySelector('dialog.cook'); return d.scrollWidth <= d.clientWidth && [...d.querySelectorAll('.ck-top button')].filter((b) => b.offsetParent).every((b) => b.getBoundingClientRect().right <= innerWidth + 1); }), 'горните бутони излизат'); await t.shot(`f07-cook-${w}-${theme}`); await L('.ck-close').click(); }
  }
});
await t.step('без съхранение помощта работи; при провал на зареждането блокът го казва', async () => {
  await P().setViewportSize({ width: 1280, height: 900 }); const p = await t.context.newPage(); await p.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('няма'); } }); }); await p.goto(BASE + BG); await p.locator('[data-assist] > summary').click(); await p.locator('.as-quick button').nth(1).click(); ok(/Първата стъпка/.test(await p.locator('.as-item').innerText())); await p.close();
  const b = await t.context.newPage(); await b.route(/_astro\/assist\.[^/]+\.js/, (r) => r.abort()); await b.goto(BASE + BG); await b.locator('[data-assist] > summary').click(); await b.locator('[data-assist] [data-panel-fail]').waitFor(); ok(/не се зареди/.test(await b.locator('[data-assist]').innerText())); await b.close();
});
await t.step('за целия сценарий: нито една заявка към /api/assist и нито една заявка с въпрос', async () => { eq(sent.filter((r) => /\/api\/assist|брашно|%D0%B1%D1%80%D0%B0%D1%88/i.test(r)), []); ok(sent.length > 50); });
await t.end();
