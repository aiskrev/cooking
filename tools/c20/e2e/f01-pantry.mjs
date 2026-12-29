// F01 „Какво имам в хладилника“ и сценарий T01: входове, автодовършване, поставен списък, обяснения, основни продукти, филтри, липсващи → списък, запис по избор, грешки, достъпност.
import { BASE, eq, ok, start } from './lib.mjs';
import { createRequire } from 'node:module'; import fs from 'node:fs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const L = '/bg/kakvo-imam/', EN = '/en/what-i-have/', DISH = 'katino-meze'; // истинска рецепта: 30 минути, 4 порции, 600 г свинско бон филе
const HAVE = 'печурки, лук, чесън, сухо бяло вино, горчица, олио, масло, червен пипер, чубрица, магданоз';
const t = await start('f01-pantry', { bypassCSP: false });
const P = () => t.page, loc = (s) => P().locator(s), txt = async (s) => (await loc(s).first().innerText()).trim(), vis = (s) => loc(s).first().isVisible();
const urls = []; P().on('request', (r) => urls.push(r.url()));
const get = (k) => P().evaluate((x) => JSON.parse(localStorage.getItem(x)), k), wipe = () => P().evaluate(() => localStorage.clear());
const settings = (p = P()) => p.evaluate(() => { document.querySelector('.pan-settings').open = true; });
const open = async (u = L) => { await t.go(u); await loc('[data-pantry][data-ready]').waitFor(); await settings(); };
const type = async (s) => { await loc('#pan-q').fill(s); await loc('[data-submit]').click(); };
const items = () => loc('.pan-name').allInnerTexts(), status = () => txt('[data-status]');
const card = (id) => loc(`.pan-card[data-id="${id}"]`), line = async (id, c) => ((await card(id).locator(`.pan-line.${c}`).count()) ? (await card(id).locator(`.pan-line.${c}`).innerText()).replace(/^[^:]*: /, '').split(', ') : []);
const all = async () => { for (let i = 0; i < 40 && (await vis('[data-more]')); i++) await loc('[data-more]').click(); return P().evaluate(() => [...document.querySelectorAll('.pan-card')].map((c) => ({ id: c.dataset.id, missing: Number(c.dataset.no), yes: Number(c.dataset.sure) }))); };
const axe = async (name) => { await P().evaluate(AXE); eq(await P().evaluate(async () => (await axe.run('main', { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`)), [], `axe ${name}`); };

await t.step('вход от началната страница, търсенето и списъка за пазаруване, на двата езика', async () => {
  for (const [from, to] of [['/bg/', L], ['/bg/tursene/', L], ['/bg/spisak/', L], ['/en/', EN], ['/en/search/', EN], ['/en/shopping-list/', EN]]) { await t.go(from); await P().waitForLoadState('networkidle'); const a = loc('[data-pantry-link] a'); eq(await a.count(), 1, from); eq(await a.getAttribute('href'), to); ok(await a.isVisible(), from); }
  await loc('[data-pantry-link] a').click(); await loc('[data-pantry][data-ready]').waitFor(); eq(new URL(P().url()).pathname, EN);
});
await t.step('празно начало и празен вход', async () => { await wipe(); await open(); ok(/Добавете продукт/.test(await txt('[data-message]'))); ok(!(await vis('[data-have]'))); await loc('[data-submit]').click(); ok(/поне един/.test(await status())); await type(' ;, '); ok(/поне един/.test(await status())); eq(await items(), []); });
await t.step('бързи бутони: добавят с едно докосване, второто махва, натиснатото се вижда', async () => {
  await open(); const b = loc('[data-quick="яйца"]'); ok(!(await vis('[data-filters]'))); await b.click(); eq(await items(), ['яйца']); eq(await b.getAttribute('aria-pressed'), 'true'); ok((await loc('.pan-card').count()) > 0); ok(await vis('[data-filters]')); ok(await loc('.pan-badge').first().isVisible());
  await b.click(); eq(await items(), []); eq(await b.getAttribute('aria-pressed'), 'false'); await type('яйца'); eq(await b.getAttribute('aria-pressed'), 'true', 'и написаното натиска бутона'); await loc('[data-reset]').click();
});
await t.step('автодовършване само с клавиатура: стрелки, избор, Esc, латиница', async () => {
  const q = loc('#pan-q'); await q.click(); await q.pressSequentially('масл'); await loc('#pan-list li').first().waitFor(); eq(await q.getAttribute('aria-expanded'), 'true'); eq(await loc('#pan-list li').first().innerText(), 'масло');
  await P().keyboard.press('ArrowDown'); eq(await q.getAttribute('aria-activedescendant'), 'pan-o0'); eq(await loc('#pan-o0').getAttribute('aria-selected'), 'true'); await P().keyboard.press('Enter'); eq(await items(), ['масло']); eq(await q.inputValue(), ''); eq(await q.getAttribute('aria-expanded'), 'false');
  await q.pressSequentially('luk'); await loc('#pan-list li').first().waitFor(); eq(await loc('#pan-list li').first().innerText(), 'лук'); await P().keyboard.press('ArrowUp'); eq(await q.getAttribute('aria-activedescendant'), `pan-o${(await loc('#pan-list li').count()) - 1}`); await P().keyboard.press('Escape'); ok(!(await vis('#pan-list'))); eq(await q.inputValue(), 'luk');
  await q.fill('лук'); await loc('#pan-list li').first().click(); eq(await items(), ['масло', 'лук']);
  await q.pressSequentially('краставици, чес'); await loc('#pan-list li').first().waitFor(); await P().keyboard.press('ArrowDown'); await P().keyboard.press('Enter'); eq(await items(), ['масло', 'лук', 'краставици', 'чесън'], 'предложение за последния от няколко'); await loc('.pan-del').nth(3).click(); await loc('.pan-del').nth(2).click();
});
await t.step('поставен списък с разделители, повторения, поправка, премахване, нулиране и отмяна', async () => {
  await P().evaluate(() => { const e = new Event('paste', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'clipboardData', { value: { getData: () => '- 200 г масло\n• 3 яйца; домати , 1,5 кг картофи' } }); document.querySelector('#pan-q').dispatchEvent(e); });
  eq(await items(), ['масло', 'лук', 'яйца', 'домати', 'картофи']); await type('Масло'); ok(/Вече е/.test(await status())); eq((await items()).length, 5);
  await loc('.pan-name').nth(3).click(); eq(await loc('#pan-q').inputValue(), 'домати'); eq(await txt('[data-submit]'), 'Запази'); await loc('#pan-q').fill('чери домати'); await P().keyboard.press('Enter'); eq(await items(), ['масло', 'лук', 'яйца', 'чери домати', 'картофи']); eq(await txt('[data-submit]'), 'Добави');
  await loc('.pan-del').nth(1).click(); eq((await items()).length, 4); await loc('[data-undo]').click(); eq((await items())[1], 'лук');
  await loc('[data-reset]').click(); eq(await items(), []); eq(await loc('.pan-card').count(), 0); await loc('[data-undo]').click(); eq((await items()).length, 5); await loc('[data-reset]').click();
});
await t.step('T01: продукти → ястие до 30 минути → точно липсващото → 4 на 6 порции → списък; след презареждане няма повторения', async () => {
  await type(HAVE); await loc('[data-time]').selectOption('30'); await all();
  for (const m of await loc('.pan-card .pan-body > p:nth-child(2)').allInnerTexts()) ok(!/ ч/.test(m.split('·')[1]) && Number(m.match(/(\d+) мин/)[1]) <= 30, m);
  eq(await line(DISH, 'is-no'), ['свинско бон филе', 'кисели краставички']); ok((await line(DISH, 'is-yes')).includes('печурки'));
  const c = card(DISH); await c.locator('.pan-actions button').first().click(); await c.locator('.pan-send fieldset').waitFor(); eq(await c.locator('.pan-portions').innerText(), 'за 4 порции'); ok(/^600 г свинско бон филе/.test(await c.locator('.pan-send .pan-tick span').first().innerText()));
  await c.locator('.scaler button').last().click(); await c.locator('.scaler button').last().click(); eq(await c.locator('.pan-portions').innerText(), 'за 6 порции');
  ok(/^900 г свинско бон филе/.test(await c.locator('.pan-send .pan-tick span').first().innerText()), '600 × 6 / 4 = 900'); eq(await c.locator('.pan-send .ing-check:checked').count(), 2);
  const send = c.locator('.pan-send > .btn'); await send.click(); await P().waitForFunction(() => /Добавени са 2 продукта, за 6 порции/.test(document.querySelector('.pan-send [role=status]')?.textContent)); await send.click(); await P().waitForFunction(() => /вече беше/.test(document.querySelector('.pan-send [role=status]')?.textContent));
  const check = async () => { const l = await get('shopping-list'); eq([l.length, l[0].slug, l[0].servings, l[0].items.length], [1, DISH, 6, 2]); ok(l[0].items[0].startsWith('900 г свинско бон филе'), l[0].items[0]); };
  await check(); await P().reload(); await check(); await t.go('/bg/spisak/'); await P().reload(); await loc('[data-view-btn="total"]').click(); const rows = await loc('[data-rows] .shop-row .shop-name').allInnerTexts(); eq(rows.filter((r) => /бон филе/.test(r)).length, 1); eq(rows.length, 2); await check();
});
await t.step('изпращат се само избраните; „проверете“ не е избрано предварително; нищо избрано се отказва', async () => {
  await wipe(); await open(); await type('лук, масло, свинско'); await all(); const c = card(DISH); ok((await line(DISH, 'is-maybe')).includes('свинско бон филе'), 'съдържа „свинско“, но не е сигурно'); await c.locator('.pan-actions button').first().click(); await c.locator('.pan-send fieldset').waitFor();
  const pork = c.locator('.pan-tick', { hasText: 'бон филе' }).locator('input'); ok(!(await pork.isChecked())); for (const b of await c.locator('.pan-send .ing-check').all()) await b.uncheck();
  await c.locator('.pan-send > .btn').click(); ok(/поне един/.test(await c.locator('.pan-send [role=status]').innerText())); eq(await get('shopping-list'), null);
  await pork.check(); await c.locator('.pan-send > .btn').click(); await P().waitForFunction(() => /Добавен е 1 продукт/.test(document.querySelector('.pan-send [role=status]')?.textContent)); eq((await get('shopping-list'))[0].items.length, 1);
});
await t.step('всяко съвпадение е обяснено; „масло“ не потвърждава друго масло; без твърдение за количество', async () => {
  const c = card(DISH); await c.locator('.pan-actions button').last().click(); const w = await c.locator('.pan-why').innerText(); ok(/„лук“ е точно както го написахте/.test(w), w); ok(/„свинско бон филе“ съдържа „свинско“\. Проверете/.test(w), w); ok(/Сравняваме само имената/.test(w)); ok(!/%/.test(await c.innerText()), 'без процент');
  const m = w.match(/: (\d+) от (\d+)/), n = await Promise.all(['is-yes', 'is-maybe', 'is-no'].map(async (k) => (await line(DISH, k)).length)); eq([Number(m[1]), Number(m[2])], [n[0], n[0] + n[1] + n[2]], 'знаменателят е сборът на трите групи');
});
await t.step('подредба: първо най-малко липсващи, после най-много сигурни; филтър 0, 1, 2', async () => {
  await loc('[data-reset]').click(); await type(HAVE); const r = await all(); ok(r.length > 5, `${r.length}`); for (let i = 1; i < r.length; i++) ok(r[i - 1].missing < r[i].missing || (r[i - 1].missing === r[i].missing && r[i - 1].yes >= r[i].yes), `${JSON.stringify(r[i - 1])} преди ${JSON.stringify(r[i])}`);
  for (const n of [2, 1, 0]) { await loc('[data-missing]').selectOption(String(n)); const f = await all(); eq(f.map((x) => x.id), r.filter((x) => x.missing <= n).map((x) => x.id), `най-много ${n}`); if (!f.length) ok(/С тези ограничения/.test(await txt('[data-message]'))); }
  await loc('[data-missing]').selectOption('');
});
await t.step('основните продукти се виждат и могат да се включат; само изключени продукти', async () => {
  await all(); await card(DISH).locator('.pan-actions button').last().click(); ok(/Не броим: .*сол/.test(await card(DISH).innerText())); await loc('[data-staples] input[value="salt"]').uncheck(); await all(); ok((await line(DISH, 'is-no')).some((x) => /^сол/.test(x))); await loc('[data-staples] input[value="salt"]').check();
  await loc('[data-reset]').click(); await type('вода'); if (!(await loc('.pan-card').count())) ok(/не броим/.test(await txt('[data-message]')), await txt('[data-message]')); await loc('[data-reset]').click(); await type('измислен продукт'); ok(/Няма рецепта с тези/.test(await txt('[data-message]')));
});
await t.step('без отметка нищо не се записва и не влиза в адреса; с отметка се пази, превежда се и се изтрива', async () => {
  urls.length = 0; await loc('[data-reset]').click(); await type('масло, яйца, чесън, моя тайна'); eq(await get('pantry'), null); eq(new URL(P().url()).search + new URL(P().url()).hash, ''); await P().reload(); await loc('[data-pantry][data-ready]').waitFor(); eq(await items(), []);
  await type('масло, яйца, чесън, моя тайна'); await settings(); await loc('[data-remember]').check(); ok(/се пазят/.test(await status())); await loc('[data-staples] input[value="oil"]').check(); await P().reload(); await loc('[data-pantry][data-ready]').waitFor(); eq(await items(), ['масло', 'яйца', 'чесън', 'моя тайна']); ok(await loc('[data-remember]').isChecked()); ok(await loc('[data-staples] input[value="oil"]').isChecked());
  await open(EN); eq(await items(), ['butter', 'eggs', 'garlic', 'моя тайна']); ok((await loc('.pan-card').count()) > 0); ok(!/[Ѐ-ӿ]/.test((await loc('main').innerText()).replace(/моя тайна/g, '')), 'кирилица в английската страница'); await t.shot('en');
  await open(); eq(await items(), ['масло', 'яйца', 'чесън', 'моя тайна']); await loc('[data-remember]').uncheck(); eq(await get('pantry'), null); await P().reload(); eq(await items(), []);
  const leaked = urls.map((u) => decodeURIComponent(u)).filter((u) => /тайна|масло|butter/.test(u) || /\/api\//.test(u)); eq(leaked, [], 'заявки с продукти или към сървъра');
});
await t.step('повреден запис и непозволено хранилище', async () => {
  for (const bad of ['{лошо', '[]', '7', JSON.stringify({ v: 1, items: [null, 5, '<img src=x onerror=alert(1)>', 'масло'], ignore: 'x' })]) { await P().evaluate((b) => localStorage.setItem('pantry', b), bad); await open(); ok(await vis('[data-pantry]')); }
  eq(await items(), ['<img src=x onerror=alert(1)>', 'масло']); eq(await loc('main img[src="x"]').count(), 0); await wipe();
  const p = await t.context.newPage(); await p.addInitScript(() => { Storage.prototype.setItem = function () { throw new DOMException('пълно', 'QuotaExceededError'); }; }); await p.goto(BASE + L); await p.locator('[data-pantry][data-ready]').waitFor(); await settings(p); await p.locator('[data-remember]').check(); ok(/не позволява запис/.test(await p.locator('[data-status]').innerText()));
  await p.locator('#pan-q').fill('масло'); await p.keyboard.press('Enter'); ok((await p.locator('.pan-card').count()) > 0); await p.close();
});
await t.step('рецептите не се зареждат: съобщение, нов опит, написаното остава', async () => {
  await P().route('**/kitchen.json', (r) => r.fulfill({ status: 503, body: 'x' })); await t.go(L); await loc('[data-retry]').waitFor(); await type('масло'); eq(await items(), ['масло']); await P().unroute('**/kitchen.json'); await loc('[data-retry]').click(); await loc('[data-pantry][data-ready]').waitFor(); ok((await loc('.pan-card').count()) > 0); ok(!(await vis('[data-retry]')));
});
await t.step('ширини 320–1440, размер на бутоните, шрифт, достъпност в светла и тъмна тема', async () => {
  await loc('[data-reset]').click(); await type(HAVE); const c = card(DISH); await loc('[data-time]').selectOption('30'); await c.locator('.pan-actions button').first().click(); await c.locator('.pan-send fieldset').waitFor(); await c.locator('.pan-actions button').last().click();
  for (const w of [320, 390, 768, 1024, 1440]) { await P().setViewportSize({ width: w, height: 844 }); const r = await P().evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('.pan button, .pan select, .pan input[type=text], .pan-tick')].filter((n) => n.offsetParent && n.getBoundingClientRect().height < 43.5).map((n) => `${n.className} ${n.textContent.slice(0, 20)} ${n.getBoundingClientRect().height}`), bold: [...document.querySelectorAll('.pan *')].filter((n) => n.offsetParent && Number(getComputedStyle(n).fontWeight) > 400).map((n) => n.tagName + n.className) })); ok(r.over <= 0, `${w}: прелива с ${r.over}`); eq(r.small, [], String(w)); eq(r.bold, [], String(w)); if (w === 390) await t.shot('phone', { fullPage: true }); }
  await axe('светла'); await P().setViewportSize({ width: 1280, height: 900 }); await t.shot('desktop', { fullPage: true });
  await P().evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await P().waitForTimeout(400); await axe('тъмна'); await t.shot('dark');
});
await t.step('без връзка: причината остава и след добавяне на продукт', async () => {
  await P().route('**/kitchen.json', (r) => r.abort()); await wipe(); await t.go(L); await P().waitForFunction(() => /не се заредиха/.test(document.querySelector('[data-status]').textContent)); await type('яйца'); ok(/Добавено: яйца.*не се заредиха/.test(await status())); ok(await vis('[data-retry]'));
  await P().unroute('**/kitchen.json'); await loc('[data-retry]').click(); await loc('[data-pantry][data-ready]').waitFor(); ok(!/не се заредиха/.test(await status())); t.errors.length = 0;
});
await t.end();
