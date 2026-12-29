// F05 „Хранителна стойност“ и стойностите в T03: блокът, порции, език, замяна и връщане, ненадеждна оценка, клавиатура, размери, достъпност.
import { createRequire } from 'node:module'; import fs from 'node:fs';
import { BASE, eq, ok, start } from './lib.mjs';
const C = 'krem-karamel', Y = 'yahniya-ot-zelen-fasul', U = 'mish-mash', bg = (s) => `/bg/recepti/${s}/`, en = (s) => `/en/recipes/${s}/`;
const axe = fs.readFileSync(createRequire('/e/package.json').resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('f05-nutrition');
const P = () => t.page, L = (s) => P().locator(s), txt = async (s) => (await L(s).first().innerText()).replace(/\s+/g, ' ').trim(), nums = (s) => s.replace(/[\s\u00a0\u202f]/g, '');
const open = async () => { await L('[data-nutri] > summary').click(); await L('[data-nutri][open] [data-nutri-body] > p').first().waitFor(); };
const table = () => L('[data-nutri] tbody tr').evaluateAll((rows) => Object.fromEntries(rows.map((r) => [r.dataset.row, [...r.querySelectorAll('td')].map((c) => c.textContent.replace(/[\s\u00a0\u202f]/g, ''))])));
const raw = async (u) => (await P().request.get(BASE + u)).text();
const swapOil = async () => { await L('[data-ing]').nth(5).locator('.swap-btn').first().click(); await L('[data-swap-dialog][open]').waitFor(); await L('[data-swap-use]').click(); await L('.is-swapped').waitFor(); };

await t.go(bg(C)); await P().evaluate(() => localStorage.clear()); await t.go(bg(C));
await t.step('блокът е сгънат под продуктите; отваря се с клавиатура; показва източник, издание, дата и уговорките', async () => {
  ok(await L('[data-nutri]').isVisible()); ok(!(await L('[data-nutri] table').isVisible()));
  await L('[data-nutri] > summary').focus(); await P().keyboard.press('Enter'); await L('[data-nutri][open] table').waitFor();
  const s = await txt('[data-nutri-body]'); for (const re of [/преди готвене\. За 6 порции\./, /USDA FoodData Central – SR Legacy, 2018-04/, /CC0/, /Изтеглено на 26\.12\.2026/, /още не е проверена от редактор/, /не медицински или диетичен съвет/]) ok(re.test(s), `${re}: ${s}`);
  eq((await P().content()).includes('"nutrition"'), false, 'без хранителни стойности в структурираните данни');
});
await t.step('контролна сметка: 1 л мляко, 6 яйца, 300 г захар; 6 → 12 порции удвоява общото и пази порцията; няма сол „на 100 г“', async () => {
  // мляко 1000 мл = 1031,3 г → 629,1 kcal; яйца 300 г → 429; захар 300 г → 1161; общо 2219 → ≈ 2220, порция 369,9 → ≈ 370
  // белтъчини: 32,49 + 37,8 = 70,29 → ≈ 70; порция 11,7 → ≈ 12
  let r = await table(); eq(r.kcal, ['≈2220', '≈370']); eq(r.protein, ['≈70', '≈12']); ok(r.salt && r.sodium && r.fibre, 'редове за фибри, сол и натрий');
  for (let i = 0; i < 6; i++) await L('[data-plus]').click();
  r = await table(); eq(r.kcal, ['≈4440', '≈370']); eq(r.protein, ['≈141', '≈12']);
  await L('[data-reset]').click(); eq((await table()).kcal, ['≈2220', '≈370']); ok(!/100 г/.test(await txt('[data-nutri-body]')));
  ok(/ванилова шушулка – /.test(await txt('[data-nutri-body]')), 'несметнатото е изброено');
});
await t.step('английски: същите числа, без български текст', async () => {
  await t.go(en(C)); await open(); eq((await table()).kcal, ['≈2,220', '≈370']); const s = await txt('[data-nutri]'); ok(!/[а-я]/i.test(s), s);
});
const html = {}, urls = [bg(Y), '/mobile/v1/manifest.json', `/kitchen/${Y}.json`, '/bg/kitchen.json'];
await t.step('T03: замяна без количество → казва се, че не може, и кой продукт; връщане → точно първоначалните стойности', async () => {
  await t.go(bg(Y)); await P().evaluate(() => localStorage.clear()); await t.go(bg(Y)); for (const u of urls) html[u] = await raw(u);
  await open(); const before = await txt('[data-nutri-body]'), values = await table(); eq(values.kcal.length, 2);
  await swapOil(); await P().waitForFunction(() => document.querySelector('[data-nutri]').dataset.status === 'unreliable');
  const s = await txt('[data-nutri-body]'); ok(/Не може да се оцени надеждно/.test(s) && /зехтин – заместителят е без количество/.test(s) && /за Вашите замени/.test(s), s); eq(await L('[data-nutri] table').count(), 0);
  await t.go(bg(Y)); await L('.is-swapped').waitFor(); await open(); ok(/Не може да се оцени/.test(await txt('[data-nutri-body]')), 'след презареждане');
  await L('[data-ing]').nth(5).locator('.swap-actions button:visible').last().click(); await L('[data-nutri] table').waitFor();
  eq(await table(), values); eq(await txt('[data-nutri-body]'), before);
  for (const u of urls) eq(await raw(u), html[u], `${u} е непроменен`);
});
await t.step('T03: повреден запис за замяна не променя стойностите', async () => {
  await P().evaluate((k) => localStorage.setItem(k, '{"v":1,"items":[{"i":5,"to":1}'), `recipe-swaps:guest:${Y}`); await t.go(bg(Y)); await open(); eq(await L('[data-nutri]').getAttribute('data-status'), 'ok');
});
await t.step('непълен съществен състав: без числа, с продуктите, които липсват', async () => {
  await t.go(bg(U)); await open(); const s = await txt('[data-nutri-body]'); ok(/Не може да се оцени надеждно/.test(s) && /Заради тези продукти/i.test(s) && /бяло саламурено сирене – няма данни за продукта/.test(s), s);
  eq(await L('[data-nutri] table').count(), 0); ok(!/≈/.test(s), 'никакви числа');
});
await t.step('320–1440 px, светла и тъмна тема, намалено движение: без хоризонтално превъртане и удебелен текст, копчето е ≥ 44 px', async () => {
  for (const [w, theme] of [[320, 'light'], [390, 'dark'], [768, 'light'], [1024, 'dark'], [1440, 'light']]) {
    await P().setViewportSize({ width: w, height: 900 }); await P().emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' }); await t.go(bg(C)); await open();
    eq(await P().evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${w}`); eq(await L('[data-nutri]').evaluate((e) => e.scrollWidth - e.clientWidth), 0, `блок ${w}`);
    ok((await L('[data-nutri] > summary').boundingBox()).height >= 44);
    ok(await L('[data-nutri] *').evaluateAll((x) => x.every((e) => Number(getComputedStyle(e).fontWeight) <= 400)), `удебелен текст ${w}`);
  }
});
await t.step('axe: без сериозни нарушения – BG и EN, с числа и без', async () => {
  for (const [u, theme] of [[bg(C), 'light'], [en(C), 'dark'], [bg(U), 'dark']]) { await P().setViewportSize({ width: 390, height: 844 }); await P().emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' }); await t.go(u); await open(); await P().evaluate(axe);
    eq(await P().evaluate(async () => (await axe.run('.ingredients', { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`)), [], u); }
});
await t.end();
