// Браузърен приемен тест за довършването на v5: §26 преглед и подреждане преди качване, §19 връщане от кошчето в друга
// рецепта, §23 режим „разказ“, §29 библиотеката (изглед, филтри, групово копиране между рецепти).
// Пуска се само в изолираната среда от run-v5-completion.sh. Не отпечатва данни за вход.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { BASE, launch, newPage, login, expect, summary, results, makePng } from './lib.mjs';

const SLUG = 'test-priemen-test', OTHER = 'test-vtora-retsepta';
const OUT = process.env.OUT || '/tmp';
const RUN = process.env.RUN || '1';
const t0 = Date.now();
const shot = (page, name) => page.screenshot({ path: `${OUT}/v5c-run${RUN}-${name}.png`, fullPage: false }).catch(() => {});
const sha8 = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
const serverOrder = (page, slug) => page.evaluate(async (s) => (await (await fetch(`/admin/api/recipes/${s}/photos`)).json()).items.map((i) => i.file), slug);
const serverRecipe = (page, slug) => page.evaluate(async (s) => (await (await fetch(`/admin/api/recipes/${s}`)).json()), slug);
const apiPost = (page, url, body, method = 'POST') => page.evaluate(async ({ url, body, method }) => {
  const r = await fetch(url, { method, headers: { 'content-type': 'application/json', 'x-csrf-token': document.querySelector('meta[name="csrf-token"]').content }, body: JSON.stringify(body) });
  return { status: r.status, data: await r.json().catch(() => null) };
}, { url, body, method });
const stageNames = (page) => page.$$eval('#upl-stage .upl-item', (xs) => xs.map((x) => x.dataset.name));

const browser = await launch();
try {
  const { ctx, page } = await newPage(browser);
  await login(page);

  // ---------- §26 преглед и подреждане преди качване ----------
  await page.goto(`${BASE}/admin/recipes/${SLUG}/edit`, { waitUntil: 'load' });
  await page.waitForSelector('#file-input', { state: 'attached', timeout: 10000 });
  const before = await serverOrder(page, SLUG);
  const bufs = { '10.png': makePng(320, 240, 101 + Number(RUN)), '02.png': makePng(320, 240, 202 + Number(RUN)), '01.png': makePng(320, 240, 303 + Number(RUN)) };
  await page.setInputFiles('#file-input', Object.entries(bufs).map(([name, buffer]) => ({ name, mimeType: 'image/png', buffer })));
  await page.waitForSelector('#upl-stage', { timeout: 5000 });
  expect(JSON.stringify(await stageNames(page)) === JSON.stringify(['01.png', '02.png', '10.png']), '§26 по подразбиране – естествен ред 01, 02, 10 (не 01, 10, 02)');
  expect((await serverOrder(page, SLUG)).length === before.length, '§26 нищо не е качено преди потвърждението');
  await page.selectOption('#upl-sort', 'picked');
  expect(JSON.stringify(await stageNames(page)) === JSON.stringify(['10.png', '02.png', '01.png']), '§26 „Ред на избиране“ показва реда, в който са избрани файловете');
  await page.selectOption('#upl-sort', 'name');
  expect(JSON.stringify(await stageNames(page)) === JSON.stringify(['01.png', '02.png', '10.png']), '§26 „По име“');
  await page.selectOption('#upl-sort', 'picked');
  await page.click('button[aria-label="Нагоре: 01.png"]');
  expect(JSON.stringify(await stageNames(page)) === JSON.stringify(['10.png', '01.png', '02.png']), '§26 ръчно преместване нагоре');
  expect(await page.$eval('#upl-sort', (s) => s.value) === 'manual', '§26 ръчната промяна превключва на „Ръчно“');
  await page.click('button[aria-label="Махни от качването: 02.png"]');
  expect(JSON.stringify(await stageNames(page)) === JSON.stringify(['10.png', '01.png']), '§26 файл може да се махне преди качване');
  await shot(page, '26-stage');
  // „Откажи“ не качва нищо
  await page.click('#upl-cancel');
  expect(!(await page.$('#upl-stage')) && (await serverOrder(page, SLUG)).length === before.length, '§26 „Откажи“ не качва нищо');
  // отново – и качване
  await page.setInputFiles('#file-input', Object.entries(bufs).map(([name, buffer]) => ({ name, mimeType: 'image/png', buffer })));
  await page.waitForSelector('#upl-stage');
  await page.selectOption('#upl-sort', 'picked');
  await page.click('button[aria-label="Нагоре: 01.png"]');
  await page.click('button[aria-label="Махни от качването: 02.png"]');
  await page.click('#upl-go');
  await page.waitForFunction(() => /Готово: \d+ от \d+/.test(document.querySelector('#upl-batch')?.textContent || ''), null, { timeout: 20000 });
  const after = await serverOrder(page, SLUG);
  const added = after.filter((f) => !before.includes(f));
  expect(added.length === 2, `§26 качени са точно 2 снимки (${added.length})`);
  expect(added[0]?.includes(sha8(bufs['10.png'])) && added[1]?.includes(sha8(bufs['01.png'])), '§26 галерията получава снимките в реда, зададен от собственика (10, после 01)');
  expect(JSON.stringify(after.slice(0, before.length)) === JSON.stringify(before), '§26 съществуващите снимки не са разместени');
  // дубликат: същото съдържание се отхвърля и има бутон „Опитай отново“
  await page.setInputFiles('#file-input', [{ name: '01.png', mimeType: 'image/png', buffer: bufs['01.png'] }]);
  await page.waitForSelector('#upl-stage');
  await page.click('#upl-go');
  await page.waitForFunction(() => /Готово: 0 от 1/.test(document.querySelector('#upl-batch')?.textContent || ''), null, { timeout: 20000 });
  expect(!!(await page.$('#upl-retry')), '§26 отхвърлен файл (дубликат) – статус по файл и „Опитай отново“');
  expect((await serverOrder(page, SLUG)).length === after.length, '§26 дубликатът не е качен тихо');

  // ---------- §19 връщане от кошчето в друга рецепта ----------
  const victim = after[0];
  const rec0 = await serverRecipe(page, SLUG);
  const tr = await apiPost(page, `/admin/api/recipes/${SLUG}/photos/trash`, { files: [victim], expectedMtime: rec0.mtime });
  expect(tr.status === 200, '§19 снимка е преместена в кошчето');
  const otherBefore = await serverOrder(page, OTHER);
  await page.goto(`${BASE}/admin/media/trash`, { waitUntil: 'load' });
  await page.fill('#trash-q', victim.slice(0, 12));
  const cardSel = '.tcard:not([hidden]) .tchk';
  await page.locator(cardSel).first().check();
  expect(await page.locator('#trash-restore-other').isDisabled(), '§19 бутонът е неактивен без избрана рецепта');
  await page.fill('#trash-target', 'nyama-takava-retsepta');
  expect(await page.locator('#trash-restore-other').isDisabled(), '§19 бутонът е неактивен при непозната рецепта');
  await page.fill('#trash-target', OTHER);
  expect(!(await page.locator('#trash-restore-other').isDisabled()), '§19 бутонът е активен при избрана снимка и позната рецепта');
  await shot(page, '19-trash');
  await Promise.all([page.waitForLoadState('load'), page.click('#trash-restore-other')]);
  await page.waitForTimeout(1200);
  const otherAfter = await serverOrder(page, OTHER);
  expect(otherAfter.length === otherBefore.length + 1 && otherAfter.at(-1) === victim, '§19 снимката е последна в другата рецепта');
  expect(!(await serverOrder(page, SLUG)).includes(victim), '§19 не е върната в старата рецепта');
  const otherRec = await serverRecipe(page, OTHER);
  expect(otherRec.data?.photos?.[victim]?.alt?.length >= 5, '§19 описанието е пренесено');

  // ---------- §23 режим „разказ“ ----------
  await page.goto(`${BASE}/admin/recipes/${SLUG}/edit`, { waitUntil: 'load' });
  expect(!!(await page.$('#story-link')), '§23 от редактора има връзка към „Разказ в снимки“');
  await page.goto(`${BASE}/admin/recipes/${SLUG}/story`, { waitUntil: 'load' });
  await page.waitForSelector('.story-row', { timeout: 10000 });
  const rows = await page.locator('.story-row').count();
  expect(rows === (await serverOrder(page, SLUG)).length, `§23 поредицата показва всички снимки в реда на галерията (${rows})`);
  expect((await page.locator('.story-row .story-no').first().innerText()).trim() === '01', '§23 номерацията започва от 01');
  await page.fill('#st-stage-1', 'Продукти');
  await page.fill('#st-cap-1', 'Всичко, което ни трябва');
  await page.fill('#st-alt-1', 'Продуктите, подредени на дъската');
  await page.selectOption('#st-step-1', '1');
  await page.fill('#st-stage-2', 'Поднасяне');
  expect((await page.locator('.story-row').first().locator('.story-title').innerText()) === 'Продукти', '§23 заглавието на етапа се вижда веднага');
  await page.click('#story-save');
  await page.waitForFunction(() => /Разказът е запазен/.test(document.querySelector('.toast')?.textContent || ''), null, { timeout: 8000 });
  const sr = await serverRecipe(page, SLUG);
  const first = (await serverOrder(page, SLUG))[0];
  expect(sr.data.photos[first].stage === 'Продукти' && sr.data.photos[first].caption === 'Всичко, което ни трябва', '§23 етапът и подписът са записани');
  expect(sr.data.steps[0].photo === first, '§23 снимката е свързана със стъпка 1');
  expect(sr.data.steps[0].text === rec0.data.steps[0].text, '§23 текстът на стъпката не е променен');
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.story-row');
  expect(await page.inputValue('#st-stage-1') === 'Продукти' && await page.inputValue('#st-stage-2') === 'Поднасяне', '§23 стойностите остават след презареждане');
  await shot(page, '23-story');

  // ---------- §29 библиотеката ----------
  await page.goto(`${BASE}/admin/media/library`, { waitUntil: 'load' });
  expect(!!(await page.$('.lib-grid')), '§29 изглед „Мрежа“');
  expect((await page.locator('.lib-card').count()) >= 3, '§29 снимките се показват');
  expect(!!(await page.$('select[name=cuisine]')) && !!(await page.$('select[name=since]')) && !!(await page.$('select[name=sort]')), '§29 филтри по кухня, дата и подредба');
  const det = page.locator('.lib-card .lib-details').first();
  expect(!(await det.evaluate((d) => d.open)), '§29 техническите данни са скрити по подразбиране');
  await det.locator('summary').click();
  expect(await det.evaluate((d) => d.open) && /Размер/.test(await det.innerText()), '§29 техническите данни се разгъват при нужда');
  await page.click('.lib-views a:has-text("Списък")'); await page.waitForLoadState('load');
  expect(!!(await page.$('table.lib-table')), '§29 изглед „Списък“');
  await page.selectOption('select[name=flag]', 'step'); await Promise.all([page.waitForLoadState('load'), page.click('.lib-filters button[type=submit]')]);
  expect(new URL(page.url()).searchParams.get('view') === 'list' && (await page.locator('table.lib-table tbody tr').count()) >= 1, '§29 филтърът пази изгледа и намира снимката към стъпка');
  await page.goto(`${BASE}/admin/media/library?q=${OTHER}`, { waitUntil: 'load' });
  const otherN = (await serverOrder(page, OTHER)).length, mainN = (await serverOrder(page, SLUG)).length;
  await page.locator('.lib-chk').first().check();
  await page.fill('#lib-target', SLUG);
  expect(!(await page.locator('#lib-copy').isDisabled()), '§29 групова лента: „Копирай“ е активен');
  await shot(page, '29-library');
  await page.click('#lib-copy');
  await page.locator('dialog button:has-text("Копирай")').click();
  await page.waitForLoadState('load'); await page.waitForTimeout(1500);
  expect((await serverOrder(page, SLUG)).length === mainN + 1 && (await serverOrder(page, OTHER)).length === otherN, '§29 копиране между рецепти от библиотеката (оригиналът остава)');

  const env = /Cross-Origin-Opener-Policy|\/fonts\/|Failed to load resource: the server responded with a status of (404|409|422)|favicon/i;
  const probs = page.problems.filter((p) => !env.test(p));
  expect(probs.length === 0, `без грешки в конзолата (${probs.slice(0, 3).join(' | ')})`);
  await ctx.close();
} catch (e) {
  expect(false, 'тестът прекъсна: ' + e.message.split('\n')[0]);
} finally {
  await browser.close();
}
const failed = summary(`Довършване на v5, повторение ${RUN} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
fs.writeFileSync(`${OUT}/v5-completion-run${RUN}.json`, JSON.stringify({ run: RUN, at: new Date().toISOString(), ms: Date.now() - t0, results }, null, 2));
process.exit(failed ? 1 : 0);
