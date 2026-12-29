// F17 „Личен кулинарен дневник“ за гост: „Сготвих“, краят на „Готвене“, редакция, снимки, филтри, колекции, изтриване с отмяна,
// износ и повторен внос, пълно място и прекъснат запис, повреден запис, двата езика, клавиатура, ширини, теми, достъпност.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { BASE, BROWSER, OUT, eq, ok, start } from './lib.mjs';
const R = 'kozunak', R2 = 'agneshki-kar-s-bilkova-korichka', REC = `/bg/recepti/${R}/`, BG = '/bg/dnevnik/', EN = '/en/cooking-diary/';
const t = await start('f17-diary', { acceptDownloads: true });
const P = () => t.page, txt = async (s) => (await P().locator(s).first().textContent()).trim();
const diary = () => P().evaluate(() => JSON.parse(localStorage.getItem('cooking-diary') ?? 'null'));
const cards = () => P().locator('[data-diary-entry]');
const status = (re) => P().waitForFunction((s) => new RegExp(s).test(document.querySelector('[data-diary-status]').textContent), re.source);
const open = async (u = BG) => { await t.go(u); await P().waitForFunction(() => !/Зареждаме|Loading/.test(document.querySelector('[data-diary-status]').textContent)); };
const apiCalls = [];
P().on('request', (q) => { if (new URL(q.url()).pathname.startsWith('/api/account')) apiCalls.push(`${q.method()} ${q.url()}`); if (/\/rating/.test(q.url())) apiCalls.push(q.url()); });
/** JPEG с вмъкнат EXIF блок – за да се докаже, че след качване го няма */
const jpeg = async () => {
  const b64 = await P().evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 2400, height: 1200 }), g = c.getContext('2d'); g.fillStyle = '#a42'; g.fillRect(0, 0, 2400, 1200); g.fillStyle = '#2a4'; g.fillRect(100, 100, 900, 700); return c.toDataURL('image/jpeg', 0.9).split(',')[1]; });
  const raw = Buffer.from(b64, 'base64'), exif = Buffer.from('Exif\0\0MM\0*\0\0\0\x08\0\0GPS-SECRET-PLACE', 'latin1'), head = Buffer.from([0xff, 0xe1, 0, exif.length + 2]);
  return Buffer.concat([raw.subarray(0, 2), head, exif, raw.subarray(2)]);
};
const pick = (name, mimeType, buffer) => P().locator('.diary-form input[type=file]').setInputFiles({ name, mimeType, buffer });
const formStatus = (re) => P().waitForFunction((s) => new RegExp(s).test([...document.querySelectorAll('.diary-form [role=status], [data-diary-status]')].map((n) => n.textContent).join(' ')), re.source);

await t.step('празен дневник: обяснение, noindex, без заявки за профил', async () => {
  await open(); ok(/Още няма записи/.test(await txt('[data-diary-empty]'))); ok(/само в този браузър/.test(await txt('[data-diary-where]')));
  eq(await P().locator('meta[name=robots]').getAttribute('content'), 'noindex, nofollow'); ok(!(await P().locator('[data-diary-filters]').isVisible()));
});
await t.step('„Сготвих“ без профил: два клика – един запис, с порциите; нищо не отива като оценка', async () => {
  await t.go(REC); await P().locator('[data-plus]').click(); const n = Number(await txt('[data-servings]'));
  await P().locator('[data-cooked-toggle]').first().dblclick(); await P().waitForFunction(() => /дневника/.test(document.querySelector('[data-actions-status]').textContent));
  await P().locator('[data-cooked-toggle]').first().click(); await P().waitForTimeout(300);
  const d = await diary(); eq(d.entries.length, 1); eq([d.entries[0].recipe, d.entries[0].servings, d.entries[0].rating], [R, n, null]); ok(/^\d{4}-\d{2}-\d{2}$/.test(d.entries[0].date));
  await P().locator('[data-actions-status] a').click(); await P().waitForURL(/dnevnik\/#e-/); await P().locator('.diary-form').waitFor();
});
await t.step('краят на „Готвене“ предлага запис; записва се чак при натискане', async () => {
  await t.go(`/bg/recepti/${R2}/`); await P().locator('.recipe-head [data-cook-open]').click();
  const total = await P().evaluate(() => JSON.parse(document.getElementById('cook-data').textContent).steps.length);
  for (let i = 1; i < total; i++) await P().keyboard.press('ArrowRight'); await P().locator('.ck-next').click();
  await P().locator('[data-diary-offer]').waitFor(); eq((await diary()).entries.length, 1); await P().locator('[data-diary-offer]').click();
  await P().waitForFunction(() => /дневника/.test(document.querySelector('[data-actions-status] a')?.textContent ?? '') || /Записано/.test(document.querySelector('[data-actions-status]').textContent)); eq((await diary()).entries.length, 2);
});
let firstId;
await t.step('редакция: дата, порции, лична оценка, бележки, промени, колекции, семеен белег', async () => {
  await open(); eq(await cards().count(), 2); const card = P().locator('[data-diary-entry]').filter({ hasText: 'Козунак' }).first(); firstId = await card.getAttribute('data-diary-entry');
  await card.getByRole('button', { name: /^Редактирай/ }).click(); const f = P().locator('.diary-form');
  await f.locator('[name=date]').fill('2025-04-20'); await f.locator('[name=servings]').fill('8'); await f.locator('[name=rating]').selectOption('5'); await f.locator('[name=note]').fill('Бухна <b>добре</b>\nпри баба'); await f.locator('[name=changes]').fill('По-малко захар'); await f.locator('[name=collections]').fill('Великден, За гости'); await f.locator('[name=family]').check(); await t.shot('edit');
  await f.getByRole('button', { name: 'Запази' }).click(); await status(/Записано/);
  const e = (await diary()).entries.find((x) => x.id === firstId); eq([e.date, e.servings, e.rating, e.changes, e.collections, e.family], ['2025-04-20', 8, 5, 'По-малко захар', ['Великден', 'За гости'], true]);
  const c = P().locator(`[data-diary-entry="${firstId}"]`); ok(/20 април 2025/.test(await c.textContent())); ok((await c.textContent()).includes('<b>добре</b>')); eq(await c.locator('b').count(), 0);
});
await t.step('снимка: не-снимка с .jpg се отказва; истинската се смалява и губи EXIF', async () => {
  await P().locator(`[data-diary-entry="${firstId}"]`).getByRole('button', { name: /^Редактирай/ }).click();
  await P().locator('.diary-form [name=note]').fill('Незаписана още бележка');
  await pick('снимка.jpg', 'image/jpeg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>')); await formStatus(/не е снимка/);
  await pick('a.heic', 'image/heic', Buffer.from('\0\0\0\x18ftypheic\0\0\0\0mif1heic', 'latin1')); await formStatus(/HEIC не се поддържа/);
  eq(await P().locator('.diary-form [name=note]').inputValue(), 'Незаписана още бележка');
  const src = await jpeg(); ok(src.includes('GPS-SECRET-PLACE')); await pick('IMG.jpg', 'image/jpeg', src); await formStatus(/Снимката е добавена/);
  const got = await P().evaluate(() => new Promise((done) => { const q = indexedDB.open('cooking-diary'); q.onsuccess = () => { const r = q.result.transaction('photos').objectStore('photos').getAll(); r.onsuccess = () => done(r.result.map((x) => ({ type: x.type, text: new TextDecoder('latin1').decode(x.data) }))); }; }));
  eq(got.length, 1); eq(got[0].type, 'image/jpeg'); ok(!got[0].text.includes('GPS-SECRET') && !got[0].text.includes('Exif'), 'EXIF остана');
  await P().waitForFunction(() => document.querySelector('.diary-form img')?.naturalWidth > 0); eq(await P().locator('.diary-form img').evaluate((i) => [i.naturalWidth, i.naturalHeight]), [1600, 800]);
  eq((await diary()).entries.find((x) => x.id === firstId).photos.length, 1); eq((await diary()).entries.find((x) => x.id === firstId).note, 'Незаписана още бележка');
});
await t.step('пълно място и прекъснат запис: ясно съобщение, записът остава непроменен', async () => {
  for (const mode of ['full', 'abort']) {
    await P().evaluate((m) => { window.__put ??= IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...a) { if (m === 'full') throw new DOMException('x', 'QuotaExceededError'); const r = window.__put.apply(this, a); this.transaction.abort(); return r; }; }, mode);
    await pick('b.jpg', 'image/jpeg', await jpeg()); await formStatus(mode === 'full' ? /Няма място/ : /не се записа/);
    eq((await diary()).entries.find((x) => x.id === firstId).photos.length, 1, mode);
  }
  await P().evaluate(() => { IDBObjectStore.prototype.put = window.__put; }); await P().keyboard.press('Escape');
  await P().locator('.diary-form [name=note]').press('Escape').catch(() => {});
});
await t.step('повторно готвене, филтри и колекции', async () => {
  await open(); await P().locator(`[data-diary-entry="${firstId}"]`).getByRole('button', { name: /^Готвих пак/ }).dblclick(); await status(/днешна дата/); await P().waitForTimeout(600); eq(await cards().count(), 3);
  const f = P().locator('[data-diary-filters]');
  await f.locator('[name=rating]').selectOption('4'); eq(await cards().count(), 1); await f.locator('[name=rating]').selectOption('');
  await f.locator('[name=q]').fill('незаписана'); eq(await cards().count(), 1); await f.locator('[name=q]').fill('');
  await f.locator('[name=year]').selectOption('2025'); eq(await cards().count(), 1); await f.locator('[name=year]').selectOption('');
  await f.locator('[name=family]').check(); eq(await cards().count(), 2); await f.locator('[name=family]').uncheck();
  await f.locator('[name=q]').fill('няма такова'); ok(/Няма записи с тези филтри/.test(await txt('[data-diary-empty]'))); await f.getByRole('button', { name: 'Изчисти филтрите' }).click(); await P().waitForFunction(() => document.querySelectorAll('[data-diary-entry]').length === 3);
  await f.locator('[name=collection]').selectOption('За гости'); eq(await cards().count(), 2); await P().locator('[data-diary-col-name]').fill('Гости'); await P().locator('[data-diary-col-save]').click(); await status(/Колекцията е променена/);
  eq((await diary()).entries.flatMap((e) => e.collections).sort(), ['Великден', 'Великден', 'Гости', 'Гости']);
  await P().locator('[data-diary-col-remove]').click(); await P().waitForFunction(() => !JSON.parse(localStorage.getItem('cooking-diary')).entries.some((e) => e.collections.includes('Гости'))); eq(await cards().count(), 3);
});
await t.step('изтриване и отмяна връщат записа със снимката; изтритото оставя белег', async () => {
  await P().locator(`[data-diary-entry="${firstId}"]`).getByRole('button', { name: /^Изтрий/ }).click(); await status(/изтрит/); await P().waitForTimeout(600); eq(await cards().count(), 2); ok((await diary()).gone[firstId] > 0);
  await P().locator('[data-diary-undo]').click(); await status(/възстановен/); eq(await cards().count(), 3); const d = await diary(); eq(d.entries.find((x) => x.id === firstId).photos.length, 1); eq(d.gone[firstId], undefined);
  await P().locator(`[data-diary-entry="${firstId}"] img`).waitFor(); await P().waitForFunction((id) => document.querySelector(`[data-diary-entry="${id}"] img`).naturalWidth > 0, firstId);
});
const FILE = `${OUT}/${BROWSER}-copy.json`;
await t.step('износ, изтриване на всичко, внос и повторен внос без удвояване; чужд файл се отказва', async () => {
  const [dl] = await Promise.all([P().waitForEvent('download'), P().locator('[data-diary-export]').click()]); await dl.saveAs(FILE);
  const file = JSON.parse(fs.readFileSync(FILE, 'utf8')); eq([file.app, file.v, file.entries.length, file.photos.length], ['moderna-kuhnya-diary', 1, 3, 1]);
  while (await cards().count()) { const n = await cards().count(); await P().waitForTimeout(550); await cards().first().getByRole('button', { name: /^Изтрий/ }).click(); await P().waitForFunction((k) => document.querySelectorAll('[data-diary-entry]').length === k, n - 1); }
  await P().locator('[data-diary-import]').setInputFiles(FILE); await status(/Внесени: 3 нови/); eq(await cards().count(), 3); eq((await diary()).entries.find((x) => x.id === firstId).photos.length, 1);
  await P().locator('[data-diary-import]').setInputFiles(FILE); await status(/0 нови, 0 обновени, 3 без промяна/); eq(await cards().count(), 3);
  eq(await P().evaluate(() => new Promise((done) => { const q = indexedDB.open('cooking-diary'); q.onsuccess = () => { const r = q.result.transaction('photos').objectStore('photos').count(); r.onsuccess = () => done(r.result); }; })), 1);
  await P().locator('[data-diary-import]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await status(/не е копие на дневника/);
});
await t.step('английски: същите записи, без кирилица в етикетите, датата не се мени', async () => {
  await open(EN); eq(await cards().count(), 3); ok(/20 April 2025/.test(await txt('[data-diary-list]'))); ok(/My rating: 5 of 5/.test(await txt('[data-diary-list]')));
  ok(!/[Ѐ-ӿ]/.test((await P().locator('[data-diary-filters] label').allInnerTexts()).join('').replaceAll('Великден', ''))); ok(!/[Ѐ-ӿ]/.test((await P().locator('[data-diary-list] button, [data-diary-list] h3').allInnerTexts()).join('')));
});
await t.step('клавиатура: редакция с Enter, отказ с Escape, фокусът се връща', async () => {
  await open(); const b = P().locator(`[data-diary-entry="${firstId}"]`).getByRole('button', { name: /^Редактирай/ }); await b.focus(); await P().keyboard.press('Enter');
  eq(await P().evaluate(() => document.activeElement.name), 'date'); await P().keyboard.press('Escape'); ok(/Редактирай/.test(await P().evaluate(() => document.activeElement.textContent)));
});
await t.step('един запис в два раздела: двете промени остават, изтритият другаде не се връща сам', async () => {
  const other = await t.context.newPage(), btn = (p, id, n) => p.locator(`[data-diary-entry="${id}"]`).getByRole('button', { name: n });
  const mark = async (p, id) => { await p.waitForTimeout(550); await btn(p, id, /^Редактирай/).click(); };
  await open(); await other.goto(BASE + BG); await btn(other, firstId, /^Редактирай/).waitFor(); const before = (await diary()).entries.find((e) => e.id === firstId);
  await mark(P(), firstId); await mark(other, firstId);
  await other.locator('.diary-form [name=note]').fill('Писано в другия раздел'); await other.locator('.diary-form button[type=submit]').click(); await other.waitForFunction(() => /Записано/.test(document.querySelector('[data-diary-status]').textContent));
  await P().locator('.diary-form [name=changes]').fill('Промяна от първия'); await P().locator('.diary-form button[type=submit]').click(); await status(/събрахме двете промени/);
  let e = (await diary()).entries.find((x) => x.id === firstId); eq([e.note, e.changes, e.photos], ['Писано в другия раздел', 'Промяна от първия', before.photos]);
  await mark(P(), firstId); await P().locator('.diary-form [name=note]').fill(before.note); await P().locator('.diary-form [name=changes]').fill(before.changes); await P().locator('.diary-form button[type=submit]').click(); await status(/^Записано\.$/);
  // нов запис, отворен тук и изтрит в другия раздел
  await P().waitForTimeout(550); await btn(P(), firstId, /^(Сготвих отново|Отново|Пак|Готвих)/).or(P().locator(`[data-diary-entry="${firstId}"] .actions button`).nth(1)).first().click(); await status(/Нов запис/);
  const extra = (await diary()).entries.at(-1).id; await other.reload(); await btn(other, extra, /^Изтрий/).waitFor(); await mark(P(), extra); await P().locator('.diary-form [name=note]').fill('Не искам да се загуби');
  await other.waitForTimeout(550); await btn(other, extra, /^Изтрий/).click(); await other.waitForFunction(() => /изтрит/.test(document.querySelector('[data-diary-status]').textContent));
  await P().locator('.diary-form button[type=submit]').click(); await status(/изтрит на друго място/); eq((await diary()).entries.some((x) => x.id === extra), false); eq(await P().locator('.diary-form [name=note]').inputValue(), 'Не искам да се загуби');
  await P().locator('.diary-form button[type=submit]').click(); await status(/Записано/); eq((await diary()).entries.find((x) => x.id === extra).note, 'Не искам да се загуби');
  await P().waitForTimeout(550); await btn(P(), extra, /^Изтрий/).click(); await status(/изтрит/); await other.close();
});
await t.step('отмяна на изтриване не презаписва писаното другаде; заменената оценка се казва', async () => {
  const other = await t.context.newPage(), btn = (p, id, n) => p.locator(`[data-diary-entry="${id}"]`).getByRole('button', { name: n });
  const mark = async (p, id) => { await p.waitForTimeout(550); await btn(p, id, /^Редактирай/).click(); };
  const note = async () => (await diary()).entries.find((x) => x.id === firstId);
  await open(); await other.goto(BASE + BG); await btn(other, firstId, /^Редактирай/).waitFor(); const before = await note();
  await mark(other, firstId); await other.locator('.diary-form [name=note]').fill('Писано, докато е изтрит');
  await P().waitForTimeout(550); await btn(P(), firstId, /^Изтрий/).click(); await status(/изтрит/);
  await other.locator('.diary-form button[type=submit]').click(); await other.waitForFunction(() => /изтрит на друго място/.test(document.querySelector('[data-diary-status]').textContent));
  await other.locator('.diary-form button[type=submit]').click(); await other.waitForFunction(() => /Записано/.test(document.querySelector('[data-diary-status]').textContent));
  await P().locator('[data-diary-undo]').click(); await status(/вече беше записан отново/);
  eq([(await note()).note, (await note()).photos.length], ['Писано, докато е изтрит', before.photos.length]);
  await open(); await other.reload(); await btn(other, firstId, /^Редактирай/).waitFor(); await mark(P(), firstId); await mark(other, firstId);
  const [a, b] = ['2', '4'].filter((v) => v !== String(before.rating)).concat('3');
  await other.locator('.diary-form [name=rating]').selectOption(a); await other.locator('.diary-form button[type=submit]').click(); await other.waitForFunction(() => /Записано/.test(document.querySelector('[data-diary-status]').textContent));
  await P().locator('.diary-form [name=rating]').selectOption(b); await P().locator('.diary-form button[type=submit]').click(); await status(/за „моя оценка“ остана Вашата стойност/);
  eq((await note()).rating, Number(b)); await other.close();
  await mark(P(), firstId); await P().locator('.diary-form [name=note]').fill(before.note); await P().locator('.diary-form [name=rating]').selectOption(before.rating ? String(before.rating) : ''); await P().locator('.diary-form button[type=submit]').click(); await status(/^Записано\.$/);
});
await t.step('внос: негодна снимка се казва, а не се подминава', async () => {
  const d = (await diary()).entries.find((x) => x.id === firstId), id = '00000000-0000-4000-8000-0000000000aa';
  const file = { app: 'moderna-kuhnya-diary', v: 1, exported: new Date().toISOString(), entries: [{ ...d, id: '00000000-0000-4000-8000-0000000000ab', photos: [id] }], photos: [{ id, type: 'image/svg+xml', data: Buffer.from('<svg/>').toString('base64') }] };
  await open(); await P().locator('[data-diary-import]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) }); await status(/Снимки, които не можаха да се внесат: 1/);
  await P().waitForTimeout(550); await P().locator('[data-diary-entry="00000000-0000-4000-8000-0000000000ab"]').getByRole('button', { name: /^Изтрий/ }).click(); await status(/изтрит/);
});
await t.step('достъпност (axe) – списък и форма; без удебелен текст', async () => {
  const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
  for (const form of [false, true]) {
    if (form) await P().locator(`[data-diary-entry="${firstId}"]`).getByRole('button', { name: /^Редактирай/ }).click();
    await P().evaluate(axe); const r = await P().evaluate(async () => (await window.axe.run('main')).violations.filter((v) => /serious|critical/.test(v.impact)).map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`)); eq(r, []);
    eq(await P().evaluate(() => [...document.querySelectorAll('[data-diary] *')].filter((n) => Number(getComputedStyle(n).fontWeight) > 400).map((n) => n.tagName)), []);
  }
});
await t.step('ширини 320–1440, светла и тъмна тема: без хоризонтално превъртане, бутоните са поне 44 px', async () => {
  await open();
  for (const [w, h] of [[320, 700], [390, 844], [768, 1000], [1024, 800], [1440, 900]]) {
    await P().setViewportSize({ width: w, height: h }); ok(await P().evaluate(() => document.documentElement.scrollWidth <= innerWidth), `превъртане при ${w}`);
    for (const b of await P().locator('[data-diary] :is(button, .diary-file)').all()) if (await b.isVisible()) ok((await b.boundingBox()).height >= 43.5, `нисък бутон при ${w}`);
    if (w === 390) await t.shot('phone'); if (w === 1440) await t.shot('desktop');
  }
  await P().setViewportSize({ width: 390, height: 844 }); await P().emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' }); await P().evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await t.shot('dark');
  await P().locator(`[data-diary-entry="${firstId}"]`).getByRole('button', { name: /^Редактирай/ }).click(); ok(await P().evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'формата на 390');
});
await t.step('повреден запис: казва се, годните записи остават, копие се пази; без хранилище – казва се', async () => {
  await P().evaluate(() => { const d = JSON.parse(localStorage.getItem('cooking-diary')); d.entries.push({ id: 'x' }); localStorage.setItem('cooking-diary', JSON.stringify(d)); }); await open(); ok(/повредени/.test(await txt('[data-diary-warn]'))); eq(await cards().count(), 3);
  await P().evaluate(() => localStorage.setItem('cooking-diary', '{"v":1,')); await open(); ok(/повредени/.test(await txt('[data-diary-warn]'))); eq(await cards().count(), 0);
  await t.go(REC); await P().locator('[data-cooked-toggle]').first().click(); await P().waitForFunction(() => /дневника/.test(document.querySelector('[data-actions-status]').textContent));
  eq(await P().evaluate(() => JSON.parse(localStorage.getItem('cooking-diary-damaged'))), '{"v":1,');
  await P().evaluate(() => { localStorage.removeItem('cooking-diary'); }); await open(BG);
  await P().locator('[data-diary-import]').evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('x', 'QuotaExceededError'); }; });
  await P().locator('[data-diary-import]').setInputFiles(FILE); await status(/Внесени/); ok(/не позволява запис/.test(await txt('[data-diary-warn]'))); eq(await cards().count(), 3);
});
await t.step('гост не прави никакви заявки за профил или оценка', async () => { eq(apiCalls, []); });
await t.end();
