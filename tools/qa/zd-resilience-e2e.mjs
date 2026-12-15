// Сценарии G (прекъснати операции) и H (сесия) в истински браузър. Само срещу ИЗОЛИРАНАТА среда (v6-env.sh + zd-seed).
// Мрежата се прекъсва от самия браузър (offline / изгубен отговор); операцията под проверка не се подменя.
import fs from 'node:fs';
import { launch, newPage, login, expect, summary, BASE, makePng, expectApiErrors } from './lib.mjs';

const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const OWNER = 'qa-owner@example.invalid';
const browser = await launch();
const { ctx, page } = await newPage(browser);
const shot = (n) => page.screenshot({ path: `${OUT}/res-r${RUN}-${n}.png` }).catch(() => {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const toasts = () => page.locator('.toast:not([hidden])').allInnerTexts().then((a) => a.join(' | '));
const errorsBox = () => page.locator('main .errors, main [role=alert]').allInnerTexts().then((a) => a.join(' | ')).catch(() => '');
const dlg = () => page.locator('dialog[open]');
async function section(name, fn) {
  console.log(`— ${name}`);
  try { await fn(); } catch (e) { expect(false, `${name}: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-' + name.slice(0, 2)); await ctx.setOffline(false).catch(() => {}); }
}

await login(page, { email: OWNER });
const second = await newPage(browser);
await login(second.page, { email: OWNER });
const server = async (slug) => (await (await second.ctx.request.get(`${BASE}/admin/api/recipes/${slug}`)).json());
const revisions = async (slug) => (await (await second.ctx.request.get(`${BASE}/admin/api/recipes/${slug}/revisions`)).json()).revisions.length;
const openEditor = async (slug) => {
  await page.goto(`${BASE}/admin/recipes/${slug}/edit`, { waitUntil: 'load' });
  await page.waitForSelector('#save-btn');
  await page.waitForTimeout(600);
  if (await dlg().count()) await dlg().getByRole('button', { name: 'Отказ' }).click();
};
const intro = () => page.getByLabel('Въведение');

await section('G1 запис без мрежа', async () => {
  await openEditor('qa-recipe-b');
  const before = await server('qa-recipe-b'), n = await revisions('qa-recipe-b');
  await intro().fill('Въведение, въведено докато няма връзка. Второ изречение.');
  await ctx.setOffline(true);
  await page.click('#save-btn');
  await sleep(1500);
  const msg = await toasts();
  expect(/няма връзка/i.test(msg) && !/Запазено/.test(msg), `без мрежа се вижда грешка, а не успех („${msg}“)`);
  expect((await intro().inputValue()).includes('докато няма връзка'), 'въведеното остава в редактора');
  await ctx.setOffline(false);
  await page.click('#save-btn');
  await page.locator('.toast', { hasText: 'Запазено' }).waitFor({ timeout: 10000 });
  const after = await server('qa-recipe-b');
  expect(after.data.intro.includes('докато няма връзка') && after.mtime !== before.mtime, 'след връщане на мрежата записът минава');
  expect((await revisions('qa-recipe-b')) === n + 1, `точно една нова ревизия (${n} → ${await revisions('qa-recipe-b')})`);
});

await section('G2 двойно щракване върху „Запази“', async () => {
  await openEditor('qa-recipe-b');
  const n = await revisions('qa-recipe-b');
  await intro().fill('Въведение за проверка на двойно щракване. Второ изречение.');
  await page.locator('#save-btn').dblclick();
  await sleep(2500);
  const msg = (await toasts()) + ' ' + (await errorsBox());
  expect(!/Конфликт|променена от друго място/i.test(msg), `двойното щракване не показва фалшив конфликт („${msg.slice(0, 120)}“)`);
  expect((await revisions('qa-recipe-b')) === n + 1, `двойното щракване прави една ревизия (${n} → ${await revisions('qa-recipe-b')})`);
});

await section('G3 изгубен отговор при запис', async () => {
  await openEditor('qa-recipe-b');
  const n = await revisions('qa-recipe-b');
  await intro().fill('Въведение, чийто отговор от сървъра се губи. Второ изречение.');
  let lost = 0;
  await page.route('**/admin/api/recipes/qa-recipe-b', async (route) => {
    if (route.request().method() !== 'PUT' || lost) return route.continue();
    lost = 1; await route.fetch(); await route.abort('connectionreset');
  });
  await page.click('#save-btn');
  await sleep(1500);
  const first = await toasts();
  expect(!/Запазено/.test(first), `при изгубен отговор няма съобщение за успех („${first}“)`);
  await page.click('#save-btn');
  await sleep(2000);
  await page.unroute('**/admin/api/recipes/qa-recipe-b');
  const msg = (await toasts()) + ' ' + (await errorsBox());
  expect(!/Конфликт|от друго място/i.test(msg), `повторният запис на същия текст не се отчита като чужда промяна („${msg.slice(0, 140)}“)`);
  expect((await server('qa-recipe-b')).data.intro.includes('отговор от сървъра се губи'), 'съдържанието е на сървъра');
  expect((await revisions('qa-recipe-b')) === n + 1, `без дублиране (${n} → ${await revisions('qa-recipe-b')})`);
});

await section('G4 нова рецепта с изгубен отговор', async () => {
  const slug = `qa-izguben-${RUN}-${Date.now().toString(36).slice(-4)}`;
  await page.goto(BASE + '/admin/recipes/new', { waitUntil: 'load' });
  await page.getByLabel('Заглавие (на български)').fill('Рецепта с изгубен отговор');
  await page.getByLabel('Адрес (slug)').fill(slug);
  await page.getByLabel('Категория (вид ястие)').fill('Супи');
  if (!(await page.getByLabel('Име на съставката').count())) await page.locator('button', { hasText: '+ Нова група съставки' }).click();
  await page.getByLabel('Име на съставката').first().fill('вода');
  if (!(await page.getByLabel('Какво се прави').count())) await page.locator('[data-add-step]').click();
  await page.getByLabel('Какво се прави').first().fill('Кипнете водата и сервирайте топла.');
  let lost = 0;
  await page.route('**/admin/api/recipes', async (route) => {
    if (route.request().method() !== 'POST' || lost) return route.continue();
    lost = 1; await route.fetch(); await route.abort('connectionreset');
  });
  await page.click('#save-btn');
  await sleep(1500);
  const first = await toasts();
  expect(/няма връзка/i.test(first), `първият опит показва грешка („${first}“)`);
  await page.click('#save-btn');
  await sleep(2000);
  await page.unroute('**/admin/api/recipes');
  const msg = (await toasts()) + ' ' + (await errorsBox());
  expect((await server(slug)).data?.title === 'Рецепта с изгубен отговор', 'рецептата е създадена веднъж и е достъпна');
  expect(/вече|зает/i.test(msg) || page.url().includes(slug), `вторият опит казва, че рецептата вече е създадена, или я отваря („${msg.slice(0, 140)}“)`);
  await second.page.goto(`${BASE}/admin/recipes?q=${encodeURIComponent('Рецепта с изгубен отговор')}`, { waitUntil: 'load' });
  const links = await second.page.locator('main a[href$="/edit"]').evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute('href')))]);
  expect(links.length === 1 && links[0].includes(`/${slug}/`), `в списъка има точно една такава рецепта (${links.join(', ')})`);
});

for (const [name, delivered] of [['G5 качване, заявката не стига до сървъра', false], ['G6 качване, губи се отговорът', true]]) {
  await section(name, async () => {
    await openEditor('qa-recipe-b');
    const count = async () => Object.keys((await server('qa-recipe-b')).data.photos ?? {}).length;
    const n = await count();
    const seed = 900 + Number(RUN) * 10 + (delivered ? 50 : 0);
    await page.setInputFiles('#file-input', [1, 2, 3].map((i) => ({ name: `net-${seed}-${i}.png`, mimeType: 'image/png', buffer: makePng(1200, 800, seed + i) })));
    let lost = 0;
    await page.route('**/admin/api/recipes/qa-recipe-b/media', async (route) => {
      if (lost) return route.continue();
      lost = 1; if (delivered) await route.fetch(); await route.abort('connectionreset');
    });
    await page.click('#upl-go');
    await page.locator('#upl-retry').waitFor({ timeout: 30000 });
    const batch = await page.locator('#upl-batch').innerText();
    expect(/не успя/i.test(batch), `прекъснатото качване се отчита като неуспешно („${batch}“)`);
    expect((await count()) === n + (delivered ? 3 : 0), `състоянието на сървъра след прекъсването: ${n} → ${await count()}`);
    await page.click('#upl-retry');
    await page.click('#upl-go');
    await sleep(5000);
    await page.unroute('**/admin/api/recipes/qa-recipe-b/media');
    expect((await count()) === n + 3, `след повторния опит са добавени точно 3 снимки, без дубликати (${n} → ${await count()})`);
  });
}

await section('G7 писане, докато записът пътува', async () => {
  await openEditor('qa-recipe-b');
  await page.route('**/admin/api/recipes/qa-recipe-b', async (route) => { if (route.request().method() === 'PUT') await sleep(2500); await route.continue(); });
  await intro().fill('Въведение, изпратено за запис. Второ изречение.');
  await page.click('#save-btn');
  await sleep(600);
  await intro().fill('Въведение, дописано докато записът пътува. Второ изречение.');
  await page.locator('.toast', { hasText: 'Запазено' }).waitFor({ timeout: 15000 });
  await page.unroute('**/admin/api/recipes/qa-recipe-b');
  let asked = false;
  const onDialog = (d) => { if (d.type() === 'beforeunload') asked = true; d.dismiss().catch(() => {}); };
  page.on('dialog', onDialog);
  await page.evaluate(() => { setTimeout(() => location.assign('/admin'), 0); });
  await sleep(1500);
  page.off('dialog', onDialog);
  expect(asked && page.url().includes('/edit'), 'незаписаното след изпращането не се губи тихо: при напускане се пита');
  expect((await intro().inputValue().catch(() => '')).includes('дописано докато'), 'дописаният текст е още в редактора');
  await page.click('#save-btn');
  await sleep(2000);
  expect((await server('qa-recipe-b')).data.intro.includes('дописано докато'), 'следващият запис праща дописаното');
});

await section('G8 двойно щракване върху „Запази превода“', async () => {
  await page.goto(`${BASE}/admin/recipes/qa-recipe-a/translation`, { waitUntil: 'load' });
  const btn = page.getByRole('button', { name: 'Запази превода' });
  await btn.waitFor();
  await btn.dblclick();
  await sleep(2500);
  const msg = (await toasts()) + ' ' + (await dlg().innerText().catch(() => ''));
  expect(/запазен/i.test(msg) && !/от друго място/i.test(msg), `двойното щракване не показва фалшив конфликт („${msg.slice(0, 120)}“)`);
});

await section('G9 подредба на снимки с изгубен отговор', async () => {
  await openEditor('qa-recipe-b');
  await page.waitForSelector('.vgal .vcard');
  const order = () => page.locator('.vgal .vcard').evaluateAll((els) => els.map((e) => e.dataset.file));
  const before = await order();
  let lost = 0;
  await page.route('**/admin/api/recipes/qa-recipe-b/photos/layout', async (route) => {
    if (lost) return route.continue();
    lost = 1; await route.fetch(); await route.abort('connectionreset');
  });
  await page.getByRole('button', { name: 'Още действия за снимка 2' }).click();
  await page.getByRole('menuitem', { name: '⇤ Премести в началото' }).click();
  await page.locator('.gal-save[data-state="error"]').waitFor({ timeout: 10000 });
  const msg = await page.locator('.gal-save').innerText();
  expect(/не беше записана/.test(msg), `изгубеният отговор се показва като незаписана подредба („${msg}“)`);
  await page.getByRole('button', { name: 'Опитай отново' }).click();
  await sleep(2000);
  await page.unroute('**/admin/api/recipes/qa-recipe-b/photos/layout');
  expect(!(await dlg().count()), 'повторният опит не пита за чужда промяна');
  expect((await page.locator('.gal-save').getAttribute('data-state')) === 'saved', 'подредбата е отчетена като записана');
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.vgal .vcard');
  const after = await order();
  expect(after[0] === before[1] && after.length === before.length, `след презареждане редът е запазен (${after.slice(0, 2).join(', ')})`);
});

await section('H1 прекратена сесия по време на редакция', async () => {
  await openEditor('qa-recipe-b');
  const text = 'Въведение, писано преди сесията да бъде прекратена. Второ изречение.';
  await intro().fill(text);
  await sleep(2000); // локалният запас на черновата
  await second.page.goto(BASE + '/admin/settings', { waitUntil: 'load' });
  await second.page.locator('[data-sessions-others]').click();
  await second.page.locator('.toast', { hasText: 'Прекратени сесии' }).waitFor({ timeout: 10000 });
  let leaveAsked = false;
  const onDialog = (d) => { if (d.type() === 'beforeunload') leaveAsked = true; d.accept().catch(() => {}); };
  page.on('dialog', onDialog);
  await page.click('#save-btn');
  await page.waitForURL(/\/admin\/login/, { timeout: 10000 }).catch(() => {});
  page.off('dialog', onDialog);
  expect(page.url().includes('/admin/login'), 'след прекратена сесия записът води към вход');
  expect(!(await server('qa-recipe-b')).data.intro.includes('писано преди сесията'), 'нищо не е записано с прекратената сесия');
  await page.fill('#email', OWNER);
  await page.fill('#password', process.env.E2E_ADMIN_PASSWORD);
  await Promise.all([page.waitForLoadState('load'), page.click('button[type=submit]')]);
  await sleep(1000);
  expect(page.url().includes('/admin/recipes/qa-recipe-b/edit'), `след вход се връща в същата рецепта (${page.url().replace(BASE, '')})`);
  if (!page.url().includes('/edit')) await page.goto(`${BASE}/admin/recipes/qa-recipe-b/edit`);
  await page.waitForSelector('#save-btn');
  await dlg().waitFor({ timeout: 5000 }).catch(() => {});
  const offer = await dlg().innerText().catch(() => '');
  expect(/незаписани промени|автозапис/i.test(offer), `предлага се връщане на незаписаното („${offer.slice(0, 80)}“)`);
  if (offer) { await dlg().getByRole('button', { name: /Върни/ }).click(); await page.waitForLoadState('load'); await page.waitForSelector('#save-btn'); }
  expect((await intro().inputValue()) === text, 'незаписаният текст е възстановен');
  await page.click('#save-btn');
  await page.locator('.toast', { hasText: 'Запазено' }).waitFor({ timeout: 10000 });
  expect((await server('qa-recipe-b')).data.intro === text, 'след повторен вход записът минава');
});

const bad = page.problems.filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy|ERR_INTERNET_DISCONNECTED|ERR_CONNECTION_RESET|ERR_NETWORK|401|409|Failed to load resource/i.test(p));
expect(bad.length === 0, 'няма неочаквани грешки в конзолата' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
expectApiErrors([/^409 POST \/admin\/api\/recipes$/, /^401 PUT \/admin\/api\/recipes\/qa-recipe-b$/]);
const failed = summary(`Прекъсвания и сесия, изпълнение ${RUN}`);
fs.writeFileSync(`${OUT}/resilience-run${RUN}.json`, JSON.stringify({ failed }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
