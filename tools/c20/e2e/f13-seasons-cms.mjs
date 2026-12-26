// F13 в администрацията (през tools/c20/cms-e2e.sh): преглед към дата, корекция, отказ за наблюдател, телефон, клавиатура, axe.
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { BASE, eq, ok, start } from './lib.mjs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8'), PW = process.env.E2E_PW, S = '/admin/seasons';
const t = await start('f13-seasons-cms', { timezoneId: 'America/Los_Angeles' }); const P = () => t.page;
const login = async (email) => { await t.go('/admin/login'); await P().locator('[name=email]').fill(email); await P().locator('[name=password]').fill(PW); await Promise.all([P().waitForURL((u) => !u.pathname.includes('/login')), P().locator('main [type=submit]').click()]); };
const shown = () => P().locator('[data-season-preview]').getAttribute('data-season-preview');
const pick = async (d) => { await P().locator('#s-date').fill(d); await Promise.all([P().waitForURL(new RegExp(`date=${d}`)), P().getByRole('button', { name: 'Покажи' }).click()]); };

await t.step('без вход: пренасочване към входа', async () => { await t.go(S); ok(P().url().includes('/admin/login'), P().url()); });
await t.step('наблюдател: прегледът работи, записът липсва и сървърът отказва', async () => {
  await login('viewer@example.invalid'); await t.go(S); await pick('2027-02-05'); eq(await shown(), 'trifon'); eq(await P().locator('form[data-json-form]').count(), 0);
  eq(await P().evaluate(async () => (await fetch('/admin/api/seasons/trifon', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"off":"on"}' })).status), 403);
  await P().getByRole('button', { name: 'Изход' }).click(); await P().waitForURL(/login/);
});
await t.step('собственик: преглед към дати без промяна на часовника, меню и периоди', async () => {
  await login('owner@example.invalid'); await t.go(S); eq(await P().locator('a[href="/admin/seasons"][aria-current]').count(), 1);
  for (const [d, id] of [['2027-05-02', 'easter'], ['2027-05-06', 'georgi'], ['2027-01-01', 'christmas'], ['2028-02-29', 'winter']]) { await pick(d); eq(await shown(), id, d); }
  eq(await P().locator('table tbody tr').count(), 9);
  await P().evaluate(AXE); eq(await P().evaluate(async () => (await axe.run('main', { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)), [], 'axe'); await t.shot('desktop');
});
await t.step('корекция: грешен адрес се отказва с ясно съобщение; изключването сменя прегледа и се връща', async () => {
  await t.go(`${S}?date=2027-02-05`); const box = P().locator('#p-trifon'); await box.locator('summary').focus(); await P().keyboard.press('Enter');
  await box.locator('[name=add]').fill('nyama-takava'); await box.getByRole('button', { name: 'Запази' }).click(); await P().getByText('Няма публикувана рецепта със снимка').waitFor();
  eq(await shown(), 'trifon');
  await box.locator('[name=add]').fill(''); await box.locator('[name=off]').check(); await Promise.all([P().waitForEvent('load'), box.getByRole('button', { name: 'Запази' }).click()]); eq(await shown(), 'winter');
  ok((await P().locator('#p-trifon summary').textContent()).includes('Ръчна корекция'));
  await P().locator('#p-trifon summary').click(); await P().locator('#p-trifon [name=off]').uncheck(); await Promise.all([P().waitForEvent('load'), P().locator('#p-trifon').getByRole('button', { name: 'Запази' }).click()]); eq(await shown(), 'trifon');
});
await t.step('телефон 390 px и 320 px: без хоризонтално превъртане', async () => {
  for (const w of [320, 390]) { await P().setViewportSize({ width: w, height: 844 }); await t.go(S); ok((await P().evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `прелива при ${w}`); }
  await t.shot('phone');
});
await t.end();
