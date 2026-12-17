// Работен процес, общност (блокиране, жалби, оценки), дубликати, защита на медията и двустепенна защита – през интерфейса,
// с проверка на резултата след презареждане. Само срещу ИЗОЛИРАНАТА среда (v6-env.sh + zd-seed).
import fs from 'node:fs';
import crypto from 'node:crypto';
import { launch, newPage, login, expect, summary, BASE, expectApiErrors } from './lib.mjs';

const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const PW = process.env.E2E_ADMIN_PASSWORD;
const browser = await launch();
const { page } = await newPage(browser);
const shot = (n) => page.screenshot({ path: `${OUT}/ops-r${RUN}-${n}.png`, fullPage: true }).catch(() => {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dlg = () => page.locator('dialog[open]');
const go = (p, u) => p.goto(BASE + u, { waitUntil: 'load' });
const toastOn = (p, re, ms = 10000) => p.locator('.toast:not([hidden])', { hasText: re }).first().waitFor({ timeout: ms }).then(() => true, () => false);
const confirmOn = async (p) => { if (await p.locator('dialog[open]').waitFor({ timeout: 2500 }).then(() => true, () => false)) await p.locator('dialog[open] button.btn:not(.ghost)').last().click(); };
const settle = () => sleep(1100);
async function section(name, fn) {
  console.log(`— ${name}`);
  try { await fn(); } catch (e) { expect(false, `${name}: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-' + name.slice(0, 2)); }
}
/** RFC 6238: 6 цифри, 30 s, SHA-1 – само за тестовия акаунт в изолираната среда. */
function totp(secret, offset = 0) {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = '';
  for (const ch of secret.replace(/=+$/, '').toUpperCase()) bits += alpha.indexOf(ch).toString(2).padStart(5, '0');
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const ctr = Buffer.alloc(8); ctr.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + offset));
  const h = crypto.createHmac('sha1', key).update(ctr).digest(); const o = h[h.length - 1] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0');
}

await login(page, { email: 'qa-owner@example.invalid' });
const editor = await newPage(browser);
await login(editor.page, { email: 'qa-editor@example.invalid' });
const recipe = (slug) => page.evaluate(async (s) => (await (await fetch(`/admin/api/recipes/${s}`)).json()), slug);
const wfRow = (p, slug) => p.locator('tr', { has: p.locator(`a[href="/admin/recipes/${slug}/edit"]`) });

await section('01 работен процес', async () => {
  const slug = 'qa-recipe-c';
  const state = async () => { await go(page, '/admin/workflow'); return (await wfRow(page, slug).locator('.badge').first().innerText()).trim(); };
  await go(editor.page, '/admin/workflow');
  const req = wfRow(editor.page, slug).getByRole('button', { name: 'За преглед' });
  if (!(await req.count()) || await req.isDisabled()) { expect(false, `редакторът не може да изпрати ${slug} за преглед`); return; }
  await req.click(); await settle();
  const s1 = await state();
  expect(/преглед/i.test(s1), `редакторът изпраща за преглед → „${s1}“`);
  await wfRow(page, slug).getByRole('button', { name: 'Върни за корекции' }).click();
  await dlg().locator('input, textarea').first().fill('Добавете повече подробности.');
  await dlg().locator('button.btn:not(.ghost)').last().click(); await settle();
  await go(page, '/admin/workflow');
  expect((await wfRow(page, slug).innerText()).includes('Добавете повече подробности.'), 'бележката „Върни за корекции“ се вижда в реда');
  await go(editor.page, '/admin/workflow');
  await wfRow(editor.page, slug).getByRole('button', { name: 'За преглед' }).click(); await settle();
  await go(editor.page, '/admin/workflow');
  await wfRow(editor.page, slug).getByRole('button', { name: 'Оттегли' }).click(); await settle();
  expect(!/преглед/i.test(await state()), '„Оттегли“ връща рецептата от прегледа');
  await go(editor.page, '/admin/workflow');
  await wfRow(editor.page, slug).getByRole('button', { name: 'За преглед' }).click(); await settle();
  await go(page, '/admin/workflow');
  await wfRow(page, slug).getByRole('button', { name: 'Одобри' }).click(); await settle();
  expect(/одобрен/i.test(await state()), 'собственикът одобрява');
  // полето е с точност до минута, а сървърът иска поне минута напред: следващата цяла минута след +70 s
  const at = new Date(Math.ceil((Date.now() + 70_000) / 60_000) * 60_000); const local = new Date(at.getTime() - at.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  await wfRow(page, slug).locator('input[type=datetime-local]').fill(local);
  await wfRow(page, slug).getByRole('button', { name: 'Насрочи' }).click(); await settle();
  expect(/насрочен/i.test(await state()), 'насрочването се записва');
  expect((await wfRow(page, slug).innerText()).match(/\d{1,2}:\d{2}/), 'часът на насрочването се показва');
  await wfRow(page, slug).getByRole('button', { name: 'Махни насрочването' }).click(); await settle();
  expect(/одобрен/i.test(await state()), '„Махни насрочването“ връща в „одобрена“');
  await wfRow(page, slug).locator('input[type=datetime-local]').fill(local);
  await wfRow(page, slug).getByRole('button', { name: 'Насрочи' }).click(); await settle();
  await sleep(Math.max(0, at.getTime() - Date.now()) + 3000);
  await go(page, '/admin/workflow');
  await page.getByRole('button', { name: 'Изпълни дължимите сега' }).click(); await sleep(2500);
  expect((await recipe(slug)).data.publication === 'published', 'дължимото насрочване публикува рецептата');
});

await section('02 жалби, блокиране, оценки', async () => {
  await go(page, '/admin/comments?status=approved');
  const reported = page.locator('article.comment', { has: page.getByRole('button', { name: 'Игнорирай жалбите' }) }).first();
  const id = await reported.getAttribute('data-comment');
  await reported.getByRole('button', { name: 'Игнорирай жалбите' }).click(); await settle();
  await go(page, '/admin/comments?status=approved');
  expect(!(await page.locator(`#c${id}`).innerText()).match(/жалб/), '„Игнорирай жалбите“ маха жалбите');
  const card = page.locator('article.comment', { has: page.getByRole('button', { name: 'Блокирай автора' }) }).first();
  const cid = await card.getAttribute('data-comment');
  await card.getByRole('button', { name: 'Блокирай автора' }).click(); await confirmOn(page); await settle();
  await go(page, '/admin/comments?status=approved');
  expect((await page.locator(`#c${cid}`).innerText()).includes('Блокиран автор'), '„Блокирай автора“ маркира автора');
  const unblock = page.getByRole('button', { name: /Отблокирай/ }).first();
  expect(await unblock.count() > 0, 'блокираният автор е в списъка „Блокирани автори“');
  await unblock.click(); await confirmOn(page); await settle();
  await go(page, '/admin/comments?status=approved');
  expect(!(await page.locator(`#c${cid}`).innerText()).includes('Блокиран автор'), '„Отблокирай“ връща автора');
  await go(page, '/admin/ratings');
  await page.getByRole('link', { name: 'Подробно' }).first().click(); await page.waitForLoadState('load');
  const detail = page.url().replace(BASE, '');
  const remove = page.locator('[data-api*="/api/ratings/"][data-body*="removed"]').first();
  const rid = (await remove.getAttribute('data-api')).split('/')[4];
  await remove.click(); await confirmOn(page); await settle();
  await go(page, detail);
  const back = page.locator(`[data-api="/admin/api/ratings/${rid}/status"][data-body*="accepted"]`);
  expect(await back.count() === 1, 'премахнатата оценка има „Върни“');
  await back.click(); await confirmOn(page); await settle();
  await go(page, detail);
  expect(await page.locator(`[data-api="/admin/api/ratings/${rid}/status"][data-body*="removed"]`).count() === 1, '„Върни“ възстановява оценката');
});

await section('03 дубликати и защита на медията', async () => {
  await go(page, '/admin/duplicates');
  await page.locator('[data-dup-scan]').click();
  expect(await toastOn(page, /Сканирането приключи/, 60000), '„Сканирай снимките“ приключва');
  await settle();
  expect(/Хеширани|дубликат|Няма/i.test(await page.locator('main').innerText()), 'резултатът от сканирането се показва');
  await go(page, '/admin/media-protection');
  const f = page.locator('form[data-protection]');
  const label = f.locator('[name=domainLabel]');
  const old = await label.inputValue();
  await label.fill(`qa-${RUN}.example`);
  await f.locator('[type=submit]').click();
  expect(await toastOn(page, /Запазено|запазен/i), 'настройките за защита се записват');
  await go(page, '/admin/media-protection');
  expect(await page.locator('form[data-protection] [name=domainLabel]').inputValue() === `qa-${RUN}.example`, 'стойността остава след презареждане');
  await page.locator('form[data-protection] [name=domainLabel]').fill(old);
  await page.locator('form[data-protection] [type=submit]').click();
  await toastOn(page, /Запазено|запазен/i);
});

await section('04 двустепенна защита и вход с код', async () => {
  const me = await newPage(browser);
  const p = me.page;
  await login(p, { email: 'qa-moderator@example.invalid' });
  await go(p, '/admin/settings');
  await p.locator('[data-mfa-start]').click();
  let secret = (await p.locator('#mfa-box code.nowrap').innerText()).trim();
  let enabledStep = Math.floor(Date.now() / 30000);
  await p.locator('#mfa-code').fill('000000');
  await p.getByRole('button', { name: 'Включи защитата' }).click();
  expect(await toastOn(p, /код|Код|невалид/i), 'грешен код дава видима грешка');
  await p.locator('#mfa-code').fill(totp(secret));
  await p.getByRole('button', { name: 'Включи защитата' }).click();
  const codes = p.locator('#mfa-box li code');
  await codes.first().waitFor({ timeout: 8000 });
  const recovery = (await codes.allInnerTexts()).map((x) => x.trim());
  expect(recovery.length >= 5, `показват се кодове за възстановяване (${recovery.length})`);
  await p.getByRole('button', { name: 'Записах ги' }).click(); await p.waitForLoadState('load');
  expect((await p.locator('#mfa').innerText()).includes('Включена'), 'защитата е включена след презареждане');
  await me.ctx.close();
  const fresh = await newPage(browser);
  const q = fresh.page;
  await login(q, { email: 'qa-moderator@example.invalid' });
  expect(q.url().includes('/admin/login/mfa'), 'входът иска код');
  await q.fill('#code', '123456'); await Promise.all([q.waitForLoadState('load'), q.click('button[type=submit]')]);
  expect(q.url().includes('/admin/login/mfa'), 'грешен код не пуска');
  await q.fill('#code', recovery[0]); await Promise.all([q.waitForLoadState('load'), q.click('button[type=submit]')]);
  expect(!q.url().includes('/admin/login'), 'код за възстановяване пуска');
  await go(q, '/admin/settings');
  // ново устройство: иска паролата и стар код; старият ключ важи до потвърждението
  const replace = q.locator('form[data-mfa-replace]');
  await replace.locator('[name=password]').fill('грешна-парола-1');
  await replace.locator('[name=code]').fill(recovery[1]);
  await replace.locator('[type=submit]').click();
  expect(await toastOn(q, /не са верни/), 'смяна на устройството с грешна парола се отказва');
  expect(!(await q.locator('#mfa-box code.nowrap').count()), 'без парола не се показва нов ключ');
  await replace.locator('[name=password]').fill(PW);
  await replace.locator('[type=submit]').click();
  await q.locator('#mfa-code').waitFor({ timeout: 8000 });
  const next = (await q.locator('#mfa-box code.nowrap').innerText()).trim();
  await q.locator('#mfa-code').fill(totp(secret, next === secret ? 0 : 5));
  await q.getByRole('button', { name: 'Включи защитата' }).click();
  expect(await toastOn(q, /не е верен/), 'новото устройство се приема само със свой код');
  enabledStep = Math.floor(Date.now() / 30000);
  await q.locator('#mfa-code').fill(totp(next));
  await q.getByRole('button', { name: 'Включи защитата' }).click();
  const fresh2 = q.locator('#mfa-box li code'); await fresh2.first().waitFor({ timeout: 8000 });
  expect(!(await fresh2.allInnerTexts()).map((x) => x.trim()).includes(recovery[2]), 'кодовете за възстановяване са нови');
  await q.getByRole('button', { name: 'Записах ги' }).click(); await q.waitForLoadState('load');
  secret = next;
  const form = q.locator('form[action="/admin/api/mfa/disable"]');
  await form.locator('[name=password]').fill(PW);
  await form.locator('[name=code]').fill(recovery[0]);
  await form.locator('[type=submit]').click();
  expect(await toastOn(q, /./), 'използван код за възстановяване не става втори път (видимо съобщение)');
  // кодът от включването не се приема втори път (защита от повторение) – чака се следващият 30-секунден интервал
  while (Math.floor(Date.now() / 30000) <= enabledStep) await sleep(1000);
  await form.locator('[name=code]').fill(totp(secret));
  await form.locator('[type=submit]').click();
  expect(await toastOn(q, /изключена/), 'защитата се изключва с текущ код');
  await settle(); await go(q, '/admin/settings');
  expect((await q.locator('#mfa').innerText()).includes('Изключена'), 'изключването остава след презареждане');
  await fresh.ctx.close();
});

await section('05 разказ в снимки и знак по снимка', async () => {
  const slug = 'qa-recipe-a';
  await go(page, `/admin/recipes/${slug}/story`);
  await page.waitForSelector('.story-row');
  const row = page.locator('.story-row').first(), file = await row.getAttribute('data-file');
  await row.getByLabel('Заглавие на етапа').fill(`Етап ${RUN}`);
  await row.getByLabel('Подпис (български)').fill(`Подпис на разказа ${RUN}`);
  await row.getByLabel('Описание (alt)').fill(`Описание на разказа ${RUN}`);
  await row.getByLabel('Подпис (английски)').fill(`Story caption ${RUN}`);
  await row.getByLabel('Стъпка от приготвянето').selectOption({ index: 1 });
  await page.click('#story-save');
  expect(await toastOn(page, /Разказът е запазен/), '„Запази разказа“ потвърждава');
  const st = await page.evaluate(async (u) => (await (await fetch(u)).json()), `/admin/api/recipes/${slug}/photos/story`);
  const it = st.items.find((x) => x.file === file);
  expect(it.captionEn === `Story caption ${RUN}`, 'английският подпис е записан');
  expect(it.stage === `Етап ${RUN}` && it.caption === `Подпис на разказа ${RUN}` && it.alt === `Описание на разказа ${RUN}` && String(it.step) === '1', 'етап, подпис, описание и стъпка са записани');
  await go(page, `/admin/recipes/${slug}/watermark?file=${encodeURIComponent(file)}`);
  const f = page.locator('form[data-wm-image]');
  await f.locator('[name=custom]').check();
  await f.locator('[name=opacity]').fill('0.33'); await f.locator('[name=scale]').fill('1.25');
  await f.locator('[name=dx]').fill('5'); await f.locator('[name=dy]').fill('-4');
  await f.locator('[name=position]').selectOption({ index: 0 });
  await f.locator('[name=mode]').selectOption('dark');
  const preview = page.locator('#wm-public');
  const before = await preview.getAttribute('src');
  const otherRole = await f.locator('[name=role] option').evaluateAll((o) => o.map((x) => x.value).find((v) => v !== 'hero'));
  await f.locator('[name=role]').selectOption(otherRole);
  await sleep(1000);
  const after = await preview.getAttribute('src');
  expect(after !== before && after.includes(`role=${otherRole}`) && after.includes('mode=dark') && await preview.evaluate((i) => i.decode().then(() => i.naturalWidth > 0, () => false)), 'прегледът се обновява по роля и режим и картинката се зарежда');
  const pos = await f.locator('[name=position]').inputValue();
  await f.locator('[type=submit]').click();
  expect(await toastOn(page, /./), 'знакът по снимка се записва (видимо съобщение)');
  await sleep(800); await go(page, `/admin/recipes/${slug}/watermark?file=${encodeURIComponent(file)}`);
  const g = page.locator('form[data-wm-image]');
  expect(await g.locator('[name=custom]').isChecked() && await g.locator('[name=opacity]').inputValue() === '0.33' && await g.locator('[name=scale]').inputValue() === '1.25'
    && await g.locator('[name=dx]').inputValue() === '5' && await g.locator('[name=dy]').inputValue() === '-4' && await g.locator('[name=position]').inputValue() === pos && await g.locator('[name=mode]').inputValue() === 'dark', 'собствените настройки на знака остават след презареждане');
  await g.locator('[data-reset]').click();
  expect(await toastOn(page, /глоб/), '„Върни към глобалните“ потвърждава');
  await sleep(800); await go(page, `/admin/recipes/${slug}/watermark?file=${encodeURIComponent(file)}`);
  expect(!(await page.locator('form[data-wm-image] [name=custom]').isChecked()), 'след връщане снимката ползва глобалните настройки');
});

await section('06 избор в списъка, отговор на коментар, филтър в одита', async () => {
  await go(page, '/admin/recipes');
  await page.locator('#rc-all').check();
  expect(await page.locator('#rc-bar').isVisible(), 'лентата с груповите действия се показва след избор');
  await page.locator('[data-bulk="clear"]').click();
  expect(!(await page.locator('#rc-bar').isVisible()) && await page.locator('#rc-items input[type=checkbox]:checked, input.rc-chk:checked').count() === 0, '„Изчисти избора“ маха всички отметки и скрива лентата');
  await go(page, '/admin/comments?status=approved');
  const toggle = page.locator('[data-reply-toggle]').first(), id = await toggle.getAttribute('data-reply-toggle');
  await toggle.click();
  await page.locator(`#r${id}`).fill(`Благодарим! Отговор ${RUN}.`);
  await page.locator(`[data-reply-form="${id}"]`).getByRole('button', { name: 'Публикувай отговора' }).click();
  await settle(); await go(page, '/admin/comments?status=approved');
  expect((await page.locator('main').innerText()).includes(`Благодарим! Отговор ${RUN}.`), '„Публикувай отговора“ записва отговора');
  await go(page, '/admin/audit');
  await page.locator('[name=actor]').fill('qa-owner');
  await Promise.all([page.waitForLoadState('load'), page.locator('form[method=get] [type=submit], form[method=get] button').first().click()]);
  const cells = await page.locator('main table tbody tr').allInnerTexts();
  expect(page.url().includes('actor=qa-owner') && cells.length > 0 && cells.every((t) => t.includes('qa-owner') || /Няма/.test(t)), `филтърът „Кой“ оставя само неговите записи (${cells.length})`);
});

const bad = [...page.problems, ...editor.page.problems].filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy|Failed to load resource/i.test(p));
expect(bad.length === 0, 'няма неочаквани грешки в конзолата' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
expectApiErrors([/^422 POST \/admin\/api\/mfa\/(setup|enable|disable)$/]);
const failed = summary(`Процес, общност, защита, изпълнение ${RUN}`);
fs.writeFileSync(`${OUT}/ops-run${RUN}.json`, JSON.stringify({ failed }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
