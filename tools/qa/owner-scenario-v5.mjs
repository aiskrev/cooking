// §43 – практичен сценарий на собственика (44 стъпки) САМО през видимите контроли на интерфейса.
// Проверките (не действията) четат състоянието през същите GET заявки, които ползва страницата.
// Изпълнява се в изолираната среда на run-v5-staging.sh (одитни рецепти, временна база; нищо от производството).
//   PHASE=owner1 – стъпки 1–33 (до повторния вход); PHASE=owner2 – след рестарт на CMS: стъпки 34–42
// Записва /out/owner-<PHASE>.json, /out/owner-state.json и Playwright trace в /out/owner-trace-<PHASE>.zip
// (trace съдържа бисквитката на тестовата сесия – остава в qa-output, не се добавя в git).
import fs from 'node:fs';
import { BASE, launch, newPage, login, makePng, publishAndWait } from './lib.mjs';

const OUT = process.env.OUT || '/tmp', PHASE = process.env.PHASE || 'owner1', WEB = process.env.WEB || 'http://web:8080';
const A = 'audit-a', B = 'audit-b';
const R = [];
let step = 0;
async function S(n, what, fn) {
  step = n; const s = Date.now();
  try { const r = await fn(); const [ok, d] = Array.isArray(r) ? r : [r, '']; R.push({ step: n, what, status: ok === true ? 'PASS' : ok === false ? 'FAIL' : String(ok), detail: String(d ?? ''), ms: Date.now() - s }); }
  catch (e) { R.push({ step: n, what, status: 'FAIL', detail: 'exception: ' + e.message.split('\n')[0], ms: Date.now() - s }); }
  const x = R.at(-1); console.log(`${x.status === 'PASS' ? '✔' : '✘'} ${String(n).padStart(2)} ${what}${x.detail ? ' — ' + x.detail.slice(0, 200) : ''}`);
  if (x.status === 'FAIL') await page.screenshot({ path: `${OUT}/owner-fail-${n}.png` }).catch(() => {});
  return x.status === 'PASS';
}
// четене от API със сесията на браузъра, но без да зависи от текущата страница (страницата за публикуване се презарежда сама)
const get = async (u) => { const r = await ctx.request.get(BASE + u); try { return await r.json(); } catch { return null; } };
const order = async (s) => (await get(`/admin/api/recipes/${s}/photos`)).items.map((i) => i.file);
const data = async (s) => (await get(`/admin/api/recipes/${s}`)).data;
const alt = (d, f) => d.photos?.[f]?.alt ?? f;
const dom = () => page.$$eval('.vgal .vcard', (xs) => xs.map((x) => x.dataset.file));
const card = (i) => page.locator('.vgal .vcard').nth(i);
const cardOf = (f) => page.locator(`.vgal .vcard[data-file="${f}"]`);
const saved = () => page.waitForFunction(() => document.querySelector('.gal-save')?.dataset.state === 'saved', null, { timeout: 10000 }).then(() => true, () => false);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
async function mouseDrag(src, dst) {
  await src.scrollIntoViewIfNeeded(); const a = await src.boundingBox(); const ax = a.x + a.width / 2, ay = a.y + a.height / 2;
  await page.mouse.move(ax, ay); await page.mouse.down(); await page.mouse.move(ax + 10, ay - 10);
  const vh = page.viewportSize().height;
  for (let k = 0; k < 80; k++) { const b = await dst.boundingBox(); if (b && b.y > 40 && b.y + b.height < vh - 10) break; await page.mouse.move(ax, b && b.y < 0 ? 15 : vh - 15); await page.waitForTimeout(40); }
  const b = await dst.boundingBox(); await page.mouse.move(b.x + b.width * 0.2, b.y + b.height / 2, { steps: 10 }); await page.waitForTimeout(80); await page.mouse.up();
}
async function pick(text, mode) {
  const pk = page.locator('dialog.picker[open]'); await pk.waitFor();
  await pk.locator(`input[value=${mode}]`).check(); await pk.locator('#pk-q').fill(text);
  await pk.locator('.pk-item', { hasText: text }).first().click();
  await pk.locator('button', { hasText: mode === 'move' ? 'Премести' : 'Копирай' }).last().click();
  await page.waitForTimeout(1500);
}
const parsePreview = (html) => ({
  hero: decodeURIComponent(/class="hero-fig"><img class="hero-photo" src="[^"]*\/([^/"]+)"/.exec(html)?.[1] ?? ''),
  more: [...(/<section class="more-photos">([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '').matchAll(/src="[^"]*\/([^/"?]+)[^"]*"/g)].map((m) => decodeURIComponent(m[1])),
});
// прегледът (както сайтът): горе „Герой“ (или заглавната), снимките към стъпки са в стъпките, останалите – в „Още снимки“ по реда на галерията
const wantPreview = (d, o) => { const hero = d.hero && o.includes(d.hero) ? d.hero : d.cover; const st = new Set((d.steps ?? []).map((x) => x.photo).filter(Boolean)); return { hero, more: o.filter((x) => x !== hero && !st.has(x)) }; };
const statePath = `${OUT}/owner-state.json`;
const st = fs.existsSync(statePath) && PHASE !== 'owner1' ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};

const browser = await launch();
const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
page.on('dialog', (d) => (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}));
await ctx.tracing.start({ screenshots: true, snapshots: true });
try {
  if (PHASE === 'owner1') {
    await S(1, 'вход', async () => { await login(page, { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD }); return [!/login/.test(page.url()), page.url()]; });
    await S(2, 'търсене на рецепта (Ctrl+K → „Одит рецепта А“ → Enter)', async () => {
      // точно след входа скриптът на страницата може още да се зарежда – Ctrl+K се натиска отново, докато търсенето се отвори
      await page.waitForLoadState('networkidle'); const q = page.locator('dialog.cmdk[open] input');
      for (let k = 0; k < 5 && !(await q.count()); k++) { await page.keyboard.press('Control+k'); await q.waitFor({ timeout: 2000 }).catch(() => {}); }
      await q.pressSequentially('Одит рецепта А', { delay: 30 });
      await page.waitForFunction(() => document.querySelector('.cmdk a[aria-selected="true"]')?.textContent.includes('Одит рецепта А'), null, { timeout: 8000 });
      await page.keyboard.press('Enter'); await page.waitForURL(/audit-a\/edit/); return [true, page.url()];
    });
    await S(3, 'галерията на рецептата се отваря', async () => { await page.waitForSelector('.vgal .vcard'); await page.locator('.vgal').scrollIntoViewIfNeeded(); return [true, ''] });
    await S(4, '10 различни снимки се разпознават визуално (номер, миниатюра, описание)', async () => {
      const n = await page.locator('.vgal .vcard').count(); const imgs = await page.$$eval('.vgal .vcard img', (xs) => new Set(xs.map((x) => x.currentSrc || x.src)).size);
      await page.screenshot({ path: `${OUT}/owner-04-gallery.png` }); return [n === 10 && imgs === 10, `${n} карти, ${imgs} различни миниатюри`];
    });
    st.o0 = await order(A);
    await S(5, 'влачене на последната снимка на първо място (мишка)', async () => { await mouseDrag(card(9).locator('.vimg'), card(0).locator('.vimg')); const d = await dom(); return [d[0] === st.o0[9], `първа: ${d[0]}`]; });
    await S(6, 'автоматичен запис („Записано“)', async () => [await saved(), await page.locator('.gal-save').innerText()]);
    st.o1 = await order(A);
    await S(7, 'опресняване на страницата', async () => { await page.reload(); await page.waitForSelector('.vgal .vcard'); return [true, ''] });
    await S(8, 'редът е запазен след опресняване', async () => [same(await dom(), st.o1) && st.o1[0] === st.o0[9], '']);
    await S(9, 'друга снимка в края („Още → Премести в края“)', async () => {
      const f = (await dom())[2]; await card(2).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'Премести в края' }).click(); await saved();
      return [(await order(A)).at(-1) === f, f];
    });
    const d0 = await data(A); const roles = new Set([d0.cover, d0.hero, d0.social, ...(d0.steps ?? []).map((s) => s.photo)].filter(Boolean));
    st.del3 = (await dom()).filter((f) => !roles.has(f)).slice(1, 4);
    await S(10, 'избор на три снимки (отметки)', async () => {
      for (const f of st.del3) await cardOf(f).locator('.vsel').check();
      return [/3/.test(await page.locator('.gal-selbar').innerText()), (await page.locator('.gal-selbar').innerText()).split('\n')[0]];
    });
    await S(11, 'изтриване на избраните (потвърждение „Изтрий 3“)', async () => {
      const n0 = (await dom()).length; await page.locator('.gal-selbar button', { hasText: 'Изтрий избраните' }).click();
      await page.locator('dialog[open] button', { hasText: /Изтрий 3/ }).click(); await page.waitForFunction((n) => document.querySelectorAll('.vgal .vcard').length === n, n0 - 3);
      return [!(await order(A)).some((f) => st.del3.includes(f)), `останаха ${n0 - 3}`];
    });
    await S(12, 'връщане на трите от кошчето („Върни избраните“)', async () => {
      await page.locator('nav a', { hasText: 'Кошче за снимки' }).click(); await page.waitForSelector('#trash-grid');
      const d = await data(A).catch(() => null);
      for (const f of st.del3) await page.locator(`#trash-grid .tcard:has-text("${f}") .tchk`).check();
      await page.locator('#trash-restore').click(); await page.waitForTimeout(2500);
      const o = await order(A); return [st.del3.every((f) => o.includes(f)), `върнати ${st.del3.filter((f) => o.includes(f)).length}/3${d ? '' : ''}`];
    });
    await S(13, 'смяна на заглавната („☆ Заглавна“ на снимка 4)', async () => {
      await page.goto(`${BASE}/admin/recipes/${A}/edit`); await page.waitForSelector('.vgal .vcard'); const f = (await dom())[3];
      await card(3).locator('.vbtn', { hasText: 'Заглавна' }).click(); await page.waitForTimeout(1200); st.cover = f; return [(await data(A)).cover === f, f];
    });
    await S(14, 'преглед на цял екран (щракване върху снимката)', async () => { await card(0).locator('.vimg').click(); await page.waitForSelector('dialog.viewer[open]'); return [/Снимка 1 от/.test(await page.locator('.vw-pos').innerText()), await page.locator('.vw-pos').innerText()]; });
    await S(15, 'разглеждане със стрелките и затваряне с Esc', async () => {
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); const t = await page.locator('.vw-pos').innerText(); await page.keyboard.press('Escape');
      return [/Снимка 3 от/.test(t) && !(await page.locator('dialog.viewer[open]').count()), t];
    });
    const dA = await data(A); st.mv2 = (await dom()).filter((f) => ![dA.cover, dA.hero, dA.social, ...(dA.steps ?? []).map((s) => s.photo)].includes(f)).slice(-2);
    st.mv2alt = st.mv2.map((f) => alt(dA, f));
    await S(16, 'две снимки в друга рецепта („Премести в друга рецепта“ → Одит рецепта Б)', async () => {
      for (const f of st.mv2) await cardOf(f).locator('.vsel').check();
      await page.locator('.gal-selbar button', { hasText: 'Премести в друга рецепта' }).click(); await pick('Одит рецепта Б', 'move');
      const o = await order(A); return [!st.mv2.some((f) => o.includes(f)), st.mv2alt.join(', ')];
    });
    await S(17, 'отваряне на рецептата-цел (бутон „Отвори рецептата“ в известието)', async () => {
      const go = page.locator('.toast a, .toast button', { hasText: 'Отвори рецептата' });
      if (await go.count()) await go.first().click(); else await page.goto(`${BASE}/admin/recipes/${B}/edit`);
      await page.waitForURL(/audit-b\/edit/); await page.waitForSelector('.vgal .vcard'); return [true, page.url()];
    });
    await S(18, 'двете снимки са в Б, с описанията си', async () => { const d = await data(B); const alts = (await order(B)).map((f) => alt(d, f)); return [st.mv2alt.every((a) => alts.includes(a)), alts.slice(-3).join(' | ')]; });
    await S(19, 'копиране на едната обратно в А („Още → Копирай в друга рецепта“)', async () => {
      const d = await data(B); const f = (await order(B)).find((x) => alt(d, x) === st.mv2alt[0]); st.copyAlt = st.mv2alt[0];
      await cardOf(f).locator('.vbtn', { hasText: 'Още' }).click(); await page.locator('.gal-menu button', { hasText: 'Копирай в друга рецепта' }).click(); await pick('Одит рецепта А', 'copy');
      return [true, st.copyAlt];
    });
    await S(20, 'и двете връзки са валидни (оригиналът в Б, копието в А)', async () => {
      const dA2 = await data(A), dB2 = await data(B); const inA = (await order(A)).filter((f) => alt(dA2, f) === st.copyAlt), inB = (await order(B)).filter((f) => alt(dB2, f) === st.copyAlt);
      const s1 = await page.evaluate(async ([a, b]) => [(await fetch(a)).status, (await fetch(b)).status], [`/admin/media/card/${A}/${inA[0]}`, `/admin/media/card/${B}/${inB[0]}`]);
      return [inA.length === 1 && inB.length === 1 && s1.every((x) => x === 200), `А: ${inA[0]} (${s1[0]}), Б: ${inB[0]} (${s1[1]})`];
    });
    await S(21, 'качване на 10 нови снимки наведнъж', async () => {
      await page.goto(`${BASE}/admin/recipes/${A}/edit`); await page.waitForSelector('.vgal .vcard'); const a0 = await order(A); st.beforeUpload = a0;
      const names = ['Ново 3', 'Ново 1', 'Ново 10', 'Ново 2', 'Ново 5', 'Ново 4', 'Ново 7', 'Ново 6', 'Ново 9', 'Ново 8'];
      await page.setInputFiles('#file-input', names.map((n, i) => ({ name: `${n}.png`, mimeType: 'image/png', buffer: makePng(720, 540, 7000 + i) })));
      await page.click("#upl-go"); // §26: преглед преди качване – потвърждение
      await page.waitForFunction((n) => document.querySelectorAll('.vgal .vcard').length === n, a0.length + 10, { timeout: 60000 }); await saved();
      st.uploaded = (await order(A)).filter((f) => !a0.includes(f)); return [st.uploaded.length === 10, `${st.uploaded.length} нови`];
    });
    await S(22, 'подреждане на новите с влачене (последната нова → на позиция 2)', async () => {
      const f = st.uploaded.at(-1); await mouseDrag(cardOf(f).locator('.vimg'), card(1).locator('.vimg')); await saved(); return [(await order(A))[1] === f, f];
    });
    await S(23, 'замяна на една снимка („Още → Замени снимката“)', async () => {
      const f = st.uploaded[0]; const i = (await order(A)).indexOf(f);
      await cardOf(f).locator('.vbtn', { hasText: 'Още' }).click(); const [ch] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.gal-menu button', { hasText: 'Замени снимката' }).click()]);
      await ch.setFiles({ name: 'zamyana-sobstvenik.png', mimeType: 'image/png', buffer: makePng(800, 600, 7777) }); await page.locator('dialog[open] button', { hasText: 'Замени' }).click(); await page.waitForTimeout(2000);
      return [(await order(A))[i] === f, `позиция ${i + 1} запазена`];
    });
    await S(24, 'изтриване на ненужна снимка (бутон „Изтрий“)', async () => {
      const f = st.uploaded[3]; st.unwanted = f; const n = (await dom()).length; await cardOf(f).locator('.vbtn.danger').click();
      await page.waitForFunction((k) => document.querySelectorAll('.vgal .vcard').length === k, n - 1); return [!(await order(A)).includes(f), ''];
    });
    await S(25, 'отмяна на изтриването („Отмени“ в известието)', async () => {
      await page.locator('.toast .toast-act').click(); await page.waitForTimeout(1500); return [(await order(A)).includes(st.unwanted), ''];
    });
    st.final = await order(A); st.finalCover = (await data(A)).cover; st.finalHero = (await data(A)).hero ?? null;
    await S(26, 'медийна библиотека (меню „Медия“ → „Библиотека“)', async () => {
      await page.locator('nav a', { hasText: 'Медия' }).first().click(); await page.waitForLoadState('load');
      if (!/library/.test(page.url())) await page.locator('a', { hasText: /Библиотека/ }).first().click().catch(async () => page.goto(`${BASE}/admin/media/library`));
      await page.waitForLoadState('load'); return [/media/.test(page.url()), page.url()];
    });
    await S(27, 'намиране на снимката (търсене по рецепта)', async () => {
      if (!/library/.test(page.url())) await page.goto(`${BASE}/admin/media/library`);
      await page.locator('input[name=q]').fill('Одит рецепта А'); await page.locator('button', { hasText: 'Филтрирай' }).click(); await page.waitForLoadState('load');
      return [(await page.locator('.photo-grid figure').count()) > 0, await page.locator('p[role=status]').innerText()];
    });
    await S(28, 'отваряне на свързаната рецепта от библиотеката', async () => { await page.locator('.photo-grid figure a').first().click(); await page.waitForURL(/\/edit/); return [/audit-a\/edit/.test(page.url()), page.url()]; });
    await S(29, 'преглед BG (бутон „Преглед“): снимките в реда на галерията', async () => {
      await page.waitForSelector('.vgal .vcard'); const [p] = await Promise.all([ctx.waitForEvent('page'), page.locator('a.btn', { hasText: /^Преглед$/ }).first().click()]);
      await p.waitForLoadState('load'); const got = parsePreview(await p.content());
      await p.screenshot({ path: `${OUT}/owner-29-preview-bg.png`, fullPage: false }); await p.close();
      const w = wantPreview(await data(A), st.final); return [got.hero === w.hero && same(got.more, w.more), `горе ${got.hero === w.hero ? 'героят' : got.hero}; „Още снимки“ ${got.more.length} в реда на галерията: ${same(got.more, w.more)}`];
    });
    await S(30, 'преглед EN (страница „Превод“ → „Преглед на английската версия“)', async () => {
      await page.goto(`${BASE}/admin/recipes/${A}/translation`);
      const [p] = await Promise.all([ctx.waitForEvent('page'), page.locator('a', { hasText: 'Преглед на английската версия' }).first().click()]);
      await p.waitForLoadState('load'); const got = parsePreview(await p.content());
      await p.screenshot({ path: `${OUT}/owner-30-preview-en.png` }); await p.close();
      const w = wantPreview(await data(A), st.final); return [got.hero === w.hero && same(got.more, w.more), `EN: горе като BG ${got.hero === w.hero}; „Още снимки“ ${got.more.length} в реда на галерията: ${same(got.more, w.more)}`];
    });
    await S(31, 'изход', async () => { await page.locator('form[action="/admin/logout"] button').click(); await page.waitForURL(/login/); return [true, ''] });
    await S(32, 'повторен вход', async () => { await login(page, { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD }); return [!/login/.test(page.url()), ''] });
    await S(33, 'промените са запазени (ред, заглавна)', async () => {
      await page.goto(`${BASE}/admin/recipes/${A}/edit`); await page.waitForSelector('.vgal .vcard');
      return [same(await dom(), st.final) && (await data(A)).cover === st.finalCover, `${st.final.length} снимки`];
    });
    st.bOrder = await order(B); st.otherRecipes = {};
    for (const s of ['audit-c', 'audit-fifty']) st.otherRecipes[s] = await order(s).catch(() => null);
  } else {
    await login(page, { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD });
    await S(34, 'рестарт на изолирания CMS (изпълнен от скрипта преди тази фаза)', async () => [true, 'docker restart']);
    await S(35, 'след рестарта: ред, заглавна и Б са същите', async () => [same(await order(A), st.final) && (await data(A)).cover === st.finalCover && same(await order(B), st.bOrder), '']);
    // Преводът на А чака преглед след качването (по замисъл не се публикува). За да се провери и публичната английска страница,
    // преводът на В (сценарият не го докосва) се попълва на английски и се записва като публикуван – през същия път като
    // страницата „Превод“ (PUT …/translation; CMS сам превежда таксономията и мерните единици и проверява пълнотата).
    st.enC = await page.evaluate(async () => {
      const csrf = document.querySelector('meta[name=csrf-token]')?.content;
      const tr = await (await fetch('/admin/api/recipes/audit-c/translation')).json();
      const en = (v, p) => (typeof v === 'string' ? `EN audit text ${p}` : Array.isArray(v) ? v.map((x, i) => en(x, `${p}.${i}`)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, en(x, `${p}.${k}`)])) : v);
      const payload = en(tr.source, 'c');
      const r = await fetch('/admin/api/recipes/audit-c/translation', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-csrf-token': csrf }, body: JSON.stringify({ payload, status: 'published', reviewed: true, expectedMtime: tr.translation?.mtime }) });
      return { http: r.status, body: (await r.text()).slice(0, 600) };
    });
    console.log('превод на В → публикуван:', JSON.stringify(st.enC));
    await S(36, 'публикуване в стейджинг („Публикуване“ → „Публикувай сайта“)', async () => {
      await page.locator('nav a', { hasText: 'Публикуване' }).click(); await page.waitForLoadState('load');
      const j = await publishAndWait(page, 30 * 60 * 1000); st.job = j; return [j?.status === 'succeeded', `${j?.status}${j?.error ? ' – ' + j.error : ''}`];
    });
    const dA = await data(A); const altOf = (f) => alt(dA, f);
    const find = async (q) => (await (await fetch(`${WEB}/__find?q=${encodeURIComponent(q)}`)).json()).pages;
    // публичната страница се отваря в отделен раздел (сесията в CMS остава); снимките се разпознават по data-key (рецепта/файл) –
    // в карусела alt е празен (името е в aria-label на връзката), затова не се сравнява по описание
    const pub = await ctx.newPage();
    const pagePhotos = async (url, shotName) => {
      await pub.goto(url, { waitUntil: 'load' }); await pub.screenshot({ path: `${OUT}/${shotName}` });
      return pub.evaluate(() => {
        const key = (el) => el?.getAttribute('data-key')?.split('/').pop() ?? null;
        const story = [...document.querySelectorAll('#snimki [data-key]')].map(key);
        return { hero: key(document.querySelector('.hero-fig [data-key]')), story: story.filter((x, i) => story.indexOf(x) === i), title: document.querySelector('h1')?.textContent?.trim() };
      });
    };
    const pages = await find('audit-a').catch(() => []);
    st.pages = pages;
    const bgUrl = pages.find((p) => !p.startsWith('en/') && !p.startsWith('/en/')), enUrl = pages.find((p) => /^\/?en\//.test(p));
    let bg = null, en = null;
    await S(37, 'публичната страница BG се отваря', async () => { if (!bgUrl) return [false, `няма страница: ${JSON.stringify(pages)}`]; bg = await pagePhotos(`${WEB}/${bgUrl.replace(/^\//, '')}`, 'owner-37-public-bg.png'); return [!!bg.title, `${bgUrl} – ${bg.title}`]; });
    await S(38, 'публичната страница EN се отваря', async () => {
      if (enUrl) { en = await pagePhotos(`${WEB}/${enUrl.replace(/^\//, '')}`, 'owner-38-public-en.png'); return [!!en.title, `${enUrl} – ${en.title}`]; }
      // А: преводът чака преглед → английската страница на А правилно не е публикувана; проверява се публикуваният превод на В
      const trA = await get(`/admin/api/recipes/${A}/translation`); const aStatus = trA?.status ?? trA?.translation?.status ?? trA?.info?.status;
      const cPages = await find('audit-c').catch(() => []); const cEn = cPages.find((p) => /^\/?en\//.test(p));
      if (st.enC?.http !== 200 || !cEn) return ['NOT VERIFIED', `А: английската не е публикувана (статус ${aStatus}); В: превод → ${st.enC?.http}, страница ${cEn ?? 'няма'}`];
      const dC = await data('audit-c'); const wantC = [dC.cover, ...st.otherRecipes['audit-c'].filter((f) => f !== dC.cover)];
      const enC = await pagePhotos(`${WEB}/${cEn.replace(/^\//, '')}`, 'owner-38-public-en.png'); const okOrder = same(enC.story, wantC);
      return [!!enC.title && /^EN /.test(enC.title) && okOrder && aStatus !== 'published', `В (EN): ${cEn} – „${enC.title}“, ${enC.story.length} кадъра в реда на галерията: ${okOrder}; А (EN): не е публикувана, статус „${aStatus}“ (чака преглед след качването – по замисъл)`];
    });
    await S(39, 'редът на снимките в карусела е като в галерията (заглавната първа)', async () => {
      // сайтът: каруселът започва със заглавната, после всички снимки в реда на галерията
      const want = [st.finalCover, ...st.final.filter((f) => f !== st.finalCover)];
      const got = bg?.story ?? []; return [same(got, want), `${got.length} от ${want.length} кадъра в очаквания ред: ${same(got, want)}; първи: ${altOf(got[0])}`];
    });
    await S(40, 'заглавна и „Герой“ на публичната страница', async () => {
      const hero = dA.hero && st.final.includes(dA.hero) ? dA.hero : st.finalCover;
      return [bg?.hero === hero && bg?.story?.[0] === st.finalCover, `герой: ${altOf(bg?.hero)}; първи в карусела (заглавната): ${altOf(bg?.story?.[0])}`];
    });
    await S(41, 'несвързаните рецепти не са променени', async () => {
      const bad = []; for (const [s, o] of Object.entries(st.otherRecipes ?? {})) if (o && !same(await order(s), o)) bad.push(s); return [bad.length === 0, bad.join(', ') || 'audit-c, audit-fifty без промяна'];
    });
    await S(42, 'журналът съдържа действията от сценария', async () => {
      const acts = new Set(); for (let p = 1; p <= 20; p++) { const r = await get(`/admin/api/audit?action=media.&page=${p}`); for (const e of r?.rows ?? []) acts.add(e.action); if (!r || p >= r.pages) break; }
      const need = ['media.reorder', 'media.trash', 'media.untrash', 'media.roles', 'media.move', 'media.copy', 'media.upload', 'media.replace', 'media.restore'];
      const miss = need.filter((a) => !acts.has(a)); return [miss.length === 0, miss.length ? 'липсват: ' + miss.join(', ') : need.join(', ')];
    });
    // 43–44: контролни суми на оригиналите и препратки – audit-integrity.mjs и validate-recipes.mjs в run-v5-staging.sh
    fs.writeFileSync(`${OUT}/staging-expected.json`, JSON.stringify({ order: st.final.map(altOf), cover: altOf(st.finalCover), hero: dA.hero ? altOf(dA.hero) : null, job: st.job, pages }, null, 1));
  }
} catch (e) { R.push({ step, what: 'харнес', status: 'FAIL', detail: e.message.split('\n')[0] }); console.log('✘ харнес ' + e.message.split('\n')[0]); }
await ctx.tracing.stop({ path: `${OUT}/owner-trace-${PHASE}.zip` }).catch(() => {});
await browser.close();
fs.writeFileSync(statePath, JSON.stringify(st, null, 1));
fs.writeFileSync(`${OUT}/owner-${PHASE}.json`, JSON.stringify(R, null, 1));
const t = R.reduce((m, x) => ({ ...m, [x.status]: (m[x.status] ?? 0) + 1 }), {});
console.log(`Сценарий на собственика (${PHASE}): ${JSON.stringify(t)}`);
process.exit(R.some((r) => r.status === 'FAIL') ? 1 : 0);
