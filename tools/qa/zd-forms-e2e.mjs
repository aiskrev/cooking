// Всяка форма и всеки бутон в ред на таблица: попълва се и се натиска в истинския интерфейс, после се проверява след презареждане.
// Само срещу ИЗОЛИРАНАТА среда (v6-env.sh + zd-seed).
import fs from 'node:fs';
import { launch, newPage, login, expect, summary, BASE, expectApiErrors } from './lib.mjs';

const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const OWNER = 'qa-owner@example.invalid';
const PW = process.env.E2E_ADMIN_PASSWORD;
const NEWPW = PW + '-Zd7';
const tag = `${RUN}${Date.now().toString(36).slice(-4)}`;
const browser = await launch();
const { page } = await newPage(browser);
const shot = (n) => page.screenshot({ path: `${OUT}/forms-r${RUN}-${n}.png`, fullPage: true }).catch(() => {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const go = (u) => page.goto(BASE + u, { waitUntil: 'load' });
const dlg = () => page.locator('dialog[open]');
const toast = async (re) => page.locator('.toast:not([hidden])', { hasText: re }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
const confirmOk = async () => { if (await dlg().waitFor({ timeout: 2000 }).then(() => true, () => false)) await dlg().locator('button.btn:not(.ghost)').last().click(); };
const settle = () => sleep(1100); // страницата се презарежда сама след успешно действие
async function section(name, fn) {
  console.log(`— ${name}`);
  try { await fn(); } catch (e) { expect(false, `${name}: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-' + name.slice(0, 2)); }
}

await login(page, { email: OWNER });

await section('01 категории: нова и запис в реда', async () => {
  const name = `Пробна категория ${tag}`;
  await go('/admin/categories');
  await page.locator('#nc-bg').fill(name);
  await page.locator('#nc-en').fill(`Trial category ${tag}`);
  await page.getByRole('button', { name: 'Добави категорията' }).click();
  await settle();
  await go('/admin/categories');
  const row = () => page.locator('tr', { has: page.locator(`[data-cat-save="${name}"]`) });
  expect((await row().count()) === 1, 'новата категория е в списъка след презареждане');
  await row().locator('[data-cat-order]').fill('7');
  const parent = await row().locator('[data-cat-parent] option').nth(1).innerText();
  await row().locator('[data-cat-parent]').selectOption({ index: 1 });
  await row().locator('[data-cat-archived]').check();
  await row().locator('[data-cat-save]').click();
  expect(await toast(/Запазено/), '„Запази“ в реда на категорията отговаря с потвърждение');
  await settle();
  await go('/admin/categories');
  const kept = await row().locator('[data-cat-order]').inputValue() === '7' && await row().locator('[data-cat-parent]').inputValue() === parent && await row().locator('[data-cat-archived]').isChecked();
  expect(kept, 'ред, родител и архив остават записани след презареждане');
  await page.locator(`[data-rename="category"][data-from="${name}"]`).click();
  await dlg().locator('input').fill(name + ' 2');
  await dlg().locator('button.btn:not(.ghost)').last().click();
  await settle();
  await go('/admin/categories');
  expect((await page.locator(`[data-cat-save="${name} 2"]`).count()) === 1, 'преименуването на категория се запазва');
});

await section('02 кухни: добавяне, редакция, архив, сливане, изтриване', async () => {
  const id = `proba-${tag}`.toLowerCase();
  await go('/admin/cuisines');
  const form = page.locator('form[data-json-form]');
  await form.locator('[name=id]').fill('НЕ валиден');
  expect(await form.locator('[name=id]').evaluate((e) => !e.checkValidity()), 'браузърът отхвърля невалиден адрес на кухня');
  await form.locator('[name=id]').fill(id);
  await form.locator('[name=bg]').fill(`Пробна ${tag}`);
  await form.locator('[name=en]').fill(`Trial ${tag}`);
  await page.getByRole('button', { name: 'Добави кухнята' }).click();
  await settle(); await go('/admin/cuisines');
  const row = () => page.locator('tr', { has: page.locator(`[data-cu-status="${id}"]`) });
  expect((await row().count()) === 1, 'новата кухня е в списъка');
  await row().locator('[data-cu-edit]').click();
  await dlg().locator('#ce-bg').fill(`Редактирана ${tag}`);
  await dlg().locator('#ce-dbg').fill('Описание на пробната кухня.');
  await dlg().getByRole('button', { name: 'Запази' }).click();
  await settle(); await go('/admin/cuisines');
  expect((await row().innerText()).includes(`Редактирана ${tag}`), 'редакцията на кухня се запазва');
  await row().locator('[data-cu-status]').click();
  await settle(); await go('/admin/cuisines');
  expect((await row().locator('[data-cu-status]').getAttribute('data-to')) === 'active', 'архивирането се запазва');
  await row().locator('[data-cu-status]').click();
  await settle(); await go('/admin/cuisines');
  expect((await row().locator('[data-cu-status]').getAttribute('data-to')) === 'archived', 'връщането от архив се запазва');
  await row().locator('[data-cu-delete]').click();
  await confirmOk(); await settle(); await go('/admin/cuisines');
  expect((await row().count()) === 0, 'празна кухня се изтрива');
  const id2 = `sliv-${tag}`.toLowerCase();
  await form.locator('[name=id]').fill(id2);
  await form.locator('[name=bg]').fill(`За сливане ${tag}`);
  await form.locator('[name=en]').fill(`Merge ${tag}`);
  await page.getByRole('button', { name: 'Добави кухнята' }).click();
  await settle(); await go('/admin/cuisines');
  await page.locator(`[data-cu-merge="${id2}"]`).click();
  await dlg().locator('#mg-to').selectOption({ index: 0 });
  await dlg().getByRole('button', { name: 'Слей' }).click();
  await settle(); await go('/admin/cuisines');
  expect((await page.locator(`[data-cu-status="${id2}"]`).getAttribute('data-to')) === 'active', 'слятата кухня е архивирана');
});

await section('03 потребители', async () => {
  const email = `qa-new-${tag}@example.invalid`;
  await go('/admin/users');
  await page.locator('#nu-email').fill(email);
  await page.locator('#nu-name').fill(`Пробен ${tag}`);
  await page.locator('#nu-role').selectOption('viewer');
  await page.locator('#nu-pass').fill(PW);
  await page.getByRole('button', { name: 'Създай' }).click();
  await settle(); await go('/admin/users');
  const row = () => page.locator('tr', { hasText: email });
  expect((await row().count()) === 1, 'новият администратор е в списъка');
  await row().locator('[data-user-role]').selectOption('translator');
  await settle(); await go('/admin/users');
  expect((await row().locator('[data-user-role]').inputValue()) === 'translator', 'смяната на ролята се запазва');
  await row().locator('[data-user-publish]').check();
  await settle(); await go('/admin/users');
  expect(await row().locator('[data-user-publish]').isChecked(), 'правото за публикуване се запазва');
  await row().locator('[data-user-toggle]').click(); await confirmOk(); await settle(); await go('/admin/users');
  expect((await row().innerText()).includes('Изключен'), 'изключването се запазва');
  await row().locator('[data-user-toggle]').click(); await confirmOk(); await settle(); await go('/admin/users');
  expect((await row().innerText()).includes('Активен'), 'включването се запазва');
  await row().locator('[data-user-pass]').click();
  await dlg().locator('input').fill(NEWPW);
  await confirmOk();
  expect(await toast(/Паролата е сменена/), 'задаването на нова парола се потвърждава');
  const other = await newPage(browser);
  await login(other.page, { email, password: NEWPW });
  expect(!other.page.url().includes('/admin/login'), 'с новата парола се влиза');
  await settle(); await go('/admin/users');
  await row().locator('[data-user-revoke]').click(); await confirmOk(); await settle();
  await other.page.goto(BASE + '/admin', { waitUntil: 'load' });
  expect(other.page.url().includes('/admin/login'), 'прекратените сесии наистина са прекратени');
  await other.ctx.close();
});

await section('04 смяна на собствената парола', async () => {
  const me = await newPage(browser);
  const p = me.page;
  await login(p, { email: 'qa-admin@example.invalid' });
  await p.goto(BASE + '/admin/settings', { waitUntil: 'load' });
  const form = p.locator('form[action="/admin/api/password"]');
  await form.locator('[name=current]').fill('грешна-парола-123');
  await form.locator('[name=next]').fill(NEWPW);
  await form.getByRole('button', { name: 'Смени паролата' }).click();
  expect(await p.locator('.toast', { hasText: /парола|грешн/i }).first().waitFor({ timeout: 8000 }).then(() => true, () => false), 'грешната текуща парола дава видима грешка');
  await form.locator('[name=current]').fill(PW);
  await form.locator('[name=next]').fill(NEWPW);
  await form.getByRole('button', { name: 'Смени паролата' }).click();
  expect(await p.locator('.toast', { hasText: /Паролата е сменена/ }).waitFor({ timeout: 8000 }).then(() => true, () => false), 'паролата се сменя');
  await me.ctx.close();
  const again = await newPage(browser);
  await login(again.page, { email: 'qa-admin@example.invalid', password: NEWPW });
  expect(!again.page.url().includes('/admin/login'), 'входът с новата парола работи');
  await again.page.goto(BASE + '/admin/settings', { waitUntil: 'load' });
  const f2 = again.page.locator('form[action="/admin/api/password"]');
  await f2.locator('[name=current]').fill(NEWPW);
  await f2.locator('[name=next]').fill(PW);
  await f2.getByRole('button', { name: 'Смени паролата' }).click();
  await again.page.locator('.toast', { hasText: /Паролата е сменена/ }).waitFor({ timeout: 8000 });
  await again.ctx.close();
});

await section('05 коментари и оценки', async () => {
  const count = async (status) => { await go(`/admin/comments?status=${status}`); return page.locator('article.comment[data-comment]').count(); };
  for (const [label, from, to] of [['Одобри', 'pending', 'approved'], ['Отхвърли', 'pending', 'rejected'], ['Скрий', 'approved', 'hidden'], ['Върни за одобрение', 'rejected', 'pending'], ['Изтрий', 'hidden', 'deleted']]) {
    const before = await count(to);
    await go(`/admin/comments?status=${from}`);
    const btn = page.getByRole('button', { name: label, exact: true }).first();
    if (!(await btn.count())) { expect(false, `няма коментар в ${from} за „${label}“`); continue; }
    await btn.click(); if (label === 'Изтрий') await confirmOk(); await settle();
    const after = await count(to);
    expect(after === before + 1, `„${label}“ мести коментара ${from} → ${to} (${before} → ${after})`);
  }
  await go('/admin/comments?status=approved');
  await page.locator('[data-reply-toggle]').first().click();
  const reply = page.locator('[data-reply-form]:not([hidden])').first();
  await reply.locator('textarea').fill(`Отговор на автора ${tag}`);
  await reply.locator('[type=submit]').click();
  expect(await toast(/Отговорът е публикуван/), 'отговорът се потвърждава');
  await settle(); await go('/admin/comments?status=approved');
  expect((await page.locator('main').innerText()).includes(`Отговор на автора ${tag}`), 'отговорът се вижда след презареждане');
});

await section('06 настройки на сайта', async () => {
  await go('/admin/site-settings');
  const field = page.locator('[data-site-settings] input[type=text], [data-site-settings] textarea').first();
  const nameAttr = await field.getAttribute('name');
  const old = await field.inputValue();
  await field.fill(`Проба ${tag}`);
  await page.locator('[data-site-settings] [type=submit]').click();
  expect(await toast(/Запазено/), `настройките се записват (${nameAttr})`);
  await go('/admin/site-settings');
  expect((await page.locator(`[name="${nameAttr}"]`).inputValue()) === `Проба ${tag}`, 'стойността остава след презареждане');
  await page.locator(`[name="${nameAttr}"]`).fill(old);
  await page.locator('[data-site-settings] [type=submit]').click();
  await toast(/Запазено|Няма промени/);
});

const bad = page.problems.filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy|Failed to load resource/i.test(p));
expect(bad.length === 0, 'няма неочаквани грешки в конзолата' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
expectApiErrors([/^422 POST \/admin\/api\/password$/]);
const failed = summary(`Форми и редове, изпълнение ${RUN}`);
fs.writeFileSync(`${OUT}/forms-run${RUN}.json`, JSON.stringify({ failed }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
