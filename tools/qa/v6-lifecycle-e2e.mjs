// V6: задължителен сценарий в истински браузър – изтриване на публикувана рецепта, публикуване, проверка на публичното премахване (BG/EN, карта на сайта,
// категория, списък, търсене, discovery), възстановяване като чернова, повторно публикуване и сравнение на съдържанието.
// Изпълнява се срещу ИЗОЛИРАНАТА среда (tools/qa/v6-env.sh): CMS на BASE, публичен сайт на SITE. Нищо от производствената среда не се докосва.
//   RUN=1 SLUG=qa-recipe-b node v6-lifecycle-e2e.mjs
import fs from 'node:fs';
import { launch, newPage, login, expect, summary, BASE } from './lib.mjs';

const SITE = process.env.SITE || 'http://host.docker.internal:3101';
const SLUG = process.env.SLUG || 'qa-recipe-b';
const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const CATEGORY_URL = process.env.CATEGORY_URL || '/bg/kategorii/mezeta-i-zakuski/';
const status = async (u) => (await fetch(SITE + u, { redirect: 'manual' }).catch(() => ({ status: 0 }))).status;
const text = async (u) => (await fetch(SITE + u)).text();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 600000, step = 4000) { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(step); } return false; }
const evidence = { run: RUN, slug: SLUG, steps: [] };
const note = (k, v) => evidence.steps.push({ k, v });

const browser = await launch();
const { ctx, page } = await newPage(browser);
const shot = (n) => page.screenshot({ path: `${OUT}/r${RUN}-${n}.png`, fullPage: true }).catch(() => {});
const dialogBtn = (t) => page.locator('dialog[open] button', { hasText: t }).first();

async function publish(label) {
  await page.goto(BASE + '/admin/publish', { waitUntil: 'load' });
  await page.click('[data-publish-start]');
  const msg = await page.locator('dialog[open] p').first().innerText();
  note(label + ': текст на потвърждението', msg);
  await dialogBtn('Публикувай').click();
  await page.waitForSelector('[data-publish-stage]');
  const t0 = Date.now();
  const done = await until(async () => /Готово|публикуван|успешно/i.test(await page.locator('[data-publish-stage]').innerText().catch(() => '')) || (await page.locator('[data-publish-stage]').innerText().catch(() => '')).includes('Неуспех'), 900000, 3000);
  const stage = await page.locator('[data-publish-stage]').innerText().catch(() => '');
  note(label + ': край на публикуването', `${stage} (${Math.round((Date.now() - t0) / 1000)} с)`);
  await shot('publish-' + label);
  return done && !/Неуспех|грешка/i.test(stage);
}
async function recipeData() { return page.evaluate(async (s) => { const r = await fetch(`/admin/api/recipes/${s}`); return r.ok ? r.json() : null; }, SLUG); }
const pick = (d) => d && JSON.stringify({ ingredients: d.data.ingredients, steps: d.data.steps, photos: d.data.photos, files: [...(d.files || [])].map((f) => f.file ?? f.name ?? f).sort(), body: d.body });

try {
  await login(page);
  expect(/\/admin\/?$/.test(page.url()), 'вход в администрацията');

  // --- изходно състояние ---
  expect((await status(`/bg/recepti/${SLUG}/`)) === 200 && (await status(`/en/recipes/${SLUG}/`)) === 200, `преди: BG и EN страницата на „${SLUG}“ са на сайта`);
  const before = pick(await recipeData()); expect(!!before, 'преди: прочетено съдържанието на рецептата (съставки, стъпки, снимки)');
  const beforePhotos = JSON.parse(before).files.length;

  // --- списък, търсене, изтриване ---
  await page.goto(`${BASE}/admin/recipes?q=${SLUG}`, { waitUntil: 'load' });
  expect((await page.locator(`.rc-actions[data-slug="${SLUG}"]`).count()) > 0, 'списъкът намира рецептата');
  await shot('list-before');
  await page.locator(`.rc-actions[data-slug="${SLUG}"] [data-act="trash"]`).click();
  const warn = await page.locator('dialog[open]').innerText();
  expect(/публикувана|сайта|кошче/i.test(warn), 'предупреждението описва последствията (публикувана рецепта, кошче)');
  note('предупреждение при изтриване', warn.replace(/\s+/g, ' ').slice(0, 400));
  await dialogBtn('Премести в кошчето').click();
  await page.waitForSelector('.toast', { timeout: 15000 });
  await sleep(3500);
  await page.goto(`${BASE}/admin/recipes?q=${SLUG}`, { waitUntil: 'load' });
  expect((await page.locator(`.rc-actions[data-slug="${SLUG}"]`).count()) === 0, 'след изтриване: рецептата не е в списъка');
  expect((await status(`/bg/recepti/${SLUG}/`)) === 200, 'преди публикуване: публичният сайт НЕ се променя (страницата още е налична)');

  // --- център за публикуване показва премахването ---
  await page.goto(BASE + '/admin/publish', { waitUntil: 'load' });
  const pubText = await page.locator('main').innerText();
  expect(/(Премахнати|Ще изчезнат|кошче)/i.test(pubText) && pubText.includes('Тест рецепта Б'), 'центърът за публикуване показва, че рецептата ще бъде премахната');
  await shot('publish-center-removal');

  // --- публикуване и проверка на публичното премахване ---
  const ok1 = await publish('изтриване'); expect(ok1, 'публикуването след изтриване завърши успешно');
  expect(await until(async () => (await status(`/bg/recepti/${SLUG}/`)) === 404, 120000, 3000), 'след публикуване: BG адресът връща 404');
  expect((await status(`/en/recipes/${SLUG}/`)) === 404, 'след публикуване: EN адресът връща 404');
  const sm = (await text('/sitemap-0.xml')); expect(!sm.includes(SLUG), 'картата на сайта не съдържа рецептата');
  for (const u of ['/bg/', '/en/', '/bg/recepti/', '/en/recipes/', CATEGORY_URL, '/bg/kategorii/', '/en/categories/', '/bg/discovery.json', '/bg/rss.xml']) {
    const s = await status(u); if (s !== 200) { note('пропуснат адрес (' + s + ')', u); continue; }
    expect(!(await text(u)).includes(SLUG), `„${u}“ не сочи към изтритата рецепта`);
  }
  const sp = await ctx.newPage();
  await sp.goto(SITE + '/bg/tursene/', { waitUntil: 'networkidle' });
  const box = sp.locator('input[type=search], input[type=text]').first();
  if (await box.count()) { await box.fill('Тест рецепта Б'); await sleep(2500); const links = await sp.$$eval('a[href*="/recepti/"]', (a) => a.map((x) => x.getAttribute('href'))); expect(!links.some((h) => h.includes(SLUG)), 'търсенето на сайта не връща изтритата рецепта'); } else note('търсене', 'полето за търсене не е намерено – НЕ Е ПРОВЕРЕНО');
  await sp.close();

  // --- кошче и възстановяване ---
  await page.goto(BASE + '/admin/recipes/trash', { waitUntil: 'load' });
  const row = page.locator(`[data-rt="restore"]`).first();
  expect((await page.locator('main').innerText()).includes('Тест рецепта Б'), 'кошчето съдържа изтритата рецепта');
  await shot('trash');
  await row.click();
  await page.waitForTimeout(500);
  const dlgText = await page.locator('dialog[open]').innerText().catch(() => '');
  if (dlgText) { note('диалог за възстановяване', dlgText.replace(/\s+/g, ' ').slice(0, 300)); await dialogBtn('Възстанови').click(); }
  await page.waitForTimeout(3500);
  await page.goto(`${BASE}/admin/recipes?q=${SLUG}`, { waitUntil: 'load' });
  expect((await page.locator(`.rc-actions[data-slug="${SLUG}"]`).count()) === 1, 'след възстановяване: рецептата е отново в списъка');
  const rowText = await page.locator('main table, main .rc-grid').first().innerText();
  expect(/чернова/i.test(rowText), 'възстановената рецепта е ЧЕРНОВА (не се публикува сама)');
  expect((await status(`/bg/recepti/${SLUG}/`)) === 404, 'възстановена, но още непубликувана: на сайта остава 404');
  const after = pick(await recipeData());
  expect(after === before, `съдържанието е идентично след възстановяване (съставки, стъпки, ${beforePhotos} снимки)`);

  // --- повторно публикуване ---
  await page.locator(`.rc-chk[data-slug="${SLUG}"]`).check();
  await page.locator('[data-bulk="publish"]').click();
  await dialogBtn('Маркирай').click();
  await page.waitForTimeout(3500);
  const ok2 = await publish('повторно'); expect(ok2, 'повторното публикуване завърши успешно');
  expect(await until(async () => (await status(`/bg/recepti/${SLUG}/`)) === 200, 120000, 3000), 'след повторно публикуване: BG адресът е 200');
  expect((await status(`/en/recipes/${SLUG}/`)) === 200, 'след повторно публикуване: EN адресът е 200');
  expect((await text('/sitemap-0.xml')).includes(SLUG), 'картата на сайта пак съдържа рецептата');
  expect(page.problems.filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy/i.test(p)).length === 0, 'няма неочаквани грешки в конзолата' + (page.problems.length ? ': ' + page.problems.slice(0, 3).join(' | ') : ''));
} catch (e) {
  expect(false, 'неочаквана грешка в сценария: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' '));
  await shot('error');
}
const failed = summary(`Жизнен цикъл, повторение ${RUN}`);
fs.writeFileSync(`${OUT}/lifecycle-run${RUN}.json`, JSON.stringify({ ...evidence, failed }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
