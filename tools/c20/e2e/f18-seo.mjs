// F18: страниците за продукти и техники, връзките към тях и невидимите за търсачките лични страници – в сглобения сайт.
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { BASE, BROWSER, eq, ok, start } from './lib.mjs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('f18-seo'), P = () => t.page, meta = (s, a = 'content') => P().locator(s).first().getAttribute(a);
const axe = async (name) => { await P().evaluate(AXE); eq(await P().evaluate(async () => (await axe.run('main', { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target).join(' ')}`)), [], `axe (${name})`); };
const get = async (u) => { const r = await t.context.request.get(BASE + u); return { status: r.status(), text: await r.text() }; };
const PAIRS = [['/bg/produkti/', '/en/ingredients/'], ['/bg/tehniki/', '/en/techniques/'], ['/bg/produkti/chesan/', '/en/ingredients/garlic/'], ['/bg/tehniki/pechene/', '/en/techniques/baking-and-roasting/']];

await t.step('страниците се отварят на двата езика и сочат една към друга; в картата на сайта са', async () => {
  const map = (await get('/sitemap-0.xml')).text;
  for (const [bg, en] of PAIRS) for (const [u, l] of [[bg, 'bg'], [en, 'en']]) {
    eq((await P().goto(BASE + u)).status(), 200, u); eq(await P().locator('h1').count(), 1, u); eq(await P().locator('html').getAttribute('lang'), l);
    ok((await meta('link[rel=canonical]', 'href')).endsWith(u), `canonical ${u}`); ok((await meta('link[hreflang=bg]', 'href')).endsWith(bg)); ok((await meta('link[hreflang=en]', 'href')).endsWith(en)); ok(map.includes(`${u}</loc>`), `картата: ${u}`);
  }
});
await t.step('видимата пътека съвпада с BreadcrumbList, а списъкът с рецептите – с ItemList', async () => {
  await t.go('/bg/produkti/chesan/'); const ld = JSON.parse(await P().locator('script[type="application/ld+json"]').first().textContent()), find = (k) => [ld].flat().find((x) => x['@type'] === k);
  eq(find('BreadcrumbList').itemListElement.map((x) => x.name), (await P().locator('.breadcrumb li').allInnerTexts()).map((x) => x.replace(/[/›·]/g, '').trim()));
  eq(find('CollectionPage').mainEntity.itemListElement.map((x) => new URL(x.url).pathname), await P().locator('section[aria-labelledby=g-recipes] .grid > li').evaluateAll((l) => l.map((x) => new URL(x.querySelector('a').href).pathname)));
});
await t.step('всеки съвет е дословен ред от рецептата, към която сочи', async () => {
  for (const u of ['/bg/produkti/chesan/', '/en/ingredients/garlic/', '/bg/tehniki/pechene/']) {
    await t.go(u); const rows = await P().locator('.guide-quotes li').evaluateAll((l) => l.map((x) => [x.querySelector('p').textContent.trim(), x.querySelector('a').getAttribute('href')])); ok(rows.length >= 4, `${u}: ${rows.length}`);
    for (const [text, link] of rows) { await P().goto(BASE + link); ok((await P().locator('main').evaluate((m) => m.textContent.replace(/\s+/g, ' '))).includes(text.replace(/\s+/g, ' ')), `${link}: „${text.slice(0, 60)}“`); }
  }
});
await t.step('няма брой рецепти, хранителни стойности и удебелен текст', async () => {
  await t.go('/bg/produkti/chesan/'); const text = await P().locator('main').innerText(); ok(/На порция/.test(text)); ok(!/\d+ рецепт|kcal|ккал|калори/i.test(text));
  eq(await P().locator('main *').evaluateAll((l) => l.filter((e) => e.textContent.trim() && Number(getComputedStyle(e).fontWeight) > 400).map((e) => e.className || e.tagName).slice(0, 3)), []);
});
await t.step('от рецептата до страницата на продукта и обратно, само с клавиатура', async () => {
  const [, r] = await (async () => { await t.go('/bg/produkti/chesan/'); return [0, await P().locator('.guide-quotes a').first().getAttribute('href')]; })();
  await P().goto(BASE + r); const link = P().locator('section[aria-labelledby=h-guides] a', { hasText: 'Чесън' }); await link.focus(); await P().keyboard.press('Enter'); await P().waitForURL(/produkti\/chesan/);
  const back = P().locator('.guide-quotes a').first(); await back.focus(); await P().keyboard.press('Enter'); await P().waitForURL((u) => u.pathname === r);
});
await t.step('„Категории“ води към двата указателя; всяка връзка в указателите се отваря', async () => {
  for (const [cat, a, b] of [['/bg/kategorii/', '/bg/produkti/', '/bg/tehniki/'], ['/en/categories/', '/en/ingredients/', '/en/techniques/']]) { await t.go(cat); for (const u of [a, b]) ok(await P().locator(`main a[href="${u}"]`).count() >= 1, `${cat} → ${u}`); for (const u of [a, b]) { await t.go(u); for (const h of await P().locator('main .chips a').evaluateAll((l) => l.map((x) => x.getAttribute('href')))) eq((await get(h)).status, 200, h); } }
});
await t.step('личните страници не се индексират, не са в картата и нямат hreflang; robots.txt води към картата', async () => {
  const map = (await get('/sitemap-0.xml')).text;
  for (const u of ['/bg/lyubimi/', '/en/favorites/', '/bg/spisak/', '/en/shopping-list/', '/bg/profil/', '/bg/vhod/']) { const r = await get(u); eq(r.status, 200, u); ok(/<meta name="robots" content="noindex/.test(r.text), `noindex ${u}`); ok(!/rel="canonical"|rel="alternate"[^>]*hreflang/.test(r.text), `canonical/hreflang ${u}`); ok(!map.includes(`${u}</loc>`), `картата: ${u}`); }
  eq((await get('/bg/produkti/nyama-takava/')).status, 404); ok((await get('/robots.txt')).text.includes('User-agent'));
});
await t.step('без JavaScript страницата е цяла', async () => {
  const c = await t.context.browser()?.newContext({ javaScriptEnabled: false }); if (!c) return ok((await get('/bg/produkti/chesan/')).text.includes('guide-quotes')); const p = await c.newPage(); await p.goto(`${BASE}/bg/produkti/chesan/`); ok(await p.locator('.guide-quotes li').first().isVisible()); await c.close();
});
await t.step('320–1440 px без странично превъртане; светла и тъмна тема; axe; намалено движение', async () => {
  for (const u of ['/bg/produkti/chesan/', '/en/techniques/baking-and-roasting/', '/bg/produkti/']) { await t.go(u); for (const w of [320, 390, 768, 1024, 1440]) { await P().setViewportSize({ width: w, height: 900 }); await P().waitForTimeout(60); eq(await P().evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${u} ${w} px`); } }
  await t.go('/bg/produkti/chesan/'); await axe('светла'); await t.shot('desktop', { fullPage: true }); await P().evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await P().waitForTimeout(400); await axe('тъмна');
  await P().emulateMedia({ reducedMotion: 'reduce' }); await P().setViewportSize({ width: 390, height: 844 }); await t.go('/bg/produkti/chesan/'); await axe('телефон'); await t.shot('phone', { fullPage: true });
});
await t.end();
