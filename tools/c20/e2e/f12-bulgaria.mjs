// F12 „Кулинарна карта на България“ (през tools/c20/f12-states.sh, с тестови решения): области, директни адреси, само потвърдени
// и публикувани рецепти, множество области, неуточнен произход, клавиатура, без JavaScript, BG/EN, 320–1440 px, теми, axe, T06.
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { start, ok, eq, BASE, BROWSER } from './lib.mjs';
import { chromium, firefox, webkit } from 'playwright';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('f12-bulgaria'), P = () => t.page;
const BG = '/bg/karta-na-balgariya/', EN = '/en/map-of-bulgaria/';
const IDS = ['rhodopes', 'thrace', 'shopluk', 'dobrudzha', 'pirin', 'strandzha', 'northwest', 'black-sea'];
const fx = await (async () => { await t.go(BG); return (await P().request.get(`${BASE}/f12-fixture.json`)).json(); })();
const linksIn = (sel) => P().locator(sel).evaluateAll((l) => [...new Set(l.map((a) => a.getAttribute('href')).filter((h) => h.includes('/recepti/') || h.includes('/recipes/')))].map((h) => h.split('/').filter(Boolean).pop()).sort());
const kind = (k) => linksIn(`[data-bgm-kind="${k}"] a`);
const axe = async (name) => { await P().evaluate(AXE); eq(await P().evaluate(async () => (await axe.run('main', { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`)), [], `axe ${name}`); };

await t.step('осемте области на картата и в списъка, „неуточнен произход“ и бележка, че границите са ориентировъчни', async () => {
  await t.go(BG);
  eq(await P().locator('[data-bgm]').evaluateAll((l) => l.map((a) => a.dataset.bgm).sort()), [...IDS].sort());
  for (const id of [...IDS, 'unspecified']) ok(await P().locator(`.bgm-list a[href="${BG}${id}/"]`).count() === 1, id);
  ok((await P().locator('.bgm-note').first().textContent()).includes('не са административни или исторически граници'));
});

await t.step('всяка област има директен адрес с описание, продукти, техники, ястия и източници с дата', async () => {
  for (const id of IDS) {
    eq((await P().request.get(`${BASE}${BG}${id}/`)).status(), 200, id);
    await t.go(`${BG}${id}/`);
    for (const s of ['#bgm-pr', '#bgm-te', '#bgm-di', '#bgm-re', '#bgm-so']) eq(await P().locator(s).count(), 1, `${id} ${s}`);
    ok((await P().locator('.bgm-sources li').count()) >= 1 && (await P().locator('.bgm-sources').textContent()).includes('проверено на'), id);
    eq(await P().locator('[data-bgm][aria-current="page"]').getAttribute('data-bgm'), id);
  }
  eq((await P().request.get(`${BASE}${BG}nyama/`)).status(), 404);
});

await t.step('само потвърдени и публикувани връзки, разделени по вид; една рецепта в две области', async () => {
  await t.go(`${BG}rhodopes/`);
  eq(await kind('traditional'), [fx.traditional]); eq(await kind('variant'), [fx.multi]); eq(await kind('interpretation'), []);
  const all = await linksIn('main a');
  ok(!all.includes(fx.rejected) && !all.includes(fx.draft) && !all.includes('nyama-takava-recepta'), 'отхвърлени, чернови и липсващи не се виждат');
  eq((await P().request.get(`${BASE}/bg/recepti/${fx.draft}/`)).status(), 404);
  await t.go(`${BG}thrace/`); eq(await kind('interpretation'), [fx.multi]);
});

await t.step('предложение от текста, което никой не е потвърдил, не се показва; празната област го казва честно', async () => {
  await t.go(`${BG}pirin/`); // „Банска капама“ назовава Банско, но няма решение
  ok(await P().locator('[data-bgm-empty]').isVisible()); ok(!(await linksIn('main a')).includes('banska-kapama'));
});

await t.step('неуточнен произход: българските рецепти без потвърдена област', async () => {
  await t.go(`${BG}unspecified/`);
  const list = await linksIn('.bgm-unknown a');
  ok(list.includes('banska-kapama') && list.includes(fx.rejected));
  ok(!list.includes(fx.multi) && !list.includes(fx.traditional) && !list.includes(fx.draft));
});

await t.step('само с клавиатура: от картата до област и от нея до рецепта (T06), после до кухня на картата на света', async () => {
  await t.go(BG);
  const a = P().locator('[data-bgm="rhodopes"]'); await a.focus();
  await Promise.all([P().waitForURL(/rhodopes/), P().keyboard.press('Enter')]);
  const r = P().locator('[data-bgm-kind="traditional"] .card-title a'); await r.focus();
  await Promise.all([P().waitForURL(new RegExp(fx.traditional)), P().keyboard.press('Enter')]);
  await P().goBack(); await P().waitForURL(/rhodopes/);
  await t.go(BG); await Promise.all([P().waitForURL(/karta-na-sveta/), P().locator('main a[href="/bg/karta-na-sveta/"]').press('Enter')]);
  await P().locator('[data-wm-item="bulgarian"] [data-wm-pick]').press('Enter');
  const n = Number((await P().locator('[data-wm-picked] [data-wm-count]').textContent()).match(/\d+/)[0]);
  eq(await P().locator('[data-wm-picked] details a').count(), n, 'броят спрямо списъка');
  await P().locator('main a[href="/bg/karta-na-balgariya/"]').press('Enter'); await P().waitForURL(/karta-na-balgariya\/$/);
});

await t.step('връзки от „Кухни“, английски, hreflang и карта на сайта', async () => {
  await t.go('/bg/kategorii/'); eq(await P().locator(`main a[href="${BG}"]`).count(), 1);
  await t.go(`${EN}rhodopes/`);
  eq(await P().locator('h1').textContent(), 'The Rhodopes'); eq(await kind('traditional'), [fx.traditional]);
  ok(!/[а-я]/i.test(await P().locator('.bgm-facts, .bgm-map, .page-head').allInnerTexts().then((l) => l.join(''))), 'без кирилица');
  eq(await P().locator('link[hreflang="bg"]').getAttribute('href').then((h) => new URL(h).pathname), `${BG}rhodopes/`);
  const map = await (await P().request.get(`${BASE}/sitemap-0.xml`)).text();
  for (const u of [BG, EN, `${BG}black-sea/`, `${EN}unspecified/`]) ok(map.includes(u), u);
});

await t.step('без JavaScript всичко е достъпно', async () => {
  const b = await { chromium, firefox, webkit }[BROWSER].launch(), c = await b.newContext({ javaScriptEnabled: false }), p = await c.newPage();
  await p.goto(BASE + BG); await Promise.all([p.waitForURL(/thrace/), p.locator('.bgm-list a[href$="/thrace/"]').click()]);
  ok(await p.locator('[data-bgm-kind="interpretation"]').isVisible()); await b.close();
});

await t.step('320–1440 px, двете теми, намалено движение, axe, без хоризонтално превъртане, цели 44 px', async () => {
  await P().emulateMedia({ reducedMotion: 'reduce' });
  for (const theme of ['light', 'dark']) for (const w of [320, 390, 768, 1024, 1440]) {
    await P().setViewportSize({ width: w, height: 900 });
    for (const u of [BG, `${BG}rhodopes/`]) {
      await t.go(u); await P().evaluate((x) => localStorage.setItem('theme', x), theme); await t.go(u);
      eq(await P().evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${w} ${theme} ${u}`);
      if (w === 390 || w === 1440) { await P().waitForTimeout(700); await axe(`${w} ${theme} ${u}`); }
    }
    if (theme === 'light' && (w === 390 || w === 1440)) { await t.go(BG); await t.shot(`bgmap-${w}`); }
  }
  await P().setViewportSize({ width: 390, height: 844 }); await t.go(BG);
  for (const a of await P().locator('.bgm-list a, .bgm-links a').all()) ok((await a.boundingBox()).height >= 43.5);
});
await t.end();
