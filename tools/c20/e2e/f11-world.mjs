// F11 „Кулинарна карта на света“: списък и брой, избор, адрес и връщане, търсене и филтри, карта (клавиатура, докосване, увеличаване,
// малки острови), без JavaScript, без геометрия, BG/EN, 320–1440 px, теми, намалено движение, axe.
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { start, ok, eq, BASE, BROWSER, OUT } from './lib.mjs';
import { chromium, firefox, webkit } from 'playwright';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('f11-world', { hasTouch: true });
const P = () => t.page, BG = '/bg/karta-na-sveta/', EN = '/en/world-map/';
const item = (id) => P().locator(`[data-wm-item="${id}"]`);
const picked = () => P().locator('[data-wm-picked]');
const path = (c) => P().locator(`.wm-has[data-wm-code="${c}"]`);
const viewBox = () => P().locator('.wm-svg').getAttribute('viewBox').then((v) => v.split(' ').map(Number));
const open = async (u = BG) => { await t.go(u); await P().locator('.wm-map').scrollIntoViewIfNeeded(); await P().locator('.wm-svg').waitFor(); };
const tapAt = async (code, dx = 0) => { // точката на маркера в екранни координати
  const p = await P().evaluate(async (c) => (await (await fetch('/geo/world.json')).json()).countries.find((x) => x.c === c), code);
  await P().locator('.wm-frame').scrollIntoViewIfNeeded();
  const r = await P().locator('.wm-svg').boundingBox(), [vx, vy, vw] = await viewBox();
  await P().mouse.click(r.x + ((p.x - vx) * r.width) / vw + dx, r.y + ((p.y - vy) * r.width) / vw);
};

await t.step('броят на всяка кухня е колкото рецептите в списъка ѝ и връзките водят към съществуващи страници', async () => {
  await t.go(BG);
  const rows = await P().locator('[data-wm-item]').evaluateAll((l) => l.map((li) => ({ id: li.dataset.wmItem, n: Number(li.querySelector('[data-wm-count]').textContent.match(/\d+/)[0]), links: [...li.querySelectorAll('details a')].map((a) => a.getAttribute('href')) })));
  ok(rows.length >= 3, `кухни: ${rows.length}`);
  for (const r of rows) eq(r.links.length, r.n, r.id);
  for (const r of rows.slice(0, 6)) eq((await P().request.get(BASE + r.links[0])).status(), 200, r.links[0]);
  // същите бройки като на страницата „Кухни“
  await t.go('/bg/kategorii/');
  const tiles = await P().locator('.dcuis a').allTextContents();
  for (const r of rows) ok(tiles.some((x) => new RegExp(`(^|\\D)${r.n}\\s+рецепт`).test(x)), `${r.id}: ${r.n}`);
  ok(await P().locator(`a[href="${BG}"]`).count() === 1, 'връзка от „Кухни“');
});

await t.step('държавата идва от таблицата; регионалната кухня не е приписана на една държава', async () => {
  await t.go(BG);
  eq((await item('french').locator('[data-wm-where]').textContent()).trim(), 'Държава: Франция');
  if (await item('asian').count()) eq((await item('asian').locator('[data-wm-where]').textContent()).trim(), 'Културен регион: Азия');
  if (await item('scandinavian').count()) eq((await item('scandinavian').locator('[data-wm-where]').textContent()).trim(), 'Културен регион: Скандинавия (Дания, Норвегия, Швеция)');
});

await t.step('избор от списъка, споделим адрес, назад и напред', async () => {
  await open();
  await item('french').locator('[data-wm-pick]').click();
  eq(new URL(P().url()).search, '?cuisine=french');
  ok(await picked().isVisible()); eq(await picked().locator('h3').textContent(), 'Френска');
  eq(await path('FR').getAttribute('aria-pressed'), 'true');
  ok((await P().locator('[data-wm-status]').textContent()).includes('Франция'), 'съобщение за екранен четец');
  await item('spanish').locator('[data-wm-pick]').click();
  await P().goBack(); await P().waitForFunction(() => location.search === '?cuisine=french');
  eq(await picked().locator('h3').textContent(), 'Френска');
  await P().goBack(); await P().waitForFunction(() => location.search === '');
  ok(await picked().isHidden()); eq(await path('FR').getAttribute('aria-pressed'), 'false');
  await P().goForward(); await P().waitForFunction(() => location.search === '?cuisine=french');
  await open(`${BG}?cuisine=spanish`); // споделен адрес
  eq(await picked().locator('h3').textContent(), 'Испанска'); eq(await path('ES').getAttribute('aria-pressed'), 'true');
  ok((await viewBox())[2] < 1000, 'приближено към избраната');
  await open(`${BG}?cuisine=no-such`); ok(await picked().isHidden(), 'непознат избор се пренебрегва');
});

await t.step('търсене, филтри, нулев резултат и изчистване', async () => {
  await open();
  const q = P().locator('input[name="q"]'), shown = P().locator('[data-wm-item]:visible'), all = await shown.count();
  await q.fill('франц'); eq(await shown.count(), 1); eq(await shown.getAttribute('data-wm-item'), 'french');
  ok((await P().url()).includes('q='));
  await q.fill('Mexico'); eq(await shown.count(), 1, 'държава на английски');
  await q.fill('няматакава'); eq(await shown.count(), 0); ok((await P().locator('[data-wm-status]').textContent()).startsWith('Няма кухня'));
  await P().locator('[data-wm-reset]').click(); eq(await shown.count(), all);
  await P().locator('select[name="part"]').selectOption('americas'); ok((await shown.count()) >= 1 && (await item('french').isHidden()));
  ok((await path('FR').getAttribute('class')).includes('wm-dim'));
  await P().locator('select[name="kind"]').selectOption('region'); ok((await shown.evaluateAll((l) => l.every((x) => x.dataset.wmKind === 'region'))));
  await P().reload(); eq(await P().locator('select[name="part"]').inputValue(), 'americas', 'филтрите остават след презареждане');
});

await t.step('карта само с клавиатура: стрелки, Enter, увеличаване, 0, Tab към списъка', async () => {
  await open();
  const stop = P().locator('.wm-has[tabindex="0"]'); eq(await stop.count(), 1, 'един спирка за Tab');
  await stop.focus(); const first = await stop.getAttribute('data-wm-code');
  await P().keyboard.press('ArrowRight'); const second = await P().evaluate(() => document.activeElement.getAttribute('data-wm-code'));
  ok(second && second !== first);
  await P().keyboard.press('Enter'); ok(await picked().isVisible()); eq(await path(second).getAttribute('aria-pressed'), 'true');
  ok((await path(second).getAttribute('aria-label')).includes('–'), 'име на държавата и кухнята');
  await P().keyboard.press('0'); eq((await viewBox())[2], 1000);
  await P().keyboard.press('+'); ok((await viewBox())[2] < 1000);
  await P().keyboard.press('-'); eq((await viewBox())[2], 1000);
  await P().keyboard.press('Tab'); ok(!(await P().evaluate(() => document.activeElement.classList.contains('wm-has'))), 'Tab напуска картата');
  await P().locator('[data-wm-clear]').click(); ok(await picked().isHidden());
});

await t.step('копчета за увеличаване, влачене и докосване на малък остров', async () => {
  await P().setViewportSize({ width: 390, height: 844 }); await open();
  for (const b of await P().locator('.wm-tools .btn, .wm-links a:visible, .wm details summary').all().then((a) => a.slice(0, 8))) ok((await b.boundingBox()).height >= 43.5, 'цел 44 px');
  await P().locator('[data-wm-zoom="in"]').click(); await P().locator('[data-wm-zoom="in"]').click();
  const before = await viewBox(); ok(before[2] < 500);
  await P().locator('.wm-frame').scrollIntoViewIfNeeded(); const r = await P().locator('.wm-svg').boundingBox();
  await P().mouse.move(r.x + r.width / 2, r.y + r.height / 2); await P().mouse.down(); await P().mouse.move(r.x + r.width / 2 - 80, r.y + r.height / 2, { steps: 4 }); await P().mouse.up();
  ok((await viewBox())[0] > before[0], 'влачене'); eq(new URL(P().url()).search, '', 'влаченето не избира');
  await P().locator('[data-wm-zoom="reset"]').click();
  const small = (await item('singaporean').count()) ? ['SG', 'singaporean'] : ['MX', 'mexican'];
  await tapAt(small[0], 6); eq(new URL(P().url()).search, `?cuisine=${small[1]}`, 'докосване до маркера');
  await P().setViewportSize({ width: 1280, height: 900 });
});

await t.step('избраното не е само цвят: пунктиран дебел контур, друг знак и текст', async () => {
  await open(`${BG}?cuisine=french`);
  const css = await path('FR').evaluate((e) => ({ dash: getComputedStyle(e).strokeDasharray, w: parseFloat(getComputedStyle(e).strokeWidth) }));
  ok(css.dash !== 'none' && css.w >= 3, JSON.stringify(css));
  ok((await P().locator('.wm-mark.wm-selected').getAttribute('d')).includes('h'), 'квадратен знак');
  eq(await item('french').getAttribute('aria-current'), 'true');
});

await t.step('геометрията се зарежда отделно; при грешка списъкът работи и „Опитайте отново“ я връща', async () => {
  const html = await (await P().request.get(BASE + BG)).text(); ok(!/class="wm-(has|land)| d="M[^"]{4000}/.test(html), 'няма геометрия в HTML');
  for (const bad of [{ status: 500, body: '' }, { status: 200, body: '{"повредено' }]) {
    await P().route('**/geo/world.json', (r) => r.fulfill(bad));
    await t.go(BG); await P().locator('.wm-map').scrollIntoViewIfNeeded(); await P().locator('[data-wm-fail]').waitFor();
    await item('french').locator('[data-wm-pick]').click(); eq(await picked().locator('h3').textContent(), 'Френска');
    await P().locator('input[name="q"]').fill('испан'); eq(await P().locator('[data-wm-item]:visible').count(), 1);
    await P().unroute('**/geo/world.json'); await P().locator('[data-wm-retry]').click(); await P().locator('.wm-svg').waitFor();
    ok(await P().locator('[data-wm-fail]').isHidden());
  }
  t.errors.length = 0; // грешката 500 е нарочна
});

await t.step('без JavaScript: пълен списък с рецептите, без мъртви копчета', async () => {
  const b = await { chromium, firefox, webkit }[BROWSER].launch(), c = await b.newContext({ javaScriptEnabled: false }), p = await c.newPage();
  await p.goto(BASE + BG);
  ok((await p.locator('[data-wm-item]:visible').count()) >= 3); ok(await p.locator('.wm-map').isHidden()); ok(await p.locator('.wm-filters').isHidden()); eq(await p.locator('[data-wm-pick]:visible').count(), 0);
  await p.locator('[data-wm-item="french"] summary').click(); ok(await p.locator('[data-wm-item="french"] details a').first().isVisible());
  await b.close();
});

await t.step('английски, hreflang и карта на сайта', async () => {
  await open(`${EN}?cuisine=french`);
  eq(await P().locator('h1').textContent(), 'World food map'); eq(await picked().locator('h3').textContent(), 'French');
  eq(await path('FR').getAttribute('aria-label'), 'France – French');
  ok(!/[а-я]/i.test((await P().locator('.wm').innerText()).replace(/\s/g, '')), 'без кирилица в английския изглед');
  eq(await P().locator('link[hreflang="bg"]').getAttribute('href').then((h) => new URL(h).pathname), BG);
  const map = await (await P().request.get(`${BASE}/sitemap-0.xml`)).text(); ok(map.includes(BG) && map.includes(EN), 'sitemap');
});

await t.step('320–1440 px, светла и тъмна тема, намалено движение, axe, без хоризонтално превъртане', async () => {
  await P().emulateMedia({ reducedMotion: 'reduce' });
  for (const theme of ['light', 'dark']) for (const w of [320, 390, 768, 1024, 1440]) {
    await P().setViewportSize({ width: w, height: 900 }); await P().evaluate((x) => localStorage.setItem('theme', x), theme); // запазеният избор на посетителя
    await open(`${BG}?cuisine=french`);
    eq(await P().evaluate(() => document.documentElement.dataset.theme), theme);
    eq(await P().evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${w} ${theme}`);
    if (w === 390 || w === 1440) {
      await P().waitForTimeout(500); await P().evaluate(AXE);
      eq(await P().evaluate(async () => (await axe.run('main', { resultTypes: ['violations'] })).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`)), [], `axe ${w} ${theme}`);
      if (theme === 'light') await t.shot(`world-${w}`);
    }
  }
});
await t.end();
