// V6 (§58): създаване на рецепта от нулата и редакция на всички основни полета в истински браузър: запис, опресняване и устойчивост, преглед,
// публикуване, промяна на вече публикувана рецепта (сайтът не се променя до ново публикуване). Само срещу ИЗОЛИРАНАТА среда (tools/qa/v6-env.sh).
import fs from 'node:fs';
import { launch, newPage, login, expect, summary, BASE, makePng } from './lib.mjs';

const SITE = process.env.SITE || 'http://host.docker.internal:3101';
const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const SLUG = `qa-nova-${RUN}-${Date.now().toString(36).slice(-5)}`;
const TITLE = `Нова тестова рецепта ${SLUG.slice(8)}`;
const status = async (u) => (await fetch(SITE + u, { redirect: 'manual' }).catch(() => ({ status: 0 }))).status;
const text = async (u) => (await fetch(SITE + u)).text();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 600000, step = 3000) { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(step); } return false; }

const browser = await launch();
const { ctx, page } = await newPage(browser);
const shot = (n) => page.screenshot({ path: `${OUT}/editor-r${RUN}-${n}.png`, fullPage: true }).catch(() => {});
const dlgBtn = (t) => page.locator('dialog[open] button', { hasText: t }).first();
const data = () => page.evaluate(async (s) => (await (await fetch(`/admin/api/recipes/${s}`)).json()), SLUG);
const save = async () => { await page.click('#save-btn'); await page.locator('.toast', { hasText: /Запазено/ }).first().waitFor({ timeout: 15000 }); };
async function publish() {
  await page.goto(BASE + '/admin/publish', { waitUntil: 'load' });
  await page.click('[data-publish-start]');
  await dlgBtn('Публикувай').click();
  await until(async () => /Готово –|Неуспешно/.test(await page.locator('[data-publish-stage]').innerText().catch(() => '')), 900000, 2000);
  return (await page.locator('[data-publish-stage]').innerText()).startsWith('Готово');
}

try {
  await login(page);
  // --- 1) нова рецепта ---
  await page.goto(BASE + '/admin/recipes/new', { waitUntil: 'load' });
  await page.getByLabel('Заглавие (на български)').fill(TITLE);
  await page.getByLabel('Адрес (slug)').fill(SLUG);
  await page.getByLabel('Кратко описание (до 240 знака)').fill('Кратко описание на тестовата рецепта за редактора.');
  await page.getByLabel('Въведение').fill('Въведение: две изречения за проверка на редактора. Второ изречение.');
  await page.getByLabel('Категория (вид ястие)').fill('Супи');
  await page.getByLabel('Подготовка (мин)').fill('15');
  await page.getByLabel('Готвене (мин)').fill('30');
  await page.getByLabel('Порции').fill('4');
  const amount = page.getByLabel('Количество').first();
  if (!(await amount.count())) await page.locator('button', { hasText: '+ Нова група съставки' }).click();
  await page.getByLabel('Количество').first().fill('500');
  await page.getByLabel('Мерна единица').first().fill('г');
  await page.getByLabel('Име на съставката').first().fill('домати');
  await page.locator('button', { hasText: '+ Съставка' }).first().click();
  await page.getByLabel('Количество').nth(1).fill('2');
  await page.getByLabel('Мерна единица').nth(1).fill('бр.');
  await page.getByLabel('Име на съставката').nth(1).fill('чушки');
  if (!(await page.getByLabel('Какво се прави').count())) await page.locator('[data-add-step]').click();
  await page.getByLabel('Какво се прави').first().fill('Нарежете доматите и чушките на ситно.');
  await page.locator('[data-add-step]').click();
  await page.getByLabel('Какво се прави').nth(1).fill('Гответе на тих огън тридесет минути.');
  await shot('new-filled');
  await page.click('#save-btn'); // при нова рецепта страницата се пренасочва веднага
  await page.waitForURL(new RegExp(`/admin/recipes/${SLUG}/edit`), { timeout: 15000 });
  await page.waitForSelector('#save-btn');
  expect((await page.getByLabel('Заглавие (на български)').inputValue()) === TITLE, 'нова чернова е създадена и редакторът я отваря');
  expect(!/(^|\n)null(\n|$)/.test(await page.locator('main').innerText()), 'в редактора няма изписано „null“');
  let d = (await data()).data;
  expect(d.publication === 'draft', 'новата рецепта е чернова');
  expect(d.title === TITLE && d.category === 'Супи' && String(d.prepTime) === '15' && String(d.cookTime) === '30' && String(d.servings) === '4', 'основните полета са записани');
  expect(d.ingredients?.[0]?.items?.map((i) => i.name).join(',') === 'домати,чушки' && d.steps?.length === 2, 'двете съставки и двете стъпки са записани в правилния ред');

  // --- 2) снимка ---
  await page.setInputFiles('#file-input', { name: 'nova.png', mimeType: 'image/png', buffer: makePng(1200, 800, 4200 + Number(RUN)) });
  await page.click('#upl-go');
  await page.waitForSelector('.vgal .vcard', { timeout: 30000 });
  expect((await page.locator('.vgal .vcard').count()) === 1, 'снимката е качена и се вижда в галерията');
  await sleep(1500);
  await page.locator('#photo-details > summary').click();
  await page.getByLabel(/Описание на снимката/).first().fill('Нарязани домати и чушки в тенджера');
  await save();
  expect(JSON.stringify((await data()).data.photos).includes('Нарязани домати'), 'описанието (alt) на снимката е записано');

  // --- 3) редакция на всички полета, опресняване ---
  await page.goto(`${BASE}/admin/recipes/${SLUG}/edit`, { waitUntil: 'load' });
  await page.waitForSelector('#save-btn');
  await page.getByLabel('Заглавие (на български)').fill(TITLE + ' – променена');
  await page.getByLabel('Въведение').fill('Променено въведение след опресняване. С второ изречение.');
  await page.getByLabel('Трудност').selectOption({ index: 1 });
  await page.getByLabel('Почивка (мин)').fill('10');
  await page.getByLabel('Порции').fill('6');
  await page.getByLabel('Име на съставката').nth(0).fill('узрели домати');
  await page.locator('[aria-label="Премести нагоре"]').nth(1).click();
  await page.getByLabel('Какво се прави').nth(1).fill('Гответе на тих огън четиридесет минути.');
  const tags = page.getByLabel('Етикети'); await tags.fill('празнично'); await tags.press('Enter');
  await save();
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#save-btn');
  expect((await page.getByLabel('Заглавие (на български)').inputValue()) === TITLE + ' – променена', 'след опресняване: заглавието е запазено');
  expect((await page.getByLabel('Порции').inputValue()) === '6' && (await page.getByLabel('Почивка (мин)').inputValue()) === '10', 'след опресняване: числовите полета са запазени');
  d = (await data()).data;
  const names = d.ingredients[0].items.map((i) => i.name).join(',');
  expect(names === 'чушки,узрели домати', `след опресняване: редът и имената на съставките са запазени (${names})`);
  expect(d.steps[1].text.includes('четиридесет') && d.tags.includes('празнично') && !!d.difficulty, 'след опресняване: стъпка, етикет и трудност са запазени');
  await shot('edited');

  // --- 4) преглед ---
  const [pv] = await Promise.all([ctx.waitForEvent('page'), page.locator('a.btn', { hasText: /^Преглед$/ }).first().click()]);
  await pv.waitForLoadState('load');
  expect((await pv.locator('body').innerText()).includes('узрели домати'), 'прегледът показва последно запазената версия');
  await pv.close();
  expect((await status(`/bg/recepti/${SLUG}/`)) === 404, 'черновата не е на публичния сайт');

  // --- 5) публикуване ---
  await page.goto(`${BASE}/admin/recipes?q=${SLUG}`, { waitUntil: 'load' });
  await page.locator(`.rc-chk[data-slug="${SLUG}"]`).check();
  await page.locator('[data-bulk="publish"]').click();
  await dlgBtn('Маркирай').click();
  await sleep(1500);
  const msg = await page.locator('.toast').allInnerTexts();
  await sleep(3500);
  d = (await data()).data;
  expect(d.publication === 'published', 'маркирана за публикуване' + (d.publication === 'published' ? '' : ': ' + msg.join(' | ')));
  expect(await publish(), 'публикуването е успешно');
  expect(await until(async () => (await status(`/bg/recepti/${SLUG}/`)) === 200, 60000), 'новата рецепта е на публичния сайт');
  expect((await text(`/bg/recepti/${SLUG}/`)).includes('узрели домати'), 'публичната страница показва записаното съдържание');

  // --- 6) промяна на публикувана рецепта ---
  await page.goto(`${BASE}/admin/recipes/${SLUG}/edit`, { waitUntil: 'load' });
  await page.waitForSelector('#save-btn');
  await page.getByLabel('Въведение').fill('Въведение, променено след публикуването на рецептата.');
  await save();
  expect(!(await text(`/bg/recepti/${SLUG}/`)).includes('променено след публикуването'), 'запазването не променя публичния сайт');
  expect(await publish(), 'повторното публикуване е успешно');
  expect(await until(async () => (await text(`/bg/recepti/${SLUG}/`)).includes('променено след публикуването'), 60000), 'след публикуване промяната е на сайта');
  const bad = page.problems.filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy/i.test(p));
  expect(bad.length === 0, 'няма неочаквани грешки в конзолата' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
} catch (e) { expect(false, 'неочаквана грешка: ' + (e.stack || e).toString().split('\n').slice(0, 4).join(' ')); await shot('error'); }
const failed = summary(`Редактор, повторение ${RUN}`);
fs.writeFileSync(`${OUT}/editor-run${RUN}.json`, JSON.stringify({ slug: SLUG, failed }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
