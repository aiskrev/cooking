// Сценарий A (§29): нова рецепта на български → 10 снимки → подредба, заглавна, герой → запис и презареждане → английски превод →
// потвърждаване на остарял превод → преглед → публикуване → проверка на публичните BG и EN страници. Само срещу ИЗОЛИРАНАТА среда.
import fs from 'node:fs';
import { launch, newPage, login, expect, summary, BASE, makePng, publishAndWait, expectApiErrors } from './lib.mjs';

const SITE = process.env.SITE || 'http://host.docker.internal:3101';
const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const SLUG = `qa-desetsnimki-${RUN}-${Date.now().toString(36).slice(-5)}`;
const TITLE = `Яхния с десет снимки ${SLUG.slice(-5)}`;
const TITLE_EN = `Ten photo stew ${SLUG.slice(-5)}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const site = (u) => fetch(SITE + u, { redirect: 'manual' }).then(async (r) => ({ status: r.status, html: await r.text() })).catch(() => ({ status: 0, html: '' }));

const browser = await launch();
const { ctx, page } = await newPage(browser);
const shot = (n) => page.screenshot({ path: `${OUT}/a-r${RUN}-${n}.png`, fullPage: true }).catch(() => {});
const dlg = () => page.locator('dialog[open]');
const data = () => page.evaluate(async (s) => (await (await fetch(`/admin/api/recipes/${s}`)).json()), SLUG);
const model = () => page.evaluate(async (s) => (await (await fetch(`/admin/api/recipes/${s}/photos`)).json()), SLUG);
const order = async () => (await model()).items.map((i) => i.file);
const gallerySaved = () => page.locator('.gal-save[data-state="saved"]').waitFor({ timeout: 10000 });
const toast = (re) => page.locator('.toast:not([hidden])', { hasText: re }).first().waitFor({ timeout: 15000 });
const openEdit = async () => { await page.goto(`${BASE}/admin/recipes/${SLUG}/edit`, { waitUntil: 'load' }); await page.waitForSelector('#save-btn'); await page.waitForTimeout(500); };
const save = async () => { await page.click('#save-btn'); await toast(/Запазено/); };
const publishSite = async () => { await page.goto(BASE + '/admin/publish', { waitUntil: 'load' }); const j = await publishAndWait(page); if (j.status !== 'succeeded') console.log('    публикуване:', j.status, j.error || ''); return j.status === 'succeeded'; };

try {
  await login(page);
  console.log('— нова рецепта');
  await page.goto(BASE + '/admin/recipes/new', { waitUntil: 'load' });
  await page.getByLabel('Заглавие (на български)').fill(TITLE);
  await page.getByLabel('Адрес (slug)').fill(SLUG);
  await page.getByLabel('Кратко описание (до 240 знака)').fill('Яхния за проверка на пълния път от чернова до публичен сайт.');
  await page.getByLabel('Въведение').fill('Въведение на яхнията. Второ изречение.');
  await page.getByLabel('Категория (вид ястие)').fill('Супи');
  await page.getByLabel('Подготовка (мин)').fill('20');
  await page.getByLabel('Готвене (мин)').fill('40');
  await page.getByLabel('Порции').fill('4');
  if (!(await page.getByLabel('Количество').count())) await page.locator('button', { hasText: '+ Нова група съставки' }).click();
  await page.getByLabel('Количество').first().fill('300');
  await page.getByLabel('Мерна единица').first().fill('г');
  await page.getByLabel('Име на съставката').first().fill('картофи');
  if (!(await page.getByLabel('Какво се прави').count())) await page.locator('[data-add-step]').click();
  await page.getByLabel('Какво се прави').first().fill('Нарежете картофите на кубчета.');
  await page.locator('[data-add-step]').click();
  await page.getByLabel('Какво се прави').nth(1).fill('Варете на тих огън до омекване.');
  await page.click('#save-btn');
  await page.waitForURL(new RegExp(`/admin/recipes/${SLUG}/edit`), { timeout: 15000 });
  await page.waitForSelector('#save-btn');
  expect((await data()).data.publication === 'draft', 'черновата е създадена');

  console.log('— десет снимки');
  const seed = 7000 + Number(RUN) * 100;
  await page.setInputFiles('#file-input', Array.from({ length: 10 }, (_, i) => ({ name: `kadar-${String(i + 1).padStart(2, '0')}.png`, mimeType: 'image/png', buffer: makePng(1200, 800, seed + i) })));
  await page.click('#upl-go');
  await page.locator('.vgal .vcard').nth(9).waitFor({ timeout: 90000 });
  await sleep(1500);
  const initial = await order();
  expect(initial.length === 10 && new Set(initial).size === 10, `качени са точно 10 различни снимки (${initial.length})`);

  console.log('— подредба, заглавна, герой');
  await page.getByRole('button', { name: 'Още действия за снимка 10' }).click();
  await page.getByRole('menuitem', { name: '⇤ Премести в началото' }).click();
  await gallerySaved(); await sleep(800);
  const reordered = await order();
  expect(reordered[0] === initial[9] && reordered[1] === initial[0], 'снимка 10 е преместена първа и редът е на сървъра');
  await page.getByRole('button', { name: 'Направи снимка 3 заглавна' }).click();
  await sleep(1500);
  const cover = reordered[2];
  expect((await data()).data.cover === cover, 'третата снимка е заглавна');
  await page.getByRole('button', { name: 'Още действия за снимка 5' }).click();
  await page.getByRole('menuitem', { name: 'Покажи като герой (горе на страницата)' }).click();
  await sleep(1500);
  const hero = reordered[4];
  expect((await data()).data.hero === hero, 'петата снимка е герой');

  console.log('— описания, запис и презареждане');
  await openEdit();
  await page.locator('#photo-details > summary').click();
  const alts = page.getByLabel(/Описание на снимката/);
  expect((await alts.count()) === 10, `има поле за описание за всяка снимка (${await alts.count()})`);
  for (let i = 0; i < await alts.count(); i++) await alts.nth(i).fill(`Кадър номер ${i + 1} от яхнията`);
  await save();
  await openEdit();
  let d = (await data()).data;
  expect(JSON.stringify(await order()) === JSON.stringify(reordered), 'след презареждане редът на снимките е същият');
  expect(d.cover === cover && d.hero === hero, 'след презареждане заглавната и героят са същите');
  expect(reordered.every((f) => /Кадър номер \d+/.test(d.photos[f]?.alt || '')), 'всички 10 описания са записани');

  console.log('— английски превод');
  await page.goto(`${BASE}/admin/recipes/${SLUG}/translation`, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Създай чернова на превода' }).click();
  await page.locator('#tr-status').waitFor();
  const fields = page.locator('#translation-root .tr-dst input, #translation-root .tr-dst textarea');
  const n = await fields.count();
  for (let i = 0; i < n; i++) await fields.nth(i).fill(i === 0 ? TITLE_EN : `English text number ${i}.`);
  await page.locator('#tr-status').selectOption('published');
  await page.locator('#tr-reviewed').check();
  await page.getByRole('button', { name: 'Запази превода' }).click();
  await toast(/Преводът е запазен/);
  await page.reload({ waitUntil: 'load' });
  await page.locator('#tr-status').waitFor();
  expect((await fields.first().inputValue()) === TITLE_EN && (await page.locator('#tr-status').inputValue()) === 'published', `преводът (${n} полета) и статусът са записани`);

  console.log('— остарял превод и потвърждаване');
  await openEdit();
  await page.getByLabel('Въведение').fill('Въведение, променено след превода. Второ изречение.');
  await save();
  await page.goto(`${BASE}/admin/recipes/${SLUG}/translation`, { waitUntil: 'load' });
  const approve = page.getByRole('button', { name: 'Преводът е актуален' });
  await approve.waitFor({ timeout: 8000 });
  expect(/Преводът може да е остарял/.test(await page.locator('#translation-root').innerText()), 'след промяна на оригинала преводът е отбелязан като остарял');
  await approve.click();
  await dlg().getByRole('button', { name: 'Да, актуален е' }).click();
  await toast(/актуален/);
  await sleep(500);
  expect((await approve.count()) === 0, 'потвърждаването маха отбелязването');

  console.log('— преглед');
  for (const [lang, q, needle] of [['BG', '', TITLE], ['EN', '?lang=en', TITLE_EN]]) {
    const p = await ctx.newPage();
    const res = await p.goto(`${BASE}/admin/recipes/${SLUG}/preview${q}`, { waitUntil: 'load' });
    expect(res.status() === 200 && (await p.locator('body').innerText()).includes(needle), `прегледът на ${lang} показва записаното`);
    await p.close();
  }
  expect((await site(`/bg/recepti/${SLUG}/`)).status === 404, 'черновата не е публична');

  console.log('— публикуване');
  await openEdit();
  await page.getByRole('button', { name: 'Публикувай рецептата' }).click();
  await toast(/маркирана като публикувана/);
  if (await dlg().waitFor({ timeout: 3000 }).then(() => true, () => false)) await dlg().getByRole('button', { name: 'Отказ' }).click();
  expect((await data()).data.publication === 'published', 'рецептата е маркирана за публикуване');
  expect(await publishSite(), 'публикуването на сайта е успешно');
  const bg = await site(`/bg/recepti/${SLUG}/`);
  expect(bg.status === 200 && bg.html.includes(TITLE) && bg.html.includes('променено след превода'), `BG страницата е публична с последния текст (${bg.status})`);
  expect(Array.from({ length: 10 }, (_, i) => `Кадър номер ${i + 1} от яхнията`).every((a) => bg.html.includes(a)), 'BG страницата съдържа всичките 10 снимки с описанията им');
  const listEn = await page.evaluate(async (s) => (await (await fetch(`/admin/api/recipes/${s}/translation`)).json()), SLUG);
  const enSlug = listEn.translation?.meta?.slug || listEn.translation?.payload?.slug || SLUG;
  let en = await site(`/en/recipes/${enSlug}/`);
  if (en.status !== 200) { const index = await site('/en/recipes/'); const m = [...index.html.matchAll(/href="(\/en\/recipes\/[^"#?]+)"/g)].map((x) => x[1]).find((u) => u.includes(SLUG.slice(-5))); if (m) en = await site(m); }
  expect(en.status === 200 && en.html.includes(TITLE_EN), `EN страницата е публична (${en.status})`);
  expect((en.html.match(/English text number \d+\./g) || []).length >= 10, 'EN страницата показва преведените текстове');

  const bad = page.problems.filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy|Failed to load resource/i.test(p));
  expect(bad.length === 0, 'няма неочаквани грешки в конзолата' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
} catch (e) { expect(false, 'неочаквана грешка: ' + (e.stack || e).toString().split('\n').slice(0, 4).join(' ')); await shot('error'); }
expectApiErrors([]);
const failed = summary(`Сценарий A, изпълнение ${RUN}`);
fs.writeFileSync(`${OUT}/a-run${RUN}.json`, JSON.stringify({ slug: SLUG, failed }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
