// F06 „Търсене на естествен език“: обикновени думи, условия, махаеми етикети, нула резултати, „Назад/Напред“, бързо писане, бавна и липсваща мрежа,
// ръчни филтри, правопис, клавиатура, размери, теми, axe. Очакванията се смятат тук от kitchen.json/search.json, без кода на търсенето.
import { BASE, eq, ok, start } from './lib.mjs';
import { createRequire } from 'node:module'; import fs from 'node:fs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const BG = '/bg/tursene/', EN = '/en/search/';
const t = await start('f06-search', { bypassCSP: false });
const P = () => t.page, loc = (s) => P().locator(s), sent = [];
P().on('request', (r) => sent.push(r.url()));
const settled = () => P().waitForFunction(() => { const l = document.getElementById('search-results'); return l?.dataset.ready !== undefined && !l.hasAttribute('aria-busy'); });
const open = async (u) => { await t.go(u); await settled(); };
const at = (l, q, extra = '') => open(`${l}?q=${encodeURIComponent(q)}${extra}`);
const type = async (q, enter = true) => { await loc('#q').fill(q); if (enter) await loc('#q').press('Enter'); else await P().waitForTimeout(320); await P().waitForTimeout(30); await settled(); };
const chips = () => loc('[data-chip] > span:first-child').allInnerTexts();
const urls = () => loc('.result').evaluateAll((l) => l.map((x) => new URL(x.dataset.url, location.href).pathname));
const param = (k) => new URL(P().url()).searchParams.get(k);
const facts = async (l) => { const [k, s] = await P().evaluate(async (x) => Promise.all(['kitchen', 'search'].map((f) => fetch(`/${x}/${f}.json`).then((r) => r.json()))), l); return new Map(k.recipes.map((r) => [r.u, { ...r, lines: s.r[r.i][0].map((n) => s.l[n][0]), cat: s.r[r.i][4][0] }])); };
const axe = async (n) => { await P().evaluate(AXE); eq(await P().evaluate(async () => (await axe.run('main', { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((x) => x.target).join(' | ')}`)), [], `axe ${n}`); };
const MUSH = /гъб|печурк|манатарк|смръчкул|трюфел|mushroom|morel|porcini|truffle/i, CHICKEN = /пиле|chicken/i;

await t.step('обикновена дума остава директно търсене; адресът пази заявката', async () => {
  await open(BG); ok((await urls()).length > 20); eq(await loc('#search-terms').isVisible(), false);
  await type('баница', false); eq(param('q'), 'баница'); eq(await chips(), []); ok((await urls()).some((u) => u.includes('banitsa'))); ok(await loc('.result mark').count());
});
let bg, en;
await t.step('„свинско до 60 минути без сметана“: етикети, вярно време и съставки, „Защо“ и бележка за алергии', async () => {
  bg = await facts('bg'); await at(BG, 'свинско до 60 минути без сметана'); eq(await chips(), ['със свинско', 'без сметана', 'до 1 ч']);
  const got = await urls(); ok(got.length); for (const u of got) { const r = bg.get(u); ok(r.m <= 60, u); ok(r.lines.some((x) => /свинск|бекон|шунк|прошут|кървавиц|наденич/i.test(x)), u); ok(!r.lines.some((x) => /сметана/i.test(x)), u); }
  for (const r of bg.values()) if (r.m <= 60 && r.lines.some((x) => /свинск/i.test(x)) && !r.lines.some((x) => /сметана/i.test(x))) ok(got.includes(r.u), `пропусната ${r.i}`);
  eq(await loc('.result-why').count(), got.length); ok(/общо.*не открихме сметана/s.test(await loc('.result-why').first().innerText())); ok(/алергия/.test(await loc('#search-without').innerText()));
});
await t.step('„под“ и „до“ са различни при точно 30 минути', async () => {
  const dish = [...bg.values()].find((r) => r.i === 'katino-meze'); eq(dish.m, 30);
  await type('свинско до 30 минути'); ok((await urls()).includes(dish.u)); await type('свинско под 30 минути'); ok(!(await urls()).includes(dish.u)); eq((await chips())[1], 'под 30 мин');
});
await t.step('„вечеря за 6 души“: достатъчно порции, най-близките първи, обяснено „вечеря“', async () => {
  await type('вечеря за 6 души'); const s = (await urls()).map((u) => bg.get(u)); ok(s.length); ok(s.every((r) => r.s >= 6 && /Основни|Супи/.test(r.cat))); ok(/основните ястия и супите/.test(await loc('#search-asks').innerText()));
  const six = s.filter((r) => r.s === 6).length; ok(s.slice(0, six).every((r) => r.s === 6));
});
await t.step('„постно без орехи“ и предложението за всички ядки', async () => {
  await type('постно без орехи'); for (const u of await urls()) { const r = bg.get(u); ok(!r.lines.some((x) => /орех(?!че)|месо|телешк|свинск|пилешк|сирене|краве масло|прясно мляко|яйц|риба/i.test(x)), `${u} ${r.lines}`); }
  await loc('#search-asks button').click(); await settled(); eq(await loc('#q').inputValue(), 'постно без ядки'); for (const u of await urls()) ok(!bg.get(u).x.includes('Ядки'), u);
});
await t.step('нула резултати: „без“ не се маха само; предложенията водят до рецепти', async () => {
  await type('пиле до 30 минути без гъби'); eq((await urls()).length, 0); ok(/Няма рецепта/.test(await loc('#search-status').innerText()));
  const opts = await loc('#search-zero [data-option]').evaluateAll((l) => l.map((x) => x.dataset.option)); eq(opts[0], 'max'); ok(opts.every((o, i) => !o.startsWith('exclude') || opts.slice(i).every((x) => x.startsWith('exclude'))));
  await loc('[data-option="max"]').click(); await settled(); const got = await urls(); ok(got.length); for (const u of got) { const r = bg.get(u); ok(!r.lines.some((x) => MUSH.test(x)), u); ok(r.lines.some((x) => CHICKEN.test(x)), u); }
  ok((await chips()).includes('без гъби')); const least = Math.min(...[...bg.values()].filter((r) => r.lines.some((x) => /пилешк[аио][а-я]* (?!бульон)|пиле/i.test(x)) && !r.lines.some((x) => MUSH.test(x))).map((r) => r.m)); ok(bg.get(got[0]).m >= least);
});
await t.step('махане на етикет с мишка и с клавиатура; фокусът остава при етикетите', async () => {
  await type('свинско без сметана до 60 минути за 2 души'); eq((await chips()).length, 4);
  await loc('[data-chip="max"]').click(); await settled(); eq((await chips()).length, 3); ok(!/60/.test(param('q')));
  await loc('[data-chip="servings"]').focus(); await P().keyboard.press('Enter'); await settled(); eq(await chips(), ['със свинско', 'без сметана']); ok(await P().evaluate(() => document.activeElement?.matches('[data-chip]')));
  await P().keyboard.press('Space'); await settled(); eq(await chips(), ['със свинско']); await loc('[data-chip]').click(); await settled(); eq(await loc('#q').inputValue(), ''); eq(param('q'), null); eq(await P().evaluate(() => document.activeElement?.id), 'q');
});
await t.step('„Назад“ и „Напред“ връщат заявката, етикетите и филтрите', async () => {
  await open(BG); await type('баница'); await type('десерт без ядки'); const sel = loc('#f-difficulty'), v = await sel.locator('option').nth(1).getAttribute('value'); await sel.selectOption(v); await settled(); const with3 = await urls();
  await P().goBack(); await settled(); eq(await loc('#q').inputValue(), 'десерт без ядки'); eq(await sel.inputValue(), ''); await P().goBack(); await settled(); eq(await loc('#q').inputValue(), 'баница'); eq(await chips(), []);
  await P().goForward(); await settled(); await P().goForward(); await settled(); eq(await sel.inputValue(), v); eq(await urls(), with3); eq((await chips()).length, 2);
  const link = loc('.result a').first(); await link.click(); await P().waitForLoadState('load'); await P().goBack(); await P().waitForFunction(() => document.getElementById('q')?.value); await settled(); eq(await loc('#q').inputValue(), 'десерт без ядки'); eq(await urls(), with3);
});
await t.step('ръчните филтри важат заедно с условията и се чистят', async () => {
  await at(BG, 'без гъби', `&category=${encodeURIComponent('Десерти')}`); let got = await urls(); ok(got.length); ok(got.every((u) => bg.get(u).cat === 'Десерти' && !bg.get(u).lines.some((x) => MUSH.test(x))));
  await type('свинско без сметана'); eq((await urls()).length, 0); await loc('[data-option="filters"]').click(); await settled(); ok((await urls()).length); eq(param('category'), null); eq((await chips()).length, 2);
  await loc('#f-difficulty').selectOption({ index: 1 }); await settled(); await loc('#filters-reset').click(); await settled(); eq(param('difficulty'), null);
});
await t.step('думи извън условията се търсят в текста, но само сред отговарящите рецепти', async () => { await at(BG, 'баница без праз'); eq(await chips(), ['думите „баница“', 'без праз']); const got = await urls(); ok(got.length); for (const u of got) ok(!bg.get(u).lines.some((x) => /праз/i.test(x)), u); ok(got.some((u) => /banitsa/.test(u))); });
await t.step('несигурното е накрая и казва кое да се провери', async () => {
  await at(BG, 'без лук'); const rows = await loc('.result').evaluateAll((l) => l.map((x) => !!x.querySelector('.result-check'))); ok(rows.length); ok(rows.every((x, i) => !x || rows.slice(i).every(Boolean)), 'проверете е накрая');
  for (const u of await urls()) ok(!bg.get(u).lines.some((x) => /(?<![а-я])лук(?![а-я])/i.test(x.replace(/(?:праз|див|зелен) лук|лук резанка/gi, ''))), u);
});
await t.step('правопис: „Може би имахте предвид“ при условия и при обикновена дума; точните думи', async () => {
  await type('свинскко без сметанна'); ok(/Може би имахте предвид „свинско“/.test(await loc('#search-asks').innerText())); eq(await chips(), ['със свинско', 'без сметана']);
  await type('банитца'); if (!(await urls()).length) { await loc('#search-asks button').click(); await settled(); ok((await urls()).length); }
  await type('свинско без сметана'); await P().getByRole('button', { name: 'Търси точно тези думи' }).click(); await settled(); eq(param('mode'), 'words'); eq(await chips(), []); ok(/не се прилагат/.test(await loc('#search-asks').innerText())); await P().reload(); await settled(); eq(await chips(), []); await loc('#search-asks button').click(); await settled(); eq((await chips()).length, 2);
});
await t.step('HTML в заявката е само текст', async () => { await at(BG, '<img src=x onerror=alert(1)> без лук „<b>х</b>“'); eq(await loc('main img[src="x"]').count(), 0); eq(await loc('#search-chips b').count(), 0); });
await t.step('бързо писане при бавна мрежа: остава последната заявка', async () => {
  await P().route('**/search.json', async (r) => { await new Promise((f) => setTimeout(f, 1200)); await r.continue().catch(() => {}); });
  await open(BG); await loc('#q').fill('пиле без гъби'); await loc('#q').press('Enter'); await P().waitForTimeout(100); ok(await loc('#search-results[aria-busy]').count()); eq(await loc('#search-status').innerText(), 'Търсене…');
  await loc('#q').fill('баница'); await P().waitForTimeout(1900); await settled(); eq(await chips(), []); ok((await urls()).some((u) => u.includes('banitsa'))); eq(param('q'), 'баница');
  await loc('#q').fill(''); for (const w of 'десерт без ядки') await loc('#q').pressSequentially(w, { delay: 15 }); await P().waitForTimeout(1800); await settled(); eq(await chips(), ['без ядки', 'десерти'].reverse()); await P().unroute('**/search.json');
});
await t.step('без данни: ясно съобщение, никакви непроверени рецепти, „Опитай пак“ работи', async () => {
  const before = t.errors.length; await P().route('**/search.json', (r) => r.abort()); await at(BG, 'десерт без ядки'); eq((await urls()).length, 0); ok(/не се заредиха/.test(await loc('#search-zero').innerText()));
  await P().unroute('**/search.json'); await loc('#search-zero button').click(); await settled(); ok((await urls()).length); eq(await loc('#search-zero').isVisible(), false); t.errors.splice(before); // отказаната заявка е нарочна
});
await t.step('английската страница: същите условия на английски', async () => {
  en = await facts('en'); await at(EN, 'pork up to 60 minutes without cream'); eq(await chips(), ['with pork', 'no cream', 'up to 1 h']); const got = await urls(); ok(got.length); for (const u of got) { const r = en.get(u); ok(r.m <= 60 && !r.lines.some((x) => /\bcream\b(?! cheese)/i.test(x)), u); } ok(/in total/.test(await loc('.result-why').first().innerText()));
  await type('chicken under 30 minutes without mushrooms'); eq((await urls()).length, 0); ok(/No recipe/.test(await loc('#search-status').innerText())); ok(!/[а-я]/i.test(await loc('main').innerText()), 'няма кирилица'); await axe('en нула');
});
await t.step('заявката не напуска браузъра', async () => { ok(sent.every((u) => new URL(u).origin === new URL(BASE).origin || !/^http/.test(u))); ok(!sent.some((u) => !/\/(tursene|search)\/\?/.test(u) && /[?&]q=/.test(u))); });
for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) await t.step(`${w} px: нищо не излиза встрани, етикетите са поне 44 px`, async () => {
  await P().setViewportSize({ width: w, height: h }); for (const q of ['свинско до 60 минути без сметана, гъби и целина за 2 души', 'пиле до 30 минути без гъби']) { await at(BG, q); ok(await P().evaluate(() => document.documentElement.scrollWidth <= innerWidth), q); ok((await loc('[data-chip], #search-zero button').evaluateAll((l) => l.every((x) => x.getBoundingClientRect().height >= 43.5))), q); }
});
const MILK = /(?<!кокосово |бадемово |овесено |соево )мляко|сметана|сирене|кашкавал|краве масло|(?<!coconut |almond |oat |soy )milk|cream(?! of tartar)|cheese|(?<!peanut |almond |cocoa )butter(?!nut)/i, YOLK = /яйц|жълтъ|белтъ|\beggs?\b|yolk/i;
await t.step('„без краве мляко“ и „без сурови яйца“: продуктът не става „с“, казва се какво е скрито и нито един резултат не го съдържа', async () => {
  for (const [u, l, q, re, say] of [[BG, 'bg', 'без краве мляко', MILK, /„краве мляко“/], [BG, 'bg', 'без сурови яйца', YOLK, /„сурови яйца“/], [EN, 'en', "without cow's milk", MILK, /cow's milk/], [EN, 'en', 'without raw eggs', YOLK, /raw eggs/]]) {
    await at(u, q); const c = await chips(); eq(c.length, 1, q); ok(/^(без|no) /i.test(c[0]), `${q}: ${c}`); ok(say.test(await loc('main').innerText()), q);
    const f = await facts(l), list = await urls(); ok(list.length > 0, q); for (const x of list) { const bad = (f.get(x)?.lines ?? []).filter((s) => re.test(typeof s === 'string' ? s : s[0])); if (bad.length) ok(await loc(`.result[data-url="${x}"]`).getByText(/Проверете|Check/).count(), `${q}: ${x}: ${bad}`); }
  }
});
await t.step('светла и тъмна тема, намалено движение, axe', async () => {
  for (const scheme of ['light', 'dark']) { await P().emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' }); await P().setViewportSize({ width: 390, height: 844 }); await at(BG, 'свинско до 60 минути без лук'); await axe(`bg ${scheme}`); if (scheme === 'dark') await t.shot('f06-telefon'); }
  await P().emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' }); await P().setViewportSize({ width: 1280, height: 900 }); await at(BG, 'пиле до 30 минути без гъби'); await axe('bg нула'); await t.shot('f06-kompyutar');
});
await t.end();
