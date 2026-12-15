// Разрушителни и рядко натискани действия, посочени от независимия преглед като неизпълнявани от нито един тест:
// изтриване от редактора и окончателно изтриване, окончателно изтриване на снимки, връщане на ревизия, връщане на
// версия на сайта, умишлен дубликат, настройки на изгледа на галерията. Само срещу ИЗОЛИРАНАТА среда (v6-env.sh + zd-seed).
import fs from 'node:fs';
import { launch, newPage, login, expect, summary, BASE, makePng, expectApiErrors } from './lib.mjs';

const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const browser = await launch();
const { page } = await newPage(browser);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dlg = () => page.locator('dialog[open]');
const go = async (u) => { await page.goto(BASE + u, { waitUntil: 'load' }); await sleep(600); if (await dlg().count()) await dlg().getByRole('button', { name: 'Отказ' }).click(); };
const toast = (re, ms = 15000) => page.locator('.toast:not([hidden])', { hasText: re }).first().waitFor({ timeout: ms }).then(() => true, () => false);
const api = (u) => page.evaluate(async (x) => { const r = await fetch(x); return { status: r.status, data: await r.json().catch(() => null) }; }, u);
const yes = () => dlg().locator('button.btn:not(.ghost)').last().click();
const shot = (n) => page.screenshot({ path: `${OUT}/ds-r${RUN}-${n}.png`, fullPage: true }).catch(() => {});
async function section(name, fn) {
  console.log(`— ${name}`);
  try { await fn(); } catch (e) { expect(false, `${name}: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-' + name.slice(0, 2)); }
}

await login(page);

await section('01 изтриване от редактора и окончателно изтриване', async () => {
  const slug = 'qa-one-photo';
  await go(`/admin/recipes/${slug}/edit`);
  await page.getByRole('button', { name: 'Изтрий рецептата' }).click();
  await dlg().getByRole('button', { name: 'Отказ' }).click();
  expect((await api(`/admin/api/recipes/${slug}`)).status === 200, '„Отказ“ не трие рецептата');
  await page.getByRole('button', { name: 'Изтрий рецептата' }).click();
  await dlg().getByRole('button', { name: 'Премести в кошчето' }).click();
  await sleep(2000);
  expect((await api(`/admin/api/recipes/${slug}`)).status === 404, 'рецептата вече не е сред активните');
  await go('/admin/recipes/trash');
  const card = page.locator(`.tcard[data-slug="${slug}"]`);
  expect(await card.count() === 1, 'рецептата е в кошчето');
  await card.locator('[data-rt="purge"]').click();
  await dlg().locator('input').fill('грешно заглавие');
  await yes(); await sleep(1500);
  await go('/admin/recipes/trash');
  expect(await page.locator(`.tcard[data-slug="${slug}"]`).count() === 1, 'грешно потвърждение не изтрива окончателно');
  await page.locator(`.tcard[data-slug="${slug}"] [data-rt="purge"]`).click();
  expect((await dlg().innerText()).includes(slug), 'диалогът казва кой адрес да се въведе');
  await dlg().locator('input').fill(slug);
  await yes();
  expect(await toast(/Изтрита окончателно/), 'окончателното изтриване потвърждава');
  await sleep(2000); await go('/admin/recipes/trash');
  expect(await page.locator(`.tcard[data-slug="${slug}"]`).count() === 0, 'окончателно изтритата рецепта я няма в кошчето');
});

await section('02 окончателно изтриване на снимка от кошчето', async () => {
  const slug = 'qa-recipe-a';
  await go(`/admin/recipes/${slug}/edit`);
  const n = (await api(`/admin/api/recipes/${slug}/photos`)).data.items.length;
  await page.getByRole('checkbox', { name: `Избери снимка ${n}`, exact: true }).check();
  await page.getByRole('toolbar', { name: 'Действия с избраните снимки' }).getByRole('button', { name: '🗑 Изтрий избраните' }).click();
  if (await dlg().waitFor({ timeout: 2000 }).then(() => true, () => false)) await yes();
  await sleep(2500);
  await go('/admin/media/trash');
  const total = await page.locator('#trash-grid > li').count();
  expect(total >= 1, `изтритата снимка е в кошчето (${total})`);
  await page.locator('#trash-q').fill('няма-такава-рецепта');
  await sleep(500);
  expect(await page.locator('#trash-grid > li:visible').count() === 0, 'търсенето в кошчето скрива несъвпадащите');
  await page.locator('#trash-q').fill(slug);
  await sleep(500);
  const mine = await page.locator('#trash-grid > li:visible').count();
  expect(mine >= 1, `търсенето показва снимките на рецептата (${mine})`);
  await page.locator('#trash-grid > li:visible input[type=checkbox]').first().check();
  await page.locator('#trash-purge').click();
  await yes(); await sleep(2500);
  await go('/admin/media/trash');
  expect(await page.locator('#trash-grid > li').count() === total - 1, `„Изтрий окончателно“ маха точно една снимка (${total} → ${await page.locator('#trash-grid > li').count()})`);
});

await section('03 връщане на ревизия от редактора', async () => {
  const slug = 'qa-recipe-c';
  await go(`/admin/recipes/${slug}/edit`);
  const before = (await api(`/admin/api/recipes/${slug}`)).data.data.title;
  await page.getByLabel('Заглавие (на български)').fill(`Временно заглавие ${RUN}`);
  await page.click('#save-btn');
  expect(await toast(/Запазено/), 'промяната е записана');
  await sleep(1500);
  await page.locator('#revpanel [data-restore]').first().click();
  await dlg().getByRole('button', { name: 'Върни' }).click();
  await sleep(2500);
  await go(`/admin/recipes/${slug}/edit`);
  const after = (await api(`/admin/api/recipes/${slug}`)).data.data.title;
  expect(after === before && await page.getByLabel('Заглавие (на български)').inputValue() === before, `„Върни“ възстановява предишното заглавие („${after}“)`);
});

await section('04 изглед на галерията', async () => {
  await go('/admin/recipes/qa-recipe-a/edit');
  const size = page.getByRole('combobox', { name: 'Размер на снимките' }), fit = page.getByRole('combobox', { name: 'Изрязване на миниатюрите' });
  const card = page.locator('.vgal .vcard').first();
  await size.selectOption('s'); await sleep(400);
  const small = (await card.boundingBox()).width;
  await size.selectOption('l'); await sleep(400);
  const large = (await card.boundingBox()).width;
  expect(large > small, `„Размер“ променя картите (${Math.round(small)} → ${Math.round(large)} px)`);
  const objectFit = () => page.locator('.vgal .vcard img').first().evaluate((i) => getComputedStyle(i).objectFit);
  await fit.selectOption('cover'); await sleep(300);
  const cover = await objectFit();
  await fit.selectOption('contain'); await sleep(300);
  expect(cover === 'cover' && await objectFit() === 'contain', '„Миниатюри“ сменя начина на изрязване');
  await go('/admin/recipes/qa-recipe-a/edit');
  expect(await page.getByRole('combobox', { name: 'Размер на снимките' }).inputValue() === 'l', 'изборът на размер се помни след презареждане');
});

await section('05 умишлен дубликат', async () => {
  const png = makePng(1000, 700, 9100 + Number(RUN));
  for (const slug of ['qa-recipe-a', 'qa-recipe-c']) {
    await go(`/admin/recipes/${slug}/edit`);
    await page.getByLabel('Позволи и вече качени (дублирани) снимки').check();
    await page.setInputFiles('#file-input', { name: `dup-${RUN}.png`, mimeType: 'image/png', buffer: png });
    await page.click('#upl-go');
    await sleep(5000);
  }
  await go('/admin/duplicates');
  await page.locator('[data-dup-scan]').click();
  expect(await toast(/Сканирането приключи/, 60000), 'сканирането приключва');
  await sleep(2500); await go('/admin/duplicates');
  const keep = page.getByRole('button', { name: 'Запази и двете (умишлен дубликат)' });
  const k = await keep.count();
  expect(k >= 1, `има намерен дубликат (${k})`);
  await keep.first().click();
  if (await dlg().waitFor({ timeout: 1500 }).then(() => true, () => false)) await yes();
  await sleep(2000); await go('/admin/duplicates');
  const back = page.getByRole('button', { name: 'Върни за преглед' });
  expect(await back.count() === 1 && await keep.count() === k - 1, '„Запази и двете“ се записва');
  await back.first().click();
  await sleep(2000); await go('/admin/duplicates');
  expect(await keep.count() === k, '„Върни за преглед“ връща групата');
});

await section('06 публикуване два пъти и връщане на предишна версия', async () => {
  const publish = async () => {
    await go('/admin/publish');
    const before = await page.locator('main table').first().locator('tbody tr').count();
    await page.locator('[data-publish-start]').click();
    if (await dlg().waitFor({ timeout: 1500 }).then(() => true, () => false)) await yes();
    for (let i = 0; i < 90; i++) {
      await sleep(2000);
      await go('/admin/publish');
      if (await page.locator('main table').first().locator('tbody tr').count() > before && !(await page.locator('[data-publish-start]').isDisabled())) return true;
    }
    return false;
  };
  expect(await publish(), 'първо публикуване създава версия');
  expect(await publish(), 'второ публикуване създава още една версия');
  await go('/admin/publish');
  const current = () => page.locator('tr', { has: page.locator('.badge', { hasText: 'Текуща' }) }).first().locator('strong').first().innerText();
  const now = await current();
  const rollback = page.locator('[data-api="/admin/api/publish/rollback"]').first();
  const target = JSON.parse(await rollback.getAttribute('data-body')).id;
  await rollback.click();
  await dlg().getByRole('button', { name: 'Отказ' }).click();
  await go('/admin/publish');
  expect(await current() === now, '„Отказ“ не сменя версията');
  await page.locator('[data-api="/admin/api/publish/rollback"]').first().click();
  await yes(); await sleep(3000);
  await go('/admin/publish');
  expect(await current() === target && target !== now, `връщането включва версия ${target}`);
});

await section('07 дублиране, модерация от таблото, копия, прекратяване на сесии', async () => {
  await go('/admin/recipes/qa-recipe-b/edit');
  await page.getByRole('button', { name: 'Дублирай', exact: true }).click();
  if (await dlg().waitFor({ timeout: 1500 }).then(() => true, () => false)) await yes();
  await page.waitForURL(/qa-recipe-b-[a-z0-9-]+\/edit/, { timeout: 15000 });
  const copy = page.url().match(/recipes\/([^/]+)\/edit/)[1];
  const d = (await api(`/admin/api/recipes/${copy}`)).data.data;
  expect(d.publication !== 'published' && d.title.includes('Тест'), `„Дублирай“ създава чернова (${copy})`);
  await go('/admin');
  const pending = page.locator('[data-api*="/comments/"][data-body*="approve"]');
  const n = await pending.count();
  expect(n >= 1, `таблото показва чакащи коментари (${n})`);
  await pending.first().click();
  if (await dlg().waitFor({ timeout: 1500 }).then(() => true, () => false)) await yes();
  await sleep(2000); await go('/admin');
  expect(await pending.count() === n - 1, `„Одобри“ от таблото намалява чакащите (${n} → ${await pending.count()})`);
  const backups = async () => { await go('/admin/backups'); return page.locator('main table tbody tr').count(); };
  const n0 = await backups();
  await go('/admin/settings');
  await page.getByRole('button', { name: 'Направи копие сега' }).click();
  await sleep(6000);
  const n1 = await backups();
  expect(n1 === n0 + 1, `„Направи копие сега“ създава ново копие (${n0} → ${n1})`);
  await go('/admin/backups');
  await page.getByLabel(/Оригинални снимки/).check();
  await page.getByRole('button', { name: 'Направи копие', exact: true }).click();
  await sleep(8000);
  const n2 = await backups();
  expect(n2 === n1 + 1, `копие с оригиналните снимки се създава (${n1} → ${n2})`);
  const other = await newPage(browser);
  await login(other.page);
  await go('/admin/settings');
  await page.getByRole('button', { name: 'Прекрати всички други сесии' }).click();
  if (await dlg().waitFor({ timeout: 1500 }).then(() => true, () => false)) await yes();
  await sleep(2000);
  await other.page.goto(BASE + '/admin/recipes', { waitUntil: 'load' });
  expect(other.page.url().includes('/admin/login'), 'другата сесия е прекратена');
  await go('/admin/recipes');
  expect(!page.url().includes('/admin/login'), 'текущата сесия остава');
  await other.ctx.close();
});

expectApiErrors([/^422 POST \/admin\/api\/recipe-trash\/purge$/, /^400 POST \/admin\/api\/recipe-trash\/purge$/, /^404 GET \/admin\/api\/recipes\/qa-one-photo$/]);
const bad = page.problems.filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy|Failed to load resource/i.test(p));
expect(bad.length === 0, 'няма неочаквани грешки в конзолата' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
const failed = summary(`Разрушителни и редки действия, изпълнение ${RUN}`);
fs.writeFileSync(`${OUT}/ds-run${RUN}.json`, JSON.stringify({ failed }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
