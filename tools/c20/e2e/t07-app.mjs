// T07 (сайт ↔ приложение): браузърната страна. Сценариите на приложението (apps/mobile/e2e/20-sync-*.yaml) я викат стъпка по стъпка:
// GET http://localhost:8077/<стъпка> → 200, когато е минала. Пуска се само от tools/c20/f19-mobile.sh.
import http from 'node:http';
import { ALL, ONE, R, R2, TWO, client, eq, finish, ok, quiet, until } from './f19-lib.mjs';
const A = await client('t07-app'), t = A.t, T = 'tikvenik', tab = {}, done = new Set();
const rows = async () => (await A.list()).rows, live = (l) => Object.values(l.data.extra.m).filter((m) => m.t).map((m) => m.t).sort();
const fresh = async () => { await A.fresh(tab.diary ?? A.page); };
const phones = async () => (await A.api('/api/account/sync/v1/devices')).body.devices;
const sent = async () => (await fetch('http://localhost:8099/__sent')).json();
const steps = {
  async start() {
    await A.login(ONE); await A.enable(ALL); await A.go(`/bg/recepti/${R}/`); await A.page.locator('[data-add-list]').click(); await A.page.waitForFunction(() => document.querySelector('[data-tools-status]').textContent.trim());
    await A.go(`/bg/recepti/${R2}/`); await A.page.locator('[data-cooked-toggle]').first().click(); await A.page.waitForFunction(() => document.querySelector('[data-actions-status]').textContent.trim());
    await A.go('/bg/spisak/'); await A.manual('Кафе'); await A.fresh(); await A.diary(); await A.note('Общо начало'); await A.fresh(); eq((await A.server('diary')).length, 1);
  },
  async untouched() { eq((await A.server('favorite,collection,last')).length, 0, 'прегледът не праща нищо'); eq((await A.server('list'))[0].data.entries.map((e) => e.slug), [R]); eq((await phones()).length, 1); },
  async merged() {
    await A.go('/bg/spisak/'); await A.fresh(); await until(async () => JSON.stringify(await A.list()) === JSON.stringify({ slugs: [R, T].sort(), rows: ['Salt', 'Кафе'] }), 'общ списък');
    eq((await A.server('favorite')).map((x) => x.id), [T]); eq((await A.server('collection')).map((x) => x.data.name), ['Winter']); eq((await A.server('collection_item')).length, 1);
    const d = await A.server('diary'); eq(d.map((x) => x.data.recipe).sort(), [R2, T].sort()); /* отбелязаното с бутона в сайта няма заглавия в записа – и сайтът ги взема от каталога */ eq(d.find((x) => x.data.recipe === T).data.titles.bg, 'Тиквеник с орехи'); const [l] = await A.server('last'); eq([l.id, l.data.step], [T, 2]);
    // започнатото в приложението се отваря в сайта на същата стъпка
    const u = (await A.get('profile-sync')).u; eq((await A.get(`cook-session:u${u}:${T}`)).step, 2); await A.go(`/bg/recepti/${T}/`); await A.page.locator('.recipe-head [data-cook-open]').click(); await until(async () => /Стъпка 3/.test(await A.page.locator('body').innerText()), 'стъпка 3 в сайта'); await t.shot('last'); await A.go('/bg/spisak/'); await t.shot('merged', { fullPage: true });
  },
  async offline() {
    tab.list = A.page; tab.diary = await A.t.context.newPage(); await A.go('/bg/spisak/', tab.list); await A.diary(tab.diary); await A.done(tab.diary); await A.offline(true);
    await A.manual('Салфетки', tab.list); await tab.list.locator('.shop-list section').filter({ hasText: 'Добавени от вас' }).locator('li', { hasText: 'Кафе' }).locator('.link-btn').click(); eq(await rows(), ['Salt', 'Салфетки']);
    const i = await tab.diary.locator('[data-diary-entry]').evaluateAll((x) => x.findIndex((e) => /Миш-маш/i.test(e.textContent))); ok(i >= 0); await A.note('Бележка от сайта', tab.diary, i);
  },
  async online() { await A.offline(false); await fresh(); eq((await A.server('note')).find((n) => n.data.note === 'Бележка от сайта') !== undefined, true); },
  async joined() {
    const want = { slugs: [T], rows: ['Bread', 'Salt', 'Салфетки'] }; await until(async () => { await A.fresh(tab.list); return JSON.stringify(await A.list()) === JSON.stringify(want); }, 'еднакъв списък');
    const [l] = await A.server('list'); eq(l.data.entries.map((e) => e.slug), [T]); eq(live(l), want.rows); eq((await A.server('favorite')).map((x) => x.id).sort(), ['banitsa-sas-sirene']);
    const lost = (await sent()).filter((x) => x.lost); ok(lost.length >= 1, 'изгубен отговор'); for (const x of lost) eq((await sent()).filter((y) => JSON.stringify(y.keys) === JSON.stringify(x.keys)).length, 2, 'същите ключове, веднъж повторени');
    const n = await A.server('note'), c = await A.server('copy'); eq(c.length, 1); const main = n.find((x) => x.id === c[0].data.entry).data.note; eq([main, c[0].data.note].sort(), ['Note from phone', 'Бележка от сайта'].sort()); eq((await A.server('diary')).length, 2);
    await A.fresh(tab.diary); await tab.diary.locator('[data-snc-copy]').waitFor(); await tab.diary.screenshot({ path: `${process.env.OUT}/conflict-web.png`, fullPage: true });
  },
  async resolved() { await until(async () => (await A.server('copy')).length === 0, 'събрани'); ok((await A.server('note')).some((n) => /Бележка от сайта/.test(n.data.note) && /Note from phone/.test(n.data.note))); await A.fresh(tab.diary); await until(async () => !(await tab.diary.locator('[data-snc-copy]').count()), 'махната и в сайта'); },
  async deleted() { await until(async () => (await A.server('diary')).length === 1, 'готвенето е изтрито'); eq((await A.server('diary'))[0].data.recipe, T); eq((await A.server('note')).filter((n) => n.data.note).length, 0); await A.fresh(tab.diary); eq(await tab.diary.locator('[data-diary-entry]').count(), 1); eq((await A.server('collection,collection_item')).length, 0); },
  async second() { const B = await client('t07-app-b'); await B.login(TWO); eq(await B.server('favorite,list,diary,note,copy,last,collection'), []); await B.t.context.close(); },
  async 'second-own'() { const B = await client('t07-app-b'); await B.login(TWO); eq((await B.server('favorite')).map((f) => f.id), ['tikvenik']); eq(await B.server('diary,note,last,collection'), []); const l = await B.server('list'); ok(!l.length || (!l[0].data.entries.length && !live(l[0]).length)); await B.t.context.close(); },
  async 'kept-unsent'() { ok(!(await A.server('favorite')).some((f) => f.id === 'mekitsi'), 'непратеното още не е в профила'); },
  async returned() { await until(async () => (await A.server('favorite')).some((f) => f.id === 'mekitsi'), 'непратеното стигна'); eq((await A.server('favorite')).map((f) => f.id).sort(), ['banitsa-sas-sirene', 'mekitsi']); },
  async revoke() {
    await A.go('/bg/profil/#nastroyki', tab.list); await tab.list.locator('[data-snc-devices] li').first().waitFor(); eq((await phones()).length, 1, 'излезлите устройства са махнати'); await tab.list.screenshot({ path: `${process.env.OUT}/devices-web.png`, fullPage: true });
    await tab.list.locator('[data-snc-devices]').getByRole('button', { name: /^Премахни/ }).first().click(); const sure = tab.list.getByRole('button', { name: /^Премахни/ }); await tab.list.waitForTimeout(500); if ((await phones()).length) await sure.last().click(); await until(async () => (await phones()).length === 0, 'кодът е отменен');
  },
  async resumed() { await until(async () => (await A.server('favorite')).some((f) => f.id === R2), 'промяната след нов вход'); eq((await phones()).length, 1); },
  async out() { await until(async () => (await phones()).length === 0, 'изходът е стигнал до сайта'); },
};
http.createServer(async (req, res) => {
  const name = req.url.slice(1); let good = true;
  if (name === 'end') { res.end(); const left = Object.keys(steps).filter((k) => !done.has(k)); await t.step('всички стъпки на сайта са минали', async () => eq(left, [])); quiet(A); await finish(A, { t: { errors: [], context: { close: async () => {} } } }); return; }
  try { if (!steps[name]) throw new Error('непозната стъпка'); await t.step(`сайт: ${name}`, async () => { try { await steps[name](); done.add(name); } catch (e) { good = false; throw e; } }); } catch (e) { good = false; console.log(e.message); }
  res.writeHead(good ? 200 : 500, { 'content-type': 'text/plain; charset=utf-8' }); res.end(good ? 'ok' : 'fail');
}).listen(8077, () => console.log('браузърът чака'));
