// F14 „Изненадай ме“ от началната страница и от търсенето: определения, изключени продукти, „Друга“, изчерпване, една рецепта, празно, памет,
// любими, „Добави в менюто“ само при налична функция, повреден запис, без хранилище, без мрежа, клавиатура, размери, теми, движение, axe.
import { BASE, eq, ok, start } from './lib.mjs';
import { createRequire } from 'node:module'; import fs from 'node:fs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('f14-surprise', { bypassCSP: false });
const P = () => t.page, loc = (s) => P().locator(s), txt = (s) => loc(s).innerText();
const card = () => loc('.surprise-card'), id = () => card().getAttribute('data-id'), status = () => txt('[data-status]');
const load = async (l) => { const [k, s] = await P().evaluate(async (x) => Promise.all(['kitchen', 'search'].map((f) => fetch(`/${x}/${f}.json`).then((r) => r.json()))), l); return new Map(k.recipes.map((r) => [r.i, { ...r, lines: s.r[r.i][0].map((n) => s.l[n][0]) }])); };
const open = async (u = '/bg/') => { await t.go(u); if (/tursene|search/.test(u)) await loc('#search-results[data-ready]').waitFor({ state: 'attached' }); await loc('[data-surprise-open] button').click(); await loc('.surprise-card, [data-help]:not([hidden])').first().waitFor(); };
const mood = async (m, on = true) => { await loc(`.surprise input[value="${m}"]`).setChecked(on); await P().waitForTimeout(60); };
const extra = async (s) => { await loc('#surprise-extra').fill(s); await P().waitForTimeout(550); };
const recent = () => P().evaluate(() => JSON.parse(localStorage.getItem('surprise-recent') ?? '[]')), wipe = () => P().evaluate(() => localStorage.clear());
// картата се появява за 200 ms: контрастът се мери, след като анимацията свърши
const axe = async (n) => { await P().evaluate(() => Promise.all([...document.querySelectorAll('.surprise-card')].flatMap((c) => c.getAnimations()).map((a) => a.finished.catch(() => {})))); await P().evaluate(AXE); eq(await P().evaluate(async () => (await axe.run('.surprise', { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((x) => x.target).join(' | ')}`)), [], `axe ${n}`); };
/** Обикаля предложенията; връща различните */
const tour = async (n = 12) => { const seen = [await id()].filter(Boolean); for (let k = 0; k < n && seen.length && !(await loc('[data-next]').isDisabled()); k++) { await loc('[data-next]').click(); seen.push(await id()); } return seen; };
let bg;

await t.step('от началната страница: веднага има рецепта със снимка, обяснение и действия', async () => {
  await t.go('/bg/'); bg = await load('bg'); await open(); const r = bg.get(await id()); ok(r); eq(await card().locator('h3').innerText(), r.n); ok(await card().locator('img').evaluate((i) => i.decode().then(() => i.naturalWidth > 0)));
  ok(/случаен избор/.test(await card().innerText())); eq(await loc('[data-view]').getAttribute('href'), r.u); ok(await loc('[data-next]').isVisible()); ok(await loc('[data-save]').isVisible()); eq((await recent())[0], r.i);
});
await t.step('всеки избор е по реалните полета и е обяснен', async () => {
  const checks = { traditional: [(r) => r.f.style.includes('traditional'), /Традиционна българска кухня/], dessert: [(r) => r.f.dish.includes('desserts'), /десерт/], guests: [(r) => r.s >= 6 && !r.f.dish.includes('sides'), /за \d+ порции/], new: [(r) => [...bg.values()].filter((x) => x.d > r.d).length < Math.ceil(bg.size / 4), /последно добавените, от \d+ .+ 20\d\d/] };
  for (const [m, [fits, why]] of Object.entries(checks)) { await mood(m); for (const i of await tour(5)) ok(fits(bg.get(i)), `${m}: ${i}`); ok(why.test(await card().innerText()), m); await mood(m, false); }
  await mood('quick'); const quick = [...bg.values()].filter((r) => r.m <= 20); if (quick.length) { ok(bg.get(await id()).m <= 20); ok(/общо време/.test(await card().innerText())); } else ok(/Няма рецепта/.test(await status())); await mood('quick', false);
});
await t.step('изключените продукти важат при всяко предложение, със бележка за алергии', async () => {
  await extra('без гъби, лук и яйца'); ok(/без гъби, без лук, без яйца/.test(await txt('[data-read]'))); ok(await loc('[data-allergy]').isVisible());
  for (const m of ['', 'traditional', 'dessert']) { if (m) await mood(m); for (const i of await tour(14)) { const r = bg.get(i); ok(!r.lines.some((x) => /гъб[аи]|печурк|манатарк|смръчкул|(?<![а-я])лук(?![а-я])|шалот|яйц|жълтъ/i.test(x.replace(/(?:праз|див) лук|лук резанка/gi, ''))), `${i}: ${r.lines}`); ok(!r.x.includes('Яйца'), i); } if (m) await mood(m, false); }
  ok(/не открихме/.test(await card().innerText()));
});
await t.step('„Друга“: без повторение до изчерпване, после отначало', async () => {
  await wipe(); await open(); await mood('dessert'); await wipe(); const all = [...bg.values()].filter((r) => r.f.dish.includes('desserts')).length; ok(all > 1); await loc('[data-next]').click();
  const seen = [await id()]; while (seen.length < all) { await loc('[data-next]').click(); seen.push(await id()); } eq(new Set(seen).size, all); await loc('[data-next]').click(); ok(/започваме отначало/.test(await status())); ok((await id()) !== seen.at(-1));
});
await t.step('една рецепта и празен набор', async () => {
  await mood('dessert', false); const l = [...bg.values()], one = l.find((r) => l.filter((x) => x.m >= r.m - 1 && x.m <= r.m).length === 1); ok(one); await extra(`от ${one.m - 1} до ${one.m} минути`); eq(await id(), one.i); ok(await loc('[data-next]').isDisabled()); ok(/единствената/.test(await status()));
  await extra('пиле до 5 минути'); eq(await card().count(), 0); ok(/Няма рецепта/.test(await status())); ok(!(await loc('[data-actions]').isVisible())); await extra(''); eq(await card().count(), 1);
});
await t.step('предложенията се помнят след затваряне; повреден запис не пречи', async () => {
  const before = await id(); await t.reopen(); await t.go('/bg/'); eq((await recent())[0], before); await open(); ok((await id()) !== before);
  for (const bad of ['{', '5', '[1,null]']) { await P().evaluate((v) => localStorage.setItem('surprise-recent', v), bad); await open(); ok(await id()); }
});
await t.step('„Запази“ ползва съществуващите любими', async () => {
  await wipe(); await open(); const i = await id(); await loc('[data-save]').click(); eq(await loc('[data-save]').getAttribute('aria-pressed'), 'true'); eq(await P().evaluate(() => JSON.parse(localStorage.getItem('favorites'))), [i]);
  await loc('[data-save]').click(); eq(await P().evaluate(() => JSON.parse(localStorage.getItem('favorites'))), []); await loc('[data-save]').click(); await t.go('/bg/lyubimi/'); await loc(`[data-slug="${i}"]`).first().waitFor();
});
await t.step('„Добави в менюто“ се вижда само когато функцията е налична', async () => {
  await open(); await P().evaluate(() => document.documentElement.removeAttribute('data-menu-add')); await loc('[data-next]').click(); eq(await loc('[data-to-menu]').isVisible(), false);
  await P().evaluate(() => document.documentElement.setAttribute('data-menu-add', '')); await loc('[data-next]').click(); ok(await loc('[data-to-menu]').isVisible());
});
await t.step('„Добави в менюто“: ден и хранене, рецептата остава в седмичното меню; прозорецът под него не се затваря', async () => {
  await wipe(); await open(); const r = await id(); await loc('[data-to-menu]').click(); const box = loc('dialog[data-mn-adder]'); await box.waitFor();
  const day = await box.locator('select[name="day"] option').nth(2).getAttribute('value'); await box.locator('select[name="day"]').selectOption(day); await box.locator('select[name="meal"]').selectOption('lunch'); await box.locator('input[name="people"]').fill('5'); await box.locator('button[type="submit"]').click();
  await box.locator('[role="status"]', { hasText: 'Добавено в менюто' }).waitFor(); eq(await P().evaluate((k) => JSON.parse(localStorage.getItem('week-menu')).slots[k], `${day}.lunch`), { r, n: 5 });
  await P().keyboard.press('Escape'); await box.waitFor({ state: 'detached' }); eq(await loc('.surprise').evaluate((d) => d.open), true); eq(await P().evaluate(() => document.activeElement?.hasAttribute('data-to-menu')), true);
});
await t.step('клавиатура: отваряне, избор, Esc връща фокуса на бутона', async () => {
  await t.go('/bg/'); await loc('[data-surprise-open] button').focus(); await P().keyboard.press('Enter'); await card().waitFor(); eq(await P().evaluate(() => document.activeElement?.id), 'surprise-title');
  await loc('input[value="traditional"]').focus(); await P().keyboard.press('Space'); await P().waitForTimeout(50); ok(bg.get(await id()).f.style.includes('traditional')); await loc('[data-next]').focus(); const a = await id(); await P().keyboard.press('Enter'); ok((await id()) !== a); eq(await P().evaluate(() => document.activeElement?.hasAttribute('data-next')), true);
  await P().keyboard.press('Escape'); eq(await loc('.surprise').evaluate((d) => d.open), false); ok(await P().evaluate(() => !!document.activeElement?.closest('[data-surprise-open]')));
});
await t.step('в търсенето наследява условията и филтрите', async () => {
  await open(`/bg/tursene/?q=${encodeURIComponent('десерт без ядки')}`); eq(await loc('#surprise-extra').inputValue(), 'десерт без ядки'); for (const i of await tour(5)) { const r = bg.get(i); ok(r.f.dish.includes('desserts') && !r.x.includes('Ядки'), i); }
  await open(`/bg/tursene/?category=${encodeURIComponent('Супи')}`); ok(/избраните филтри/.test(await txt('[data-read]'))); for (const i of await tour(3)) ok(bg.get(i).f.dish.includes('soups'), i);
});
await t.step('несигурна рецепта не се предлага, а се посочва търсенето', async () => {
  const leek = (r) => r.lines.some((x) => /праз/i.test(x)), onion = (r) => r.lines.some((x) => /(?<![а-я])лук(?![а-я])|шалот/i.test(x.replace(/праз лук/gi, 'праз'))), l = [...bg.values()], r = l.find((x) => leek(x) && !onion(x) && l.filter((y) => y.m >= x.m - 1 && y.m <= x.m).length === 1); ok(r, 'няма подходяща рецепта в набора');
  await open('/bg/'); await extra(`без лук, от ${r.m - 1} до ${r.m} минути`); eq(await card().count(), 0); ok(/не сме сигурни.*лук/.test(await status())); await loc('[data-help] a').click(); await loc('.result-check').first().waitFor(); ok(/праз/.test(await txt('#search-results')));
});
await t.step('без мрежа за данните: съобщение и „Опитай пак“', async () => {
  const n = t.errors.length; await P().route('**/kitchen.json', (r) => r.abort()); await open(); eq(await card().count(), 0); ok(/не се заредиха/.test(await status())); await P().unroute('**/kitchen.json'); await loc('[data-help] button').click(); await card().waitFor(); t.errors.splice(n);
});
await t.step('английски', async () => { await open('/en/'); const en = await load('en'), r = en.get(await id()); ok(r); await mood('guests'); ok(en.get(await id()).s >= 6); await extra('no mushrooms'); for (const i of await tour(4)) ok(!en.get(i).lines.some((x) => /mushroom|morel|porcini|truffle/i.test(x)), i); ok(!/[а-я]/i.test(await txt('.surprise'))); await axe('en'); });
for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) await t.step(`${w} px: събира се, целите са поне 44 px`, async () => {
  await P().setViewportSize({ width: w, height: h }); await open(); ok(await loc('.surprise').evaluate((d) => { const b = d.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 0.5 && b.bottom <= innerHeight + 0.5 && d.scrollWidth <= d.clientWidth + 1; })); ok(await P().evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  ok(await loc('[data-next]').evaluate((x) => { const b = x.getBoundingClientRect(), d = x.closest('dialog').getBoundingClientRect(); return b.top > 0 && b.bottom <= d.bottom + 0.5; }), 'действията се виждат без превъртане');
  ok(await loc('.surprise button:visible, .surprise a.btn:visible, .surprise-moods label').evaluateAll((l) => l.every((x) => x.getBoundingClientRect().height >= 43.5)));
});
await t.step('намалено движение без анимация; иначе е кратка и действията са готови веднага; теми и axe', async () => {
  const anims = () => P().evaluate(async () => { document.querySelector('[data-next]').click(); await new Promise((r) => setTimeout(r, 30)); return document.querySelector('.surprise-card').getAnimations().map((a) => a.effect.getTiming().duration); });
  await P().emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' }); await P().setViewportSize({ width: 390, height: 844 }); await open(); eq(await anims(), []); await extra('без гъби'); await axe('тъмна'); await loc('.surprise').evaluate((d) => { d.scrollTop = 0; }); await t.shot('f14-telefon');
  await P().emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' }); await P().setViewportSize({ width: 1280, height: 900 }); await open(); const a = await anims(); ok(a.length === 1 && a[0] <= 250, String(a)); await mood('traditional'); await P().waitForTimeout(300); await axe('светла'); await t.shot('f14-kompyutar');
});
const MILK = /(?<!кокосово |бадемово |овесено |соево )мляко|сметана|сирене|кашкавал|краве масло|(?<!coconut |almond |oat |soy )milk|cream(?! of tartar)|cheese|(?<!peanut |almond |cocoa )butter(?!nut)/i, YOLK = /яйц|жълтъ|белтъ|\beggs?\b|yolk/i;
await t.step('„без краве мляко“ в полето: нито едно предложение не е с мляко', async () => {
  await wipe(); await open(); await extra('без краве мляко'); const seen = await tour(10); ok(seen.length > 1); for (const i of seen) { const bad = bg.get(i).lines.filter((s) => MILK.test(typeof s === 'string' ? s : s[0])); eq(bad, [], i); }
});
await t.step('без localStorage пак предлага и не повтаря', async () => {
  await t.context.addInitScript(() => { for (const f of ['getItem', 'setItem']) Storage.prototype[f] = () => { throw new DOMException('no', 'SecurityError'); }; }); const n = t.errors.length; await open(); const s = await tour(4); eq(new Set(s).size, s.length); await loc('[data-save]').click(); ok(/Не успяхме/.test(await status())); t.errors.splice(n);
});
await t.end();
