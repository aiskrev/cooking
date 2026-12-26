// Количка в eBag срещу тестов сървър: свързване (PKCE, state, iss), шифровани кодове, подновяване, търсене, количка без удвояване,
// прекратяване, изтриване и износ на данни, списък за пазаруване в профила.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx } from './helpers.mjs';
import { createStub } from './ebag-stub.mjs';

process.env.MAIL_TRANSPORT = 'memory';
process.env.SITE_URL = 'http://localhost:8080';
process.env.ENABLE_EBAG_SYNC = '1';
const { ctx, cleanup } = await makeCtx();
const { createApp } = await import('../app.mjs');
const { memoryOutbox } = await import('../lib/mailer.mjs');
const { ebagConfig } = await import('../lib/config.mjs');
const { hashPassword } = await import('../lib/auth.mjs');
const adapter = await import('../lib/ebag/adapter.mjs');
const { quantityFor, rank, relevance, validQuantity } = await import('../lib/ebag/match.mjs');
const { cleanEntry, cleanExtra } = await import('../lib/shopping.mjs');
const PW = 'дълга-тестова-парола-42', hash = await hashPassword(PW);
test.after(cleanup);
void memoryOutbox;

// ---------- помощници ----------
let n = 0;
/** Нов сайт със свой тестов eBag; базата е обща */
function site(opts) { const stub = createStub(opts); ctx.ebagFetch = stub.fetch; ctx.db.run('DELETE FROM ebag_client'); return { stub, app: createApp(ctx) }; }
async function member(app) {
  const email = `e${++n}@example.com`, t = Date.now(), jar = new Map(), ip = `198.18.${n >> 8}.${n & 255}`;
  const id = ctx.db.run('INSERT INTO users (email, display_name, password_hash, email_verified_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', email, 'Тестов', hash, t, t, t).id;
  const b = { id, email, jar, csrf: null, async req(method, path, body, extra = {}) {
    const headers = { 'x-forwarded-for': ip, ...(jar.size ? { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(b.csrf && method !== 'GET' ? { 'x-csrf-token': b.csrf } : {}), ...extra };
    const res = await app.request(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    for (const sc of res.headers.getSetCookie()) { const [k, v] = sc.split(';')[0].split('='); if (v) jar.set(k, v); else jar.delete(k); }
    let data = null; try { data = await res.clone().json(); } catch { /* не е JSON */ }
    if (data?.csrf) b.csrf = data.csrf;
    return { status: res.status, data, location: res.headers.get('location'), res };
  } };
  assert.equal((await b.req('POST', '/api/account/login', { email, password: PW })).status, 200);
  return b;
}
async function connect(stub, b, opts) {
  const r = await b.req('POST', '/api/ebag/connect', {});
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const back = stub.approve(r.data.url, opts);
  return b.req('GET', back.pathname + back.search);
}
async function linked(opts) { const { stub, app } = site(opts), b = await member(app); assert.equal((await connect(stub, b)).location, '/bg/ebag-kolichka/#connected'); return { stub, app, b }; }
const row = (b) => ctx.db.get('SELECT * FROM ebag_links WHERE user_id = ?', b.id);
const key = () => `test-key-${String(++n).padStart(12, '0')}`;
const need = (o) => ({ key: 'butter', q: 'краве масло', ...o });

// ---------- изключено и настройки ----------
test('изключено: няма нито един адрес на eBag и списъкът не се пази', async () => {
  ctx.config.ebag.enabled = false;
  try {
    const { app, stub } = site(), b = await member(app);
    for (const [m, p] of [['GET', '/api/ebag/status'], ['POST', '/api/ebag/connect'], ['GET', '/api/ebag/callback?state=x'], ['GET', '/api/ebag/cart'], ['POST', '/api/ebag/cart'], ['GET', '/api/account/shopping']]) assert.equal((await b.req(m, p, m === 'POST' ? {} : undefined)).status, 404, p);
    assert.equal(stub.calls.length, 0);
  } finally { ctx.config.ebag.enabled = true; }
});
test('друг адрес на eBag се приема само за сайт на localhost', () => {
  assert.deepEqual(ebagConfig({}), { enabled: false, base: 'https://ebag.bg' });
  assert.deepEqual(ebagConfig({ ENABLE_EBAG_SYNC: 'true' }), { enabled: false, base: 'https://ebag.bg' });
  assert.equal(ebagConfig({ ENABLE_EBAG_SYNC: '1', EBAG_BASE_URL: 'http://stub:8099/x', SITE_URL: 'http://localhost:8080' }).base, 'http://stub:8099');
  for (const SITE_URL of ['https://recipes.ai-commercestudio.com', 'http://localhost.example.com', 'не-е-адрес']) assert.throws(() => ebagConfig({ EBAG_BASE_URL: 'http://stub', SITE_URL }));
});

// ---------- свързване ----------
test('само влязъл потребител, същият произход и CSRF токен', async () => {
  const { app } = site(), b = await member(app), guest = { 'content-type': 'application/json' };
  for (const [m, p] of [['GET', '/api/ebag/status'], ['GET', '/api/ebag/cart'], ['POST', '/api/ebag/connect'], ['POST', '/api/ebag/suggest'], ['POST', '/api/ebag/cart'], ['POST', '/api/ebag/disconnect'], ['GET', '/api/account/shopping'], ['PUT', '/api/account/shopping']])
    assert.equal((await app.request(p, { method: m, headers: guest, body: m === 'GET' ? undefined : '{}' })).status, 401, p);
  assert.equal((await b.req('POST', '/api/ebag/connect', {}, { 'x-csrf-token': 'drug' })).status, 403);
  assert.equal((await b.req('POST', '/api/ebag/connect', {}, { origin: 'https://evil.example' })).status, 403);
});
test('свързване: точна заявка за разрешение, шифровани кодове, нищо тайно в отговорите', async () => {
  const { stub, app } = site(), b = await member(app);
  const r = await b.req('POST', '/api/ebag/connect', {});
  const u = new URL(r.data.url);
  assert.equal(u.origin + u.pathname, 'https://ebag.bg/mcp/oauth/authorize/');
  assert.equal(u.searchParams.get('redirect_uri'), 'http://localhost:8080/api/ebag/callback'); assert.equal(u.searchParams.get('scope'), 'shopping');
  assert.deepEqual(stub.calls[0].args.redirect_uris, ['http://localhost:8080/api/ebag/callback']); assert.equal(stub.calls[0].args.token_endpoint_auth_method, 'none');
  const back = stub.approve(r.data.url), done = await b.req('GET', back.pathname + back.search);
  assert.equal(done.status, 303); assert.equal(done.location, '/bg/ebag-kolichka/#connected');
  const s = await b.req('GET', '/api/ebag/status'); assert.deepEqual(Object.keys(s.data).sort(), ['connected', 'connectedAt']); assert.equal(s.data.connected, true);
  const raw = JSON.stringify([ctx.db.all('SELECT * FROM ebag_links'), ctx.db.all('SELECT * FROM ebag_client'), ctx.db.all('SELECT * FROM audit_events')]);
  for (const t of [...stub.access.keys(), ...stub.refresh.keys(), ...stub.clients.keys()]) assert.ok(!raw.includes(t), 'код в чист вид в базата');
  // втора заявка със същия „state“ не минава; сайтът се регистрира само веднъж
  assert.equal((await b.req('GET', back.pathname + back.search)).location, '/bg/ebag-kolichka/#failed');
  await (await member(app)).req('POST', '/api/ebag/connect', {}); assert.equal(stub.count('register'), 1);
});
test('отказ, чужд издател, чужда сесия и изтекъл „state“ не свързват', async () => {
  const { stub, app } = site(), b = await member(app), other = await member(app);
  assert.equal((await connect(stub, b, { deny: true })).location, '/bg/ebag-kolichka/#denied');
  assert.equal((await connect(stub, b, { iss: 'https://evil.example' })).location, '/bg/ebag-kolichka/#failed');
  assert.equal((await connect(stub, b, { iss: null })).location, '/bg/ebag-kolichka/#failed');
  const start = async () => stub.approve((await b.req('POST', '/api/ebag/connect', {})).data.url);
  let back = await start(); assert.equal((await other.req('GET', back.pathname + back.search)).location, '/bg/ebag-kolichka/#failed');
  back = await start(); assert.equal((await app.request(back.pathname + back.search)).headers.get('location'), '/bg/ebag-kolichka/#failed');
  back = await start(); ctx.db.run('UPDATE ebag_oauth_states SET expires_at = 1'); assert.equal((await b.req('GET', back.pathname + back.search)).location, '/bg/ebag-kolichka/#failed');
  assert.equal(row(b), null); assert.equal(row(other), null); assert.equal(stub.count('token'), 0, 'кодът не се разменя при невалидно връщане');
});
test('английският посетител се връща на английската страница', async () => {
  const { stub, app } = site(), b = await member(app);
  const back = stub.approve((await b.req('POST', '/api/ebag/connect', {}, { 'x-site-language': 'en' })).data.url);
  assert.equal((await b.req('GET', back.pathname + back.search)).location, '/en/ebag-cart/#connected');
});

// ---------- подновяване ----------
test('изтекъл код: едновременните заявки подновяват само веднъж', async () => {
  const { stub, b } = await linked();
  ctx.db.run('UPDATE ebag_links SET expires_at = 1 WHERE user_id = ?', b.id); const before = row(b).tokens_enc;
  const rs = await Promise.all([1, 2, 3, 4, 5].map(() => b.req('GET', '/api/ebag/cart')));
  assert.deepEqual(rs.map((r) => r.status), [200, 200, 200, 200, 200]); assert.equal(stub.refreshes, 1); assert.notEqual(row(b).tokens_enc, before);
});
test('отнет достъп: 401 → едно подновяване; отказано подновяване → връзката се премахва', async () => {
  const { stub, b } = await linked();
  stub.access.clear(); assert.equal((await b.req('GET', '/api/ebag/cart')).status, 200); assert.equal(stub.refreshes, 1);
  stub.access.clear(); stub.refresh.clear();
  const r = await b.req('GET', '/api/ebag/cart'); assert.equal(r.status, 409); assert.equal(r.data.code, 'ebag_auth'); assert.equal(row(b), null);
});
test('eBag е забравил регистрацията на сайта: следващото свързване прави нова', async () => {
  const { stub, app } = site(), b = await member(app);
  stub.hooks.token = () => new Response(JSON.stringify({ error: 'invalid_client' }), { status: 401, headers: { 'content-type': 'application/json' } });
  assert.equal((await connect(stub, b)).location, '/bg/ebag-kolichka/#failed');
  stub.hooks.token = undefined;
  assert.equal((await connect(stub, b)).location, '/bg/ebag-kolichka/#connected');
  assert.equal(stub.count('register'), 2);
});

test('eBag не отговаря при подновяване: връзката остава', async () => {
  const { stub, b } = await linked();
  ctx.db.run('UPDATE ebag_links SET expires_at = 1 WHERE user_id = ?', b.id);
  stub.hooks.token = () => { throw new TypeError('fetch failed'); };
  const r = await b.req('GET', '/api/ebag/cart'); assert.equal(r.status, 502); assert.equal(r.data.code, 'ebag_unavailable'); assert.ok(row(b));
  delete stub.hooks.token; assert.equal((await b.req('GET', '/api/ebag/cart')).status, 200);
});
test('прекратяване по време на подновяване: новите кодове не се пазят и се прекратяват', async () => {
  const { stub, b } = await linked();
  ctx.db.run('UPDATE ebag_links SET expires_at = 1 WHERE user_id = ?', b.id);
  stub.hooks.token = async () => { delete stub.hooks.token; await b.req('POST', '/api/ebag/disconnect', {}); return Response.json({ access_token: 'нов', refresh_token: 'нов-r', token_type: 'Bearer', expires_in: 3600 }); };
  assert.equal((await b.req('GET', '/api/ebag/cart')).status, 409); assert.equal(row(b), null); assert.ok(stub.revoked.includes('нов-r'));
});

// ---------- търсене ----------
test('предложения: подходящият продукт е пръв, неналичният е накрая, количеството е за нужното', async () => {
  const { stub, b } = await linked();
  const r = await b.req('POST', '/api/ebag/suggest', { needs: [need({ g: 400 }), { key: 'onion', q: 'кромид лук', pcs: 3, perPc: 150 }, { key: 'x:няма', q: 'несъществуващо' }] });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const [butter, onion, none] = r.data.results;
  assert.equal(butter.products[0].id, '101'); assert.equal(butter.products[0].quantity, 2); assert.equal(butter.products[0].covers, 125); assert.equal(butter.products[0].sure, true);
  assert.equal(butter.products.at(-1).id, '104'); assert.equal(butter.products.at(-1).sure, false); assert.equal(butter.products.find((p) => p.id === '103').sure, false);
  assert.equal(onion.products[0].id, '301'); assert.equal(onion.products[0].quantity, 0.5); assert.equal(onion.products[0].url, 'https://ebag.bg/products/p/301');
  assert.deepEqual(none.products, []);
  assert.equal(stub.count('tools/list'), 1);
  await b.req('POST', '/api/ebag/suggest', { needs: [need({ g: 100 })] }); assert.equal(stub.calls.filter((c) => c.args?.query === 'краве масло').length, 1, 'същото търсене не се повтаря');
});
test('негодни заявки за търсене се отказват', async () => {
  const { stub, b } = await linked();
  for (const needs of [null, [], Array(9).fill(need()), [{ key: 'a' }], [need({ q: 'а' })], [need({ g: -1 })], [need({ g: '5' })], [need({ q: 'я'.repeat(81) })]]) assert.equal((await b.req('POST', '/api/ebag/suggest', { needs })).status, 400);
  assert.equal(stub.count('search_products'), 0);
});
test('непозната схема на eBag: спира, без да изпраща нищо', async () => {
  const { stub, b } = await linked();
  stub.tools = stub.tools.map((t) => (t.name === 'update_cart_item' ? { ...t, inputSchema: { type: 'object', properties: { ...t.inputSchema.properties, confirm_token: {} }, required: ['product_id', 'confirm_token'] } } : t));
  const r = await b.req('GET', '/api/ebag/cart'); assert.equal(r.status, 502); assert.equal(r.data.code, 'ebag_schema'); assert.equal(stub.count('get_cart'), 0);
});

// ---------- количка ----------
test('добавяне: към имащото, останалото не се пипа, само „set“; изборът се помни', async () => {
  const { stub, b } = await linked(); stub.cart().set(101, 1).set(601, 2);
  const { cart, url } = (await b.req('GET', '/api/ebag/cart')).data; assert.equal(url, 'https://ebag.bg/cart/'); assert.equal(cart.items.length, 2);
  const r = await b.req('POST', '/api/ebag/cart', { key: key(), stamp: cart.stamp, items: [{ id: '101', quantity: 2, keys: ['butter'] }, { id: '301', quantity: 0.5, keys: ['onion'] }] });
  assert.equal(r.status, 200, JSON.stringify(r.data)); assert.deepEqual(r.data.items.map((i) => i.outcome), ['added', 'added']);
  assert.deepEqual([...stub.cart()], [[101, 3], [601, 2], [301, 0.5]]);
  assert.ok(stub.calls.filter((c) => c.name === 'update_cart_item').every((c) => c.args.action === 'set' && typeof c.args.product_id === 'number'));
  assert.equal(stub.calls.filter((c) => c.name === 'update_cart_item').at(-1).args.unit, 'kg');
  ctx.db.run("UPDATE ebag_choices SET product_id = '102' WHERE user_id = ? AND need_key = 'butter'", b.id);
  assert.equal((await b.req('POST', '/api/ebag/suggest', { needs: [need({ g: 250 })] })).data.results[0].products[0].id, '102');
});
test('двойно изпращане с един и същ ключ не удвоява', async () => {
  const { stub, b } = await linked(), { stamp } = (await b.req('GET', '/api/ebag/cart')).data.cart;
  const body = { key: key(), stamp, items: [{ id: '101', quantity: 1 }] };
  const [x, y] = await Promise.all([b.req('POST', '/api/ebag/cart', body), b.req('POST', '/api/ebag/cart', body)]);
  assert.deepEqual([x.status, y.status].sort(), [200, 409]);
  const z = await b.req('POST', '/api/ebag/cart', body); assert.equal(z.status, 200); assert.equal(z.data.repeated, true);
  assert.equal(stub.cart().get(101), 1); assert.equal(stub.count('update_cart_item'), 1);
});
test('променена количка: нищо не се изпраща без ново потвърждение', async () => {
  const { stub, b } = await linked(), { stamp } = (await b.req('GET', '/api/ebag/cart')).data.cart;
  stub.cart().set(601, 1);
  const body = { key: key(), stamp, items: [{ id: '101', quantity: 1 }] }, r = await b.req('POST', '/api/ebag/cart', body);
  assert.equal(r.status, 409); assert.equal(r.data.code, 'cart_changed'); assert.equal(stub.count('update_cart_item'), 0);
  assert.equal((await b.req('POST', '/api/ebag/cart', { ...body, stamp: r.data.cart.stamp })).status, 200); assert.deepEqual([...stub.cart()], [[601, 1], [101, 1]]);
});
test('изгубен отговор: първо се чете количката, без повторно добавяне', async () => {
  const { stub, b } = await linked(), { stamp } = (await b.req('GET', '/api/ebag/cart')).data.cart;
  stub.hooks.after = (name) => { if (name === 'update_cart_item') { delete stub.hooks.after; throw new TypeError('прекъсната връзка'); } };
  const r = await b.req('POST', '/api/ebag/cart', { key: key(), stamp, items: [{ id: '101', quantity: 1 }] });
  assert.equal(r.data.items[0].outcome, 'added'); assert.equal(stub.cart().get(101), 1); assert.equal(stub.count('update_cart_item'), 1);
});
test('прекъсване по средата: ясно е кое е добавено и кое не', async () => {
  const { stub, b } = await linked(), { stamp } = (await b.req('GET', '/api/ebag/cart')).data.cart;
  stub.hooks.before = (name, a) => (name === 'update_cart_item' && a.product_id === 201 ? new Response('', { status: 503 }) : null);
  const r = await b.req('POST', '/api/ebag/cart', { key: key(), stamp, items: ['101', '201', '601'].map((id) => ({ id, quantity: 1 })) });
  assert.deepEqual(r.data.items.map((i) => i.outcome), ['added', 'failed', 'skipped']); assert.equal(r.data.problem, 'unavailable'); assert.deepEqual([...stub.cart()], [[101, 1]]);
});
test('изчерпан продукт, надхвърлено количество и непознат номер', async () => {
  const { stub, b } = await linked(); stub.cart().set(701, 2);
  const { stamp } = (await b.req('GET', '/api/ebag/cart')).data.cart;
  const r = await b.req('POST', '/api/ebag/cart', { key: key(), stamp, items: [{ id: '104', quantity: 1 }, { id: '701', quantity: 2 }, { id: '301', quantity: 0.25 }, { id: '999', quantity: 1 }, { id: '601', quantity: 1 }] });
  assert.deepEqual(r.data.items.map((i) => i.outcome), ['unavailable', 'limit', 'limit', 'refused', 'added']); assert.equal(stub.cart().get(701), 2);
  for (const items of [[], [{ id: '101' }], [{ id: '101', quantity: -1 }], [{ id: '../x', quantity: 1 }], Array(61).fill({ id: '101', quantity: 1 })]) assert.equal((await b.req('POST', '/api/ebag/cart', { key: key(), stamp: 'x', items })).status, 400);
});
test('ползват се само четирите разрешени инструмента', async () => {
  const { stub, b } = await linked(), { stamp } = (await b.req('GET', '/api/ebag/cart')).data.cart;
  await b.req('POST', '/api/ebag/suggest', { needs: [need({ g: 1 })] }); await b.req('POST', '/api/ebag/cart', { key: key(), stamp, items: [{ id: '101', quantity: 1 }] });
  const used = new Set(stub.calls.map((c) => c.name)); for (const x of ['register', 'token', 'tools/list']) used.delete(x);
  assert.deepEqual([...used].sort(), ['get_cart', 'get_product', 'search_products', 'update_cart_item']);
  const { callTool } = await import('../lib/ebag/client.mjs'); await assert.rejects(callTool(stub.fetch, stub.base, 'x', 'clear_cart', {}), /не е разрешен/);
});
test('много заявки към eBag: ясно съобщение и на английски', async () => {
  const { stub, b } = await linked(); stub.hooks.before = () => new Response('', { status: 429 });
  const r = await b.req('GET', '/api/ebag/cart', undefined, { 'x-site-language': 'en' }); assert.equal(r.status, 429); assert.match(r.data.error, /too many requests/);
});

// ---------- прекратяване, изтриване, износ ----------
test('прекратяване: кодът се отнема в eBag и всичко тук се изтрива, дори eBag да не отговаря', async () => {
  const { stub, b } = await linked(), refresh = [...stub.refresh.keys()][0];
  const r = await b.req('POST', '/api/ebag/disconnect', {}); assert.equal(r.data.revoked, true); assert.deepEqual(stub.revoked, [refresh]); assert.equal(row(b), null);
  const two = await linked(); two.stub.hooks.revoke = () => new Response('', { status: 503 });
  const r2 = await two.b.req('POST', '/api/ebag/disconnect', {}); assert.equal(r2.data.revoked, false); assert.match(r2.data.message, /Свързани агенти/); assert.equal(row(two.b), null);
});
test('изтриване на профила прекратява връзката и изтрива всичко; износът е без кодове', async () => {
  const { stub, b } = await linked(), { stamp } = (await b.req('GET', '/api/ebag/cart')).data.cart;
  await b.req('POST', '/api/ebag/cart', { key: key(), stamp, items: [{ id: '101', quantity: 1, keys: ['butter'] }] });
  await b.req('PUT', '/api/account/shopping', { rev: 0, entries: [{ slug: 'tarator', servings: 2, items: ['1 краставица'] }] });
  const ex = await (await b.req('GET', '/api/account/export')).res.text(), j = JSON.parse(ex);
  assert.equal(typeof j.ebag.connectedAt, 'number'); assert.equal(j.ebag.choices[0].product, '101'); assert.equal(j.shoppingList[0].slug, 'tarator');
  for (const t of [...stub.access.keys(), ...stub.refresh.keys()]) assert.ok(!ex.includes(t)); assert.ok(!/tokens/.test(ex));
  assert.equal((await b.req('POST', '/api/account/delete', { password: 'грешна' })).status, 400); assert.equal(stub.revoked.length, 0);
  assert.equal((await b.req('POST', '/api/account/delete', { password: PW })).status, 200); assert.equal(stub.revoked.length, 1);
  for (const t of ['ebag_links', 'ebag_choices', 'ebag_applies', 'ebag_oauth_states', 'shopping_lists']) assert.equal(ctx.db.get(`SELECT COUNT(*) AS n FROM ${t} WHERE user_id = ?`, b.id).n, 0, t);
});

// ---------- списък в профила ----------
test('списъкът в профила: версии, чужд профил, почистване на записите', async () => {
  const { app } = site(), b = await member(app), other = await member(app), e = { slug: 'musaka', servings: 4, titles: { bg: 'Мусака' }, items: ['1 кг картофи'], raw: [{ n: 'картофи', a: 1, u: 'кг' }], at: 5, checked: [0, 0, 999], лошо: 1 };
  assert.deepEqual((await b.req('GET', '/api/account/shopping')).data, { rev: 0, entries: [] });
  const r = await b.req('PUT', '/api/account/shopping', { rev: 0, entries: [e, { slug: '../x', items: ['a'] }, null] });
  assert.equal(r.data.rev, 1); assert.deepEqual(r.data.entries, [{ slug: 'musaka', servings: 4, titles: { bg: 'Мусака' }, items: ['1 кг картофи'], itemsByLang: {}, at: 5, raw: [{ n: 'картофи', a: 1, u: 'кг' }], checked: [0] }]);
  const stale = await b.req('PUT', '/api/account/shopping', { rev: 0, entries: [] }); assert.equal(stale.status, 409); assert.equal(stale.data.rev, 1); assert.equal(stale.data.entries.length, 1);
  assert.deepEqual((await other.req('GET', '/api/account/shopping')).data.entries, []);
  assert.equal((await b.req('PUT', '/api/account/shopping', { rev: 1, entries: Array(61).fill(e) })).status, 413);
  assert.equal(cleanEntry({ slug: 'a', items: ['x'], at: Date.now() + 1e9 }, 1000).at, 1000, 'бъдеща дата не печели завинаги');
});

test('списъкът в профила: партиди, оригинални количества, купено и ръчни редове; старата страница не ги губи', async () => {
  const { app } = site(), b = await member(app), old = { slug: 'musaka', servings: 4, titles: { bg: 'Мусака' }, items: ['1 кг картофи'], itemsByLang: {}, at: 5 };
  const line = { slug: 'musaka', servings: 6, titles: { bg: 'Мусака', en: 'Moussaka' }, items: ['1,5 кг картофи'], itemsByLang: { bg: ['1,5 кг картофи'], en: ['1.5 kg potatoes'] }, raw: [{ n: 'картофи', e: 'potatoes', a: 1.5, u: 'кг' }], base: 4, lines: [{ i: 2, a: 1, eu: 'kg', o: 'обелени', eo: 'peeled', s: 1 }], got: { 0: 1000 }, at: 6 };
  const second = { ...line, id: 'musaka~2' }, menu = { ...line, id: 'menu:2027-W01:mon', label: { bg: 'Понеделник', en: 'Monday' } }, extra = { v: 1, m: { a: { t: 'Кафе', at: 3 }, b: { x: 1, at: 4 } }, e: { 'butter|g': { h: 1, at: 2 } } };
  const put = (body) => b.req('PUT', '/api/account/shopping', body);
  const r = await put({ rev: 0, entries: [line, second, menu, { ...line, id: 'x y<script>' }], extra: { ...extra, m: { ...extra.m, ['__proto__x']: 5, '': { t: 'x' } }, лошо: 1 } });
  // последният запис е с негоден номер на партида: пропуска се, без да пипа другите
  assert.deepEqual(r.data.entries, [line, second, menu]); assert.deepEqual(r.data.extra, extra);
  assert.deepEqual((await b.req('GET', '/api/account/shopping')).data, { rev: 1, entries: [line, second, menu], extra });
  // страница отпреди промяната: праща само entries и не познава extra
  const o = await put({ rev: 1, entries: [old] }); assert.deepEqual(o.data.entries, [old]); assert.deepEqual(o.data.extra, extra, 'ръчните редове остават');
  const stale = await put({ rev: 1, entries: [] }); assert.equal(stale.status, 409); assert.deepEqual(stale.data.extra, extra);
  assert.deepEqual((await put({ rev: 2, entries: [old], extra: { m: {}, e: {} } })).data, { ok: true, rev: 3, entries: [old] });
  assert.deepEqual(JSON.parse(ctx.db.get('SELECT data FROM shopping_lists WHERE user_id = ?', b.id).data), [old], 'без ръчни редове записът е точно в стария вид');
  // негодни количества и несъответстващ брой редове отпадат, рецептата остава
  const bad = cleanEntry({ ...line, lines: [], got: { 0: -1, x: 2 }, base: 1e9 }); assert.ok(!('lines' in bad) && !('got' in bad) && !('base' in bad) && bad.raw);
  assert.equal(Object.keys(cleanExtra({ m: Object.fromEntries(Array.from({ length: 300 }, (_, i) => [`k${i}`, { t: 'а'.repeat(400), at: i }])) }).m).length, 200);
});

// ---------- чиста логика ----------
test('опаковки, количества, стъпки', () => {
  const pack = adapter.parsePack; assert.deepEqual(pack('2x250 г'), { dim: 'g', n: 500 }); assert.deepEqual(pack('1,5 л'), { dim: 'ml', n: 1500 }); assert.deepEqual(pack('Яйца 10 бр.'), { dim: 'pcs', n: 10 }); assert.equal(pack('Краве масло 82%'), null);
  const p = (o) => ({ unit: 'pcs', step: 1, min: 1, max: null, size: { dim: 'g', n: 250 }, ...o });
  assert.equal(quantityFor({ g: 255 }, p()).quantity, 1); assert.equal(quantityFor({ g: 280 }, p()).quantity, 2); assert.equal(quantityFor({ g: 5000 }, p({ max: 3 })).capped, true);
  assert.equal(quantityFor({ g: 620 }, p({ unit: 'kg', step: 0.1, min: 0.1, size: { dim: 'g', n: 1000 } })).quantity, 0.7);
  assert.deepEqual(quantityFor({ pcs: 2 }, p()), { quantity: 1, basis: 'one', capped: false, covers: null });
  assert.ok(validQuantity(0.3, { step: 0.1, min: 0.1 })); assert.ok(!validQuantity(0.35, { step: 0.1, min: 0.1 })); assert.ok(!validQuantity(4, { step: 1, min: 1, max: 3 }));
  assert.ok(relevance('краве масло', 'Краве Масло 82%') > relevance('краве масло', 'Бисквити с Краве Масло'));
  assert.deepEqual(rank({ q: 'x' }, []), []);
});
test('адаптер: други имена на полета, вреден текст и чужда връзка', () => {
  const x = adapter.product({ product_id: 7, title: '<b>Сол</b>', weight_text: '1 кг', current_price: { amount: '0,70' }, in_stock: false, link: 'https://evil.example/x' }, 'https://ebag.bg');
  assert.deepEqual([x.id, x.name, x.price, x.available, x.url], ['7', 'Сол', 0.7, false, null]);
  assert.throws(() => adapter.cart({ items: [{ product: { id: 1, name: 'x' } }] }, 'https://ebag.bg'), /schema/); assert.throws(() => adapter.products({ нещо: 1 }, 'https://ebag.bg'), /schema/);
  assert.deepEqual(adapter.products({ products: [] }, 'https://ebag.bg'), []);
});
