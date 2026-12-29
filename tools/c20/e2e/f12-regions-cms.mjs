// F12 в администрацията (през tools/c20/cms-e2e.sh): опашка с основание, права, потвърждаване, смяна на областта, отхвърляне,
// ръчна връзка, телефон, клавиатура, axe.
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { eq, ok, start } from './lib.mjs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8'), PW = process.env.E2E_PW, R = '/admin/regions';
const t = await start('f12-regions-cms'); const P = () => t.page;
const login = async (email) => { await t.go('/admin/login'); await P().locator('[name=email]').fill(email); await P().locator('[name=password]').fill(PW); await Promise.all([P().waitForURL((u) => !u.pathname.includes('/login')), P().locator('main [type=submit]').click()]); };
const pending = () => P().locator('[data-region-pending]').textContent().then(Number);
const item = (s) => P().locator(`[data-region-item="${s}"]`);
const reload = (click) => Promise.all([P().waitForEvent('load'), click()]);
let n = 0;

await t.step('без вход: пренасочване към входа', async () => { await t.go(R); ok(P().url().includes('/admin/login'), P().url()); });
await t.step('наблюдател: вижда основанието, няма копчета и сървърът отказва запис', async () => {
  await login('viewer@example.invalid'); await t.go(R);
  ok((await item('rodopski-patatnik').textContent()).includes('заглавие: „Родопски пататник“'));
  eq(await P().locator('form[data-json-form]').count(), 0);
  eq(await P().evaluate(async () => (await fetch('/admin/api/regions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"slug":"rodopski-patatnik","region":"rhodopes","action":"reject"}' })).status), 403);
  await P().getByRole('button', { name: 'Изход' }).click(); await P().waitForURL(/login/);
});
await t.step('собственик: меню, опашка, axe', async () => {
  await login('owner@example.invalid'); await t.go(R); eq(await P().locator(`a[href="${R}"][aria-current]`).count(), 1);
  n = await pending(); ok(n >= 2, `чакащи: ${n}`);
  await P().evaluate(AXE); eq(await P().evaluate(async () => (await axe.run('main', { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)), [], 'axe'); await t.shot('desktop');
});
await t.step('потвърждаване само с клавиатура, с избран вид', async () => {
  const f = item('rodopski-patatnik').locator('[data-region-proposal="rhodopes"] form').first();
  await f.locator('[name=kind]').focus(); await f.locator('[name=kind]').selectOption('traditional');
  await reload(() => f.getByRole('button', { name: 'Потвърди' }).press('Enter'));
  eq(await pending(), n - 1);
  ok((await P().locator('[data-region-decided="rodopski-patatnik"]').textContent()).includes('традиционна рецепта'));
});
await t.step('смяна на областта и връщане за преглед', async () => {
  const f = item('banska-kapama').locator('[data-region-proposal="pirin"] form').first();
  await f.locator('[name=region]').selectOption('rhodopes'); await f.locator('[name=kind]').selectOption('variant'); await f.locator('[name=note]').fill('проба на сценария');
  await reload(() => f.getByRole('button', { name: 'Потвърди' }).click());
  const d = P().locator('[data-region-decided="banska-kapama"]');
  eq(await d.locator('[data-region-state="confirmed"]').count(), 1); eq(await d.locator('[data-region-state="rejected"]').count(), 1);
  for (let i = 0; i < 2; i++) await reload(() => d.getByRole('button', { name: 'Върни за преглед' }).first().click());
  eq(await pending(), n - 1); eq(await item('banska-kapama').count(), 1);
});
await t.step('отхвърляне', async () => {
  await reload(() => item('banska-kapama').getByRole('button', { name: 'Отхвърли' }).click());
  eq(await pending(), n - 2); eq(await item('banska-kapama').count(), 0);
});
await t.step('ръчна връзка: без бележка не тръгва, с грешен адрес се отказва с ясно съобщение', async () => {
  await P().locator('#rg-slug').fill('nyama-takava'); await P().locator('#rg-region').selectOption('thrace'); await P().locator('#rg-kind').selectOption('variant');
  await P().getByRole('button', { name: 'Добави и потвърди' }).click(); ok(await P().locator('#rg-note').evaluate((e) => !e.validity.valid));
  await P().locator('#rg-note').fill('проба'); await P().getByRole('button', { name: 'Добави и потвърди' }).click(); await P().getByText('Няма публикувана рецепта с този адрес.').waitFor();
});
await t.step('телефон 320 и 390 px: без хоризонтално превъртане', async () => {
  for (const w of [320, 390]) { await P().setViewportSize({ width: w, height: 844 }); await t.go(R); ok((await P().evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `прелива при ${w}`); }
  await t.shot('phone'); t.errors.length = 0; // отказаната заявка (404/403) е нарочна
});
await t.end();
