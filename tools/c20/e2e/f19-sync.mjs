// F19 (уеб): изключена по подразбиране, избор и преглед, обединяване, меню в профила (F02), таймери, прекъсната заявка, изтекла сесия, изтрито,
// друг профил и друг раздел, дълго отсъствие, повреден запис, без място, телефони с приложението, спиране, клавиатура, axe, размери, теми, английски.
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { ALL, BASE, ONE, PW, R, R2, R3, SETTINGS, TWO, client, eq, finish, ok, quiet, until } from './f19-lib.mjs';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const A = await client('f19-sync'), B = await client('f19-b'), t = A.t;
const day = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia' }).format(Date.now() + n * 864e5), D1 = day(1), D2 = day(2);
const menu = (slots, people = {}) => ({ v: 1, start: 1, extra: false, people: { breakfast: 2, lunch: 2, dinner: 2, extra: 2, ...people }, slots, sent: {} });
const slots = async (c) => (await c.get('week-menu'))?.slots ?? {};
const axe = async (n) => { await A.page.evaluate(AXE); eq(await A.page.evaluate(async () => (await axe.run('[data-snc]', { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((x) => x.target).join(' | ')}`)), [], `axe ${n}`); };

await t.step('изключена по подразбиране: гост и влязъл не теглят кода ѝ, няма записи и заявки', async () => {
  const seen = []; A.page.on('request', (r) => { if (/sync-(run|panel|diary)|account\/sync/.test(r.url())) seen.push(r.url()); });
  await A.go('/bg/'); await A.go(`/bg/recepti/${R}/`); await A.go('/bg/sedmichno-menyu/'); await A.login(ONE); await A.go('/bg/'); await A.go(`/bg/recepti/${R}/`); await A.go('/bg/sedmichno-menyu/'); await A.go('/bg/spisak/'); await A.page.waitForTimeout(800);
  eq(seen, []); ok(!/profile-sync/.test(await A.raw()));
});
await t.step('преглед: брой тук и в профила; „Остави както е“ не променя нищо никъде', async () => {
  await A.go('/bg/sedmichno-menyu/'); await A.set('week-menu', menu({ [`${D1}.dinner`]: { r: R, n: 2 }, [`${D2}.lunch`]: { r: R2, n: 3 } }));
  await A.go(`/bg/recepti/${R}/`); await A.page.locator('[data-add-list]').click(); await A.page.waitForFunction(() => document.querySelector('[data-tools-status]').textContent.trim());
  await A.panel(); eq(await A.status(), 'Изключена.'); eq(await A.page.locator('[data-snc-form] :checked').count(), 0); ok(await A.page.locator('[name=cat][value=photos]').isDisabled());
  const before = await A.raw(); await A.page.locator('[data-snc-look]').click(); ok(/Изберете поне едно/.test(await A.status()));
  await A.look(ALL); eq(await A.row('menu'), [2, 0, 0]); eq(await A.row('list'), [1, 0, 0]); ok(!(await A.page.locator('[data-snc-prefer]').isVisible())); await A.page.locator('[data-snc-leave]').click(); ok(/Нищо не е променено/.test(await A.status()));
  eq(await A.raw(), before); eq(await A.server('favorite,list,menu,diary,note,last'), []);
});
await t.step('включване: менюто, списъкът и любимите са в профила; състоянието е ясно', async () => {
  await A.enable(ALL); const m = await A.server('menu'); eq(m.filter((x) => /^\d/.test(x.id)).map((x) => [x.id, x.data.r, x.data.n]).sort(), [[`${D1}.dinner`, R, 2], [`${D2}.lunch`, R2, 3]].sort()); eq((await A.server('list'))[0].data.entries.map((e) => e.slug), [R]);
  eq((await A.get('profile-sync')).on, ALL); await t.shot('panel', { fullPage: true });
});
await t.step('втора среда с друго меню: прегледът показва различното и човекът избира; останалото се събира', async () => {
  await B.login(ONE); await B.set('week-menu', menu({ [`${D1}.dinner`]: { r: R3, n: 6 }, [`${D1}.lunch`]: { r: R3, n: 1 } })); await B.panel(); await B.look(ALL);
  eq(await B.row('menu'), [2, 2, 1]); ok(await B.page.locator('[data-snc-prefer]').isVisible()); await B.page.screenshot({ path: `${process.env.OUT}/${process.env.BROWSER}-review.png`, fullPage: true });
  eq((await A.server('menu')).length, (await B.server('menu')).length); await B.enable(ALL, 'profile');
  const s = await slots(B); eq([s[`${D1}.dinner`].r, s[`${D1}.lunch`].r, s[`${D2}.lunch`].r], [R, R3, R2]); await A.fresh(); eq(Object.keys(await slots(A)).length, 3); eq((await B.list()).slugs, [R]);
});
await t.step('менюто от едната среда се вижда на отворената страница на другата; премахнатото изчезва', async () => {
  await B.go('/bg/sedmichno-menyu/'); await A.go('/bg/sedmichno-menyu/'); const m = await A.get('week-menu'); delete m.slots[`${D1}.lunch`]; m.slots[`${D1}.dinner`].n = 5; await A.set('week-menu', m); await A.fresh(); await B.fresh();
  const s = await slots(B); eq([Object.keys(s).length, s[`${D1}.dinner`].n], [2, 5]); await until(() => B.page.locator('[data-mn-days]').innerText().then((x) => /Козунак/i.test(x)), 'менюто на страницата');
});
await t.step('последна стъпка: минава на втората среда без таймера; алармата остава само на първата', async () => {
  await A.go(`/bg/recepti/${R}/`); await A.page.locator('.recipe-head [data-cook-open]').click(); await A.page.keyboard.press('ArrowRight'); await A.page.keyboard.press('ArrowRight');
  const u = (await A.get('profile-sync')).u, k = `cook-session:u${u}:${R}`; await until(async () => (await A.get(k))?.step === 2, 'стъпка 3'); await A.go('/bg/recepti/'); const s = await A.get(k); await A.set(k, { ...s, at: Date.now(), timers: { 1: { total: 3600, left: 3600, end: Date.now() + 3600e3 } } }); await A.go('/bg/spisak/'); await A.fresh(); await B.fresh();
  const [l] = await A.server('last'); eq([l.id, l.data.step], [R, 2]); ok(!/timer|"end"/.test(JSON.stringify(l))); const b = await B.get(k); eq([b.step, b.timers], [2, {}]); ok(Object.keys((await A.get(k)).timers).length === 1);
});
await t.step('без връзка: отбелязана любима влиза в опашката и се праща след връщане на връзката', async () => {
  await A.go(`/bg/recepti/${R2}/`); await until(() => A.page.locator('[data-fav-toggle], [data-fav]').first().isVisible(), 'бутон за любими'); await A.offline(true); await A.page.locator('[data-fav-toggle], [data-fav]').first().click();
  await until(async () => Object.keys((await A.get(`profile-sync-data:${(await A.get('profile-sync')).u}`)).mine).includes(`favorite/${R2}`), 'любимата е в опашката'); await A.offline(false); await A.fresh(); eq((await A.server('favorite')).map((f) => f.id), [R2]);
});
await t.step('прекъсната заявка след запис в профила: повторена със същите ключове, без дубликат', async () => {
  const sent = []; await A.t.context.route('**/sync/v1/ops', async (r) => { sent.push(r.request().postDataJSON().ops.map((o) => o.key)); if (sent.length === 1) { await r.fetch(); return r.abort('connectionreset'); } return r.continue(); });
  await A.go('/bg/sedmichno-menyu/'); const m = await A.get('week-menu'); m.slots[`${D2}.dinner`] = { r: R3, n: 4 }; await A.set('week-menu', m); await A.page.evaluate(() => window.dispatchEvent(new Event('online'))); await until(() => sent.length === 1, 'първи опит'); await until(() => A.get(`profile-sync-data:1`).then((s) => s.fail.n === 1), 'отбелязан провал'); await A.fresh(); await A.t.context.unroute('**/sync/v1/ops');
  eq(sent[0], sent[1]); eq((await A.server('menu')).filter((x) => x.id === `${D2}.dinner`).length, 1);
});
await t.step('ограничени повторения: след шестия провал спира и показва грешка; натискането започва отначало', async () => {
  await A.panel(); await A.done(); const u = (await A.get('profile-sync')).u, k = `profile-sync-data:${u}`; await A.t.context.route('**/sync/v1/changes*', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"проба"}' }));
  await A.page.evaluate(([x]) => { const s = JSON.parse(localStorage.getItem(x)); s.fail = { n: 5, next: 0 }; localStorage.setItem(x, JSON.stringify(s)); }, [k]); await A.go(SETTINGS); await until(async () => /^Грешка/.test(await A.status()), 'грешка'); eq((await A.get(k)).fail, { n: 6, next: 0 });
  await A.t.context.unroute('**/sync/v1/changes*'); await A.page.locator('[data-snc-now]').click(); await until(async () => /^Синхронизирано в/.test(await A.status()), 'възстановено');
});
await t.step('изтекла сесия: промените остават и чакат; след вход се пращат', async () => {
  await A.go('/bg/sedmichno-menyu/'); const jar = await A.t.context.cookies(); await A.t.context.clearCookies(); await A.t.context.addCookies(jar.filter((c) => !/msid/.test(c.name))); const m = await A.get('week-menu'); m.slots[`${D2}.dinner`].n = 7; await A.set('week-menu', m); await A.go('/bg/sedmichno-menyu/'); await A.page.waitForTimeout(1500);
  eq((await slots(A))[`${D2}.dinner`].n, 7); await A.login(ONE); await A.go('/bg/sedmichno-menyu/'); await A.fresh(); eq((await A.server('menu')).find((x) => x.id === `${D2}.dinner`).data.n, 7);
});
await t.step('дълго отсъствие: курсорът е изтекъл – пълно сравнение; изтритото другаде не се връща, чакащото се праща', async () => {
  await B.go('/bg/sedmichno-menyu/'); await B.done(); const k = `profile-sync-data:${(await B.get('profile-sync')).u}`; await B.go('/bg/politika-za-poveritelnost/').catch(() => {}); await B.t.context.route('**/sync/v1/**', (r) => r.abort('internetdisconnected'));
  await A.go('/bg/sedmichno-menyu/'); const m = await A.get('week-menu'); delete m.slots[`${D2}.lunch`]; await A.set('week-menu', m); await A.fresh();
  await B.go('/bg/spisak/'); await B.page.evaluate(([x]) => { const s = JSON.parse(localStorage.getItem(x)); s.cursor = 'aaaaaaaaaaaaaaaa.1'; localStorage.setItem(x, JSON.stringify(s)); }, [k]); const w = await B.get('week-menu'); w.slots[`${D1}.breakfast`] = { r: R2, n: 1 }; await B.set('week-menu', w); const got = []; B.page.on('response', (r) => { if (/sync\/v1\/changes/.test(r.url())) got.push(r.status()); });
  await B.t.context.unroute('**/sync/v1/**'); await B.fresh(); ok(got.includes(410), got.join()); eq(Object.keys(await slots(B)).sort(), [`${D1}.breakfast`, `${D1}.dinner`, `${D2}.dinner`].sort()); await A.fresh(); eq(Object.keys(await slots(A)).sort(), Object.keys(await slots(B)).sort());
});
await t.step('повреден запис на синхронизацията: пълно сравнение, менюто остава', async () => {
  const u = (await A.get('profile-sync')).u; await A.go('/bg/politika-za-biskvitki/').catch(() => {}); await A.page.evaluate((x) => localStorage.setItem(x, '{счупено'), `profile-sync-data:${u}`); await A.go('/bg/sedmichno-menyu/'); await A.fresh(); eq(Object.keys(await slots(A)).length, 3); eq((await A.server('menu')).filter((x) => /^\d/.test(x.id)).length, 3);
});
await t.step('снимките са отделен избор: без него местната снимка не тръгва, с него се качва', async () => {
  await B.go(`/bg/recepti/${R3}/`); eq((await B.get('profile-sync')).on.includes('photos'), false); await B.enable([...ALL, 'photos']); eq((await B.get('profile-sync')).on.includes('photos'), true); eq(await B.server('photo'), []);
  await B.page.evaluate(async () => { const me = await (await fetch('/api/account/me')).json(); const id = crypto.randomUUID(); await fetch('/api/account/sync/v1/ops', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': me.csrf }, body: JSON.stringify({ owner: me.user.id, ops: [{ key: crypto.randomUUID(), op: 'put', kind: 'diary', id, base: 0, at: Date.now(), data: { recipe: 'mekitsi', titles: { bg: 'Мекици' }, date: '2026-12-29', servings: 2, rating: null, collections: [], family: false } }] }) }); });
  await B.fresh(); await B.diary(); const jpeg = Buffer.from(await B.page.evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 800, height: 600 }), g = c.getContext('2d'); g.fillStyle = '#386'; g.fillRect(0, 0, 800, 600); return c.toDataURL('image/jpeg', 0.9).split(',')[1]; }), 'base64');
  await B.page.waitForTimeout(600); await B.page.locator('[data-diary-entry]').first().getByRole('button', { name: /^Редактирай/ }).click(); await B.offline(true); await B.page.locator('.diary-form input[type=file]').setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: jpeg }); await until(async () => Object.keys((await B.get(`profile-sync-data:${(await B.get('profile-sync')).u}`)).photos).length === 1, 'снимката чака'); await B.offline(false); await B.fresh(); eq((await B.server('photo')).length, 1);
  await A.diary(); await A.fresh(); await until(() => A.page.evaluate(() => document.querySelector('.diary-photos img')?.naturalWidth > 0), 'снимката се вижда на другата среда (четена от профила)');
});
await t.step('телефон с приложението: вход с отделен код, списък и отмяна в профила; кодът не отваря друго', async () => {
  const dev = await A.api('/api/account/sync/v1/devices', 'POST', { email: ONE, password: PW, name: 'Пробен телефон', platform: 'android' }); eq(dev.status, 201); const token = dev.body.token, call = (u) => B.page.evaluate(async ([x, k]) => (await fetch(x, { headers: { authorization: `Bearer ${k}` }, credentials: 'omit' })).status, [u, token]);
  eq([await call('/api/account/sync/v1'), await call('/api/account/export')], [200, 401]); await A.panel(); await A.page.locator('[data-snc-devices] li').waitFor(); ok(/Пробен телефон/.test(await A.page.locator('[data-snc-devices]').innerText())); ok(!(await A.page.content()).includes(token));
  await A.page.locator('[data-snc-devices] button').click(); await until(async () => /премахнат/.test(await A.page.locator('[data-snc-devout]').innerText()), 'съобщение'); eq(await call('/api/account/sync/v1'), 401);
});
await t.step('клавиатура, axe, телефон и компютър, тъмна тема, английски', async () => {
  await A.panel(); await until(async () => /^Синхронизирано/.test(await A.status()), 'готово'); await axe('светла'); await A.page.locator('[data-snc-look]').focus(); await A.page.keyboard.press('Enter'); await A.page.locator('[data-snc-review]').waitFor(); await until(() => A.page.evaluate(() => document.activeElement?.hasAttribute('data-snc-review')), 'фокусът е в прегледа'); await axe('преглед');
  for (const w of [320, 390, 768, 1024, 1440]) { await A.page.setViewportSize({ width: w, height: 900 }); await A.page.waitForTimeout(150); ok(await A.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w}: преливане`); if (w === 390 || w === 1440) { await A.page.locator('[data-snc]').scrollIntoViewIfNeeded(); await t.shot(`w${w}`, { fullPage: true }); } }
  ok(await A.page.evaluate(() => [...document.querySelectorAll('[data-snc] *')].every((e) => Number(getComputedStyle(e).fontWeight) <= 400)), 'удебелен текст');
  await A.page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await A.page.waitForTimeout(400); await axe('тъмна'); await A.page.setViewportSize({ width: 390, height: 900 }); await t.shot('dark', { fullPage: true }); await A.page.setViewportSize({ width: 1280, height: 900 });
  await A.go('/en/account/#nastroyki'); await A.page.locator('[data-snc-form]').waitFor(); await until(async () => /^Synced at/.test(await A.status()), 'английски'); ok(!/[а-я]/i.test(await A.page.locator('[data-snc-form]').innerText())); await t.shot('en', { fullPage: true });
});
await t.step('друг профил в друг раздел: старият раздел спира, данните на първия излизат от браузъра', async () => {
  await A.go('/bg/sedmichno-menyu/'); await A.fresh(); const other = await t.context.newPage(), old = A.page; await other.goto(`${BASE}/bg/recepti/`);
  await other.evaluate(async ([e, p]) => { const h = async () => ({ 'content-type': 'application/json', 'x-csrf-token': (await (await fetch('/api/account/me')).json()).csrf ?? '' }); await fetch('/api/account/logout', { method: 'POST', headers: await h(), body: '{}' }); await fetch('/api/account/login', { method: 'POST', headers: await h(), body: JSON.stringify({ email: e, password: p }) }); }, [TWO, PW]);
  await other.goto(`${BASE}/bg/sedmichno-menyu/`); await until(() => other.evaluate(() => !localStorage.getItem('week-menu')?.includes('dinner')), 'менюто на първия е махнато'); await old.evaluate(() => window.dispatchEvent(new Event('online'))); await old.waitForTimeout(1200); await other.bringToFront(); t.page = other; await old.close();
  eq(await A.server('favorite,list,menu,diary,note,last'), []); ok(!(await A.raw()).includes(R2), 'остатъци'); eq(await A.list(), { slugs: [], rows: [] });
});
await t.step('първият отново: всичко се връща от профила', async () => {
  await A.logout(); await A.login(ONE); await A.go('/bg/sedmichno-menyu/'); await until(async () => Object.keys(await slots(A)).length === 3, 'менюто'); await until(async () => (await A.list()).slugs.length === 1, 'списъкът');
});
await t.step('изход без връзка: непратеното не се вижда, но се праща след вход със същия профил', async () => {
  await A.go('/bg/sedmichno-menyu/'); await A.done(); await A.t.context.route('**/sync/v1/**', (r) => r.abort('internetdisconnected')); const m = await A.get('week-menu'); m.slots[`${D2}.breakfast`] = { r: R, n: 2 }; await A.set('week-menu', m); let atLogout = -1; await A.t.context.route('**/api/account/logout', async (r) => { atLogout = Object.keys(await slots(A)).length; return r.continue(); }); await A.logout(); await A.t.context.unroute('**/api/account/logout'); eq(atLogout, 0, 'менюто е махнато още преди отговора за изход'); eq(Object.keys(await slots(A)).length, 0); await A.t.context.unroute('**/sync/v1/**');
  await A.login(ONE); await A.go('/bg/sedmichno-menyu/'); await A.fresh(); ok((await A.server('menu')).some((x) => x.id === `${D2}.breakfast`)); ok((await slots(A))[`${D2}.breakfast`]);
});
await t.step('няма място в браузъра: казва се, профилът е непокътнат', async () => {
  await A.panel(); await A.done(); const before = (await A.server('menu')).length; await A.page.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('profile-sync-data')) throw new DOMException('пълно', 'QuotaExceededError'); return set.call(this, k, v); }; }); await A.page.locator('[data-snc-now]').click(); await until(async () => /Няма място/.test(await A.status()), 'съобщение'); eq((await A.server('menu')).length, before);
});
await t.step('спиране: менюто остава в браузъра, записите на синхронизацията изчезват; по избор менюто се трие от профила', async () => {
  await A.panel(); await A.done(); await A.page.locator('[data-snc-off]').click(); await A.page.locator('[data-snc-stop]').waitFor(); await A.page.locator('[data-snc-stop-wipe]').click(); await until(async () => (await A.status()) === 'Изключена.', 'изключена'); eq(Object.keys(await slots(A)).length, 4); ok(!/profile-sync/.test(await A.raw())); eq((await A.server('menu,last')).length, 0); ok((await A.server('diary')).length > 0);
});
quiet(A, B); await finish(A, B);
