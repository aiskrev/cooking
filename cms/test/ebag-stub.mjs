// Тестов сървър „eBag“: OAuth (регистрация, PKCE, подновяване със смяна на кода, прекратяване) и четирите инструмента.
// Направен е по публичното описание на https://ebag.bg/mcp/about. Имената на параметрите и полетата са ПРЕДПОЛОЖЕНИЕ –
// истинските се виждат само от свързан акаунт (tools/list). Не доказва съвместимост с истинския eBag.
// Като програма: node cms/test/ebag-stub.mjs [порт] – за проверките в браузър.
import crypto from 'node:crypto';
import http from 'node:http';
import { pathToFileURL } from 'node:url';

const P = (id, name, unit_weight_text, price, extra = {}) => ({ id, name, unit_weight_text, price, unit: 'pcs', step: 1, min: 1, max: 20, is_available: true, url: `/products/p/${id}`, ...extra });
export const CATALOG = [
  P(101, 'Краве Масло Безсолно 82%', '250 г', 2.39), P(102, 'Краве Масло Био 82%', '125 г', 3.22), P(103, 'Бисквити с Краве Масло', '200 г', 1.1), P(104, 'Краве Масло Изчерпано', '250 г', 1.0, { is_available: false }),
  P(201, 'Чесън', '250 г', 1.5), P(301, 'Кромид Лук', null, 0.9, { unit: 'kg', step: 0.1, min: 0.1, max: 10 }), P(302, 'Чипс с Лук', '100 г', 1.2),
  P(401, 'Лимони', null, 2.4, { unit: 'kg', step: 0.5, min: 0.5, max: 5 }), P(501, 'Морска Сол Фина', '1 кг', 0.7), P(601, 'Брашно Тип 500', '1 кг', 0.95), P(701, 'Яйца Размер M', '10 бр', 2.9, { max: 3 }),
  P(801, 'Прясно Мляко 3,6%', '1 л', 1.6), P(802, 'Кисело Мляко 3,6%', '400 г', 0.85), P(803, 'Кисело Мляко 2%', '400 г', 0.75), P(902, 'Краставици', null, 2.2, { unit: 'kg', step: 0.1, min: 0.1, max: 10 }), P(903, 'Копър Пресен', '30 г', 0.6), P(901, 'Картофи', null, 0.8, { unit: 'kg', step: 0.5, min: 0.5, max: 10 }),
];

const tool = (name, properties, required = []) => ({ name, description: name, inputSchema: { type: 'object', properties, required } });
const LANG = { type: 'string', enum: ['bg', 'en'] };
export const TOOL_LIST = [
  tool('get_categories', {}), tool('clear_cart', {}), tool('get_orders', {}),
  tool('search_products', { query: { type: 'string' }, page: { type: 'integer' }, page_size: { type: 'integer', maximum: 50 }, language: LANG }, ['query']),
  tool('get_product', { product_id: { type: 'integer' }, language: LANG }, ['product_id']),
  tool('get_cart', { language: LANG }),
  tool('update_cart_item', { product_id: { type: 'integer' }, action: { type: 'string', enum: ['add', 'subtract', 'set', 'remove'] }, quantity: { type: 'number' }, unit: { type: 'string', enum: ['pcs', 'kg'] }, language: LANG }, ['product_id', 'action']),
];

export function createStub({ base = 'https://ebag.bg', accessTtl = 3600 } = {}) {
  const st = {
    base, calls: [], clients: new Map(), codes: new Map(), access: new Map(), refresh: new Map(), revoked: [], carts: new Map(), tools: TOOL_LIST, catalog: CATALOG, accessTtl, refreshes: 0,
    hooks: {}, // before(име, аргументи) → Response или null; after – след изпълнение
    cart(account = 'a1') { if (!st.carts.has(account)) st.carts.set(account, new Map()); return st.carts.get(account); },
  };
  const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
  const rnd = () => crypto.randomBytes(18).toString('base64url');
  const issue = (account, client, family = rnd()) => {
    const a = 'acc_' + rnd(), r = 'ref_' + rnd();
    st.access.set(a, { account, family, exp: Date.now() + st.accessTtl * 1000 }); st.refresh.set(r, { account, client, family, used: false });
    return json({ access_token: a, refresh_token: r, token_type: 'Bearer', expires_in: st.accessTtl, scope: 'shopping' });
  };
  const killFamily = (f) => { for (const [k, v] of st.access) if (v.family === f) st.access.delete(k); for (const [k, v] of st.refresh) if (v.family === f) st.refresh.delete(k); };
  /** Потребителят е натиснал „Разреши“ в eBag → адресът за връщане */
  st.approve = (authorizeUrl, { account = 'a1', deny = false, iss = st.base } = {}) => {
    const q = new URL(authorizeUrl).searchParams, c = st.clients.get(q.get('client_id')), back = new URL(q.get('redirect_uri'));
    if (!c || !c.redirect_uris.includes(q.get('redirect_uri'))) throw new Error('непознат клиент или адрес за връщане');
    if (q.get('response_type') !== 'code' || q.get('code_challenge_method') !== 'S256' || !q.get('code_challenge') || q.get('scope') !== 'shopping' || q.get('resource') !== `${st.base}/mcp`) throw new Error('непълна заявка за разрешение');
    if (deny) back.searchParams.set('error', 'access_denied');
    else { const code = rnd(); st.codes.set(code, { account, client: q.get('client_id'), redirect: q.get('redirect_uri'), challenge: q.get('code_challenge') }); back.searchParams.set('code', code); }
    back.searchParams.set('state', q.get('state') ?? '');
    if (iss) back.searchParams.set('iss', iss);
    return back;
  };

  function run(name, a, account) {
    const cart = st.cart(account), find = (id) => st.catalog.find((p) => p.id === Number(id));
    const err = (code) => ({ isError: true, structuredContent: { error: { code, message: code } } });
    if (name === 'search_products') {
      const q = a.query.toLowerCase().split(/\s+/).map((w) => w.slice(0, Math.max(3, w.length - 2)));
      return { result: { products: st.catalog.filter((p) => q.some((w) => p.name.toLowerCase().includes(w))).slice(0, a.page_size ?? 20), page: 1 } };
    }
    if (name === 'get_product') { const p = find(a.product_id); return p ? { result: { product: p } } : err('product_not_found'); }
    if (name === 'get_cart') return { result: { items: [...cart].map(([id, quantity]) => ({ product: find(id), quantity })), total: [...cart].reduce((s, [id, q]) => s + find(id).price * q, 0) } };
    if (name === 'update_cart_item') {
      const p = find(a.product_id);
      if (!p) return err('product_not_found');
      if (a.action === 'remove' || (a.action === 'set' && a.quantity === 0)) cart.delete(p.id);
      else if (a.action === 'set') cart.set(p.id, a.quantity);
      else if (a.action === 'add') cart.set(p.id, (cart.get(p.id) ?? 0) + a.quantity);
      else return err('invalid_action');
      return { result: { ok: true } };
    }
    return err('tool_not_allowed_in_stub');
  }

  /** Заместител на fetch */
  st.fetch = async (url, init = {}) => {
    const u = new URL(url);
    if (u.origin !== st.base) throw new Error(`заявка към чужд адрес: ${u.origin}`);
    const h = new Headers(init.headers), body = init.body ?? '';
    if (init.method !== 'POST') return json({}, 405);
    if (u.pathname === '/mcp/oauth/register/') {
      const b = JSON.parse(body), id = 'cl_' + rnd(); st.calls.push({ name: 'register', args: b }); st.clients.set(id, b);
      return json({ ...b, client_id: id }, 201);
    }
    const f = new URLSearchParams(body);
    if (u.pathname === '/mcp/oauth/token/') {
      st.calls.push({ name: 'token', args: { grant: f.get('grant_type') } });
      const hook = await st.hooks.token?.(f); if (hook) return hook;
      if (f.get('grant_type') === 'authorization_code') {
        const c = st.codes.get(f.get('code')); st.codes.delete(f.get('code'));
        const ok = c && c.client === f.get('client_id') && c.redirect === f.get('redirect_uri') && crypto.createHash('sha256').update(f.get('code_verifier') ?? '').digest('base64url') === c.challenge;
        return ok ? issue(c.account, c.client) : json({ error: 'invalid_grant' }, 400);
      }
      const r = st.refresh.get(f.get('refresh_token')); st.refreshes++;
      if (!r || r.client !== f.get('client_id')) return json({ error: 'invalid_grant' }, 400);
      if (r.used) { killFamily(r.family); return json({ error: 'invalid_grant' }, 400); } // повторна употреба прекратява цялата връзка
      r.used = true;
      return issue(r.account, r.client, r.family);
    }
    if (u.pathname === '/mcp/oauth/revoke/') {
      const r = st.refresh.get(f.get('token')); st.revoked.push(f.get('token')); if (r) killFamily(r.family);
      return (await st.hooks.revoke?.()) ?? new Response(null, { status: 200 });
    }
    if (u.pathname === '/mcp') {
      const t = st.access.get((h.get('authorization') ?? '').replace(/^Bearer /, ''));
      if (!t || t.exp < Date.now()) return json({ error: 'invalid_token' }, 401);
      const m = JSON.parse(body);
      if (m.method === 'tools/list') { st.calls.push({ name: 'tools/list' }); return json({ jsonrpc: '2.0', id: m.id, result: { tools: st.tools } }); }
      const { name, arguments: args } = m.params;
      st.calls.push({ name, args });
      const before = await st.hooks.before?.(name, args, t.account); if (before) return before;
      const r = run(name, args, t.account);
      const after = await st.hooks.after?.(name, args, t.account); if (after) return after;
      const structured = r.structuredContent ?? { result: r.result };
      return json({ jsonrpc: '2.0', id: m.id, result: { ...(r.isError ? { isError: true } : {}), structuredContent: structured, content: [{ type: 'text', text: JSON.stringify(structured) }] } });
    }
    return json({}, 404);
  };
  st.count = (name) => st.calls.filter((c) => c.name === name).length;
  return st;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] || 8099), st = createStub({ base: process.env.STUB_BASE || `http://localhost:${port}` });
  http.createServer(async (req, res) => {
    const u = new URL(req.url, st.base);
    if (u.pathname === '/mcp/oauth/authorize/') {
      if (!st.clients.has(u.searchParams.get('client_id'))) { res.writeHead(400); return res.end('unknown client'); }
      const link = (deny) => st.approve(u.href, { deny }).href.replace(/&/g, '&amp;');
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(`<!doctype html><html lang="bg"><title>Тестов eBag</title><h1>Тестов eBag</h1><p><a id="allow" href="${link(false)}">Разреши</a> <a id="deny" href="${link(true)}">Откажи</a></p></html>`);
    }
    if (u.pathname === '/cart/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><title>Количка</title><h1>Тестова количка</h1>'); }
    if (u.pathname === '/_state') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ cart: [...st.cart()], calls: st.calls, links: st.refresh.size })); }
    if (u.pathname === '/_reset') { st.carts.clear(); st.calls.length = 0; st.hooks.before = undefined; res.writeHead(204); return res.end(); }
    if (u.pathname === '/_cart') { st.cart().set(Number(u.searchParams.get('id')), Number(u.searchParams.get('q'))); res.writeHead(204); return res.end(); }
    if (u.pathname === '/_down') { const on = u.searchParams.get('on') === '1'; st.hooks.before = on ? () => new Response('', { status: 503 }) : undefined; res.writeHead(204); return res.end(); }
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await st.fetch(u.href, { method: req.method, headers: req.headers, body: Buffer.concat(chunks).toString() });
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
  }).listen(port, () => console.log(`Тестов eBag: ${st.base}`));
}
