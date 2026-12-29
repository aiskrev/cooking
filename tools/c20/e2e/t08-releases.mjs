// T08 в браузър: посетител с любими, списък, дневник и започнато готвене върху издание A; после сайтът минава на издание B, където една
// от рецептите е спряна, друга е редактирана, а трета е нова. Нищо не се губи и нищо не води подвеждащо към липсваща страница.
import fs from 'node:fs';
import { BASE, eq, ok, start } from './lib.mjs';
const X = JSON.parse(fs.readFileSync('x.json', 'utf8')), url = (id) => `/bg/recepti/${id}/`, { NOW, NEXT } = process.env;
const t = await start('t08-releases'), P = () => t.page, L = (s, o) => P().locator(s, o), flat = (s) => s.replace(/\s+/g, ' ').trim();
const store = (k) => P().evaluate((x) => JSON.parse(localStorage.getItem(x) ?? 'null'), k);
const links = (sel) => L(sel).evaluateAll((l) => [...new Set(l.filter((a) => a.offsetParent).map((a) => new URL(a.href).pathname).filter((h) => /^\/bg\/recepti\/[a-z0-9-]+\/$/.test(h)))]);
/** Всяка видима връзка към рецепта трябва да отваря страница */
const alive = async (sel, where) => { for (const h of await links(sel)) eq((await P().request.get(BASE + h)).status(), 200, `${where}: ${h}`); };
let removedTitle;

await t.step('издание A: любими, списък, дневник и започнато готвене с рецептата, която ще бъде спряна', async () => {
  for (const id of [X.removed, X.edited]) {
    await t.go(url(id)); if (id === X.removed) removedTitle = flat(await L('h1').textContent());
    await L('[data-fav-toggle]').first().click(); await L('[data-add-list]').first().click(); await L('[data-cooked-toggle]').first().click();
    await P().waitForFunction(() => /дневника/.test(document.querySelector('[data-actions-status]').textContent));
  }
  await t.go(url(X.removed)); await L('.recipe-head [data-cook-open]').first().click(); await L('dialog.cook[open]').waitFor(); await L('.ck-next').click(); await L('.ck-close').click();
  await t.go('/bg/'); await L(`[data-home-resume] a[href="${url(X.removed)}"]`).waitFor(); // в A картата я показва
  eq((await store('favorites')).sort(), [X.removed, X.edited].sort()); eq((await store('shopping-list')).length, 2); eq((await store('cooking-diary')).entries?.length ?? Object.keys((await store('cooking-diary')).items ?? {}).length, 2);
  eq((await P().request.get(BASE + url(X.added))).status(), 404, 'новата я няма в A');
});
await t.step('сайтът минава на издание B без ново отваряне на браузъра: спряната дава 404, новата се отваря', async () => {
  fs.rmSync(NOW); fs.symlinkSync(NEXT, NOW);
  eq((await P().request.get(BASE + url(X.removed))).status(), 404); await t.go(url(X.added)); eq(flat(await L('h1').textContent()), X.title.bg);
  await t.go(url(X.edited)); ok((await L('main').innerText()).includes(X.step.bg.trim()), 'новият текст'); eq(Number(await L('[data-servings]').first().textContent()), X.after, 'новите порции');
});
await t.step('любими: редактираната е там; за спряната се казва, вместо да изчезне мълчаливо; изборът не е изтрит', async () => {
  await t.go('/bg/lyubimi/'); await L('[data-fav-item]:not([hidden])').first().waitFor(); await alive('main a', 'любими');
  eq(await L('[data-fav-item]:not([hidden])').count(), 1); ok(/вече не са на сайта: 1\./.test(flat(await L('main').innerText())), 'съобщение за спряната'); ok((await store('favorites')).includes(X.removed), 'записът остава');
  await L('[data-fav-gone] button').click(); eq(await store('favorites'), [X.edited]); ok(await L('[data-fav-gone]').isHidden(), 'махната само след натискане');
});
await t.step('списък: продуктите на спряната остават с името ѝ, без връзка към липсваща страница', async () => {
  await t.go('/bg/spisak/'); await L('main').getByText(removedTitle).first().waitFor(); await alive('main a', 'списък'); eq((await store('shopping-list')).length, 2);
});
await t.step('дневник: и двата записа остават с имената си, без връзка към липсваща страница', async () => {
  await t.go('/bg/dnevnik/'); await L('[data-diary-entry]').first().waitFor(); eq(await L('[data-diary-entry]').count(), 2); ok((await L('[data-diary-list]').innerText()).includes(removedTitle)); await alive('[data-diary-list] a', 'дневник');
});
await t.step('„Продължете готвенето“ не води към липсваща страница', async () => { await t.go('/bg/'); await L('[data-home-resume]').waitFor({ state: 'attached' }); await P().waitForTimeout(1500); await alive('[data-home-resume] a', 'начална'); ok(await L('[data-home-resume]').isHidden(), 'без празна карта'); });
await t.step('търсенето намира новата и не намира спряната', async () => {
  await t.go(`/bg/tursene/?q=${encodeURIComponent(X.title.bg)}`); await P().waitForFunction((h) => [...document.querySelectorAll('main a')].some((a) => a.offsetParent && a.pathname === h), url(X.added));
  await t.go(`/bg/tursene/?q=${encodeURIComponent(removedTitle)}`); await P().waitForTimeout(2500); ok(!(await links('main a')).includes(url(X.removed)), 'спряната не е в резултатите');
});
await t.end();
