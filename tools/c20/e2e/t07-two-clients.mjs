// T07 (уеб ↔ уеб): две отделни среди сменят списък и бележка без интернет, връзката се връща в обратен ред, заявките се повтарят.
// Проверява се за загуба, дубликат, върнат изтрит запис и видимост за чужд профил. Клиентът в приложението не е част от този сценарий.
import { ALL, ONE, R, R2, R3, TWO, client, eq, finish, ok, quiet, until } from './f19-lib.mjs';
const A = await client('t07-two-clients'), B = await client('t07-b'), t = A.t;
const tab = { A: {}, B: {} };
/** Отваря списъка и дневника, докато има връзка: после двата раздела работят без нея */
async function tabs(c, o) { o.list ??= c.page; o.diary ??= await c.t.context.newPage(); await c.go('/bg/spisak/', o.list); await c.diary(o.diary); await c.done(o.diary); }

await t.step('подготовка: общ списък и готвене с бележка на двете среди', async () => {
  await A.login(ONE); await A.enable(ALL); await A.go(`/bg/recepti/${R}/`); await A.page.locator('[data-add-list]').click(); await A.page.locator('[data-cooked-toggle]').first().click(); await A.page.waitForFunction(() => document.querySelector('[data-actions-status]').textContent.trim());
  await A.go('/bg/spisak/'); await A.manual('Кафе'); await A.fresh(); await A.diary(); await A.note('Общо начало'); await A.fresh();
  await B.login(ONE); await B.enable(ALL); eq(await B.list(), { slugs: [R], rows: ['Кафе'] }); await tabs(A, tab.A); await tabs(B, tab.B);
  ok((await tab.B.diary.locator('[data-diary-list]').textContent()).includes('Общо начало'));
});
let sent = [];
await t.step('без интернет: А и Б сменят списъка и една и съща бележка; Б премахва „Кафе“', async () => {
  await A.offline(true); await B.offline(true);
  await A.manual('Свещи', tab.A.list); await A.note('Бележка от А', tab.A.diary);
  await B.manual('Салфетки', tab.B.list); await tab.B.list.locator('.shop-list section').filter({ hasText: 'Добавени от вас' }).locator('li', { hasText: 'Кафе' }).locator('.link-btn').click(); await B.note('Бележка от Б', tab.B.diary);
  eq((await A.list()).rows, ['Кафе', 'Свещи']); eq((await B.list()).rows, ['Салфетки']);
  await until(async () => /чака връзка/.test(await tab.A.diary.locator('[data-snc-line]').textContent()), 'състояние „чака връзка“'); await t.shot('offline');
});
await t.step('връзката се връща в обратен ред: първо Б, после А; първата заявка на А стига до профила, но отговорът се губи', async () => {
  await B.offline(false); await B.fresh(tab.B.diary);
  await A.t.context.route('**/sync/v1/ops', async (route) => { const body = route.request().postDataJSON(); sent.push(body.ops.map((o) => o.key)); if (sent.length === 1) { await route.fetch(); return route.abort('connectionreset'); } return route.continue(); });
  await A.offline(false); await until(() => sent.length >= 1, 'първа заявка'); await A.fresh(tab.A.diary); eq(sent[1], sent[0], 'повторението е със същите ключове'); await A.t.context.unroute('**/sync/v1/ops');
  await B.fresh(tab.B.list); await A.fresh(tab.A.list);
});
await t.step('списъкът: нищо не е загубено, нищо не е двойно, премахнатото не се връща', async () => {
  const want = { slugs: [R], rows: ['Салфетки', 'Свещи'] }; await until(async () => JSON.stringify(await A.list()) === JSON.stringify(want) && JSON.stringify(await B.list()) === JSON.stringify(want), 'еднакъв списък');
  const [l] = await A.server('list'); eq(l.data.entries.map((e) => e.slug), [R]); eq(Object.values(l.data.extra.m).filter((m) => m.t).map((m) => m.t).sort(), want.rows);
});
await t.step('бележката: и двете версии са запазени, една втора версия, видима и на двете среди; събират се в една', async () => {
  const notes = await A.server('note'), copies = await A.server('copy'); eq([notes.length, copies.length], [1, 1]); eq([notes[0].data.note, copies[0].data.note].sort(), ['Бележка от А', 'Бележка от Б']); eq((await A.server('diary')).length, 1);
  for (const [c, p] of [[A, tab.A.diary], [B, tab.B.diary]]) { await c.fresh(p); await p.locator('[data-snc-copy]').waitFor(); eq(await p.locator('[data-snc-copy]').count(), 1); }
  await tab.A.diary.screenshot({ path: `${process.env.OUT}/${process.env.BROWSER}-conflict.png` });
  await tab.A.diary.locator('[data-snc-copy]').getByRole('button', { name: /^Добави към бележката/ }).click(); await A.fresh(tab.A.diary); await B.fresh(tab.B.diary);
  const [n] = await B.server('note'); ok(/Бележка от А/.test(n.data.note) && /Бележка от Б/.test(n.data.note), n.data.note); eq(await B.server('copy'), []); await until(async () => !(await tab.B.diary.locator('[data-snc-copy]').count()), 'втората версия изчезва и на Б');
});
await t.step('изтрито на А, редактирано по-рано без връзка на Б: записът не възкръсва, а написаното не се губи', async () => {
  await B.offline(true); await B.note('Късна мисъл на Б', tab.B.diary);
  await tab.A.diary.waitForTimeout(600); await tab.A.diary.locator('[data-diary-entry]').getByRole('button', { name: /^Изтрий/ }).click(); await A.fresh(tab.A.diary); eq(await A.server('diary'), []);
  await B.offline(false); await B.fresh(tab.B.diary); eq(await A.server('diary'), []); eq(await A.server('note'), []); eq((await A.server('copy')).map((c) => c.data.note), ['Късна мисъл на Б']);
  await A.fresh(tab.A.diary); eq(await tab.A.diary.locator('[data-diary-entry]').count(), 0); await until(async () => (await tab.B.diary.locator('[data-diary-entry]').count()) === 0, 'махнат и на Б');
});
await t.step('повторени стари заявки от Б: профилът не се променя', async () => {
  const before = await B.api('/api/account/sync/v1'), u = before.body.user, ops = [{ key: crypto.randomUUID(), op: 'put', kind: 'diary', id: crypto.randomUUID(), base: 0, at: Date.now(), data: { recipe: R2, titles: { bg: 'Проба' }, date: '2026-12-29', servings: 2, rating: null, collections: [], family: false } }];
  const one = await B.api('/api/account/sync/v1/ops', 'POST', { owner: u, ops }), two = await B.api('/api/account/sync/v1/ops', 'POST', { owner: u, ops }); eq([one.body.results[0].status, two.body.results[0].repeat], ['ok', true]); eq(one.body.results[0].ver, two.body.results[0].ver); eq((await B.server('diary')).length, 1);
});
await t.step('чужд профил в същия браузър: нищо от първия не се вижда и не се пренася', async () => {
  const [entry] = await B.server('diary'); await tab.B.diary.close(); await B.logout(); ok(!/Салфетки|Късна мисъл|Общо начало/.test(await B.raw()), 'остатъци в браузъра');
  await B.login(TWO); eq(await B.server('favorite,list,menu,diary,note,copy,last'), []); const u = (await B.api('/api/account/sync/v1')).body.user;
  const r = await B.api('/api/account/sync/v1/ops', 'POST', { owner: u, ops: [{ key: crypto.randomUUID(), op: 'delete', kind: 'diary', id: entry.id, base: 1e6, at: Date.now() }] }); ok(['same', 'deleted', 'ok', 'invalid'].includes(r.body.results[0].status)); eq((await A.server('diary')).length, 1);
  await B.go('/bg/spisak/'); eq(await B.list(), { slugs: [], rows: [] }); void R3;
});
quiet(A, B); await finish(A, B);
