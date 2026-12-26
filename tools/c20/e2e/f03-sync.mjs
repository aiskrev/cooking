// F03 със списък в профила (ENABLE_EBAG_SYNC=1): гост, потребител, две устройства, офлайн, конфликт при повторно свързване, друг профил.
// Сглобяване: C20_SUFFIX=-ebag ENABLE_EBAG_SYNC=1 bash tools/c20/build.sh mini. Сървърът тук е имитация със същите правила за версиите;
// истинската сървърна част се проверява в cms/test/ebag.test.mjs. Нищо не се изпраща към eBag.
import { BASE, eq, ok, start } from './lib.mjs';
const R = 'domashni-galushki-s-magdanoz', R2 = 'chushki-byurek', L = '/bg/spisak/';
const t = await start('f03-sync');
const db = new Map(), calls = []; let down = false;
const acc = (id) => { if (!db.has(id)) db.set(id, { rev: 0, entries: [] }); return db.get(id); };
/** Имитация на профила за един браузър; user – номер или null */
async function serve(ctx, who) {
  await ctx.route('**/api/**', async (route) => {
    const q = route.request(), p = new URL(q.url()).pathname; calls.push(`${q.method()} ${p}`);
    if (down) return route.abort('internetdisconnected');
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (p === '/api/account/me') return json(200, { user: who.id ? { id: who.id, email: 'proba@example.com', displayName: 'Проба', role: 'user', locale: 'bg', emailVerified: true, createdAt: 1 } : null, csrf: 'x' });
    if (p !== '/api/account/shopping') return json(404, {});
    if (!who.id) return json(401, { error: 'няма вход' });
    const a = acc(who.id); if (q.method() === 'GET') return json(200, a);
    const b = q.postDataJSON(); if (b.rev !== a.rev) return json(409, { error: 'стар', code: 'stale', ...a });
    const extra = b.extra === undefined ? a.extra : b.extra, next = { rev: a.rev + 1, entries: b.entries, ...(extra && (Object.keys(extra.m).length || Object.keys(extra.e).length) ? { extra } : {}) }; db.set(who.id, next); return json(200, { ok: true, ...next });
  });
  if (who.id) await ctx.addCookies([{ name: 'mstate', value: '1', url: BASE }]);
}
const list = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('shopping-list') ?? '[]')), ids = async (p) => (await list(p)).map((e) => e.id ?? e.slug);
const add = async (p, r) => { await p.goto(`${BASE}/bg/recepti/${r}/`); await p.locator('[data-add-list]').click(); await p.waitForFunction(() => document.querySelector('[data-tools-status]').textContent.trim()); };
const manual = async (p, x) => { await p.locator('#shop-new').fill(x); await p.keyboard.press('Enter'); };
const until = async (fn, m) => { for (let i = 0; i < 60; i++) { if (await fn()) return; await new Promise((r) => setTimeout(r, 200)); } throw new Error(`не се случи: ${m}`); };
const P = () => t.page, guest = { id: null };
await serve(t.context, guest);

await t.step('гост: списъкът работи, бутонът за eBag се вижда, без заявки за профил', async () => { await add(P(), R); calls.length = 0; await t.go(L); ok(await P().locator('[data-sync] a').isVisible()); await manual(P(), 'Кафе'); await P().waitForTimeout(1600); eq(calls, []); });
await t.step('вход: списъкът на госта, ръчният ред и купеното отиват в профила', async () => {
  await P().locator('.shop-list .ing-check').first().check(); guest.id = 1; await t.context.addCookies([{ name: 'mstate', value: '1', url: BASE }]); await t.go(L); await until(() => acc(1).entries.length === 1 && acc(1).extra, 'запис в профила');
  const e = acc(1).entries[0]; eq([e.slug, e.checked, e.got, e.base], [R, [0], { 0: 300 }, 4]); eq(Object.values(acc(1).extra.m).map((m) => m.t), ['Кафе']);
});
const two = await t.context.browser()?.newContext({ viewport: { width: 1000, height: 800 }, locale: 'bg-BG' }) ?? null;
let B;
await t.step('второ устройство: същият списък, отметката и ръчният ред идват от профила', async () => {
  B = two ?? null; ok(B, 'няма втори контекст'); await B.addInitScript(() => localStorage.setItem('cookie-notice-v2', '2026-12-25')); await serve(B, { id: 1 }); const p = await B.newPage(); await p.goto(BASE + L); await p.locator('.shop-list section[data-batch]').first().waitFor();
  eq(await ids(p), [R]); ok(await p.locator('.shop-list .ing-check').first().isChecked()); ok(/Кафе/.test(await p.locator('[data-list]').innerText())); B.page = p;
});
await t.step('офлайн: промените остават в браузъра и страницата го казва; при връзка двете устройства се сливат без загуба', async () => {
  const a = P(), b = B.page; down = true;
  await manual(a, 'Свещи'); await until(async () => /запазен в този браузър/.test(await a.locator('[data-status]').innerText()), 'съобщение без връзка');
  await a.locator(`[data-f="more:${R}"]`).click(); await a.waitForTimeout(1500); down = false;
  // междувременно другото устройство добавя рецепта и изтрива „Кафе“
  await add(b, R2); await b.goto(BASE + L); await b.locator('.shop-list section').filter({ hasText: 'Добавени от вас' }).locator('.link-btn').first().click(); await until(() => acc(1).entries.length === 2 && Object.values(acc(1).extra.m).some((m) => m.x), 'второто устройство в профила');
  await a.reload(); await until(async () => (await ids(a)).length === 2, 'сливане'); const s = acc(1); eq(s.entries.find((e) => e.slug === R).servings, 5); await until(() => Object.values(acc(1).extra.m).some((m) => m.t === 'Свещи'), 'ръчният ред в профила');
  const text = await a.locator('[data-list]').innerText(); ok(/Свещи/.test(text) && !/Кафе/.test(text), 'изтритото не се връща'); ok(/Купени 300 г, остават 75 г/.test(text), text.slice(0, 200));
});
await t.step('конфликт: двете устройства променят едновременно – 409, ново сливане, нищо не се губи', async () => {
  const a = P(), b = B.page; await b.reload(); await b.waitForTimeout(600); calls.length = 0; await Promise.all([manual(a, 'Ред от А'), manual(b, 'Ред от Б')]);
  await until(() => { const m = Object.values(acc(1).extra.m).map((x) => x.t); return m.includes('Ред от А') && m.includes('Ред от Б'); }, 'и двата реда в профила'); await b.reload(); await until(async () => /Ред от А/.test(await b.locator('[data-list]').innerText()), 'редът от А на Б');
});
await t.step('премахната рецепта и втора партида: изтриването се пренася, партидите са отделни', async () => {
  const a = P(), b = B.page; await a.goto(`${BASE}/bg/recepti/${R}/`); await a.locator('[data-add-list]').click(); await a.locator('[data-add-batch]').click(); await until(() => acc(1).entries.some((e) => e.id === `${R}~2`), 'втора партида в профила');
  await b.goto(BASE + L); await until(async () => (await ids(b)).length === 3, 'партидите на Б'); await b.locator(`.shop-list section[data-batch="${R2}"] .link-btn`).last().click(); await until(() => !acc(1).entries.some((e) => e.slug === R2), 'изтрита в профила'); await a.goto(BASE + L); await until(async () => !(await ids(a)).includes(R2), 'изтрита на А'); eq((await ids(a)).sort(), [R, `${R}~2`].sort());
});
await t.step('стар запис в профила (без нови полета) се показва и не губи ръчните редове', async () => { const a = acc(1); db.set(1, { ...a, rev: a.rev + 1, entries: [{ slug: R, servings: 4, titles: { bg: 'Галушки' }, items: ['300 г брашно'], itemsByLang: {}, at: Date.now() + 5 }] }); await t.go(L); await until(async () => (await list(P()))[0]?.items[0] === '300 г брашно', 'старият запис'); await P().locator('[data-view-btn="total"]').click(); ok(/300 г/.test(await P().locator('[data-rows]').innerText())); ok(/Свещи/.test(await P().locator('[data-rows]').innerText())); });
await t.step('друг профил в същия браузър не получава списъка на предишния', async () => { await P().waitForTimeout(1500); guest.id = 2; await t.go(L); await until(async () => (await ids(P())).length === 0, 'чужди рецепти'); await P().waitForTimeout(500); eq(acc(2).entries, []); eq(Object.values(acc(2).extra?.m ?? {}).filter((m) => m.t), []); });
await t.step('нищо не е изпратено към eBag', async () => { eq(calls.filter((c) => /ebag/i.test(c)), []); });
await two?.close();
await t.end();
