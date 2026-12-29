// F17 с профил (двама измислени потребители, истинската администрация): прехвърляне само по избор, частни снимки,
// „Сготвих“ и краят на „Готвене“ с профил, изход и смяна на профил без следа от другия.
import fs from 'node:fs';
import { BASE, BROWSER, OUT, eq, ok, start } from './lib.mjs';
const R = 'kozunak', R2 = 'agneshki-kar-s-bilkova-korichka', REC = `/bg/recepti/${R}/`, BG = '/bg/dnevnik/', PW = process.env.E2E_PW;
const t = await start('f17-diary-account', { acceptDownloads: true });
const P = () => t.page, txt = async (s) => (await P().locator(s).first().textContent()).trim(), cards = (p = P()) => p.locator('[data-diary-entry]');
const local = () => P().evaluate(() => JSON.parse(localStorage.getItem('cooking-diary') ?? 'null'));
const status = (re, p = P()) => p.waitForFunction((s) => new RegExp(s).test(document.querySelector('[data-diary-status]').textContent), re.source);
const open = async (u = BG, p = P()) => { await p.goto(BASE + u, { waitUntil: 'load' }); await p.waitForFunction(() => !/Зареждаме|Loading/.test(document.querySelector('[data-diary-status]').textContent)); };
const post = (p, url, body) => p.evaluate(async ([u, b]) => { const me = await (await fetch('/api/account/me')).json(); const r = await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json', ...(me.csrf ? { 'x-csrf-token': me.csrf } : {}) }, body: JSON.stringify(b) }); return r.status; }, [url, body]);
const login = async (email, p = P()) => eq(await post(p, '/api/account/login', { email, password: PW }), 200, 'вход');
const logout = async (p = P()) => eq(await post(p, '/api/account/logout', {}), 200, 'изход');
const server = () => P().evaluate(async () => (await (await fetch('/api/account/diary')).json()).entries);
const jpeg = async () => Buffer.from(await P().evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 2000, height: 1000 }), g = c.getContext('2d'); g.fillStyle = '#386'; g.fillRect(0, 0, 2000, 1000); return c.toDataURL('image/jpeg', 0.9).split(',')[1]; }), 'base64');
const click = async (l) => { await P().waitForTimeout(550); await l.click(); };
let photoId, entryId;

await t.step('гост записва „Сготвих“; след вход нищо не се прехвърля без избор', async () => {
  await t.go(REC); await P().locator('[data-cooked-toggle]').first().click(); await P().waitForFunction(() => /дневника/.test(document.querySelector('[data-actions-status]').textContent));
  await login('purvi@example.invalid'); await open(); ok(/в профила Ви/.test(await txt('[data-diary-where]'))); ok(await P().locator('[data-diary-move]').isVisible()); eq(await cards().count(), 0); eq(await server(), []);
  await P().locator('[data-diary-move-no]').click(); ok(!(await P().locator('[data-diary-move]').isVisible())); eq((await local()).entries.length, 1);
});
await t.step('изрично прехвърляне: записът е в профила и вече не е в браузъра', async () => {
  await open(); await P().locator('[data-diary-move-yes]').click(); await status(/прехвърлени/); eq(await cards().count(), 1); eq((await local()).entries, []); const s = await server(); eq([s.length, s[0].recipe], [1, R]); entryId = s[0].id;
  await open(); ok(!(await P().locator('[data-diary-move]').isVisible())); eq(await cards().count(), 1);
});
await t.step('редакция и снимка в профила; нищо лично не остава в браузъра; общата оценка е непипната', async () => {
  await click(cards().first().getByRole('button', { name: /^Редактирай/ })); const f = P().locator('.diary-form');
  await f.locator('[name=note]').fill('Тайната на Първи'); await f.locator('[name=rating]').selectOption('5'); await f.locator('input[type=file]').setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await jpeg() });
  await status(/Снимката е добавена/); photoId = (await server())[0].photos[0]; ok(photoId);
  await click(f.getByRole('button', { name: 'Запази' })); await status(/Записано/); await P().waitForFunction(() => document.querySelector('.diary-photos img')?.naturalWidth === 1600);
  const e = (await server())[0]; eq([e.note, e.rating, e.photos.length], ['Тайната на Първи', 5, 1]);
  ok(!(await P().evaluate(() => JSON.stringify(localStorage))).includes('Тайната'));
  eq(await P().evaluate(async (r) => (await (await fetch(`/api/public/recipes/${r}/community`)).json()).rating.count, R), 0); await t.shot('account');
});
await t.step('„Сготвих“ и краят на „Готвене“ с профил: по един запис, и двата в дневника', async () => {
  await t.go(REC); await P().locator('[data-cooked-toggle]').first().dblclick(); await P().waitForFunction(() => document.querySelector('[data-actions-status] a[href*="/dnevnik/#e-"]'));
  await t.go(`/bg/recepti/${R2}/`); await P().locator('.recipe-head [data-cook-open]').click();
  const total = await P().evaluate(() => JSON.parse(document.getElementById('cook-data').textContent).steps.length);
  for (let i = 1; i < total; i++) await P().keyboard.press('ArrowRight'); await P().locator('.ck-next').click(); await P().locator('[data-diary-offer]').click();
  await P().waitForFunction(() => /Записано/.test(document.querySelector('[data-actions-status]').textContent)); eq((await server()).length, 3); eq((await local()).entries, []);
});
await t.step('повторен внос на износа не удвоява; изтриване с отмяна връща снимката', async () => {
  await open(); eq(await cards().count(), 3);
  const [dl] = await Promise.all([P().waitForEvent('download'), P().locator('[data-diary-export]').click()]); const file = `${OUT}/${BROWSER}-account.json`; await dl.saveAs(file); eq(JSON.parse(fs.readFileSync(file, 'utf8')).photos.length, 1);
  await P().locator('[data-diary-import]').setInputFiles(file); await status(/0 нови, 0 обновени, 3 без промяна/); eq((await server()).length, 3);
  await click(P().locator(`[data-diary-entry="${entryId}"]`).getByRole('button', { name: /^Изтрий/ })); await status(/изтрит/); eq((await server()).length, 2);
  await click(P().locator('[data-diary-undo]')); await status(/възстановен/); eq((await server()).find((e) => e.id === entryId).photos, [photoId]);
});
await t.step('два раздела на един профил: по-късният запис не затрива бележката от другия', async () => {
  await open(); const other = await t.context.newPage(); await open(BG, other); const edit = (p) => p.locator(`[data-diary-entry="${entryId}"]`).getByRole('button', { name: /^Редактирай/ });
  await click(edit(P())); await other.waitForTimeout(550); await edit(other).click();
  await other.locator('.diary-form [name=changes]').fill('Повече ванилия'); await other.locator('.diary-form button[type=submit]').click(); await status(/Записано/, other);
  await P().locator('.diary-form [name=rating]').selectOption('4'); await P().locator('.diary-form button[type=submit]').click(); await status(/събрахме двете промени/);
  const e = (await server()).find((x) => x.id === entryId); eq([e.note, e.changes, e.rating, e.photos], ['Тайната на Първи', 'Повече ванилия', 4, [photoId]]); await other.close();
  t.errors.length = 0; // очакваният отказ (409) се отбелязва в конзолата
});
await t.step('раздел на първия, останал отворен, не записва в профила на втория', async () => {
  await click(P().locator(`[data-diary-entry="${entryId}"]`).getByRole('button', { name: /^Редактирай/ })); await P().locator('.diary-form [name=note]').fill('Писано от стар раздел');
  const other = await t.context.newPage(); await other.goto(BASE + '/bg/recepti/'); await logout(other); await login('vtori@example.invalid', other);
  await click(P().locator('.diary-form').getByRole('button', { name: 'Запази' })).catch(() => {}); await P().waitForTimeout(1500);
  eq(await other.evaluate(async () => (await (await fetch('/api/account/diary')).json()).entries), []); await other.close();
  t.errors.length = 0; // очакваният отказ (403) се отбелязва в конзолата
});
await t.step('вторият профил: празен дневник, чуждата снимка и запис са недостъпни', async () => {
  await open(); eq(await cards().count(), 0); ok(!(await P().locator('[data-diary-move]').isVisible()));
  eq(await P().evaluate(async (id) => (await fetch(`/api/account/diary/photos/${id}`)).status, photoId), 404); ok(!(await P().evaluate(() => document.body.innerText)).includes('Тайната')); t.errors.length = 0;
});
await t.step('изход: в браузъра не остава нищо от профилите', async () => {
  await logout(); await open(); ok(/само в този браузър/.test(await txt('[data-diary-where]'))); eq(await cards().count(), 0);
  ok(!(await P().evaluate(() => JSON.stringify(localStorage))).includes('Тайната'));
  eq(await P().evaluate(async () => (await indexedDB.databases?.() ?? []).some((d) => d.name === 'cooking-diary') ? new Promise((done) => { const q = indexedDB.open('cooking-diary'); q.onsuccess = () => { if (!q.result.objectStoreNames.contains('photos')) return done(0); const c = q.result.transaction('photos').objectStore('photos').count(); c.onsuccess = () => done(c.result); }; }) : 0), 0);
});
await t.step('първият отново: записите и снимката са непокътнати', async () => {
  await login('purvi@example.invalid'); await open(); eq(await cards().count(), 3); ok(/Тайната на Първи/.test(await txt('[data-diary-list]'))); eq((await server()).find((e) => e.id === entryId).photos, [photoId]);
});
await t.end();
