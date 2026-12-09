// V6: масови действия в истински браузър върху еднократните рецепти qa-disp-1..3 (виж v6-seed.mjs „extra“):
// публикуване, преместване (единично и масово – категория + кухня), сваляне от сайта, архивиране, масово изтриване, публикуване, проверка на 404,
// масово възстановяване от кошчето. Срещу ИЗОЛИРАНАТА среда (tools/qa/v6-env.sh).
import fs from 'node:fs';
import { launch, newPage, login, expect, summary, BASE } from './lib.mjs';

const SITE = process.env.SITE || 'http://host.docker.internal:3101';
const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const D = ['qa-disp-1', 'qa-disp-2', 'qa-disp-3'];
const status = async (u) => (await fetch(SITE + u, { redirect: 'manual' }).catch(() => ({ status: 0 }))).status;
const text = async (u) => (await fetch(SITE + u)).text();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 600000, step = 3000) { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(step); } return false; }
const evidence = { run: RUN, steps: [] }; const note = (k, v) => evidence.steps.push({ k, v });

const browser = await launch();
const { page } = await newPage(browser);
const shot = (n) => page.screenshot({ path: `${OUT}/bulk-r${RUN}-${n}.png`, fullPage: true }).catch(() => {});
const dlgBtn = (t) => page.locator('dialog[open] button', { hasText: t }).first();
const row = (s) => page.locator(`.rc-actions[data-slug="${s}"]`);
const rowText = async (s) => (await page.locator(`.rc-actions[data-slug="${s}"]`).first().evaluate((e) => (e.closest('tr, .rc-card') || e).innerText)).replace(/\s+/g, ' ');
const list = (q) => page.goto(`${BASE}/admin/recipes?q=${encodeURIComponent(q)}`, { waitUntil: 'load' });
const toast = async () => (await page.locator('.toast').allInnerTexts()).join(' | ');
async function publish(label) {
  await page.goto(BASE + '/admin/publish', { waitUntil: 'load' });
  await page.click('[data-publish-start]');
  note(label + ': потвърждение', (await page.locator('dialog[open] p').first().innerText()).slice(0, 400));
  await dlgBtn('Публикувай').click();
  const t0 = Date.now();
  await until(async () => { const s = await page.locator('[data-publish-stage]').innerText().catch(() => ''); return /Готово|публикуван|успешно|Неуспех|грешка/i.test(s); }, 900000);
  const s = await page.locator('[data-publish-stage]').innerText().catch(() => '');
  note(label + ': край', `${s} (${Math.round((Date.now() - t0) / 1000)} с)`);
  return !/Неуспех|грешка/i.test(s);
}

try {
  await login(page);
  // 1) изходно публикуване на трите (при повторение те са чернови след възстановяването: първо „Маркирай за публикуване“)
  if ((await status('/bg/recepti/qa-disp-1/')) !== 200) {
    await list('qa-disp'); await page.locator('#rc-all').check(); await page.locator('[data-bulk="publish"]').click(); await dlgBtn('Маркирай').click(); await page.waitForTimeout(4000);
  }
  await page.goto(BASE + '/admin/publish', { waitUntil: 'load' });
  const pend = await page.locator('main').innerText();
  if (D.some((s) => pend.includes(s) || pend.includes('Тест за масово изтриване'))) { expect(await publish('начално'), 'първоначално публикуване на трите еднократни рецепти'); }
  for (const s of D) expect(await until(async () => (await status(`/bg/recepti/${s}/`)) === 200, 60000), `${s} е публична`);

  // 2) единично преместване (категория + кухня) на qa-disp-1
  await list('qa-disp-1');
  const before = await page.evaluate(async () => { const r = await (await fetch('/admin/api/recipes/qa-disp-1')).json(); return JSON.stringify({ i: r.data.ingredients, s: r.data.steps, f: r.files.map((f) => f.file ?? f.name ?? f).sort() }); });
  await row('qa-disp-1').locator('[data-act="move"]').click();
  await page.fill('#mv-cat', 'Десерти'); await page.fill('#mv-cui', 'Японска');
  await dlgBtn('Премести').click(); await page.waitForTimeout(3500);
  await list('qa-disp-1');
  const t1 = await rowText('qa-disp-1');
  expect(/Десерти/.test(t1) && /Японска/.test(t1), 'единично преместване: категорията и кухнята са сменени в списъка');
  const after = await page.evaluate(async () => { const r = await (await fetch('/admin/api/recipes/qa-disp-1')).json(); return JSON.stringify({ i: r.data.ingredients, s: r.data.steps, f: r.files.map((f) => f.file ?? f.name ?? f).sort() }); });
  expect(before === after, 'единично преместване: съставки, стъпки и снимки са непроменени');
  { const c0 = await status('/bg/kategorii/desserti/'); expect((await status('/bg/recepti/qa-disp-1/')) === 200 && (c0 === 404 || !(await text('/bg/kategorii/desserti/')).includes('qa-disp-1')), 'преди публикуване публичният сайт не се променя (рецептата още е на старото място)'); }

  // 3) масово преместване на трите
  await list('qa-disp');
  for (const s of D) await page.locator(`.rc-chk[data-slug="${s}"]`).check();
  expect((await page.locator('#rc-count').innerText()).includes('3'), 'избрани са 3 рецепти (лента „Избрани: 3“)');
  await shot('selected');
  await page.locator('[data-bulk="move"]').click();
  await page.fill('#mv-cat', 'Мезета и закуски'); await page.fill('#mv-cui', 'Българска'); await page.check('#mv-add');
  await dlgBtn('Премести').click(); await page.waitForTimeout(4500);
  await list('qa-disp');
  for (const s of D) { const t = await rowText(s); expect(/Мезета и закуски/.test(t) && /Българска/.test(t), `масово преместване: ${s} е в „Мезета и закуски“ и има „Българска“`); }

  // 4) сваляне от сайта (2) и архивиране (3)
  await page.locator('.rc-chk[data-slug="qa-disp-2"]').check();
  await page.locator('[data-bulk="unpublish"]').click(); await dlgBtn('Премахни от сайта').click(); await page.waitForTimeout(3500);
  await list('qa-disp'); expect(/Премахната от сайта|чернова/i.test(await rowText('qa-disp-2')), 'qa-disp-2 е върната в чернова („Премахната от сайта · чака публикуване“)');
  await page.locator('.rc-chk[data-slug="qa-disp-3"]').check();
  await page.locator('[data-bulk="archive"]').click(); await dlgBtn('Архивирай').click(); await page.waitForTimeout(3500);
  await list('qa-disp'); expect(/архив/i.test(await rowText('qa-disp-3')), 'qa-disp-3 е архивирана');
  expect((await status('/bg/recepti/qa-disp-2/')) === 200 && (await status('/bg/recepti/qa-disp-3/')) === 200, 'преди публикуване: свалените/архивирани още са на сайта');
  expect(await publish('сваляне+архив'), 'публикуването след сваляне/архивиране успя');
  expect(await until(async () => (await status('/bg/recepti/qa-disp-2/')) === 404, 120000), 'qa-disp-2 (чернова) вече връща 404');
  expect((await status('/bg/recepti/qa-disp-3/')) === 404, 'qa-disp-3 (архив) връща 404');
  expect((await status('/bg/recepti/qa-disp-1/')) === 200, 'qa-disp-1 остава публична');
  const cat = await text('/bg/kategorii/mezeta-i-zakuski/'); expect(cat.includes('qa-disp-1') && !cat.includes('qa-disp-2'), 'категория „Мезета и закуски“: съдържа qa-disp-1, не съдържа свалената');
  const oldCat = await status('/bg/kategorii/osnovni-yastiya/'); if (oldCat === 200) expect(!(await text('/bg/kategorii/osnovni-yastiya/')).includes('qa-disp-1'), 'старата категория вече не съдържа преместената рецепта'); else note('стара категория', 'страницата вече не съществува (' + oldCat + ')');

  // 5) масово изтриване на трите, публикуване, 404
  await list('qa-disp');
  await page.locator('#rc-all').check();
  expect((await page.locator('#rc-count').innerText()).includes('3'), 'всички 3 са избрани');
  await page.locator('[data-bulk="trash"]').click();
  const w = await page.locator('dialog[open]').innerText(); note('масово изтриване: предупреждение', w.replace(/\s+/g, ' ').slice(0, 450));
  expect(/3 рецепти/.test(w) && /кошче/i.test(w), 'предупреждението назовава броя и кошчето');
  await dlgBtn(/Премести 3/).click(); await page.waitForTimeout(4500);
  await list('qa-disp'); expect((await page.locator('.rc-actions').count()) === 0, 'трите рецепти не са в списъка');
  expect(await publish('масово изтриване'), 'публикуването след масово изтриване успя');
  for (const s of D) { expect(await until(async () => (await status(`/bg/recepti/${s}/`)) === 404, 60000), `${s}: 404 след изтриване`); }
  expect(!(await text('/sitemap-0.xml')).includes('qa-disp'), 'картата на сайта не съдържа изтритите');

  // 6) масово възстановяване
  await page.goto(BASE + '/admin/recipes/trash', { waitUntil: 'load' });
  await page.locator('.tcard', { hasText: 'Тест за масово изтриване' }).locator('.rt-chk').evaluateAll((els) => els.forEach((e) => e.click()));
  expect((await page.locator('#rt-count').innerText()).includes('3'), 'в кошчето са избрани 3');
  await page.locator('#rt-restore').click(); await page.waitForTimeout(500);
  const d2 = await page.locator('dialog[open]').count(); if (d2) await dlgBtn(/Възстанови/).click();
  await page.waitForTimeout(4000);
  await list('qa-disp'); expect((await page.locator('.rc-actions').count()) === 3, 'трите са възстановени в списъка');
  for (const s of D) expect(/чернова/i.test(await rowText(s)), `${s} е възстановена като чернова`);
  await shot('restored');
} catch (e) { expect(false, 'неочаквана грешка: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' ')); await shot('error'); }
const failed = summary(`Масови действия, повторение ${RUN}`);
fs.writeFileSync(`${OUT}/bulk-run${RUN}.json`, JSON.stringify({ ...evidence, failed }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
