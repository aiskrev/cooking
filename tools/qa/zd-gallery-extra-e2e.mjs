// Контролите, които обходът не достига (лентата след избор на снимки и свитият панел с описания): всяка се натиска и се проверява на сървъра.
// Само срещу ИЗОЛИРАНАТА среда (v6-env.sh + zd-seed).
import fs from 'node:fs';
import { launch, newPage, login, expect, summary, BASE, makePng, expectApiErrors } from './lib.mjs';

const OUT = process.env.OUT || '/out';
const RUN = process.env.RUN || '1';
const SLUG = 'qa-recipe-b';
const DEST = 'qa-recipe-c';
const browser = await launch();
const { page } = await newPage(browser);
const shot = (n) => page.screenshot({ path: `${OUT}/gx-r${RUN}-${n}.png`, fullPage: true }).catch(() => {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dlg = () => page.locator('dialog[open]');
const api = (u) => page.evaluate(async (x) => (await (await fetch(x)).json()), u);
const order = async (s = SLUG) => (await api(`/admin/api/recipes/${s}/photos`)).items.map((i) => i.file);
const recipe = () => api(`/admin/api/recipes/${SLUG}`);
const settled = async () => { await page.locator('.gal-save[data-state="saved"]').waitFor({ timeout: 10000 }); await sleep(900); };
const open = async () => {
  await page.goto(`${BASE}/admin/recipes/${SLUG}/edit`, { waitUntil: 'load' });
  await page.waitForSelector('.vgal .vcard');
  await sleep(500);
  if (await dlg().count()) await dlg().getByRole('button', { name: 'Отказ' }).click();
};
const pick = async (...nums) => { for (const n of nums) await page.getByRole('checkbox', { name: `Избери снимка ${n}`, exact: true }).check(); };
const bar = (name) => page.getByRole('toolbar', { name: 'Действия с избраните снимки' }).getByRole('button', { name });
async function section(name, fn) {
  console.log(`— ${name}`);
  try { await fn(); } catch (e) { expect(false, `${name}: неочаквана грешка: ${String(e.message || e).split('\n')[0]}`); await shot('error-' + name.slice(0, 2)); }
}

await login(page);
await open();
if ((await order()).length < 6) {
  await page.setInputFiles('#file-input', Array.from({ length: 6 }, (_, i) => ({ name: `gx-${i}.png`, mimeType: 'image/png', buffer: makePng(1200, 800, 4100 + Number(RUN) * 20 + i) })));
  await page.click('#upl-go');
  await sleep(6000);
  await open();
}

await section('01 избор и преместване на група', async () => {
  let o = await order();
  await pick(2, 3); await bar('⇤ В началото').click(); await settled();
  let now = await order();
  expect(now[0] === o[1] && now[1] === o[2] && now[2] === o[0], '„В началото“ премества избраните и се записва');
  await bar('Премахни избора').click();
  expect(await page.locator('.vsel:checked').count() === 0, '„Премахни избора“ изчиства');
  o = now; await pick(1, 2); await bar('В края ⇥').click(); await settled(); now = await order();
  expect(now.at(-2) === o[0] && now.at(-1) === o[1], '„В края“ премества избраните');
  await bar('Премахни избора').click();
  o = now; await pick(1); await bar('На позиция…').click();
  await dlg().locator('input').fill('3'); await dlg().getByRole('button', { name: 'Премести' }).click(); await settled(); now = await order();
  expect(now[2] === o[0], '„На позиция“ слага снимката трета');
  await bar('Премахни избора').click();
  await page.getByRole('button', { name: '↶ Отмени' }).click(); await settled();
  expect(JSON.stringify(await order()) === JSON.stringify(o), '„Отмени“ връща предишния ред на сървъра');
  await page.getByRole('button', { name: '↷ Върни' }).click(); await settled();
  expect(JSON.stringify(await order()) === JSON.stringify(now), '„Върни“ прилага реда отново');
});

await section('02 копиране, преместване и изтриване на избрани', async () => {
  const a = (await order()).length, b = (await order(DEST)).length;
  for (const [button, mode, da, db] of [['Копирай в друга рецепта', 'Копирай', 0, 2], ['Премести в друга рецепта', 'Премести', -2, 2]]) {
    const a0 = (await order()).length, b0 = (await order(DEST)).length;
    await pick(mode === 'Копирай' ? 1 : 3, mode === 'Копирай' ? 2 : 4);
    await bar(button).click();
    await dlg().locator('#pk-q').fill(DEST);
    await sleep(800);
    await dlg().locator('.pk-item').first().click();
    await dlg().getByRole('button', { name: new RegExp(`^${mode} 2 снимки`) }).click();
    await sleep(2500);
    expect((await order()).length === a0 + da && (await order(DEST)).length === b0 + db, `„${button}“: ${a0}→${(await order()).length} тук, ${b0}→${(await order(DEST)).length} там`);
    await open();
  }
  const n = (await order()).length;
  await pick(1, 2); await bar('🗑 Изтрий избраните').click();
  if (await dlg().waitFor({ timeout: 2000 }).then(() => true, () => false)) await dlg().locator('button.btn:not(.ghost)').last().click();
  await sleep(2500);
  expect((await order()).length === n - 2, `„Изтрий избраните“ праща 2 снимки в кошчето (${n} → ${(await order()).length})`);
  await page.goto(BASE + '/admin/media/trash', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const kept = await page.locator(`[data-body*="${SLUG}"]`).count();
  expect(kept >= 2, `изтритите са в кошчето с бутон „Върни“ (${kept})`);
});

await section('03 панелът с описания, роли, изрязване и завъртане', async () => {
  await open();
  const files = await order();
  await page.locator('#photo-details > summary').click();
  const card = (f) => page.locator(`.pcard[data-file="${f}"]`);
  for (const [i, f] of files.entries()) await card(f).getByLabel(/Описание на снимката/).fill(`Описание на кадър ${i + 1}`);
  const [f1, f2] = files;
  await card(f2).getByLabel('Заглавна снимка').check();
  await card(f1).getByLabel('Отделен герой').check();
  await card(f1).getByLabel('Социална снимка').check();
  await card(f2).getByLabel('Подпис на снимката').fill('Подпис за проверка');
  await card(f2).getByLabel('Произход на снимката').fill('собствена снимка');
  await card(f2).getByLabel('Към стъпка').selectOption('0');
  const car = card(f2).locator('input[type=checkbox]').nth(2);
  if (await car.count()) await car.check();
  await page.click('#save-btn');
  await page.locator('.toast', { hasText: /Запазено/ }).waitFor({ timeout: 10000 });
  await open();
  const d = (await recipe()).data;
  expect(d.cover === f2 && d.hero === f1 && d.social === f1, 'заглавна, герой и социална са записани');
  expect(d.photos[f2].caption === 'Подпис за проверка' && d.photos[f2].provenance === 'собствена снимка' && d.steps[0].photo === f2, 'подпис, произход и стъпка са записани');
  await page.locator('#photo-details > summary').click();
  await card(f1).getByRole('button', { name: 'Завърти на 90 градуса' }).click();
  expect(await page.locator('.toast', { hasText: /завъртяна/ }).waitFor({ timeout: 15000 }).then(() => true, () => false), '„⟳ 90°“ завърта');
  const m1 = (await api(`/admin/api/recipes/${SLUG}/photos`)).items.find((i) => i.file === f1);
  await card(f1).getByRole('button', { name: /^Изрежи|Изрязване/ }).click();
  await dlg().getByRole('combobox', { name: 'Съотношение' }).selectOption('1');
  await dlg().getByRole('button', { name: 'Приложи' }).click();
  expect(await page.locator('.toast', { hasText: /Изрязването е приложено/ }).waitFor({ timeout: 15000 }).then(() => true, () => false), '„Изрежи → Приложи“ минава');
  await open();
  const crops = await page.evaluate(() => JSON.parse(document.getElementById('page-data').textContent));
  expect(!!crops.crops[f1] && crops.rot[f1] === 90, `изрязването и завъртането остават след презареждане (${JSON.stringify(m1?.width)}px)`);
  await page.locator('#photo-details > summary').click();
  await card(f1).getByRole('button', { name: /Изрязване/ }).click();
  await dlg().getByRole('button', { name: 'Върни целия кадър' }).click();
  await page.locator('.toast', { hasText: /целия/ }).waitFor({ timeout: 15000 });
  const n = (await order()).length;
  await card(files.at(-1)).getByRole('button', { name: 'Изтрий', exact: true }).click();
  if (await dlg().waitFor({ timeout: 2000 }).then(() => true, () => false)) await dlg().locator('button.btn:not(.ghost)').last().click();
  await sleep(2500);
  expect((await order()).length === n - 1, `„Изтрий“ в панела маха снимката (${n} → ${(await order()).length})`);
});

await section('04 съставки, стъпки и групи: изтриване и местене', async () => {
  await page.goto(`${BASE}/admin/recipes/${DEST}/edit`, { waitUntil: 'load' });
  await page.waitForSelector('#save-btn'); await sleep(500);
  if (await dlg().count()) await dlg().getByRole('button', { name: 'Отказ' }).click();
  const get = () => api(`/admin/api/recipes/${DEST}`);
  await page.locator('button', { hasText: '+ Нова група съставки' }).click();
  const names = page.getByLabel('Име на съставката');
  await names.last().fill('нова съставка в група 2');
  await page.locator('input[id^="gt-"]').last().fill('За соса');
  await page.locator('[data-add-step]').click();
  await page.getByLabel('Какво се прави').last().fill('Временна стъпка за изтриване.');
  await page.click('#save-btn'); await page.locator('.toast', { hasText: /Запазено/ }).waitFor({ timeout: 10000 });
  let d = (await get()).data;
  const groups = d.ingredients.length, steps = d.steps.length, items = d.ingredients.reduce((n, g) => n + g.items.length, 0);
  const firstName = d.ingredients[0].items[0].name;
  // първо се трие съставка от първата (старата) група, после новата група се мести нагоре
  await page.getByRole('button', { name: 'Изтрий съставката' }).first().click();
  await dlg().locator('button.btn:not(.ghost)').last().click();
  expect(d.ingredients.at(-1).title === 'За соса' && d.steps.at(-1).text.startsWith('Временна'), 'новата група и стъпка са записани');
  await page.getByRole('button', { name: 'Премести групата нагоре' }).last().click();
  await page.getByRole('button', { name: 'Изтрий стъпката' }).last().click();
  await dlg().getByRole('button', { name: 'Изтрий' }).click();
  await page.click('#save-btn'); await page.locator('.toast', { hasText: /Запазено/ }).last().waitFor({ timeout: 10000 });
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('#save-btn');
  d = (await get()).data;
  expect(d.ingredients[0].title === 'За соса' && d.ingredients.length === groups, `„Премести групата нагоре“ е записано (${d.ingredients.map((g) => g.title || '—').join(' | ')})`);
  expect(d.steps.length === steps - 1 && !d.steps.some((x) => x.text.startsWith('Временна')), '„Изтрий стъпката“ е записано');
  const left = d.ingredients.reduce((n, g) => n + g.items.length, 0);
  expect(left === items - 1 && !d.ingredients.flatMap((g) => g.items).some((i) => i.name === firstName), `„Изтрий съставката“ е записано (${items} → ${left})`);
});

await section('05 медийна библиотека: копиране и преместване на избрани', async () => {
  const count = async (s) => (await order(s)).length;
  for (const [btn, mode] of [['lib-copy', 'Копирани'], ['lib-move', 'Преместени']]) {
    const a = await count('qa-recipe-a'), b = await count(DEST);
    await page.goto(`${BASE}/admin/media/library?q=qa-recipe-a&view=list`, { waitUntil: 'load' });
    const chk = page.locator('.lib-chk[data-slug="qa-recipe-a"]').first();
    const box = await chk.boundingBox(), row = await page.locator('.lib-table tbody tr').first().boundingBox();
    expect(box && row && box.y >= row.y - 2 && box.y <= row.y + row.height, 'в списъчния изглед квадратчето е в реда си');
    await chk.check();
    await expect(await page.locator(`#${btn}`).isDisabled(), 'без избрана рецепта бутонът е изключен');
    const title = await page.locator(`#lib-recipes option[value="${DEST}"]`).count() ? DEST : (await page.locator('#lib-recipes option').filter({ hasText: /qa-recipe-c|C/ }).first().getAttribute('value'));
    await page.locator('#lib-target').fill(title);
    await page.locator('#lib-target').dispatchEvent('input');
    await page.locator(`#${btn}`).click();
    await dlg().locator('button.btn:not(.ghost)').last().click();
    await page.locator('.toast', { hasText: mode }).waitFor({ timeout: 15000 });
    await sleep(1500);
    const da = await count('qa-recipe-a'), db = await count(DEST);
    expect(db === b + 1 && da === a - (mode === 'Преместени' ? 1 : 0), `„${mode}“ от библиотеката: ${a}→${da}, ${b}→${db}`);
  }
});

await section('06 връщане на по-стара подредба от историята', async () => {
  await open();
  const start = await order();
  await pick(3); await bar('⇤ В началото').click(); await settled();
  const moved = await order();
  expect(moved[0] === start[2], 'редът е сменен преди връщането');
  await bar('Премахни избора').click();
  await open();
  await page.locator('details.gal-history > summary').click();
  const sel = page.getByRole('combobox', { name: 'Върни подредба от историята' });
  await page.locator('details.gal-history').getByRole('button', { name: 'Върни' }).click();
  expect(await page.locator('.toast:not([hidden])', { hasText: /Изберете подредба/ }).first().waitFor({ timeout: 5000 }).then(() => true, () => false), 'без избрана ревизия има видимо съобщение');
  const revs = (await api(`/admin/api/recipes/${SLUG}/revisions`)).revisions;
  const values = await sel.locator('option').evaluateAll((o) => o.map((x) => x.value).filter(Boolean));
  expect(values.length >= 1, `има ревизии за избор (${values.length} от ${revs.length})`);
  // ревизията, записана преди последната смяна, пази стария ред
  let done = false;
  for (const v of values) {
    await sel.selectOption(v);
    await page.locator('details.gal-history').getByRole('button', { name: 'Върни' }).click();
    await dlg().getByRole('button', { name: 'Върни реда' }).click();
    await sleep(1800);
    if (JSON.stringify(await order()) === JSON.stringify(start)) { done = true; break; }
    await open(); await page.locator('details.gal-history > summary').click();
  }
  expect(done, 'избраната ревизия връща предишния ред на сървъра');
  await open();
  expect(JSON.stringify(await order()) === JSON.stringify(start), 'върнатият ред остава след презареждане');
});

const bad = page.problems.filter((p) => !/404|woff2|favicon|Cross-Origin-Opener-Policy|Failed to load resource/i.test(p));
expect(bad.length === 0, 'няма неочаквани грешки в конзолата' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
expectApiErrors([]);
const failed = summary(`Скрити контроли на галерията, изпълнение ${RUN}`);
fs.writeFileSync(`${OUT}/gx-run${RUN}.json`, JSON.stringify({ failed }, null, 1));
await browser.close();
process.exit(failed ? 1 : 0);
