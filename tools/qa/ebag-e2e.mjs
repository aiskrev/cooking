// Количка в eBag и списък в профила – проверка в истински браузър срещу тестовия сървър cms/test/ebag-stub.mjs (НЕ срещу истинския eBag).
//   node ebag-e2e.mjs on    – сайт, сглобен и пуснат с ENABLE_EBAG_SYNC=1
//   node ebag-e2e.mjs off   – както е на живо: нищо за eBag не се вижда
//   BROWSER=chromium|firefox|webkit, BASE, STUB, OUT; /cmsdata – данните на CMS (писмата са във файлове)
import fs from 'node:fs';
import axe from 'axe-core';
import * as pw from 'playwright-core';

const MODE = process.argv[2] || 'on', BROWSER = process.env.BROWSER || 'chromium';
const BASE = process.env.BASE || 'http://localhost:8080', STUB = process.env.STUB || 'http://ebagstub:8099';
const OUT = (process.env.OUT || '/out/ebag') + `/${MODE}-${BROWSER}`;
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const ok = (cond, msg) => { results.push({ ok: !!cond, msg }); console.log(`  ${cond ? '✔' : '✘'} ${msg}`); };
const browser = await pw[BROWSER].launch(BROWSER === 'chromium' && fs.existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] } : {});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 }, reducedMotion: 'reduce', ...opts });
  await ctx.addInitScript(() => { try { localStorage.setItem('cookie-notice-v2', new Date().toISOString().slice(0, 10)); } catch { /* */ } });
  const page = await ctx.newPage(); page.errs = []; page.apis = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errs.push(`${m.text()} ${m.location().url}`); });
  page.on('pageerror', (e) => page.errs.push('pageerror: ' + e.message));
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) page.apis.push(`${r.method()} ${u.pathname}`); });
  page.on('dialog', (d) => d.accept());
  return { ctx, page };
}
const go = async (page, path) => { await page.goto(BASE + path, { waitUntil: 'load' }); await page.waitForTimeout(400); };
const axeRun = async (page, label) => {
  await page.evaluate(axe.source);
  const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.filter((x) => x.id !== 'region').map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`));
  ok(!v.length, `${label}: axe (WCAG 2.2 AA) без нарушения ${v.join('; ')}`);
};
// в WebKit самата снимка на екрана вмъква стил, който CSP на сайта спира – тази грешка е от инструмента, не от страницата
const shot = async (page, name) => { const n = page.errs.length; await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }); await wait(100); page.errs.splice(n, Infinity, ...page.errs.slice(n).filter((e) => !/Refused to apply a stylesheet/.test(e))); };
const addRecipe = async (page, path) => { await go(page, path); await page.click('[data-add-list]'); await page.waitForTimeout(300); };
const list = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('shopping-list') || '[]'));
const view = (page, v) => page.locator(`[data-view="${v}"]`);

if (MODE === 'off') {
  const { page } = await open();
  await addRecipe(page, '/bg/recepti/tarator/');
  const [e] = await list(page); ok(e.raw?.length === e.items.length && e.at > 0, 'записът в списъка е с разделени количества');
  page.apis.length = 0; // страницата на рецептата си има заявки за оценки
  await go(page, '/bg/spisak/');
  ok(await page.locator('.shop-list section').count() === 1 && await page.locator('[data-sync]').count() === 0, 'списъкът работи, без бутон за eBag');
  ok(/само във вашия браузър/.test(await page.locator('.page-head').innerText()), 'текстът за списъка е старият');
  ok(page.apis.length === 0, `няма нови заявки към сървъра ${page.apis.join(', ')}`);
  for (const p of ['/bg/ebag-kolichka/', '/en/ebag-cart/', '/api/ebag/status', '/api/account/shopping']) ok((await page.request.get(BASE + p)).status() === 404, `${p} не съществува`);
  for (const p of ['/bg/poveritelnost/', '/en/privacy/', '/bg/biskvitki/', '/bg/profil/']) ok(!/ebag|shopping-sync/i.test((await (await page.request.get(BASE + p)).text()).replace(/<script[\s\S]*?<\/script>/g, '')), `${p} не споменава eBag`);
} else {
  const state = async () => (await (await fetch(`${STUB}/_state`)).json());
  await fetch(`${STUB}/_reset`);
  const email = `ebag-${BROWSER}-${Date.now()}@example.com`, password = 'дълга-пробна-парола-77';
  const { ctx, page } = await open();

  ok(!(await (await page.request.get(BASE + '/sitemap-0.xml')).text()).includes('ebag'), 'страницата не е в картата на сайта');

  // --- гост ---
  await addRecipe(page, '/bg/recepti/tarator/');
  page.apis.length = 0; // страницата на рецептата си има заявки за оценки
  await go(page, '/bg/spisak/');
  ok(await page.locator('[data-sync] a').isVisible(), 'списъкът показва „Добави в eBag количката“');
  ok(page.apis.length === 0, `гост: списъкът не прави заявки към сървъра ${page.apis.join(', ')}`);
  await page.click('[data-sync] a'); await view(page, 'guest').waitFor();
  ok(await view(page, 'guest').locator('a').getAttribute('href') === '/bg/vhod/?next=%2Fbg%2Febag-kolichka%2F', 'гост: покана за вход с връщане тук');
  await axeRun(page, 'гост');

  // --- вход ---
  const post = (p, data) => ctx.request.post(`${BASE}/api/account/${p}`, { data });
  ok((await post('register', { email, password, displayName: 'Проба', locale: 'bg', acceptTerms: true })).status() === 202, 'регистрация');
  let token; for (let i = 0; i < 40 && !token; i++) { for (const f of fs.readdirSync('/cmsdata/outbox')) { const t = fs.readFileSync(`/cmsdata/outbox/${f}`, 'utf8'); if (t.includes(email)) token = /#token=([A-Za-z0-9_-]+)/.exec(t.replace(/=\r?\n/g, '').replace(/=3D/g, '='))?.[1]; } await wait(250); }
  ok((await post('verify', { token })).ok() && (await post('login', { email, password })).ok(), 'потвърждаване и вход');

  // --- свързване ---
  await go(page, '/bg/ebag-kolichka/'); await view(page, 'connect').waitFor();
  ok(/Паролата ви за eBag не минава през този сайт/.test(await view(page, 'connect').innerText()), 'обяснение преди свързването');
  await axeRun(page, 'свързване'); await shot(page, 'connect');
  await page.click('[data-connect]'); await page.waitForURL(/ebagstub/); await page.click('#deny');
  await view(page, 'connect').waitFor(); ok(/Не разрешихте достъп/.test(await page.locator('[data-message]').innerText()) && !page.url().includes('#'), 'отказът в eBag е обяснен');
  await page.click('[data-connect]'); await page.waitForURL(/ebagstub/); await page.click('#allow');
  await view(page, 'review').waitFor(); await page.locator('[data-sum]').waitFor();
  ok(/eBag е свързан/.test(await page.locator('[data-message]').innerText()), 'връщане от eBag: свързан');

  // --- избор ---
  const item = (name) => page.locator('.ebag-item').filter({ has: page.locator('.check', { hasText: name }) }).first();
  const milk = item('кисело мляко');
  ok(/Кисело Мляко/.test(await milk.locator('option:checked').innerText()) && await milk.locator('input[type=checkbox]').isChecked(), 'киселото мляко е намерено и избрано');
  ok(await page.locator('[data-pantry-list] input[type=checkbox]:checked').count() === 0, 'обичайните вкъщи продукти не са избрани');
  ok((await state()).calls.every((c) => c.name !== 'update_cart_item'), 'дотук нищо не е променено в eBag');
  await axeRun(page, 'избор'); await shot(page, 'review');
  const qty = milk.locator('input[type=number]');
  await qty.fill('1.5'); await page.click('[data-sum] button'); ok(await page.locator('[data-form-error]').isVisible() && await view(page, 'review').isVisible(), 'невалидно количество се спира');
  await qty.fill('2');
  const missing = await page.locator('.ebag-item').evaluateAll((l) => l.findIndex((n) => !n.querySelector('select')));
  ok(missing >= 0, 'има съставка без намерен продукт');
  const none = page.locator('.ebag-item').nth(missing);
  await none.locator('input[type=search]').fill('чесън'); await none.locator('.ebag-search button').click(); await none.locator('select').waitFor();
  ok(await none.locator('input[type=checkbox]').isChecked(), 'друго търсене за ненамерена съставка');

  // --- потвърждение ---
  await fetch(`${STUB}/_cart?id=601&q=1`);
  await page.click('[data-sum] button'); await view(page, 'confirm').waitFor();
  ok(/Вече в количката: Брашно/.test(await page.locator('[data-others]').innerText()), 'показва какво вече има в количката');
  ok(await page.evaluate(() => document.activeElement?.id) === 'eb-confirm', 'фокусът е на заглавието на стъпката');
  await axeRun(page, 'потвърждение'); await shot(page, 'confirm');
  await fetch(`${STUB}/_cart?id=601&q=2`); // количката се променя от друго място
  await page.click('[data-apply]'); await page.locator('[data-problem]').waitFor();
  ok(/се е променила/.test(await page.locator('[data-problem-text]').innerText()) && (await state()).calls.every((c) => c.name !== 'update_cart_item'), 'променена количка: иска ново потвърждение');
  await fetch(`${STUB}/_down?on=1`); await page.click('[data-apply]'); await page.locator('[data-problem-text]', { hasText: 'не отговаря' }).waitFor();
  ok(true, 'eBag не отговаря: съобщение и „Опитай отново“');
  await fetch(`${STUB}/_down?on=0`); await page.click('[data-retry]'); await view(page, 'result').waitFor();
  const s = await state(), cart = new Map(s.cart);
  ok((cart.get(802) ?? cart.get(803)) === 2 && cart.get(601) === 2, 'количката: избраното е добавено, останалото е непокътнато');
  ok(/в количката ви в eBag/.test(await page.locator('[data-result-title]').innerText()), 'резултатът е ясен');
  ok(await page.locator('[data-cart-link]').getAttribute('href') === `${STUB}/cart/`, 'продължението е само към количката в eBag');
  await axeRun(page, 'резултат'); await shot(page, 'result');

  // --- списък в профила и второ устройство ---
  const two = await open(); await two.ctx.request.post(`${BASE}/api/account/login`, { data: { email, password } });
  await go(two.page, '/bg/spisak/'); await two.page.locator('.shop-list section').waitFor();
  ok((await list(two.page)).map((e) => e.slug).join() === 'tarator', 'второ устройство: списъкът идва от профила');
  await two.page.locator('.ing-check').first().check(); await two.page.waitForTimeout(2000);
  await addRecipe(two.page, '/bg/recepti/banitsa-sas-sirene/'); await two.page.waitForTimeout(800);
  await go(page, '/bg/spisak/'); await page.locator('.shop-list section').nth(1).waitFor();
  ok(await page.locator('.ing-check').first().isChecked(), 'отметката и новата рецепта стигат до първото устройство');
  await ctx.setOffline(true); await page.locator('.shop-list section .link-btn').last().click(); await page.waitForTimeout(1800);
  ok(/запазен в този браузър/.test(await page.locator('[data-status]').innerText()) && (await list(page)).length === 1, 'без връзка: списъкът работи и се казва, че ще се добави по-късно');
  await ctx.setOffline(false); await go(page, '/bg/spisak/'); await page.waitForTimeout(700);
  await go(two.page, '/bg/spisak/'); await two.page.waitForTimeout(700);
  ok((await list(two.page)).map((e) => e.slug).join() === 'tarator', 'премахнатата рецепта не се връща от другото устройство');

  // --- английски, телефон, тъмна тема ---
  const m = await open({ viewport: { width: 375, height: 812 }, colorScheme: 'dark' }); await m.ctx.request.post(`${BASE}/api/account/login`, { data: { email, password } });
  await m.page.addInitScript(() => localStorage.setItem('theme', 'dark'));
  await go(m.page, '/en/ebag-cart/'); await m.page.locator('[data-sum]').waitFor();
  const text = await m.page.locator('.ebag').evaluate((n) => { const c = n.cloneNode(true); c.querySelectorAll('select, input, a[target]').forEach((x) => x.remove()); return c.innerText; });
  ok(!/[Ѐ-ӿ]{3,}/.test(text), 'английската страница е без български текст (освен продуктите на магазина)');
  ok(await m.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'телефон: без хоризонтално превъртане');
  ok(await m.page.evaluate(() => [...document.querySelectorAll('.ebag *')].every((n) => Number(getComputedStyle(n).fontWeight) <= 400)), 'няма удебелен текст');
  ok((await m.page.locator('.ebag button:visible, .ebag select:visible, .ebag input[type=number]:visible').evaluateAll((a) => a.filter((n) => n.getBoundingClientRect().height < 40).length)) === 0, 'телефон: полетата и бутоните са удобни за натискане');
  await axeRun(m.page, 'английски, телефон, тъмна тема'); await shot(m.page, 'en-mobile-dark');

  // --- профил: изключване и изтриване ---
  await go(page, '/bg/profil/#nastroyki'); await page.locator('[data-ebag-disconnect]').waitFor();
  ok(/Свързан от/.test(await page.locator('[data-ebag-status]').innerText()), 'профилът показва връзката');
  await page.click('[data-ebag-disconnect]'); await page.locator('[data-ebag-connect]').waitFor();
  ok(/прекратена/.test(await page.locator('[data-ebag-status]').innerText()) && (await state()).links === 0, 'изключването прекратява връзката и в eBag');
  await axeRun(page, 'профил');
  for (const p of ['/bg/poveritelnost/', '/en/privacy/']) ok(await (await ctx.request.get(BASE + p)).text().then((h) => h.includes('id="ebag"')), `${p}: раздел за eBag`);
  await page.fill('#s-del', password); await page.click('[data-delete-form] button'); await page.waitForURL(/\/bg\/$/);
  ok((await ctx.request.post(`${BASE}/api/account/login`, { data: { email, password } })).status() === 401, 'пробният профил е изтрит');
  const errs = [page, two.page, m.page].flatMap((p) => p.errs).filter((e) => !e.includes(STUB) && !/50[23]|409|ERR_INTERNET_DISCONNECTED|Failed to fetch|NetworkError|access control checks|Load failed|status of 401|Could not connect|WebKit encountered an internal error/.test(e));
  ok(!errs.length, `без неочаквани грешки в конзолата ${errs.slice(0, 3).join(' | ')}`);
}
await browser.close();
const failed = results.filter((r) => !r.ok);
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify({ mode: MODE, browser: BROWSER, at: new Date().toISOString(), results }, null, 1));
console.log(`\neBag (${MODE}, ${BROWSER}): ${results.length - failed.length}/${results.length} проверки са успешни`);
process.exit(failed.length ? 1 : 0);
