// F16 „За тази рецепта“: статус, произход, проба, редакция, превод, илюстративни снимки, разлика кадър/текст – BG и EN, телефон и компютър, достъпност.
import { createRequire } from 'node:module'; import fs from 'node:fs';
import { BASE, eq, ok, start } from './lib.mjs';
const MEX = { 'aguachile-verde-s-hrupkava-tostada': /скаридите изглеждат сурови/, 'karnitas-s-portokal-i-salsa-verde': /маринован червен лук/, 'sopa-de-lima-s-bistar-bulyon-i-habanero': /хабанеро/, 'barbakoa-de-kordero-s-ancho-i-agave': null, 'tamales-de-elote-s-pile': null };
const A = 'aguachile-verde-s-hrupkava-tostada', bg = (s) => `/bg/recepti/${s}/`, en = (s) => `/en/recipes/${s}/`;
const axe = fs.readFileSync(createRequire('/e/package.json').resolve('axe-core/axe.min.js'), 'utf8');
const t = await start('f16-origin');
const P = () => t.page, txt = async (s) => (await P().locator(s).first().textContent()).replace(/\s+/g, ' ').trim(), n = (s) => P().locator(s).count(), row = (k) => txt(`[data-about-row="${k}"] dd`);
const open = async () => { const s = P().locator('.about-more > summary'); if (!(await P().locator('.about-more[open]').count())) await s.click(); };

await t.go(bg(A));
await t.step('BG: един блок; снимките и разликата се виждат без отваряне, подробностите – след отваряне', async () => {
  eq(await n('[data-about]'), 1); ok(await P().locator('.about .illustrative').isVisible()); ok(/изкуствен интелект/.test(await txt('.about .illustrative')));
  ok(await P().locator('[data-photo-diff]').isVisible()); ok(MEX[A].test(await txt('[data-photo-diff]')));
  ok(/Предстои редакторска проверка/.test(await txt('.about-state'))); ok(!(await P().locator('.about-more dl').isVisible())); await t.shot('bg-closed'); await open(); ok(await P().locator('.about-more dl').isVisible());
});
await t.step('BG: произход, проба, дата на редакция и превод – с думите от рецептата', async () => {
  ok(/преглед/.test(await row('origin')), await row('origin')); eq(await P().locator('[data-trial]').getAttribute('data-trial'), 'none'); ok(/Още нямаме записана проба/.test(await row('trial')));
  const ld = await P().evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((x) => JSON.parse(x.textContent)).flat().find((x) => x['@type'] === 'Recipe'));
  const day = (iso, l) => new Date(iso + 'T00:00:00Z').toLocaleDateString(l, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  eq(await row('edited'), day(ld.dateModified, 'bg-BG')); ok(/английски превод/.test(await row('translation')) && /предстои да бъде проверен/.test(await row('translation'))); await t.shot('bg-open');
});
await t.step('без повторения: старите три бележки ги няма, съветът за снимките не е и в „Съвети“', async () => {
  eq(await P().getByText('Илюстративни снимки', { exact: true }).count(), 2, 'значката на кадъра и бележката'); // <span class=badge> + <strong>
  const body = await P().locator('article.recipe').innerText(); eq(body.split('скаридите изглеждат сурови').length - 1, 1); eq(await n('article.recipe > .notice.illustrative'), 0);
});
await t.step('петте мексикански рецепти на двата езика: статус, AI снимки, превод, разлика', async () => {
  for (const [slug, re] of Object.entries(MEX)) for (const l of ['bg', 'en']) {
    await t.go(l === 'bg' ? bg(slug) : en(slug)); const all = await P().locator('[data-about]').innerText();
    eq(await n('[data-photo-diff]'), re ? 1 : 0, `${slug} ${l}`); if (re && l === 'bg') ok(re.test(all), slug);
    ok(await P().locator('.about .illustrative').isVisible()); ok((l === 'bg' ? /Предстои редакторска проверка/ : /Awaiting editorial review/).test(await txt('.about-state')), slug);
    if (l === 'en') { ok(!/[Ѐ-ӿ]/.test(await P().locator('[data-about]').textContent()), `${slug}: кирилица`); ok(/artificial intelligence/.test(await txt('.small-notice'))); }
  }
});
await t.step('EN: честно за превода и пробата; алергените са на мястото си', async () => {
  await t.go(en(A)); await open(); ok(/no test cook on record/.test(await row('trial'))); ok(/still to be reviewed/.test(await row('translation')));
  ok(await P().locator('.small-notice').first().isVisible()); ok(await P().locator('.allergens').isVisible()); ok(/In the photos the prawns look raw/.test(await txt('[data-photo-diff]'))); await t.shot('en-open');
});
await t.step('нищо вътрешно в HTML: имена, адреси, пътища, преводач, награди', async () => {
  for (const u of [bg(A), en(A), bg('kozunak'), bg('mekitsi')]) {
    const html = await (await P().request.get(BASE + u)).text(), part = html.slice(html.indexOf('data-about'), html.indexOf('</details>', html.indexOf('data-about')));
    ok(part.length > 200); ok(!part.includes('..'), `${u}: двойна точка`); ok(!/@|index\.md|src\/content|D:\\|translator|assisted|provenance|sourceHash|basis|Мишлен|Michelin|наград|award|сертифи|certif/i.test(part), u);
  }
});
await t.step('клавиатура: резюмето се достига с Tab, отваря се с Enter и има видим фокус', async () => {
  await t.go(bg(A)); await P().evaluate(() => { document.querySelector('.recipe-head .actions').lastElementChild.focus(); });
  let hit = false; for (let i = 0; i < 12 && !hit; i++) { await P().keyboard.press('Tab'); hit = await P().evaluate(() => document.activeElement?.matches('.about-more > summary')); }
  ok(hit, 'фокусът не стига до резюмето'); ok((await P().evaluate(() => getComputedStyle(document.activeElement).outlineStyle)) !== 'none');
  await P().keyboard.press('Enter'); ok(await P().locator('.about-more[open]').count()); await P().keyboard.press('Enter'); ok(!(await P().locator('.about-more[open]').count()));
});
await t.step('320–1440 px, светла и тъмна тема: нищо не излиза встрани', async () => {
  for (const [w, h, theme] of [[320, 700, 'light'], [390, 844, 'dark'], [768, 1024, 'light'], [1024, 768, 'dark'], [1440, 900, 'light']]) for (const u of [bg(A), en(A)]) {
    await P().setViewportSize({ width: w, height: h }); await P().emulateMedia({ colorScheme: theme }); await t.go(u); await open();
    eq(await P().evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `${u} ${w}px`);
    const box = await P().locator('.about-more > summary').boundingBox(); ok(box.height >= 44, `${w}px: ${box.height}`);
    ok(!(await P().evaluate(() => [...document.querySelectorAll('[data-about], [data-about] *')].some((e) => Number(getComputedStyle(e).fontWeight) > 400))), 'удебелен текст');
    await P().locator('[data-about]').scrollIntoViewIfNeeded(); if (u === bg(A)) await t.shot(`w${w}-${theme}`);
  }
});
await t.step('axe: без сериозни нарушения на BG и EN', async () => {
  for (const [u, theme] of [[bg(A), 'light'], [en(A), 'dark']]) { await P().setViewportSize({ width: 390, height: 844 }); await P().emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' }); await t.go(u); await open(); await P().evaluate(axe);
    const v = await P().evaluate(async () => (await axe.run('[data-about]', { resultTypes: ['violations'] })).violations.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => `${x.id}: ${x.nodes[0].html.slice(0, 120)}`)); eq(v, [], u); }
});
await t.step('без JavaScript блокът работи: това е чист HTML', async () => {
  const c = await P().context().browser()?.newContext({ javaScriptEnabled: false }).catch(() => null); if (!c) { const html = await (await P().request.get(BASE + bg(A))).text(); ok(/<details class="about-more"/.test(html)); return; }
  const p = await c.newPage(); await p.goto(BASE + bg(A)); await p.locator('.about-more > summary').click(); ok(await p.locator('.about-more dl').isVisible()); await c.close();
});
await t.end();
