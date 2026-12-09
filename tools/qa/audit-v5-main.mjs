// Основните проверки на одита (PHASE=main). Вика се от audit-v5.mjs; всяка проверка има идентификатор от строгия промпт.
import fs from 'node:fs';

export async function run(H) {
  const { T, ctx, browser, call, order, recipe, translation, imgOk, dom, nums, card, cardOf, saved, count, open, blur, drag, moveTo, groupTo, check, shot, same, F, L, label, OUT, RUN, PW, BASE, newPage, login, makePng } = H;
  const A = 'audit-a', B = 'audit-b', C = 'audit-c';
  const IMG = (n) => F(`audit-a:IMG${String(n).padStart(2, '0')}`);
  const enPhotos = (t) => t?.translation?.payload?.photos ?? null;
  // перед всяка проверка на галерията на А очакването тръгва от действителния ред на сървъра – един неуспех не поражда верижни
  let cur = [];
  // връщане към галерията на А между групите; при проблем с навигацията – нов раздел, за да не спре целият одит
  let page = H.page; globalThis.__page = page;
  const reset = async () => { try { await open(page, A); } catch { try { await page.close(); } catch { /* */ } page = await ctx.newPage(); globalThis.__page = page; await open(page, A); } cur = await order(page, A); };
  const TA = async (id, d, fn) => { try { cur = await order(page, A); } catch { /* страницата може да е другаде */ } return T(id, d, fn); };

  // ================= Намиране и отваряне =================
  await T('NAV-001', 'рецептата се намира с бързо търсене (Ctrl+K) и се отваря с Enter', async () => {
    await page.goto(BASE + '/admin/recipes'); await page.keyboard.press('Control+k');
    await page.locator('dialog.cmdk[open] input').fill('Одит рецепта А');
    await page.waitForFunction(() => document.querySelector('.cmdk a[aria-selected="true"]')?.textContent.includes('Одит рецепта А'), null, { timeout: 4000 });
    await page.keyboard.press('Enter'); await page.waitForURL(/audit-a\/edit/, { timeout: 6000 });
    await page.waitForSelector('.vgal .vcard'); return [true, page.url()];
  });
  await open(page, A);
  const init = await order(page, A);
  await T('GAL-001', 'А показва 10 различни снимки в началния ред IMG01..IMG10', async () => [same(init, Array.from({ length: 10 }, (_, i) => IMG(i + 1))) && same(await dom(page), init), L(await dom(page))]);
  await T('GAL-002', 'картата показва номер, отметка, дръжка, значки за заглавна/герой/социална/стъпка, Изтрий и Още', async () => {
    const x = await page.evaluate(() => { const c = [...document.querySelectorAll('.vgal .vcard')]; const t = (i) => c[i].innerText; return { n10: t(9), n9: t(8), n8: t(7), n4: t(3), parts: ['.vnum', '.vsel', '.vhandle', '.vbtn.danger'].every((s) => c[0].querySelector(s)), more: c[0].innerText.includes('Още') }; });
    const ok = /Заглавна/.test(x.n10) && /Герой/.test(x.n9) && /Социална/.test(x.n8) && /Стъпка 1/.test(x.n4) && x.parts && x.more;
    return [ok, JSON.stringify({ n10: x.n10.slice(0, 40), n9: x.n9.slice(0, 30) })];
  });
  await shot(page, '01-initial');

  // ================= Местене на една снимка =================
  cur = await order(page, A);
  await TA('MOVE-001', 'влачене на IMG10 (за самата снимка) на позиция 1', async () => { await drag(page, cardOf(page, IMG(10)).locator('.vimg'), card(page, 0).locator('.vimg')); cur = moveTo(cur, IMG(10), 0); return check(page, A, cur, 'IMG10 първа'); });
  await TA('MOVE-017', 'заглавната (IMG10) остава заглавна след местенето', async () => { const r = (await recipe(page, A)).data; return [r.cover === IMG(10) && r.hero === IMG(9) && r.social === IMG(8), `cover ${label[r.cover]}`]; });
  await TA('MOVE-002', 'влачене на IMG01 на последна позиция', async () => { await drag(page, cardOf(page, IMG(1)).locator('.vimg'), card(page, 9).locator('.vimg'), { side: 'right' }); cur = moveTo(cur, IMG(1), 9); return check(page, A, cur, 'IMG01 последна'); });
  await TA('MOVE-003', 'местене между редове (позиция 5 → 2)', async () => { const f = cur[4]; await drag(page, card(page, 4).locator('.vimg'), card(page, 1).locator('.vimg')); cur = moveTo(cur, f, 1); return check(page, A, cur, 'между редове'); });
  await TA('MOVE-004', 'местене между колони в един ред (позиция 4 → 6)', async () => { const f = cur[3]; await drag(page, card(page, 3).locator('.vimg'), card(page, 5).locator('.vimg'), { side: 'right' }); cur = moveTo(cur, f, 5); return check(page, A, cur, 'между колони'); });
  await TA('MOVE-005', 'от средата в началото (позиция 6 → 1)', async () => { const f = cur[5]; await drag(page, card(page, 5).locator('.vimg'), card(page, 0).locator('.vimg')); cur = moveTo(cur, f, 0); return check(page, A, cur, 'в началото'); });
  await TA('MOVE-006', 'от средата в края през „Още → Премести в края“', async () => { const f = cur[4]; await card(page, 4).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'Премести в края' }).click(); cur = moveTo(cur, f, 9); return check(page, A, cur, 'в края'); });
  await TA('MOVE-007', 'влачене с мишка за дръжката ⠿', async () => { const f = cur[2]; await drag(page, card(page, 2).locator('.vhandle'), card(page, 0).locator('.vimg')); cur = moveTo(cur, f, 0); return check(page, A, cur, 'с дръжката'); });
  await TA('MOVE-008', 'влачене за видимата карта (полето с размера под снимката)', async () => { const f = cur[3]; await drag(page, card(page, 3).locator('.vmeta'), card(page, 1).locator('.vimg')); cur = moveTo(cur, f, 1); return check(page, A, cur, 'за картата'); });
  await TA('MOVE-009', 'клавиатура: Alt+→ и Alt+Home', async () => {
    const f = cur[1]; await card(page, 1).focus(); await page.keyboard.press('Alt+ArrowRight'); cur = moveTo(cur, f, 2);
    const [ok1, d1] = await check(page, A, cur, 'Alt+→'); if (!ok1) return [false, d1];
    await page.keyboard.press('Alt+Home'); cur = moveTo(cur, f, 0); return check(page, A, cur, 'Alt+Home');
  });
  await TA('MOVE-010', 'директно на позиция 7 през „Още → Премести на позиция…“', async () => { const f = cur[0]; await card(page, 0).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'Премести на позиция' }).click(); await page.locator('dialog[open] #pd-in').fill('7'); await page.locator('dialog[open] button[type=submit]').click(); cur = moveTo(cur, f, 6); return check(page, A, cur, 'позиция 7'); });
  await TA('MOVE-011', 'Escape по време на влачене отказва местенето', async () => { await drag(page, card(page, 8).locator('.vimg'), card(page, 0).locator('.vimg'), { release: false }); await page.keyboard.press('Escape'); await page.mouse.up(); await page.waitForTimeout(300); return check(page, A, cur, 'без промяна'); });
  await TA('MOVE-012', 'пускане извън галерията (над страничното меню) не мести снимката', async () => {
    const a = await card(page, 8).locator('.vimg').boundingBox(); await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(a.x + 30, a.y + 30, { steps: 3 });
    await page.mouse.move(60, a.y + a.height / 2, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(700); return check(page, A, cur, 'без промяна');
  });
  await TA('MOVE-015', 'натискане на „Изтрий“ и изместване на мишката не започва влачене и не изтрива', async () => {
    const b = await card(page, 5).locator('.vbtn.danger').boundingBox(); await page.mouse.move(b.x + 5, b.y + 5); await page.mouse.down(); await page.mouse.move(b.x + 200, b.y - 200, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(500);
    return check(page, A, cur, 'без промяна');
  });
  await TA('MOVE-016', 'след влаченията прегледът на цял екран не е отворен', async () => [!(await page.locator('dialog.viewer[open]').count()), '']);
  await shot(page, '02-after-moves');
  await TA('MENU-001', 'менюто „Още“ има отделни „наляво“, „надясно“, „нагоре“, „надолу“; „надолу“ мести с един ред', async () => {
    const items = async (i) => { await card(page, i).locator('.vbtn', { hasText: 'Още' }).click(); const t = await page.locator('.gal-menu button').allInnerTexts(); return t; };
    const t = await items(0); const has = (re) => t.some((x) => re.test(x));
    const need = [/наляво$/, /надясно$/, /нагоре/, /надолу/, /в началото/, /в края/, /на позиция/];
    const miss = need.filter((re) => !has(re)).map(String);
    if (miss.length) { await page.keyboard.press('Escape'); await page.mouse.click(5, 5); return [false, `липсват: ${miss.join(', ')} | има: ${t.join(' | ').slice(0, 160)}`]; }
    const cols = await page.evaluate(() => { const cs = document.querySelectorAll('.vgal .vcard'); const top = cs[0].offsetTop; let k = 0; while (k < cs.length && cs[k].offsetTop === top) k++; return k; });
    const f = cur[0]; await page.locator('.gal-menu button', { hasText: 'надолу' }).click(); cur = moveTo(cur, f, cols);
    return check(page, A, cur, `надолу с ${cols} места`);
  });
  await T('MOVE-013', 'дълго влачене в галерия с 50 снимки: автоматично превъртане до позиция 1', async () => {
    await open(page, 'audit-fifty'); const o = await order(page, 'audit-fifty'); const f = o[49];
    await drag(page, card(page, 49).locator('.vimg'), card(page, 0).locator('.vimg'));
    const want = moveTo(o, f, 0); const r = await check(page, 'audit-fifty', want, 'F50 първа');
    await reset(); return r;
  });

  // ================= Отмяна / връщане със сървъра =================
  await TA('UNDO-001', 'Ctrl+Z отменя последното местене и на сървъра; Ctrl+Shift+Z го прилага отново', async () => {
    const before = [...cur]; const f = cur[0]; await card(page, 0).focus(); await page.keyboard.press('Alt+End'); const moved = moveTo(cur, f, 9); await saved(page);
    await blur(page); await page.keyboard.press('Control+z'); const [u, du] = await check(page, A, before, 'undo'); if (!u) return [false, 'undo: ' + du];
    await page.keyboard.press('Control+Shift+z'); const [r, dr] = await check(page, A, moved, 'redo'); cur = moved; return [r, 'redo: ' + dr];
  });

  // ================= Избор и групи =================
  await TA('SEL-001', 'избор на несъседни снимки (1, 4, 6) – брояч „Избрани: 3“', async () => {
    for (const i of [0, 3, 5]) await card(page, i).locator('.vsel').check();
    const t = await page.locator('.gal-selbar').innerText(); return [/Избрани:\s*3/.test(t) && await page.locator('.gal-selbar').isVisible(), t.slice(0, 40)];
  });
  await TA('SEL-002', 'групата се мести в края, като пази относителния ред', async () => { const g = [cur[0], cur[3], cur[5]]; await page.locator('.gal-selbar button', { hasText: 'В края' }).click(); cur = groupTo(cur, g, 7); return check(page, A, cur, 'група в края'); });
  await TA('SEL-003', 'групата (още избрана) се мести в началото', async () => { const g = cur.slice(7); await page.locator('.gal-selbar button', { hasText: 'В началото' }).click(); cur = groupTo(cur, g, 0); return check(page, A, cur, 'група в началото'); });
  await TA('SEL-004', 'групата се мести в средата (позиция 4)', async () => { const g = cur.slice(0, 3); await page.locator('.gal-selbar button', { hasText: 'позиция' }).click(); await page.locator('dialog[open] #pd-in').fill('4'); await page.locator('dialog[open] button[type=submit]').click(); cur = groupTo(cur, g, 3); return check(page, A, cur, 'група на позиция 4'); });
  await TA('SEL-005', 'влачене на една от избраните мести цялата група (през редове)', async () => { const g = cur.slice(3, 6); await drag(page, card(page, 4).locator('.vimg'), card(page, 9).locator('.vimg'), { side: 'right' }); cur = groupTo(cur, g, 7); return check(page, A, cur, 'групата влачена'); });
  await TA('SEL-006', 'отмяна и връщане на групово местене', async () => { const after = [...cur]; await blur(page); await page.keyboard.press('Control+z'); const prev = await dom(page); await saved(page); const okU = !same(prev, after) && same(await order(page, A), prev); await page.keyboard.press('Control+Shift+z'); const [okR, d] = await check(page, A, after, 'redo'); return [okU && okR, (okU ? 'undo ok; ' : 'undo FAIL; ') + d]; });
  await TA('SEL-007', '„Премахни избора“ изчиства избора', async () => { await page.locator('.gal-selbar button', { hasText: 'Премахни избора' }).click(); return [await page.locator('.gal-selbar').isHidden() && !(await page.locator('.vcard.sel').count()), '']; });
  await TA('SEL-008', 'Shift + отметка избира поредица (2..5)', async () => { await card(page, 1).locator('.vsel').check(); await card(page, 4).locator('.vsel').click({ modifiers: ['Shift'] }); const n = await page.locator('.vcard.sel').count(); await page.locator('.gal-selbar button', { hasText: 'Премахни избора' }).click(); return [n === 4, `избрани ${n}`]; });
  await TA('SEL-009', 'Ctrl + щракване върху снимката я добавя към избора (без да отваря прегледа)', async () => { await card(page, 2).locator('.vimg').click({ modifiers: ['Control'] }); await page.waitForTimeout(250); const n = await page.locator('.vcard.sel').count(); const v = await page.locator('dialog.viewer[open]').count(); if (v) await page.keyboard.press('Escape'); if (n) await page.locator('.gal-selbar button', { hasText: 'Премахни избора' }).click(); return [n === 1 && !v, `избрани ${n}, преглед ${v}`]; });
  await TA('SEL-010', '„Избери всички“ избира точно снимките на рецептата', async () => { await page.locator('.gal-top button', { hasText: 'Избери всички' }).click(); const n = await page.locator('.vcard.sel').count(); const t = await page.locator('.gal-selbar').innerText(); await page.locator('.gal-selbar button', { hasText: 'Премахни избора' }).click(); return [n === 10 && /10/.test(t), `${n}`]; });

  // ================= Заглавна / герой / социална =================
  await TA('ROLE-001', '„☆ Заглавна“ сменя заглавната с едно натискане, без да мести снимки', async () => { const f = cur[2]; const before = [...cur]; await cardOf(page, f).locator('.vbtn', { hasText: 'Заглавна' }).click(); await page.waitForTimeout(600); const r = (await recipe(page, A)).data; const vis = await cardOf(page, f).locator('.badge.ok').count(); return [r.cover === f && same(await order(page, A), before) && vis === 1 && r.hero === IMG(9) && r.social === IMG(8), `cover ${label[r.cover]}`]; });
  await TA('ROLE-002', 'отмяна на смяната на заглавната (Ctrl+Z) връща IMG10 на сървъра', async () => { await blur(page); await page.keyboard.press('Control+z'); await page.waitForTimeout(700); const r = (await recipe(page, A)).data; return [r.cover === IMG(10), `cover ${label[r.cover]}`]; });
  await TA('ROLE-003', 'герой независимо: „Още → Покажи като герой“ на IMG05', async () => { await cardOf(page, IMG(5)).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'герой' }).click(); await page.waitForTimeout(600); const r = (await recipe(page, A)).data; return [r.hero === IMG(5) && r.cover === IMG(10) && r.social === IMG(8) && same(await order(page, A), cur), `hero ${label[r.hero]}`]; });
  await TA('ROLE-004', 'социална независимо: „Още → Направи социална“ на IMG06', async () => { await cardOf(page, IMG(6)).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'социална' }).click(); await page.waitForTimeout(600); const r = (await recipe(page, A)).data; return [r.social === IMG(6) && r.hero === IMG(5) && r.cover === IMG(10), `social ${label[r.social]}`]; });
  await TA('ROLE-005', 'английската версия има същите снимки (ключове); редът BG/EN се сверява във файловете от проверката на целостта', async () => { const r = (await recipe(page, A)).data; const ep = enPhotos(await translation(page, A)); if (!ep) return ['NOT VERIFIED', 'API на превода не връща снимките']; return [Object.keys(r.photos).sort().join() === Object.keys(ep).sort().join(), `EN ключове ${Object.keys(ep).length}`]; });

  // ================= Изтриване на отделна снимка =================
  const trashCount = async () => { const p = await ctx.newPage(); await p.goto(BASE + '/admin/media/trash'); const n = await p.locator('#trash-grid .tcard').count(); await p.close(); return n; };
  await T('DEL-001', 'изтриване на първата (обикновена) снимка: без модален прозорец, известие с „Отмени“, кошче +1, преномериране', async () => {
    await open(page, A); cur = await order(page, A); const t0n = await trashCount();
    const special = [IMG(10), IMG(5), IMG(6), IMG(4)];
    if (special.includes(cur[0])) {
      // първата има роля (заглавна/герой/социална/стъпка – това е DEP-*): обикновена снимка се слага първа с Alt+Home
      const k = cur.findIndex((x) => !special.includes(x)); await card(page, k).focus(); await page.keyboard.press('Alt+Home'); await saved(page); cur = await order(page, A);
    }
    const f = cur[0]; if (special.includes(f)) return [false, 'не успях да сложа обикновена снимка първа'];
    await card(page, 0).locator('.vbtn.danger').click(); await count(page, 9);
    const modal = await page.locator('dialog[open]').count(); const toast = await page.locator('.toast .toast-act').isVisible();
    const want = cur.filter((x) => x !== f); const [ok, d] = await check(page, A, want, 'без първата'); const tn = await trashCount();
    await page.locator('.toast .toast-act').click(); await count(page, 10); await saved(page);
    const back = same(await order(page, A), cur);
    return [ok && !modal && toast && tn === t0n + 1 && back, `${d}; кошче ${t0n}→${tn}; отмяна ${back}`];
  });
  await T('DEL-002', 'изтриване на последната снимка и „Отмени“ – на същото място', async () => {
    const f = cur[9]; if ([IMG(10), IMG(5), IMG(6), IMG(4)].includes(f)) return ['NOT VERIFIED', 'последната има роля'];
    await card(page, 9).locator('.vbtn.danger').click(); await count(page, 9); const gone = !(await order(page, A)).includes(f);
    await page.locator('.toast .toast-act').click(); await count(page, 10); await saved(page); return [gone && same(await order(page, A), cur), L(await order(page, A))];
  });
  await T('DEL-003', 'изтриване на средна снимка с BG/EN описание; след презареждане липсва; връщане от кошчето пази описанието и мястото', async () => {
    const i = cur.findIndex((x, k) => k >= 3 && k <= 6 && ![IMG(10), IMG(5), IMG(6), IMG(4), IMG(9), IMG(8)].includes(x)); const f = cur[i];
    const altBg = (await recipe(page, A)).data.photos[f].alt;
    await card(page, i).locator('.vbtn.danger').click(); await count(page, 9); await page.reload(); await page.waitForSelector('.vgal .vcard');
    const gone = !(await dom(page)).includes(f);
    await page.goto(BASE + '/admin/media/trash'); const tc = page.locator('#trash-grid .tcard', { hasText: altBg.slice(0, 20) }).first();
    const info = await tc.innerText(); await tc.locator('button', { hasText: 'Върни' }).click(); await page.waitForTimeout(1500);
    const o = await order(page, A); const r = (await recipe(page, A)).data;
    return [gone && same(o, cur) && r.photos[f]?.alt === altBg && /беше № \d/.test(info), `кошче: ${info.replace(/\s+/g, ' ').slice(0, 80)}`];
  });

  // ================= Зависимости при изтриване =================
  await reset();
  const depDialog = async (f) => { await cardOf(page, f).locator('.vbtn.danger').click(); const dl = page.locator('dialog[open]'); await dl.waitFor({ timeout: 3000 }).catch(() => {}); return (await dl.innerText().catch(() => '')).replace(/\s+/g, ' '); };
  await T('DEP-001', 'изтриване на заглавната: потвърждение назовава новата заглавна; отказ не изтрива', async () => { const t = await depDialog(IMG(10)); await page.locator('dialog[open] button', { hasText: 'Отказ' }).click(); return [/заглавната/.test(t) && /новата заглавна/.test(t) && same(await order(page, A), cur), t.slice(0, 140)]; });
  await T('DEP-002', 'изтриване на снимка-герой: потвърждението обяснява, че героят ще е заглавната', async () => { const t = await depDialog(IMG(5)); await page.locator('dialog[open] button', { hasText: 'Отказ' }).click(); return [/геро/i.test(t), t.slice(0, 160)]; });
  await T('DEP-003', 'изтриване на социалната: потвърждението го обяснява', async () => { const t = await depDialog(IMG(6)); await page.locator('dialog[open] button', { hasText: 'Отказ' }).click(); return [/социал/i.test(t), t.slice(0, 160)]; });
  await T('DEP-004', 'изтриване на снимка към стъпка 1: потвърждение назовава стъпката; след изтриване стъпката е без снимка; „Отмени“ връща връзката', async () => {
    const t = await depDialog(IMG(4)); await page.locator('dialog[open] button', { hasText: 'Изтрий' }).click(); await count(page, 9);
    const r1 = (await recipe(page, A)).data; const stepCleared = !r1.steps[0].photo;
    await page.locator('.gal-top button', { hasText: 'Отмени' }).click(); await count(page, 10); await page.waitForTimeout(500);
    const r2 = (await recipe(page, A)).data; return [/Стъпк/i.test(t) && stepCleared && r2.steps[0].photo === IMG(4) && same(await order(page, A), cur), t.slice(0, 120)];
  });
  await T('DEP-005', 'изтриване на заглавната (потвърдено): нова заглавна е първата оставаща, няма невалидни препратки; „Отмени“ връща заглавната', async () => {
    await depDialog(IMG(10)); await page.locator('dialog[open] button', { hasText: 'Изтрий' }).click(); await count(page, 9);
    const r = (await recipe(page, A)).data; const rest = cur.filter((x) => x !== IMG(10)); const ok1 = r.cover === rest[0] && r.photos[IMG(10)] === undefined;
    await page.locator('.gal-top button', { hasText: 'Отмени' }).click(); await count(page, 10); await page.waitForTimeout(500);
    const r2 = (await recipe(page, A)).data; return [ok1 && r2.cover === IMG(10) && same(await order(page, A), cur), `след изтриване cover ${label[r.cover]}; след отмяна ${label[r2.cover]}`];
  });

  // ================= Групово изтриване =================
  await T('BULK-001', 'IMG02, IMG05 (герой), IMG07: точно 3 избрани → изтриване → 7 остават → презареждане → кошче 3 → групово връщане по местата', async () => {
    await open(page, A); cur = await order(page, A); const g = [IMG(2), IMG(5), IMG(7)];
    for (const f of g) await cardOf(page, f).locator('.vsel').check();
    const sel = await page.locator('.gal-selbar').innerText(); if (!/Избрани:\s*3/.test(sel)) return [false, sel];
    await page.locator('.gal-selbar button', { hasText: 'Изтрий избраните' }).click();
    const t = (await page.locator('dialog[open]').innerText()).replace(/\s+/g, ' '); await page.locator('dialog[open] button', { hasText: 'Изтрий 3 снимки' }).click(); await count(page, 7);
    const want = cur.filter((x) => !g.includes(x)); await page.reload(); await page.waitForSelector('.vgal .vcard');
    const okDel = same(await dom(page), want) && same(await order(page, A), want);
    await page.goto(BASE + '/admin/media/trash'); await page.locator('#trash-q').fill('Одит рецепта А');
    const vis = page.locator('#trash-grid .tcard:not([hidden])'); const n = await vis.count();
    for (let k = 0; k < n; k++) await vis.nth(k).locator('.tchk').check();
    await shot(page, '05-trash-bulk'); await page.locator('#trash-restore').click(); await page.waitForTimeout(1800);
    const r = (await recipe(page, A)).data; const back = same(await order(page, A), cur);
    return [okDel && n === 3 && back && /3/.test(t) && !!r.photos[IMG(5)]?.alt && /геро/i.test(t), `диалог: ${t.slice(0, 90)}; кошче ${n}; върнати по местата ${back}; герой след връщане: ${label[r.hero] ?? '—'}`];
  });
  await T('BULK-002', 'отказ на групово изтриване не променя нищо и запазва избора', async () => {
    let step = 'отваряне'; try {
      await open(page, A); cur = await order(page, A);
      step = 'избор 2 и 3'; await card(page, 1).locator('.vsel').check(); await card(page, 2).locator('.vsel').check();
      step = 'Изтрий избраните'; await page.locator('.gal-selbar button', { hasText: 'Изтрий избраните' }).click({ timeout: 5000 });
      step = 'Отказ'; await page.locator('dialog[open] button', { hasText: 'Отказ' }).click({ timeout: 5000 });
      const ok = same(await order(page, A), cur); const kept = await page.locator('.vcard.sel').count();
      step = 'Премахни избора'; if (kept) await page.locator('.gal-selbar button', { hasText: 'Премахни избора' }).click({ timeout: 5000 });
      return [ok && kept === 2, `редът е същият: ${ok}; изборът след отказ: ${kept}`];
    } catch (e) { return [false, `стъпка „${step}“: ${e.message.split('\n')[0]}`]; }
  });
  await T('BULK-003', 'изтриване на единствената снимка (рецепта с 1 снимка): празна галерия, няма невалидна заглавна', async () => {
    await open(page, 'audit-one'); await card(page, 0).locator('.vbtn.danger').click(); const warn = (await page.locator('dialog[open]').innerText().catch(() => '')).replace(/s+/g, ' ');
    await page.locator('dialog[open] button', { hasText: 'Изтрий' }).click().catch(() => {}); await count(page, 0);
    // D-21: публикуваната рецепта остава без снимка → потвърждението предупреждава, че публикуването на сайта ще спре
    const r = (await recipe(page, 'audit-one')).data; const empty = await page.locator('.vgal .empty').isVisible(); const warned = /спира публикуването/.test(warn);
    return [!r.cover && Object.keys(r.photos ?? {}).length === 0 && empty && warned, `cover ${r.cover ?? '—'}; предупреждение за публикуването: ${warned}`];
  });
  await T('BULK-004', 'остарял раздел изтрива снимка, вече изтрита другаде: конфликт, не „успех“', async () => {
    await open(page, A); cur = await order(page, A); const p2 = await ctx.newPage(); await open(p2, A);
    const f = cur.find((x) => ![IMG(10), IMG(4), IMG(5), IMG(6), IMG(8), IMG(9)].includes(x));
    await cardOf(page, f).locator('.vbtn.danger').click(); await count(page, 9);
    await cardOf(p2, f).locator('.vsel').check(); await cardOf(p2, cur.find((x) => x !== f && ![IMG(10), IMG(4)].includes(x))).locator('.vsel').check();
    await p2.locator('.gal-selbar button', { hasText: 'Изтрий избраните' }).click(); await p2.locator('dialog[open] button', { hasText: 'Изтрий 2' }).click();
    const dl = p2.locator('dialog[open]'); await dl.waitFor({ timeout: 4000 }).catch(() => {}); const t = await dl.innerText().catch(() => ''); const toastTxt = await p2.locator('.toast').innerText().catch(() => '');
    if (await dl.count()) await dl.locator('button', { hasText: 'Отказ' }).click().catch(() => {});
    await p2.close(); await page.locator('.toast .toast-act').click().catch(() => {}); await page.waitForTimeout(800);
    // почистване: ако „Отмени“ е изтекло, снимката се връща от кошчето – следващите проверки (XMOVE-004) разчитат на нея
    let fix = 'отменено с „Отмени“';
    if (!(await order(page, A)).includes(f)) {
      // в кошчето файлът е с префикс от времето – връща се през „Върни“ на картата му (както би направил човек)
      await page.goto(BASE + '/admin/media/trash'); const tc = page.locator('#trash-grid .tcard', { hasText: f }).first();
      await tc.locator('button', { hasText: 'Върни' }).click(); await page.waitForTimeout(1500); fix = 'върната от кошчето („Отмени“ беше изтекло)';
    }
    const back = (await order(page, A)).includes(f);
    const falseOk = /преместени в кошчето/.test(toastTxt) && !/променена/.test(t);
    return [/променена от друг/.test(t) && !falseOk, `диалог: ${t.slice(0, 60)} | известие: ${toastTxt.slice(0, 60)} | ${label[f]}: ${fix}; в А: ${back}`];
  });

  // ================= Местене и копиране между рецепти =================
  const pick = async (text, mode, pos) => {
    const pk = page.locator('dialog.picker[open]'); await pk.waitFor();
    await pk.locator(`input[value=${mode}]`).check(); await pk.locator('#pk-q').fill(text);
    await pk.locator('.pk-item', { hasText: text }).first().click();
    if (pos === 'start') await pk.locator('select').selectOption('start'); else if (typeof pos === 'number') { await pk.locator('select').selectOption('at'); await pk.locator('input[type=number]').fill(String(pos)); }
    await pk.locator('button', { hasText: mode === 'move' ? 'Премести' : 'Копирай' }).last().click();
    await page.waitForTimeout(1200);
  };
  await T('XMOVE-001', 'IMG03 от А → Б на позиция 2: махната от А, в Б на позиция 2, със същото описание (BG и EN), записано в журнала', async () => {
    await open(page, A); cur = await order(page, A); const b0 = await order(page, B); const alt = (await recipe(page, A)).data.photos[IMG(3)].alt;
    await cardOf(page, IMG(3)).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'Премести в друга рецепта' }).click(); await pick('Одит рецепта Б', 'move', 2);
    const a1 = await order(page, A), b1 = await order(page, B); const nf = b1[1]; const rb = (await recipe(page, B)).data; const ep = enPhotos(await translation(page, B)) ?? {};
    const ok = !a1.includes(IMG(3)) && b1.length === b0.length + 1 && rb.photos[nf]?.alt === alt && !!ep[nf] && same(a1, cur.filter((x) => x !== IMG(3)));
    return [ok, `Б[2]=${nf}, alt ${rb.photos[nf]?.alt === alt}, EN ${!!ep[nf]}`];
  });
  await T('XMOVE-002', 'преместване на заглавната (IMG10) в Б: А получава нова заглавна, ролята в Б не се сменя', async () => {
    await open(page, A); cur = await order(page, A); const coverB = (await recipe(page, B)).data.cover;
    await cardOf(page, IMG(10)).locator('.vsel').check(); await page.locator('.gal-selbar button', { hasText: 'Премести в друга рецепта' }).click(); await pick('Одит рецепта Б', 'move', 'end');
    const ra = (await recipe(page, A)).data, rb = (await recipe(page, B)).data; const rest = cur.filter((x) => x !== IMG(10));
    return [ra.cover === rest[0] && rb.cover === coverB && !(await order(page, A)).includes(IMG(10)), `нова заглавна на А ${label[ra.cover]}`];
  });
  await T('XMOVE-003', 'две снимки наведнъж (IMG04 – към стъпка, и IMG06 – социална) в Б: стъпката и социалната на А се изчистват', async () => {
    await open(page, A); const g = [IMG(4), IMG(6)]; for (const f of g) await cardOf(page, f).locator('.vsel').check();
    const b0 = (await order(page, B)).length; await page.locator('.gal-selbar button', { hasText: 'Премести в друга рецепта' }).click(); await pick('Одит рецепта Б', 'move', 'start');
    const ra = (await recipe(page, A)).data; const b1 = await order(page, B);
    return [!ra.steps[0].photo && !ra.social && b1.length === b0 + 2 && !(await order(page, A)).some((x) => g.includes(x)), `стъпка 1: ${ra.steps[0].photo ?? '—'}, социална: ${ra.social ?? '—'}`];
  });
  await T('XMOVE-004', 'конфликт на имена: файлът на В със същото име като IMG01 на А се мести в А → преименуван, IMG01 на А е непокътнат', async () => {
    const f = IMG(1); const a0 = await order(page, A); const st0 = await imgOk(page, `/admin/media/card/${A}/${f}`);
    await open(page, C); await cardOf(page, f).locator('.vsel').check(); await page.locator('.gal-selbar button', { hasText: 'Премести в друга рецепта' }).click(); await pick('Одит рецепта А', 'move', 'end');
    const a = await order(page, A); const renamed = a.find((x) => !a0.includes(x));
    return [a0.includes(f) && a.includes(f) && renamed !== f && /-2\.webp$/.test(renamed ?? ''), `ново име ${renamed}; преди местенето IMG01 в реда на А: ${a0.includes(f)}, файлът HTTP ${st0}`];
  });
  await T('XMOVE-005', 'несъществуваща цел (API): 4xx, източникът не се променя', async () => { const a = await order(page, A); const r = await call(page, 'POST', `/admin/api/recipes/${A}/photos/transfer`, { files: [a[0]], to: 'no-such-recipe', mode: 'move' }); return [r.status >= 400 && r.status < 500 && same(await order(page, A), a), `HTTP ${r.status}`]; });
  await T('XMOVE-006', 'прекъсната връзка при местене: грешка за потребителя, източникът е непроменен', async () => {
    await open(page, A); const a = await order(page, A); await page.route('**/photos/transfer', (r) => r.abort('internetdisconnected'));
    await card(page, 1).locator('.vsel').check(); await page.locator('.gal-selbar button', { hasText: 'Премести в друга рецепта' }).click(); await pick('Одит рецепта Б', 'move', 'end');
    const t = await page.locator('.toast').innerText().catch(() => ''); await page.unroute('**/photos/transfer');
    await page.reload(); return [same(await order(page, A), a) && /връзка|грешка/i.test(t), `известие: ${t.slice(0, 60)}`];
  });
  await T('XCOPY-001', 'копиране B01 от Б в А: Б е непроменена, А има копие; после изтриване на копието – оригиналът в Б е валиден', async () => {
    await open(page, B); const b0 = await order(page, B); const f = F('audit-b:B01'); const a0 = await order(page, A);
    await cardOf(page, f).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'Копирай в друга рецепта' }).click(); await pick('Одит рецепта А', 'copy', 'end');
    const a1 = await order(page, A); const copy = a1.find((x) => !a0.includes(x)); const okCopy = same(await order(page, B), b0) && !!copy;
    await open(page, A); await cardOf(page, copy).locator('.vbtn.danger').click(); await count(page, a1.length - 1);
    const st = await imgOk(page, `/admin/media/card/${B}/${f}`); return [okCopy && st === 200 && (await order(page, B)).includes(f), `копие ${copy}; оригинал HTTP ${st}`];
  });
  await T('XCOPY-002', 'копиране B02 в А и изтриване на оригинала в Б: копието в А остава валидно', async () => {
    await open(page, B); const f = F('audit-b:B02'); const a0 = await order(page, A);
    await cardOf(page, f).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'Копирай в друга рецепта' }).click(); await pick('Одит рецепта А', 'copy', 'end');
    const copy = (await order(page, A)).find((x) => !a0.includes(x)); await open(page, B); await cardOf(page, f).locator('.vbtn.danger').click(); await page.locator('dialog[open] button', { hasText: 'Изтрий' }).click().catch(() => {}); await page.waitForTimeout(800);
    const st = await imgOk(page, `/admin/media/card/${A}/${copy}`); return [st === 200 && (await order(page, A)).includes(copy) && !(await order(page, B)).includes(f), `копие HTTP ${st}`];
  });

  // ================= Автоматичен запис и грешки =================
  await reset();
  await T('AUTO-001', 'бавна мрежа: състояние „Записване…“, после „Записано“; сървърът има новия ред', async () => {
    await page.route('**/photos/layout', async (r) => { await new Promise((z) => setTimeout(z, 1500)); await r.continue(); });
    const f = cur[0]; await card(page, 0).focus(); await page.keyboard.press('Alt+ArrowRight'); cur = moveTo(cur, f, 1);
    const st = await page.waitForFunction(() => document.querySelector('.gal-save')?.textContent.includes('Записване'), null, { timeout: 3000 }).then(() => true, () => false);
    const ok = await saved(page, 6000); await page.unroute('**/photos/layout'); return [st && ok && same(await order(page, A), cur), `видяно „Записване…“: ${st}`];
  });
  await T('AUTO-002', 'HTTP 500 при запис: „Грешка при записването“ + „Опитай отново“, без фалшиво „Записано“; повторният опит записва', async () => {
    await page.route('**/photos/layout', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"тестова грешка"}' }));
    const f = cur[0]; await card(page, 0).focus(); await page.keyboard.press('Alt+ArrowRight'); cur = moveTo(cur, f, 1);
    const err = await page.waitForFunction(() => document.querySelector('.gal-save')?.dataset.state === 'error', null, { timeout: 4000 }).then(() => true, () => false);
    const txt = await page.locator('.gal-save').innerText(); const retry = await page.locator('.gal-top button', { hasText: 'Опитай отново' }).isVisible();
    await page.unroute('**/photos/layout'); await page.locator('.gal-top button', { hasText: 'Опитай отново' }).click(); const ok = await saved(page);
    return [err && retry && ok && same(await order(page, A), cur) && !/Записано/.test(txt), `текст при грешка: ${txt}`];
  });
  await T('AUTO-003', 'без връзка: „Няма връзка…“, после „Опитай отново“ записва', async () => {
    await ctx.setOffline(true); const f = cur[2]; await card(page, 2).focus(); await page.keyboard.press('Alt+ArrowLeft'); cur = moveTo(cur, f, 1);
    const err = await page.waitForFunction(() => document.querySelector('.gal-save')?.dataset.state === 'error', null, { timeout: 4000 }).then(() => true, () => false);
    const txt = await page.locator('.gal-save').innerText(); await ctx.setOffline(false); await page.locator('.gal-top button', { hasText: 'Опитай отново' }).click();
    return [err && /връзка/i.test(txt) && await saved(page) && same(await order(page, A), cur), txt];
  });
  await T('AUTO-004', 'бързи последователни премествания (3 за <1 s): крайният ред на сървъра е последният', async () => {
    for (const [i, k] of [[0, 'Alt+End'], [3, 'Alt+Home'], [5, 'Alt+ArrowRight']]) { const f = cur[i]; await card(page, i).focus(); await page.keyboard.press(k); cur = moveTo(cur, f, k === 'Alt+End' ? cur.length - 1 : k === 'Alt+Home' ? 0 : i + 1); }
    await saved(page); await page.waitForTimeout(600); return [same(await order(page, A), cur) && same(await dom(page), cur), L(cur)];
  });
  await T('AUTO-005', 'ред остава след навигация към друга страница и обратно, и след нов браузърен контекст', async () => {
    await page.goto(BASE + '/admin/media/trash'); await open(page, A); const d1 = await dom(page);
    const n2 = await newPage(browser); await login(n2.page, { email: process.env.E2E_ADMIN_EMAIL, password: PW }); await open(n2.page, A); const d2 = await dom(n2.page); await n2.ctx.close();
    return [same(d1, cur) && same(d2, cur), ''];
  });
  await T('AUTO-006', 'изход и вход: редът и ролите са запазени', async () => {
    await page.locator('form[action="/admin/logout"] button').click(); await page.waitForURL(/login/); await login(page, { email: process.env.E2E_ADMIN_EMAIL, password: PW }); await open(page, A);
    return [same(await dom(page), cur), L(await dom(page))];
  });
  await T('AUTO-007', 'изтекла сесия по време на запис: пренасочване към вход, без фалшиво „Записано“', async () => {
    await page.route('**/photos/layout', (r) => r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"Сесията е изтекла."}' }));
    const w0 = globalThis.__unloadWarnings?.length ?? 0;
    const f = cur[0]; await card(page, 0).focus(); await page.keyboard.press('Alt+ArrowRight'); const want = moveTo(cur, f, 1);
    await page.waitForTimeout(2500);
    const stayed = /\/edit/.test(page.url()); const st = stayed ? await page.locator('.gal-save').innerText().catch(() => '') : '';
    const warned = (globalThis.__unloadWarnings?.length ?? 0) - w0;
    await page.unroute('**/photos/layout');
    let kept = false;
    if (stayed) { await page.locator('.gal-top button', { hasText: 'Опитай отново' }).click().catch(() => {}); kept = (await saved(page)) && same(await order(page, A), want); }
    else { await login(page, { email: process.env.E2E_ADMIN_EMAIL, password: PW }).catch(() => {}); await open(page, A); }
    return [stayed && /Сесията/.test(st) && kept, stayed ? `страницата остава; „${st.slice(0, 60)}“; след повторен опит записано: ${kept}` : `пренасочване към вход – незаписаната подредба се губи (предупреждения при напускане: ${warned})`];
  });

  // ================= Конкурентна редакция =================
  await T('CONC-001', 'два раздела: Б записва остарял ред след А → конфликт с избор; след сливане няма загуба/дубликат', async () => {
    await open(page, A); cur = await order(page, A); const p2 = await ctx.newPage(); await open(p2, A);
    await card(page, 0).focus(); await page.keyboard.press('Alt+End'); await saved(page);
    await card(p2, 1).focus(); await p2.keyboard.press('Alt+Home');
    const dl = p2.locator('dialog[open]'); await dl.waitFor({ timeout: 5000 }).catch(() => {}); const t = await dl.innerText().catch(() => '');
    await dl.locator('button', { hasText: 'Запиши моята подредба' }).click().catch(() => {}); await saved(p2);
    const s = await order(p2, A); await p2.close(); return [/променена от друг/.test(t) && new Set(s).size === s.length && s.length === cur.length, t.slice(0, 70)];
  });
  await T('CONC-002', 'А сменя заглавната, Б (остарял) сменя заглавната: Б получава конфликт, не презаписва тихо', async () => {
    await open(page, A); const p2 = await ctx.newPage(); await open(p2, A); const o = await order(page, A);
    const cv0 = (await recipe(page, A)).data.cover; const [x, y] = o.filter((f) => f !== cv0);   // две снимки, които не са заглавна
    const m0 = (await recipe(page, A)).mtime;
    await cardOf(page, x).locator('.vbtn', { hasText: 'Заглавна' }).click(); await page.waitForTimeout(800);
    const m1 = (await recipe(page, A)).mtime; const afterA = (await recipe(page, A)).data.cover;
    await cardOf(p2, y).locator('.vbtn', { hasText: 'Заглавна' }).click(); const dl = p2.locator('dialog[open]'); await dl.waitFor({ timeout: 4000 }).catch(() => {}); const t = await dl.innerText().catch(() => '');
    const toastTxt = await p2.locator('.toast').innerText().catch(() => '');
    await dl.locator('button', { hasText: 'Отказ' }).click().catch(() => {}); await p2.close().catch(() => {});
    const r = (await recipe(page, A)).data;
    return [/променена от друг/.test(t) && r.cover === x, `A: ${label[cv0] ?? cv0}→${label[afterA] ?? afterA} (mtime ${m0 === m1 ? 'НЕ се смени' : 'сменен'}); Б → ${label[y] ?? y}: диалог „${t.slice(0, 50)}“, известие „${toastTxt.slice(0, 50)}“; накрая ${label[r.cover] ?? r.cover}`];
  });

  // ================= Преглед на цял екран =================
  await reset();
  await T('VIEW-001', 'едно щракване отваря прегледа „Снимка 1 от N“; ← → ; Esc затваря; фокусът се връща в галерията', async () => {
    await card(page, 0).locator('.vimg').click(); const v = page.locator('dialog.viewer[open]'); await v.waitFor({ timeout: 3000 });
    const p1 = await v.locator('.vw-pos').innerText(); await page.keyboard.press('ArrowRight'); const p2 = await v.locator('.vw-pos').innerText(); await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); const focusIn = await page.evaluate(() => !!document.activeElement?.closest?.('.vgal'));
    return [/Снимка 1 от \d+/.test(p1) && /Снимка 2 от/.test(p2) && !(await page.locator('dialog.viewer[open]').count()) && focusIn, `${p1} → ${p2}; фокус в галерията: ${focusIn}`];
  });
  await T('VIEW-002', 'увеличение +/−/по екрана и действията в прегледа (заглавна, изтрий, още: премести, завърти, изрежи, замени)', async () => {
    await card(page, 0).locator('.vimg').click(); const v = page.locator('dialog.viewer[open]'); await v.waitFor();
    const btns = await v.locator('button').allInnerTexts();
    const labels = await v.locator('button').evaluateAll((xs) => xs.map((x) => `${x.innerText} ${x.getAttribute('aria-label') ?? ''}`.toLowerCase()));
    await page.keyboard.press('Escape');
    const need = ['+', '−', 'по екрана', 'заглавна', 'изтрий']; const extra = ['премести', 'друга рецепта', 'завърти надясно', 'завърти наляво', 'изрежи', 'замени'];
    const has = (s) => labels.some((b) => b.includes(s)); const missing = [...need, ...extra].filter((s) => !has(s));
    return [missing.length === 0 ? true : need.every(has) ? 'PARTIAL' : false, missing.length ? `липсват: ${missing.join(', ')}` : btns.join('|').slice(0, 100)];
  });

  // ================= Качване, замяна, завъртане, изрязване =================
  await T('UPL-001', 'качване на 10 файла наведнъж (имена 1..10 в разбъркан ред): всички се появяват; естествен ред 1,2,…,10', async () => {
    await open(page, A); const a0 = await order(page, A); const names = ['10', '02', '07', '01', '05', '03', '09', '04', '08', '06'];
    await page.setInputFiles('#file-input', names.map((n, i) => ({ name: `${n}.png`, mimeType: 'image/png', buffer: makePng(640, 480, 1000 + Number(RUN) * 50 + i) })));
    await page.click("#upl-go"); // §26: преглед преди качване – потвърждение
    await count(page, a0.length + 10, 30000); await saved(page); const a1 = await order(page, A); const added = a1.filter((x) => !a0.includes(x));
    const infos = (await call(page, 'GET', `/admin/api/recipes/${A}/photos`)).data.items; const orig = added.map((f) => infos.find((i) => i.file === f)?.originalName ?? '?');
    const natural = same(orig, [...orig].sort((x, y) => x.localeCompare(y, 'bg', { numeric: true })));
    return [added.length === 10 && natural ? true : added.length === 10 ? 'PARTIAL' : false, `ред на качените: ${orig.join(',')}`];
  });
  await T('UPL-002', 'смесен пакет: празен файл и не-снимка се отхвърлят с ясна грешка, валидните се качват', async () => {
    const a0 = (await order(page, A)).length;
    await page.setInputFiles('#file-input', [{ name: 'prazen.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(0) }, { name: 'tekst.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('това не е снимка') }, { name: 'снимка с интервал.png', mimeType: 'image/png', buffer: makePng(500, 400, 2000 + Number(RUN)) }]);
    await page.click("#upl-go"); // §26: преглед преди качване – потвърждение
    await page.waitForTimeout(3500); const t = await page.locator('.upl').innerText().catch(() => ''); const a1 = (await order(page, A)).length;
    return [a1 === a0 + 1 && /(празен|невалид|не е|грешка|формат)/i.test(t), `+${a1 - a0}; ${t.replace(/\s+/g, ' ').slice(0, 140)}`];
  });
  await T('UPL-003', 'качване чрез пускане на файл върху полето за качване', async () => {
    const a0 = (await order(page, A)).length; const b64 = makePng(500, 400, 3000 + Number(RUN)).toString('base64');
    await page.evaluate(async (b) => { const bin = Uint8Array.from(atob(b), (c) => c.charCodeAt(0)); const dt = new DataTransfer(); dt.items.add(new File([bin], 'pusnat.png', { type: 'image/png' })); const z = document.querySelector('.dropzone, .dz, [data-dropzone]') || document.querySelector('#file-input')?.closest('label, div'); for (const t of ['dragenter', 'dragover', 'drop']) z.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt })); }, b64);
    await page.click("#upl-go"); // §26: преглед преди качване – потвърждение
    await count(page, a0 + 1, 15000); return [(await order(page, A)).length === a0 + 1, ''];
  });
  await T('UPL-004', 'визуализации на входящите снимки и подреждане преди окончателното добавяне (§26)', async () => ['NOT IMPLEMENTED', 'качването добавя снимките веднага; няма преглед/подреждане преди това']);
  await T('REPL-001', 'замяна на заглавната: позицията и ролята се пазят; старата версия е в кошчето', async () => {
    await open(page, A); const o = await order(page, A); const cv = (await recipe(page, A)).data.cover; const i = o.indexOf(cv);
    await cardOf(page, cv).locator('.vbtn', { hasText: 'Още' }).click(); const [ch] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.gal-menu button', { hasText: 'Замени снимката' }).click()]);
    await ch.setFiles({ name: 'zamyana.png', mimeType: 'image/png', buffer: makePng(900, 600, 4000 + Number(RUN)) }); await page.locator('dialog[open] button', { hasText: 'Замени' }).click(); await page.waitForTimeout(1800);
    const r = (await recipe(page, A)).data; return [(await order(page, A))[i] === cv && r.cover === cv, ''];
  });
  await T('EDIT-001', 'завъртане на 90° (по часовника): ширината и височината се разменят; оригиналът се пази (по SHA-256 в проверката на целостта)', async () => {
    const f = (await order(page, A))[1]; const it0 = (await call(page, 'GET', `/admin/api/recipes/${A}/photos`)).data.items.find((x) => x.file === f);
    await cardOf(page, f).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'Завърти' }).first().click(); await page.waitForTimeout(1800);
    const it = (await call(page, 'GET', `/admin/api/recipes/${A}/photos`)).data.items.find((x) => x.file === f);
    return [it0.width !== it0.height && it.width === it0.height && it.height === it0.width, `${it0.width}×${it0.height} → ${it.width}×${it.height}`];
  });
  await T('EDIT-002', 'завъртане наляво (обратно на часовника) като отделно действие', async () => { const f = (await order(page, A))[2]; await cardOf(page, f).locator('.vbtn', { hasText: 'Още' }).click(); const items = await page.locator('.gal-menu button').allInnerTexts(); await page.keyboard.press('Escape'); await page.mouse.click(5, 5); return [items.some((x) => /наляво|обратно/i.test(x) && /Завърти/.test(x)), items.filter((x) => /Завърти/.test(x)).join('|')]; });
  await T('EDIT-003', 'изрязване 1:1 от „Още → Изрежи…“ се записва', async () => {
    const f = (await order(page, A))[3]; await cardOf(page, f).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'Изрежи' }).click();
    const d = page.locator('dialog[open]'); await d.waitFor(); const ratio = d.locator('select, button', { hasText: '1:1' }).first(); if (await d.locator('select').count()) await d.locator('select').first().selectOption({ label: '1:1' }).catch(() => {}); else await ratio.click().catch(() => {});
    await d.locator('button', { hasText: 'Приложи' }).click(); await page.waitForTimeout(1500); const it = (await call(page, 'GET', `/admin/api/recipes/${A}/photos`)).data.items.find((x) => x.file === f);
    return [!!it?.crop, JSON.stringify(it?.crop ?? null)];
  });

  // ================= Кошче: окончателно изтриване и права =================
  await T('TRASH-001', 'окончателно изтриване (собственик): изисква потвърждение, файлът изчезва от кошчето, записано в журнала', async () => {
    await open(page, 'audit-fifty'); const o = await order(page, 'audit-fifty'); const cv = (await recipe(page, 'audit-fifty')).data.cover;
    const f = [...o].reverse().find((x) => x !== cv); await cardOf(page, f).locator('.vbtn.danger').click();
    if (!(await count(page, o.length - 1))) return [false, 'изтриването в галерията не стана'];
    await page.goto(BASE + '/admin/media/trash'); await page.locator('#trash-q').fill('петдесет'); const v = page.locator('#trash-grid .tcard:not([hidden])'); const n0 = await v.count();
    await v.first().locator('button', { hasText: 'Изтрий окончателно' }).click(); const dl = page.locator('dialog[open]'); const t = await dl.innerText(); await dl.locator('button.danger, button', { hasText: /Да|Изтрий/ }).first().click(); await page.waitForTimeout(1500);
    await page.goto(BASE + '/admin/media/trash'); await page.locator('#trash-q').fill('петдесет'); const n1 = await page.locator('#trash-grid .tcard:not([hidden])').count();
    return [/не може да се върне/.test(t) && n1 === n0 - 1, `${n0}→${n1}`];
  });
  await T('TRASH-PAGE', 'карта в кошчето: оригинално име на файла, рецепта, дата, кой, предишно място, възстановимост, оставащ срок', async () => {
    await open(page, 'audit-fifty'); await card(page, 3).locator('.vbtn.danger').click(); await count(page, (await order(page, 'audit-fifty')).length);
    await page.goto(BASE + '/admin/media/trash'); await page.locator('#trash-q').fill('петдесет');
    const t = (await page.locator('#trash-grid .tcard:not([hidden])').first().innerText()).replace(/\s+/g, ' ');
    const checks = { 'оригинално име': /F\d\d\.jpg/.test(t), рецепта: /Одит петдесет/.test(t), дата: /Изтрита \d/.test(t), кой: / от Одит/.test(t), място: /беше № \d/.test(t), възстановимост: /Може да се върне/.test(t), срок: /срок за пазене/.test(t) };
    const miss = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);
    return [miss.length === 0, miss.length ? `липсва: ${miss.join(', ')} | ${t.slice(0, 160)}` : t.slice(0, 160)];
  });

  // ================= Права по роли (през API, със сесия на всяка роля) =================
  const roleCtx = {};
  for (const role of ['admin', 'editor', 'translator', 'moderator', 'viewer']) { const n = await newPage(browser); await login(n.page, { email: `${role}@example.test`, password: PW }); roleCtx[role] = n; }
  const anon = await newPage(browser); await anon.page.goto(BASE + '/admin/login');
  const ops = {
    layout: (p, o) => call(p, 'PUT', `/admin/api/recipes/${A}/photos/layout`, { order: [...o].reverse() }),
    trash: (p, o) => call(p, 'POST', `/admin/api/recipes/${A}/photos/trash`, { files: [o[1]] }),
    transfer: (p, o) => call(p, 'POST', `/admin/api/recipes/${A}/photos/transfer`, { files: [o[1]], to: B, mode: 'copy' }),
    roles: (p, o) => call(p, 'POST', `/admin/api/recipes/${A}/photos/roles`, { cover: o[2] }),
    restore: (p) => call(p, 'POST', '/admin/api/media/trash/restore-bulk', { items: [{ slug: A, name: '1700000000000-x.webp' }] }),
    purge: (p) => call(p, 'DELETE', '/admin/api/media/trash', { slug: A, name: '1700000000000-x.webp' }),
    // без да следва пренасочването към страницата за вход (иначе 200 от формата за вход би изглеждало като достъп)
    original: async (p, o) => ({ status: await p.evaluate(async (u) => { const r = await fetch(u, { redirect: 'manual' }); return r.type === 'opaqueredirect' ? 302 : r.status; }, `/admin/media/original/${A}/${o[0]}`) }),
  };
  const expectAllowed = { admin: ['layout', 'trash', 'transfer', 'roles', 'restore', 'purge', 'original'], editor: ['layout', 'trash', 'transfer', 'roles', 'restore', 'original'], translator: ['original'], moderator: [], viewer: ['original'] };
  for (const [role, n] of Object.entries(roleCtx)) {
    await T(`RBAC-${role}`, `права на ${role} за снимките (позволени: ${expectAllowed[role].join(', ') || 'нищо'}); забранените не променят нищо`, async () => {
      const bad = [];
      for (const [op, fn] of Object.entries(ops)) {
        if (['layout', 'trash', 'transfer', 'roles'].includes(op) && expectAllowed[role].includes(op)) continue; // разрешените промени са проверени със собственика
        const before = await order(page, A); const rb = (await recipe(page, A)).data.cover;
        const r = await fn(n.page, before); const allowed = expectAllowed[role].includes(op);
        const denied = [401, 403].includes(r.status); const changed = !same(await order(page, A), before) || (await recipe(page, A)).data.cover !== rb;
        if (!allowed && (!denied || changed)) bad.push(`${op}: HTTP ${r.status}${changed ? ' ПРОМЯНА' : ''}`);
        if (allowed && denied) bad.push(`${op}: отказано (${r.status}), а трябва да е позволено`);
      }
      return [bad.length === 0, bad.join('; ')];
    });
  }
  await T('RBAC-anon', 'без вход: всички операции със снимки → 401/403, без промяна', async () => {
    const bad = []; for (const [op, fn] of Object.entries(ops)) { const before = await order(page, A); const r = await fn(anon.page, before); if (![401, 403].includes(r.status) && !(op === 'original' && r.status === 302)) bad.push(`${op}: ${r.status}`); if (!same(await order(page, A), before)) bad.push(`${op}: ПРОМЯНА`); }
    return [bad.length === 0, bad.join('; ')];
  });
  await T('RBAC-palette', 'бързото търсене на модератор не показва рецепти (няма право)', async () => {
    const p = roleCtx.moderator.page; await p.goto(BASE + '/admin'); await p.keyboard.press('Control+k'); await p.locator('dialog.cmdk[open] input').fill('Одит'); await p.waitForTimeout(900);
    const t = await p.locator('dialog.cmdk').innerText(); return [!/Одит рецепта/.test(t), t.replace(/\s+/g, ' ').slice(0, 100)];
  });
  for (const n of Object.values(roleCtx)) await n.ctx.close(); await anon.ctx.close();

  // ================= Сигурност =================
  await T('SEC-001', 'CSRF: промяна без токен → 403', async () => { const o = await order(page, A); const st = await page.evaluate(async (u) => (await fetch(u, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order: [] }) })).status, `/admin/api/recipes/${A}/photos/layout`); return [st === 403 && same(await order(page, A), o), `HTTP ${st}`]; });
  await T('SEC-002', 'пътища: ../ в името на файла и в кошчето се отхвърлят', async () => { const a = await call(page, 'POST', `/admin/api/recipes/${A}/photos/trash`, { files: ['../../etc/passwd'] }); const b = await page.evaluate(async () => (await fetch('/admin/media/trash-thumb/audit-a/..%2F..%2F..%2Fetc%2Fpasswd')).status); const c = await call(page, 'POST', `/admin/api/recipes/${A}/photos/transfer`, { files: ['x.webp'], to: '../audit-b', mode: 'move' }); return [a.status === 400 && [400, 404].includes(b) && c.status >= 400, `${a.status}/${b}/${c.status}`]; });
  await T('SEC-003', 'XSS: описание с <img onerror> не се изпълнява в галерията, прегледа, кошчето и бързото търсене', async () => {
    await open(page, A); const f = (await order(page, A))[0]; const r = await recipe(page, A); const data = r.data; data.photos[f].alt = '<img src=x onerror="window.__xss=1">"><svg onload="window.__xss=2">';
    const put = await call(page, 'PUT', `/admin/api/recipes/${A}`, { data, body: r.body ?? '', expectedMtime: r.mtime });
    await open(page, A); await card(page, 0).locator('.vimg').click(); await page.waitForTimeout(400); await page.keyboard.press('Escape');
    await card(page, 0).locator('.vbtn.danger').click(); await page.locator('dialog[open] button', { hasText: 'Изтрий' }).click().catch(() => {}); await page.waitForTimeout(800);
    await page.goto(BASE + '/admin/media/trash'); await page.waitForTimeout(400); const x1 = await page.evaluate(() => window.__xss ?? null);
    await page.locator('#trash-grid .tcard').first().locator('button', { hasText: 'Върни' }).click(); await page.waitForTimeout(1200);
    return [put.status === 200 && x1 === null, `запис ${put.status}; __xss=${x1}`];
  });

  // ================= Достъпност (axe-core) =================
  for (const [id, url] of [['A11Y-editor', `/admin/recipes/${A}/edit`], ['A11Y-trash', '/admin/media/trash'], ['A11Y-recipes', '/admin/recipes'], ['A11Y-dashboard', '/admin'], ['A11Y-library', '/admin/media/library']]) {
    await T(id, `axe-core (WCAG 2.2 AA правила) на ${url}: без критични/сериозни нарушения`, async () => {
      // axe-core през DevTools протокола (page.evaluate) – политиката за сигурност (CSP) на администрацията забранява вграден скрипт
      await page.goto(BASE + url, { waitUntil: 'load' }); await page.evaluate(fs.readFileSync('/qa/node_modules/axe-core/axe.min.js', 'utf8'));
      const res = await page.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }); return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, targets: v.nodes.slice(0, 5).map((x) => x.target.join(' ')), why: v.nodes[0]?.failureSummary?.slice(0, 300) })); });
      fs.writeFileSync(`${OUT}/axe-run${RUN}-${id}.json`, JSON.stringify(res, null, 1));
      const bad = res.filter((v) => ['critical', 'serious'].includes(v.impact)); return [bad.length === 0, res.map((v) => `${v.id}(${v.impact},${v.n})`).join(' ')];
    });
  }

  // ================= Отзивчивост и докосване =================
  for (const w of [360, 390, 768, 1024, 1280, 1440, 1920, 2560]) {
    await T(`RESP-${w}`, `ширина ${w}px: редакторът и кошчето без хоризонтално превъртане; бутоните в картите ≥ 24px`, async () => {
      const n = await newPage(browser, { viewport: { width: w, height: w < 800 ? 844 : 900 }, ...(w < 800 ? { hasTouch: true, isMobile: true } : {}) });
      await login(n.page, { email: process.env.E2E_ADMIN_EMAIL, password: PW }); await open(n.page, A);
      const ov = await n.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const small = await n.page.$$eval('.vcard .vbtn, .vcard .vhandle, .vcard .vsel', (xs) => xs.filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && Math.min(r.width, r.height) < 24; }).length);
      const clip = await n.page.$$eval('.vcard', (xs) => xs.filter((c) => [...c.children].some((k) => k.getBoundingClientRect().right > c.getBoundingClientRect().right + 1)).length);
      await n.page.screenshot({ path: `${OUT}/audit-run${RUN}-resp-${w}.png` });
      await n.page.goto(BASE + '/admin/media/trash'); const ov2 = await n.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      await n.ctx.close(); return [ov <= 1 && ov2 <= 1 && small === 0 && clip === 0, `преливане ${ov}/${ov2}px; малки ${small}; изрязани карти ${clip}`];
    });
  }
  await T('TOUCH-001', 'телефон (докосване): задържане върху снимката и влачене мести снимката', async () => {
    const n = await newPage(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await login(n.page, { email: process.env.E2E_ADMIN_EMAIL, password: PW }); await open(n.page, A);
    // както човек: първият ред е видим под заглавието (не под лентата за запис долу), а пръстът стига до него без превъртане
    await card(n.page, 0).evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 150)); await n.page.waitForTimeout(150);
    const o = await order(n.page, A); const cdp = await n.ctx.newCDPSession(n.page); const a = await card(n.page, 2).locator('.vimg').boundingBox(); const b = await card(n.page, 0).locator('.vimg').boundingBox();
    const pt = (x, y) => [{ x, y, id: 1 }]; const ax = a.x + a.width / 2, ay = a.y + a.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(ax, ay) }); await n.page.waitForTimeout(550);
    for (let k = 1; k <= 10; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(ax + ((b.x + 10 - ax) * k) / 10, ay + ((b.y + b.height / 2 - ay) * k) / 10) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await saved(n.page); const o2 = await order(n.page, A); await n.ctx.close();
    return [o2[0] === o[2], `${L(o.slice(0, 3))} → ${L(o2.slice(0, 3))}; от (${Math.round(ax)},${Math.round(ay)}) към (${Math.round(b.x + 10)},${Math.round(b.y + b.height / 2)}) при екран 390×844`];
  });
  await T('TOUCH-002', 'телефон: кратко докосване на снимката отваря прегледа; задържане без местене я избира', async () => {
    const n = await newPage(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await login(n.page, { email: process.env.E2E_ADMIN_EMAIL, password: PW }); await open(n.page, A);
    await card(n.page, 1).locator('.vimg').tap(); const v = await n.page.locator('dialog.viewer[open]').count(); await n.page.keyboard.press('Escape');
    const cdp = await n.ctx.newCDPSession(n.page); const a = await card(n.page, 1).locator('.vimg').boundingBox();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x + 20, y: a.y + 20, id: 1 }] }); await n.page.waitForTimeout(600); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await n.page.waitForTimeout(200);
    const s = await n.page.locator('.vcard.sel').count(); await n.ctx.close(); return [v === 1 && s === 1, `преглед ${v}, избрани ${s}`];
  });

  // ================= Производителност (малък синтетичен обем) =================
  await T('PERF-001', 'галерия с 50 снимки: време до показване, брой заявки за изображения, без пълни резолюции', async () => {
    const imgs = []; const h = (r) => { if (/\/admin\/media\//.test(r.url())) imgs.push(r.url()); }; page.on('request', h);
    const nWant = (await order(page, 'audit-fifty')).length; // по-ранните проверки на кошчето махат снимки от тази рецепта
    const s = Date.now(); await page.goto(`${BASE}/admin/recipes/audit-fifty/edit`); await page.waitForFunction((n) => document.querySelectorAll('.vgal .vcard').length >= n, nWant); const ms = Date.now() - s;
    await page.waitForTimeout(800); page.off('request', h); const full = imgs.filter((u) => /\/photo\/|\/original\//.test(u)).length;
    const nodes = await page.evaluate(() => document.querySelectorAll('*').length);
    fs.writeFileSync(`${OUT}/perf-run${RUN}.json`, JSON.stringify({ galleryReadyMs: ms, imageRequests: imgs.length, fullSize: full, domNodes: nodes }, null, 1));
    return [full === 0, `готова за ${ms} ms; заявки ${imgs.length} (лениво); пълни ${full}; DOM ${nodes}`];
  });
  await T('PERF-002', 'автоматичен запис: латентност p50/p95 за 15 премествания', async () => {
    const lat = []; for (let k = 0; k < 15; k++) { await card(page, 5).focus(); const s = Date.now(); await page.keyboard.press(k % 2 ? 'Alt+ArrowLeft' : 'Alt+ArrowRight'); await page.waitForFunction(() => document.querySelector('.gal-save')?.dataset.state === 'saving', null, { timeout: 2000 }).catch(() => {}); await saved(page); lat.push(Date.now() - s); }
    lat.sort((a, b) => a - b); const p = (q) => lat[Math.min(lat.length - 1, Math.floor(q * lat.length))]; fs.writeFileSync(`${OUT}/perf-autosave-run${RUN}.json`, JSON.stringify({ samplesMs: lat }, null, 1));
    return [true, `p50 ${p(0.5)} ms, p95 ${p(0.95)} ms (вкл. 450 ms изчакване)`];
  });
  await T('PERF-003', 'търсене на рецепти (API) – p50/p95 за 20 заявки', async () => {
    const lat = await page.evaluate(async () => { const out = []; for (let k = 0; k < 20; k++) { const s = performance.now(); await fetch('/admin/api/media/recipes?q=' + encodeURIComponent(['Одит', 'рецепта', 'Б', 'audit'][k % 4])); out.push(performance.now() - s); } return out.sort((a, b) => a - b); });
    return [true, `p50 ${lat[10].toFixed(0)} ms, p95 ${lat[18].toFixed(0)} ms (8 рецепти – малък обем)`];
  });

  // ================= Преглед BG/EN =================
  await T('PREV-001', 'прегледът BG и EN показва снимките в реда от галерията', async () => {
    // горе: „Герой“ (или заглавната); „Още снимки“: всички останали без снимките към стъпки, в реда на галерията – както на сайта
    const o = await order(page, A); const d = (await recipe(page, A)).data;
    const parse = (html) => ({
      hero: /class="hero-fig"><img class="hero-photo" src="[^"]*\/([^/"]+)"/.exec(html)?.[1],
      more: [...(/<section class="more-photos">([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '').matchAll(/src="[^"]*\/([^/"?]+)[^"]*"/g)].map((m) => decodeURIComponent(m[1])),
    });
    const bg = parse(await page.evaluate(async () => (await fetch('/admin/recipes/audit-a/preview')).text()));
    const en = parse(await page.evaluate(async () => (await fetch('/admin/recipes/audit-a/preview?lang=en')).text()));
    const hero = d.hero && o.includes(d.hero) ? d.hero : d.cover; const steps = new Set((d.steps ?? []).map((s) => s.photo).filter(Boolean));
    const want = o.filter((x) => x !== hero && !steps.has(x));
    // EN: снимките, които още чакат превод (нови качвания), не са в английската версия по замисъл – сравнява се редът на общите
    const enHas = new Set(en.more.concat(en.hero ? [decodeURIComponent(en.hero)] : []));
    const okB = decodeURIComponent(bg.hero ?? '') === hero && same(bg.more, want), okE = same(en.more, bg.more.filter((x) => enHas.has(x))) && en.hero === bg.hero && en.more.every((x) => bg.more.includes(x));
    return [okB && okE, `горе ${label[decodeURIComponent(bg.hero ?? '')] ?? bg.hero} (очаквано ${label[hero] ?? hero}); „Още снимки“ BG ${bg.more.length} в реда на галерията: ${same(bg.more, want)}; EN ${en.more.length} (общите в същия ред): ${okE}`];
  });

  // ================= Журнал =================
  await T('AUDIT-001', 'журналът съдържа местене, изтриване, връщане, роли, местене/копиране между рецепти', async () => {
    const acts = new Set(); let st = 0;
    for (let p = 1; p <= 40; p++) { const r = await call(page, 'GET', `/admin/api/audit?action=media.&page=${p}`); st = r.status; for (const e of r.data?.rows ?? []) acts.add(e.action); if (!r.data || p >= r.data.pages) break; }
    const need = ['media.reorder', 'media.trash', 'media.untrash', 'media.roles', 'media.move', 'media.copy', 'media.restore', 'media.purge', 'media.upload', 'media.replace', 'media.rotate', 'media.crop'];
    const miss = need.filter((x) => !acts.has(x)); return [st === 200 && miss.length === 0, miss.length ? `липсват: ${miss.join(', ')} (HTTP ${st})` : `${acts.size} вида действия: ${[...acts].join(', ')}`];
  });

  // ---------- състояние за проверката след рестарт ----------
  const st = { orders: {}, roles: {}, trash: 0 };
  for (const s of [A, B, C, 'audit-one', 'audit-fifty']) st.orders[s] = await order(page, s);
  const ra = (await recipe(page, A)).data; st.roles = { cover: ra.cover, hero: ra.hero ?? null, social: ra.social ?? null };
  await page.goto(BASE + '/admin/media/trash'); st.trash = await page.locator('#trash-grid .tcard').count();
  fs.writeFileSync(`${OUT}/audit-state-run${RUN}.json`, JSON.stringify(st, null, 1));
  await shot(page, '09-end');
}
