// F13 „Сезонен кулинарен календар“: подменен часовник и различна часова зона на браузъра, смяна в полунощ без презареждане,
// събуждане, смяна на година, без JavaScript, постоянните коледни адреси, BG/EN, размери, теми, клавиатура, axe.
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { BASE, BROWSER, eq, ok, start } from './lib.mjs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
// Браузър в Окланд: там вече е следващият ден, а календарът трябва да следва София
const t = await start('f13-seasons', { timezoneId: 'Pacific/Auckland' });
const P = () => t.page;
const home = () => P().locator('.season-home');
const title = async () => (await home().locator('[data-season-for]:not([hidden]) h2').textContent()).trim();
const shownPanels = () => home().locator('[data-season-for]:visible').count();
// часовникът е подменен, затова се чака отвън: контрастът не се мери по средата на смяната на темата
const settled = async () => { for (let i = 0; i < 40 && await P().evaluate(() => document.getAnimations().some((x) => x.playState === 'running' && x.effect?.getComputedTiming().iterations !== Infinity)); i++) await P().waitForTimeout(100); };
const axe = async (name, sel = 'main') => { await settled(); await P().evaluate(AXE); eq(await P().evaluate(async (s) => (await axe.run(s, { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`), sel), [], `axe ${name}`); };
const at = async (iso, url) => { await P().clock.setSystemTime(new Date(iso)); await t.go(url); };
const noOverflow = async (w) => ok((await P().evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `хоризонтално превъртане при ${w}px`);

await P().clock.install({ time: new Date('2026-12-24T21:58:00Z') }); // 23:58 на Бъдни вечер в София
await t.go('/bg/');
await t.step('начална: периодът е по деня в София, не по часовата зона на браузъра', async () => {
  eq(await P().evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone), 'Pacific/Auckland');
  eq(await title(), 'Бъдни вечер'); eq(await shownPanels(), 1);
  ok(!/\d+\s+рецепт/i.test(await home().textContent()), 'без брой рецепти');
});
await t.step('отворена страница през полунощ: сменя се на Коледа без презареждане', async () => {
  await P().evaluate(() => { window.__same = true; });
  await P().clock.runFor('03:00'); eq(await title(), 'Коледа'); eq(await shownPanels(), 1); ok(await P().evaluate(() => window.__same), 'без презареждане');
});
await t.step('събуждане след дни (visibilitychange): показва новия период, също и през Нова година', async () => {
  await P().clock.setSystemTime(new Date('2027-01-01T21:59:00Z')); await P().evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); eq(await title(), 'Коледа');
  await P().clock.runFor('02:00'); eq(await title(), 'Зимна кухня');
});
await t.step('Великден 2027, Гергьовден, Трифон Зарезан, есен – всеки на своята дата', async () => {
  for (const [iso, name] of [['2027-02-01T08:00:00Z', 'Трифон Зарезан'], ['2027-04-26T08:00:00Z', 'Великден'], ['2027-05-06T08:00:00Z', 'Гергьовден'], ['2027-07-01T08:00:00Z', 'Лятна трапеза'], ['2028-02-29T08:00:00Z', 'Зимна кухня'], ['2027-09-30T21:30:00Z', 'Есенни продукти'], ['2027-03-27T22:30:00Z', 'Пролет']]) { await at(iso, '/bg/'); eq(await title(), name, iso); eq(await shownPanels(), 1); }
});
await t.step('връзките в раздела водят към календара и към съществуваща рецепта', async () => {
  await at('2026-12-26T10:00:00Z', '/bg/');
  const links = await home().locator('[data-season-for]:not([hidden]) a').evaluateAll((a) => a.map((x) => x.getAttribute('href'))); ok(links.includes('/bg/sezonen-kalendar/#season-christmas'), links.join());
  for (const u of links) eq((await P().request.get(BASE + u.split('#')[0])).status(), 200, u);
});
await t.step('календарът: всички девет периода, текущият е отбелязан, източници с дата, смяна в полунощ', async () => {
  await at('2026-12-24T21:58:00Z', '/bg/sezonen-kalendar/');
  eq(await P().locator('.season-list li').count(), 9); eq(await P().locator('.season-block').count(), 9);
  const current = async () => P().locator('.season-list a[aria-current="date"] .season-list-title').allTextContents();
  eq(await current(), ['Бъдни вечер']); await P().clock.runFor('03:00'); eq(await current(), ['Коледа']);
  eq(await P().locator('.season-now span:visible').count(), 1); ok((await P().locator('.season-now span:visible').textContent()).includes('Коледа'));
  for (const d of await P().locator('.season-sources').all()) ok((await d.locator('li').count()) >= 1 && /проверено на .*2026/.test(await d.textContent()));
  ok((await P().locator('#season-easter').textContent()).includes('2 май 2027'), 'датата на Великден 2027');
  ok((await P().locator('#season-trifon').textContent()).includes('14 февруари'));
  ok(!/\d+\s+рецепт/i.test(await P().locator('main').textContent()), 'без брой рецепти');
  await t.shot('desktop');
});
await t.step('клавиатура: от списъка с Enter се стига до периода; източниците се отварят', async () => {
  await P().locator('[data-season-link="easter"]').focus(); await P().keyboard.press('Enter'); eq(new URL(P().url()).hash, '#season-easter');
  await P().locator('#season-easter summary').focus(); await P().keyboard.press('Enter'); ok(await P().locator('#season-easter .season-sources a').first().isVisible());
});
await t.step('постоянните адреси на коледните страници остават и са свързани', async () => {
  for (const u of ['/bg/balgarska-koledna-trapeza/', '/bg/mezhdunarodna-koledna-trapeza/', '/en/bulgarian-christmas-table/', '/en/international-christmas-table/']) eq((await P().request.get(BASE + u)).status(), 200, u);
  eq(await P().locator('#season-eve a[href="/bg/balgarska-koledna-trapeza/"]').count(), 1);
  ok((await (await P().request.get(BASE + '/sitemap-0.xml')).text()).includes('/en/seasonal-calendar/'), 'в картата на сайта');
});
await t.step('английски: същият период и календар', async () => {
  await at('2027-04-28T10:00:00Z', '/en/'); eq(await title(), 'Easter');
  await at('2027-04-28T10:00:00Z', '/en/seasonal-calendar/'); eq(await P().locator('h1').textContent(), 'Seasonal cooking calendar'); eq(await P().locator('.season-list a[aria-current] .season-list-title').textContent(), 'Easter');
});
await t.step('320–1440 px, светла и тъмна тема, намалено движение, axe', async () => {
  for (const url of ['/bg/sezonen-kalendar/', '/bg/']) {
    await at('2026-12-26T10:00:00Z', url);
    for (const w of [320, 390, 768, 1024, 1440]) { await P().setViewportSize({ width: w, height: 800 }); await noOverflow(w); }
  }
  await P().clock.runFor(2000);
  for (const theme of ['light', 'dark']) {
    await at('2026-12-26T10:00:00Z', '/bg/sezonen-kalendar/'); await P().emulateMedia({ reducedMotion: 'reduce', colorScheme: theme }); await P().evaluate((x) => { document.documentElement.dataset.theme = x; }, theme);
    await P().clock.runFor(2000); await P().waitForTimeout(600); await axe(`${theme} календар`);
    await at('2026-12-26T10:00:00Z', '/bg/'); await P().evaluate((x) => { document.documentElement.dataset.theme = x; }, theme); await home().scrollIntoViewIfNeeded(); await P().clock.runFor(2000); await P().waitForTimeout(600); await axe(`${theme} начална`, '.season-home');
  }
  await P().setViewportSize({ width: 390, height: 844 }); await at('2026-12-26T10:00:00Z', '/bg/'); await home().scrollIntoViewIfNeeded(); await P().clock.runFor(3000); await t.shot('mobile');
});
await t.step('без проблясване и разместване: при остарял (кеширан) HTML периодът е сменен още при четенето на страницата', async () => {
  await P().addInitScript(() => {
    window.__first = null; window.__cls = 0;
    // първият миг, в който след раздела вече има съдържание: още преди модулите и преди зареждането да е приключило
    new MutationObserver((_, o) => { const s = document.querySelector('.season-home'); if (s?.nextElementSibling) { window.__first = [document.readyState, s.querySelector('[data-season-for]:not([hidden]) h2')?.textContent]; o.disconnect(); } }).observe(document, { childList: true, subtree: true });
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput && e.sources?.some((x) => x.node?.closest?.('.season-home'))) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {}
  });
  await at('2027-07-01T08:00:00Z', '/bg/'); eq(await P().evaluate(() => window.__first), ['loading', 'Лятна трапеза']);
  await home().scrollIntoViewIfNeeded(); await P().waitForTimeout(500); eq(await P().evaluate(() => window.__cls), 0);
});
await t.step('без JavaScript: един смислен период на началната и целият календар', async () => {
  const b = await P().context().browser(); const c = b ? await b.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } }) : null;
  const own = c ?? (await (await import('playwright'))[BROWSER].launchPersistentContext(fs.mkdtempSync('/tmp/nojs-'), { javaScriptEnabled: false }));
  const p = await own.newPage(); await p.goto(BASE + '/bg/'); eq(await p.locator('.season-home [data-season-for]:visible').count(), 1);
  await p.goto(BASE + '/bg/sezonen-kalendar/'); eq(await p.locator('.season-block:visible').count(), 9); eq(await p.locator('.season-now span:visible').count(), 1); await own.close();
});
await t.end();
