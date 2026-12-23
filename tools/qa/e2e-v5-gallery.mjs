// Приемен тест на визуалната галерия (v5) в истински браузър. Пуска се само в изолираната среда от run-v5-gallery.sh
// (празна папка с рецепти, временна база, две тестови рецепти с 10 и 3 снимки). Не отпечатва данни за вход.
import fs from 'node:fs';
import { BASE, launch, newPage, login, expect, summary, results, makePng } from './lib.mjs';

const SLUG = 'test-priemen-test', OTHER = 'test-vtora-retsepta';
const OUT = process.env.OUT || '/tmp';
const RUN = process.env.RUN || '1';
const EDIT = `${BASE}/admin/recipes/${SLUG}/edit`;
const t0 = Date.now();
const shot = (page, name) => page.screenshot({ path: `${OUT}/v5-run${RUN}-${name}.png`, fullPage: false }).catch(() => {});

const domOrder = (page) => page.$$eval('.vgal .vcard', (xs) => xs.map((x) => x.dataset.file));
const serverPhotos = (page, slug = SLUG) => page.evaluate(async (s) => (await (await fetch(`/admin/api/recipes/${s}/photos`)).json()), slug);
const serverOrder = async (page, slug = SLUG) => (await serverPhotos(page, slug)).items.map((i) => i.file);
const serverRecipe = (page, slug = SLUG) => page.evaluate(async (s) => (await (await fetch(`/admin/api/recipes/${s}`)).json()), slug);
const saved = (page) => page.waitForFunction(() => document.querySelector('.gal-save')?.dataset.state === 'saved', null, { timeout: 8000 }).then(() => true, () => false);
const card = (page, i) => page.locator('.vgal .vcard').nth(i);
const toastText = (page) => page.locator('.toast').innerText().catch(() => '');
async function openEditor(page) {
  await page.goto(EDIT, { waitUntil: 'load' });
  await page.waitForSelector('.vgal .vcard', { timeout: 10000 });
  await page.locator('.vgal').scrollIntoViewIfNeeded();
}
/** Влачене с мишка от центъра на снимка `from` до лявата четвърт на снимка `to` (на стъпки, както човек). */
// Ако целта е извън екрана, показалецът се задържа до горния край, докато страницата се превърти сама (както би направил човек).
async function mouseDrag(page, from, to) {
  await card(page, from).scrollIntoViewIfNeeded();
  const a = await card(page, from).locator('.vimg').boundingBox();
  const ax = a.x + a.width / 2, ay = a.y + a.height / 2;
  await page.mouse.move(ax, ay);
  await page.mouse.down();
  await page.mouse.move(ax + 10, ay - 10);
  const inView = async () => { const b = await card(page, to).locator('.vimg').boundingBox(); return b && b.y > 60 && b.y + b.height < page.viewportSize().height ? b : null; };
  let b = await inView();
  for (let k = 0; !b && k < 60; k++) { await page.mouse.move(ax, 20); await page.waitForTimeout(50); b = await inView(); }
  b = b || await card(page, to).locator('.vimg').boundingBox();
  const tx = b.x + b.width * 0.2, ty = b.y + b.height / 2;
  for (let k = 1; k <= 8; k++) await page.mouse.move(ax + ((tx - ax) * k) / 8, 20 + ((ty - 20) * k) / 8);
  await page.waitForTimeout(80);
  await page.mouse.up();
}

const browser = await launch();
try {
  // ---------- 1. Вход и отваряне ----------
  const { ctx, page } = await newPage(browser);
  await login(page);
  expect(!page.url().includes('/login'), 'вход в администрацията');
  await openEditor(page);
  const initial = await domOrder(page);
  expect(initial.length === 10, `галерията показва 10 снимки (${initial.length})`);
  expect(await page.locator('.vcard .vimg img').first().evaluate((i) => i.src.includes('/admin/media/card/')), 'миниатюрите са 640 px (card)');
  await shot(page, '01-gallery');

  // ---------- 2. Влачене 10 → 1 (с автоматично превъртане), автоматичен запис ----------
  await mouseDrag(page, 9, 0);
  let o = await domOrder(page);
  expect(o[0] === initial[9] && o[1] === initial[0], 'влачене с мишка: снимка 10 става първа');
  expect(await saved(page), 'подредбата се записва автоматично (състояние „Записано“)');
  expect(JSON.stringify(await serverOrder(page)) === JSON.stringify(o), 'сървърът пази новия ред');
  await shot(page, '02-after-drag');

  // ---------- 3. Отмяна и връщане (Ctrl+Z / Ctrl+Shift+Z), синхронизирани със сървъра ----------
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(100);
  expect(JSON.stringify(await domOrder(page)) === JSON.stringify(initial), 'Ctrl+Z връща предишния ред');
  await saved(page);
  expect(JSON.stringify(await serverOrder(page)) === JSON.stringify(initial), 'отмяната е записана и на сървъра');
  await page.keyboard.press('Control+Shift+z');
  await page.waitForTimeout(100);
  expect(JSON.stringify(await domOrder(page)) === JSON.stringify(o), 'Ctrl+Shift+Z прилага отново реда');
  await saved(page);
  expect(JSON.stringify(await serverOrder(page)) === JSON.stringify(o), 'повторението е записано и на сървъра');

  // ---------- 4. Презареждане ----------
  await openEditor(page);
  expect(JSON.stringify(await domOrder(page)) === JSON.stringify(o), 'редът остава след презареждане');

  // ---------- 5. Клик без влачене → преглед на цял екран ----------
  await card(page, 1).locator('.vimg').click();
  const vw = page.locator('dialog.viewer[open]');
  expect(await vw.isVisible().catch(() => false), 'щракване върху снимка отваря прегледа');
  expect(/Снимка 2 от 10/.test(await vw.locator('.vw-pos').innerText()), 'прегледът показва „Снимка 2 от 10“');
  await page.keyboard.press('ArrowRight');
  expect(/Снимка 3 от 10/.test(await vw.locator('.vw-pos').innerText()), 'стрелка надясно → следващата снимка');
  await shot(page, '03-viewer');
  await page.keyboard.press('Escape');
  expect(!(await page.locator('dialog.viewer[open]').count()), 'Escape затваря прегледа');

  // ---------- 5. Група: избор на 2 и 3 → в края ----------
  o = await domOrder(page);
  await card(page, 1).locator('.vsel').check();
  await card(page, 2).locator('.vsel').check();
  expect(await page.locator('.gal-selbar').isVisible(), 'лентата за избраните се показва');
  expect(/2/.test(await page.locator('.gal-selbar').innerText()), 'лентата показва броя избрани (2)');
  await page.locator('.gal-selbar button', { hasText: 'В края' }).click();
  await saved(page);
  const o2 = await domOrder(page);
  expect(o2.at(-2) === o[1] && o2.at(-1) === o[2], 'групата се мести в края в същия ред');
  expect(JSON.stringify(await serverOrder(page)) === JSON.stringify(o2), 'груповото местене е записано');
  await page.locator('.gal-selbar button', { hasText: 'Премахни избора' }).click();

  // ---------- 6. Клавиатура: Alt+→ мести фокусираната снимка ----------
  await card(page, 0).focus();
  await page.keyboard.press('Alt+ArrowRight');
  await saved(page);
  const o3 = await domOrder(page);
  expect(o3[1] === o2[0] && o3[0] === o2[1], 'Alt+→ мести снимката с една позиция');

  // ---------- 7. Заглавна снимка ----------
  const want = o3[4];
  await card(page, 4).locator('.vbtn', { hasText: 'Заглавна' }).click();
  await page.waitForFunction((f) => document.querySelector(`.vcard[data-file="${f}"] .badge.ok`), want, { timeout: 5000 }).catch(() => {});
  expect((await serverRecipe(page)).data?.cover === want, 'заглавната е сменена (сървър)');
  expect(JSON.stringify(await domOrder(page)) === JSON.stringify(o3), 'смяната на заглавната не мести снимката');
  await shot(page, '04-cover');

  // ---------- 8. Изтриване на обикновена снимка без модален прозорец + „Отмени“ ----------
  const victim = o3[2];
  await card(page, 2).locator('.vbtn.danger').click();
  await page.waitForFunction(() => document.querySelectorAll('.vgal .vcard').length === 9, null, { timeout: 5000 }).catch(() => {});
  expect(!(await page.locator('dialog[open]').count()), 'обикновената снимка се изтрива без въпрос');
  expect((await domOrder(page)).length === 9 && !(await domOrder(page)).includes(victim), 'снимката изчезва от галерията');
  expect(/кошчето/.test(await toastText(page)) && await page.locator('.toast .toast-act').isVisible(), 'известие с бутон „Отмени“');
  await shot(page, '05-deleted-toast');
  await page.locator('.toast .toast-act').click();
  await page.waitForFunction(() => document.querySelectorAll('.vgal .vcard').length === 10, null, { timeout: 5000 }).catch(() => {});
  expect(JSON.stringify(await serverOrder(page)) === JSON.stringify(o3), '„Отмени“ връща снимката на същото място (сървър)');

  // ---------- 9. Изтриване на заглавната: ясно потвърждение ----------
  await card(page, 4).locator('.vbtn.danger').click();
  const dlg = page.locator('dialog[open]');
  const dlgText = await dlg.innerText().catch(() => '');
  expect(/заглавната/.test(dlgText) && /новата заглавна/.test(dlgText), 'потвърждението обяснява смяната на заглавната');
  await shot(page, '06-cover-confirm');
  await dlg.locator('button', { hasText: 'Отказ' }).click();
  expect((await domOrder(page)).length === 10, 'отказ – нищо не е изтрито');

  // ---------- 10. Групово изтриване и отмяна ----------
  await card(page, 6).locator('.vsel').check();
  await card(page, 7).locator('.vsel').check();
  await page.locator('.gal-selbar button', { hasText: 'Изтрий избраните' }).click();
  await page.locator('dialog[open] button', { hasText: 'Изтрий 2 снимки' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.vgal .vcard').length === 8, null, { timeout: 5000 }).catch(() => {});
  expect((await serverOrder(page)).length === 8, 'групово изтриване: 2 снимки в кошчето');
  await page.locator('.gal-top button', { hasText: 'Отмени' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.vgal .vcard').length === 10, null, { timeout: 5000 }).catch(() => {});
  expect(JSON.stringify(await serverOrder(page)) === JSON.stringify(o3), 'бутонът „↶ Отмени“ връща двете снимки на местата им');

  // ---------- 11. Местене в друга рецепта (с конфликт на имената) ----------
  const beforeOther = await serverOrder(page, OTHER);
  const mv = o3[9];
  await card(page, 9).locator('.vsel').check();
  await page.locator('.gal-selbar button', { hasText: 'Премести в друга рецепта' }).click();
  const pk = page.locator('dialog.picker[open]');
  await pk.locator('#pk-q').fill('Втора');
  await pk.locator('.pk-item', { hasText: 'Втора тестова рецепта' }).click();
  await pk.locator('select').selectOption('start');
  await shot(page, '07-picker');
  await pk.locator('button', { hasText: 'Премести снимката' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.vgal .vcard').length === 9, null, { timeout: 8000 }).catch(() => {});
  const afterOther = await serverOrder(page, OTHER);
  expect((await serverOrder(page)).length === 9 && !(await serverOrder(page)).includes(mv), 'местене: снимката е махната от източника');
  expect(afterOther.length === beforeOther.length + 1, `местене: целта има ${afterOther.length} снимки (беше ${beforeOther.length})`);
  expect(afterOther[0] !== mv || !beforeOther.includes(mv), `местене: при еднакво име файлът е преименуван (${afterOther[0]})`);
  // ---------- 12. Копиране ----------
  const cp = (await domOrder(page))[0];
  await card(page, 0).locator('.vsel').check();
  await page.locator('.gal-selbar button', { hasText: 'Копирай в друга рецепта' }).click();
  await pk.locator('#pk-q').fill('vtora');
  await pk.locator('.pk-item').first().click();
  await pk.locator('button', { hasText: 'Копирай снимката' }).click();
  await page.waitForTimeout(800);
  expect((await serverOrder(page)).includes(cp) && (await serverOrder(page)).length === 9, 'копиране: източникът е непроменен');
  expect((await serverOrder(page, OTHER)).length === afterOther.length + 1, 'копиране: целта има една снимка повече');

  // ---------- 12б. Меню „Още“: позиция, завъртане, замяна; качване и „Без описание“ ----------
  {
    const before = await domOrder(page);
    await card(page, 0).locator('.vbtn', { hasText: 'Още' }).click();
    await page.locator('.gal-menu button', { hasText: 'Премести на позиция' }).click();
    await page.locator('dialog[open] #pd-in').fill('4');
    await page.locator('dialog[open] button[type=submit]').click();
    await saved(page);
    const after = await domOrder(page);
    expect(after[3] === before[0], '„Още“ → „Премести на позиция…“ 4');
    const srcBefore = await card(page, 3).locator('.vimg img').getAttribute('src');
    await card(page, 3).locator('.vbtn', { hasText: 'Още' }).click();
    await page.locator('.gal-menu button', { hasText: 'Завърти надясно' }).click();   // менюто вече има и „Завърти наляво“
    await page.waitForTimeout(1200);
    const srcAfter = await card(page, 3).locator('.vimg img').getAttribute('src');
    expect(srcAfter !== srcBefore && !(await page.locator('.toast.bad:visible').count()), 'завъртане на 90° – миниатюрата се опреснява без грешка');
    const fileBefore = (await domOrder(page))[3];
    await card(page, 3).locator('.vbtn', { hasText: 'Още' }).click();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.gal-menu button', { hasText: 'Замени снимката' }).click()]);
    await chooser.setFiles({ name: 'zamyana.png', mimeType: 'image/png', buffer: makePng(900, 600, 77 + Number(RUN)) });
    const rd = page.locator('dialog[open]');
    expect(/Запазват се/.test(await rd.innerText().catch(() => '')), 'замяна: диалог „сега / нова“ с обяснение');
    await shot(page, '09-replace');
    await rd.locator('button', { hasText: 'Замени' }).click();
    await page.waitForTimeout(1500);
    expect((await domOrder(page))[3] === fileBefore && (await serverOrder(page))[3] === fileBefore, 'замяна: мястото и името в галерията се пазят');
    const n0 = (await domOrder(page)).length;
    await page.setInputFiles('#file-input', [{ name: 'nova.png', mimeType: 'image/png', buffer: makePng(1000, 700, 300 + Number(RUN)) }]);
    await page.click("#upl-go"); // §26: преглед преди качване – потвърждение
    await page.waitForFunction((n) => document.querySelectorAll('.vgal .vcard').length === n + 1, n0, { timeout: 15000 }).catch(() => {});
    expect((await domOrder(page)).length === n0 + 1, 'качване: новата снимка се появява в галерията');
    const badge = page.locator('.vgal .vcard').last().locator('.vbadge-btn');
    expect(await badge.isVisible().catch(() => false), 'качената снимка е маркирана „Без описание“');
    await badge.click();
    expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Описание на снимката (alt)' && document.querySelector('#photo-details').open), '„Без описание“ отваря полето за описание на тази снимка');
    await saved(page);
  }

  // ---------- 13. Конфликт: промяна от друг раздел ----------
  const p2 = await ctx.newPage();
  await p2.goto(EDIT, { waitUntil: 'load' }); await p2.waitForSelector('.vgal .vcard');
  await p2.locator('.vgal').scrollIntoViewIfNeeded();
  await card(p2, 0).focus(); await p2.keyboard.press('Alt+End'); await saved(p2);
  await card(page, 1).focus(); await page.keyboard.press('Alt+Home');
  const conf = page.locator('dialog[open]');
  await conf.waitFor({ timeout: 6000 }).catch(() => {});
  expect(/променена от друг/.test(await conf.innerText().catch(() => '')), 'конфликт: ясно съобщение за промяна от друго място');
  await conf.locator('button', { hasText: 'Запиши моята подредба' }).click().catch(() => {});
  await saved(page);
  expect(JSON.stringify(await serverOrder(page)) === JSON.stringify(await domOrder(page)), 'конфликт: след сливане сървърът и екранът съвпадат');
  await p2.close();

  // ---------- 13б. Кошче: информация, търсене, групово връщане на старите места ----------
  {
    await openEditor(page);
    const before = await serverOrder(page);
    await card(page, 2).locator('.vsel').check();
    await card(page, 5).locator('.vsel').check();
    await page.locator('.gal-selbar button', { hasText: 'Изтрий избраните' }).click();
    await page.locator('dialog[open] button', { hasText: 'Изтрий 2 снимки' }).click();
    await page.waitForFunction((n) => document.querySelectorAll('.vgal .vcard').length === n - 2, before.length, { timeout: 5000 }).catch(() => {});
    await page.goto(BASE + '/admin/media/trash', { waitUntil: 'load' });
    const tcards = page.locator('#trash-grid .tcard');
    expect((await tcards.count()) >= 2, `кошчето показва изтритите снимки (${await tcards.count()})`);
    const first = await tcards.first().innerText();
    expect(/Тестова рецепта за приемен тест/.test(first) && /Тестов кадър номер/.test(first) && /от Тестов собственик/.test(first) && /беше № \d+/.test(first), 'картата в кошчето показва рецепта, описание, кой е изтрил и старото място');
    expect(await tcards.first().locator('img').evaluate((i) => i.complete && i.naturalWidth > 0), 'кошчето показва миниатюра');
    await page.locator('#trash-q').fill('несъществуващо');
    expect((await page.locator('#trash-grid .tcard:not([hidden])').count()) === 0, 'търсенето в кошчето филтрира');
    await page.locator('#trash-q').fill('приемен');
    const mine = page.locator('#trash-grid .tcard:not([hidden])');
    const nMine = await mine.count();
    for (let k = 0; k < Math.min(nMine, 2); k++) await mine.nth(k).locator('.tchk').check();
    await shot(page, '10-trash');
    await Promise.all([page.waitForEvent('load', { timeout: 15000 }), page.locator('#trash-restore').click()]); // след връщането страницата се презарежда сама
    expect(JSON.stringify(await serverOrder(page)) === JSON.stringify(before), '„Върни избраните“ слага снимките на старите им места');
  }

  // ---------- 14. Мобилен изглед: влачене с пръст от дръжката ----------
  const m = await newPage(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await login(m.page);
  await openEditor(m.page);
  const mo = await domOrder(m.page);
  const cdp = await m.ctx.newCDPSession(m.page);
  const h = await card(m.page, 2).locator('.vhandle').boundingBox();
  const tgt = await card(m.page, 0).locator('.vimg').boundingBox();
  const pt = (x, y) => [{ x, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(h.x + h.width / 2, h.y + h.height / 2) });
  for (let k = 1; k <= 10; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(h.x + h.width / 2 + ((tgt.x + 10 - h.x) * k) / 10, h.y + h.height / 2 + ((tgt.y + tgt.height / 2 - h.y) * k) / 10) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await saved(m.page);
  const mo2 = await domOrder(m.page);
  expect(mo2[0] === mo[2], 'телефон: влачене с пръст от дръжката мести снимката');
  const overflow = await m.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow <= 1, `телефон: няма хоризонтално превъртане (${overflow}px)`);
  const small = await m.page.$$eval('.vcard .vbtn, .vcard .vhandle, .vcard .vsel', (xs) => xs.filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && Math.min(r.width, r.height) < 24; }).length);
  expect(small === 0, `телефон: бутоните в картите са поне 24 px (${small} по-малки)`);
  await shot(m.page, '08-mobile');
  await m.ctx.close();

  // ---------- 14б. Групирано меню и бързо търсене Ctrl+K ----------
  {
    expect((await page.locator('.side .nav-h').count()) >= 4, `менюто е на групи (${await page.locator('.side .nav-h').allInnerTexts()})`);
    await page.keyboard.press('Control+k');
    const pal = page.locator('dialog.cmdk[open]');
    expect(await pal.isVisible().catch(() => false), 'Ctrl+K отваря бързото търсене');
    await pal.locator('input').fill('Втора');
    await page.waitForFunction(() => document.querySelector('.cmdk a[aria-selected="true"]')?.textContent.includes('Втора'), null, { timeout: 4000 }).catch(() => {});
    await shot(page, '11-cmdk');
    await page.keyboard.press('Enter');
    await page.waitForURL(/test-vtora-retsepta\/edit/, { timeout: 6000 }).catch(() => {});
    expect(/test-vtora-retsepta\/edit/.test(page.url()), 'Enter отваря намерената рецепта');
  }

  // ---------- 15. Без вход / наблюдател ----------
  const anon = await newPage(browser);
  const st = await anon.page.evaluate(async (u) => (await fetch(u + `/admin/api/recipes/${'test-priemen-test'}/photos/trash`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"files":["kadar-01.jpg"]}' })).status, BASE).catch(() => 0);
  await anon.page.goto(BASE + '/admin/login');
  const st2 = await anon.page.evaluate(async () => (await fetch(`/admin/api/recipes/test-priemen-test/photos/trash`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"files":["kadar-01.jpg"]}' })).status);
  expect([401, 403].includes(st2), `изтриване без вход е отказано (HTTP ${st2})`);
  void st;
  await anon.ctx.close();

  // ---------- 16. Конзола ----------
  // Изключени са само признаци на тестовата среда: HTTP адрес без localhost (COOP се пренебрегва) и шрифтовете, които
  // в истинската инсталация се сервират от уеб контейнера (тук има само CMS). 409 е очакваният конфликт от стъпка 13.
  const env = /Cross-Origin-Opener-Policy|\/fonts\/|Failed to load resource: the server responded with a status of 404|409|Conflict|favicon/i;
  const probs = page.problems.filter((p) => !env.test(p));
  expect(probs.length === 0, `без грешки в конзолата (${probs.slice(0, 3).join(' | ')})`);
  await ctx.close();
} catch (e) {
  expect(false, 'тестът прекъсна: ' + e.message.split('\n')[0]);
} finally {
  await browser.close();
}
const failed = summary(`Галерия v5, повторение ${RUN} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
fs.writeFileSync(`${OUT}/v5-gallery-run${RUN}.json`, JSON.stringify({ run: RUN, at: new Date().toISOString(), ms: Date.now() - t0, results }, null, 2));
process.exit(failed ? 1 : 0);
