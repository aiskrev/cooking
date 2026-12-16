// Връзката на профил с eBag: свързване, шифровани кодове с подновяване, търсене, количка. Без HTTP подробности (виж cms/routes/ebag.mjs).
import crypto from 'node:crypto';
import { decrypt, encrypt, randomToken, safeEq, sha256 } from '../crypto.mjs';
import { allow } from '../community.mjs';
import { EbagError, authorizeUrl, callTool, challengeOf, exchangeCode, listTools, newVerifier, refreshTokens, registerClient, revoke } from './client.mjs';
import * as adapter from './adapter.mjs';
import { clean, rank, validQuantity } from './match.mjs';

const TOKENS = 'ebag-tokens', CLIENT = 'ebag-client', VERIFIER = 'ebag-verifier';
const STATE_TTL = 10 * 60e3, SKEW = 60e3, SCHEMA_TTL = 3600e3, SEARCH_TTL = 10 * 60e3;
export const MAX_ITEMS = 60;
const ID = /^[\w-]{1,40}$/;

export function createEbag(ctx, { fetch: fetchFn = globalThis.fetch } = {}) {
  const { db, secret } = ctx, { base } = ctx.config.ebag;
  const redirectUri = `${ctx.config.siteUrl}/api/ebag/callback`;
  const refreshing = new Map(), applying = new Set(), searches = new Map();
  let schemas = null, registering = null;

  // ---------- клиентът (сайтът) ----------
  /** eBag вече не познава регистрацията на сайта: следващото свързване прави нова */
  const forgetClient = (e) => { if (e.code === 'auth' && e.message.includes('invalid_client')) db.run('DELETE FROM ebag_client WHERE redirect_uri = ?', redirectUri); };
  const readClient = () => { const r = db.get('SELECT data_enc FROM ebag_client WHERE redirect_uri = ?', redirectUri); return r ? JSON.parse(decrypt(secret, r.data_enc, CLIENT)) : null; };
  async function client() {
    const known = readClient();
    if (known) return known;
    registering ??= registerClient(fetchFn, base, { redirectUri, name: new URL(ctx.config.siteUrl).hostname }).then((c) => {
      db.run('INSERT OR REPLACE INTO ebag_client (redirect_uri, data_enc, created_at) VALUES (?, ?, ?)', redirectUri, encrypt(secret, JSON.stringify(c), CLIENT), Date.now());
      return c;
    }).finally(() => { registering = null; });
    return registering;
  }

  // ---------- кодовете на профила ----------
  const linkOf = (userId) => db.get('SELECT * FROM ebag_links WHERE user_id = ?', userId);
  const tokensOf = (row) => JSON.parse(decrypt(secret, row.tokens_enc, TOKENS));
  const seal = (t) => encrypt(secret, JSON.stringify({ access: t.access, refresh: t.refresh }), TOKENS);

  async function renew(userId) {
    const row = linkOf(userId);
    if (!row) throw new EbagError('auth', 'няма връзка');
    const c = await client();
    let t;
    try { t = await refreshTokens(fetchFn, base, c, tokensOf(row).refresh); } catch (e) {
      forgetClient(e);
      if (e.code === 'auth') { db.run('DELETE FROM ebag_links WHERE user_id = ? AND rev = ?', userId, row.rev); ctx.audit(`user:${userId}`, 'ebag.expired', String(userId)); }
      throw e;
    }
    const saved = db.run('UPDATE ebag_links SET rev = ?, tokens_enc = ?, expires_at = ?, updated_at = ? WHERE user_id = ? AND rev = ?', randomToken(9), seal(t), t.expiresAt, Date.now(), userId, row.rev);
    // междувременно връзката е прекратена или сменена: новите кодове не се пазят
    if (!saved.changes) { await revoke(fetchFn, base, c, t.refresh); throw new EbagError('auth', 'прекратена'); }
    return t.access;
  }
  /** Едновременните заявки на един профил чакат едно и също подновяване: кодът за подновяване е за еднократна употреба. */
  function refresh(userId) {
    if (!refreshing.has(userId)) refreshing.set(userId, renew(userId).finally(() => refreshing.delete(userId)));
    return refreshing.get(userId);
  }
  /** Изпълнява fn с код за достъп; при отказ подновява веднъж и повтаря (отказ значи, че заявката не е изпълнена). */
  async function withAccess(userId, fn) {
    const row = linkOf(userId);
    if (!row) throw new EbagError('auth', 'няма връзка');
    const token = row.expires_at - SKEW > Date.now() ? tokensOf(row).access : await refresh(userId);
    try { return await fn(token); } catch (e) {
      if (e.code !== 'auth') throw e;
      const now = linkOf(userId), current = now ? tokensOf(now).access : token;
      return fn(current !== token ? current : await refresh(userId));
    }
  }
  const tool = (userId, name, values) => withAccess(userId, async (token) => {
    if (!schemas || schemas.at < Date.now() - SCHEMA_TTL) {
      const mine = schemas = { at: Date.now(), map: listTools(fetchFn, base, token).then(adapter.readSchemas) }; // едно четене за всички чакащи
      mine.map.catch(() => { if (schemas === mine) schemas = null; });
    }
    return callTool(fetchFn, base, token, name, adapter.buildArgs(await schemas.map, name, values));
  });

  // ---------- свързване ----------
  const status = (userId) => { const r = linkOf(userId); return { connected: !!r, connectedAt: r?.connected_at ?? null }; };

  async function startConnect(user, locale) {
    if (!allow(ctx, 'ebag:connect:' + user.id, 10, 3600e3)) return { status: 429, error: 'Твърде много опити. Опитайте по-късно.' };
    const c = await client();
    const state = randomToken(32), verifier = newVerifier(), t = Date.now();
    db.tx(() => {
      db.run('DELETE FROM ebag_oauth_states WHERE user_id = ? OR expires_at < ?', user.id, t);
      db.run('INSERT INTO ebag_oauth_states (state_hash, user_id, session_id, verifier_enc, locale, expires_at) VALUES (?, ?, ?, ?, ?, ?)', sha256(state), user.id, user.sid, encrypt(secret, verifier, VERIFIER), locale, t + STATE_TTL);
    });
    return { ok: true, url: authorizeUrl(base, { client: c, redirectUri, state, challenge: challengeOf(verifier) }) };
  }

  /** Връщане от eBag. Резултат: { locale, outcome: 'connected' | 'denied' | 'failed' } */
  async function finishConnect(user, { state, code, iss, error }) {
    const row = typeof state === 'string' && state.length < 200 ? db.get('SELECT * FROM ebag_oauth_states WHERE state_hash = ?', sha256(state)) : null;
    if (row) db.run('DELETE FROM ebag_oauth_states WHERE state_hash = ?', row.state_hash); // за еднократна употреба
    const locale = row?.locale ?? 'bg';
    const failed = (why) => ({ locale, outcome: 'failed', why });
    if (!row || row.expires_at < Date.now() || !user || row.user_id !== user.id || row.session_id !== user.sid) return failed('state');
    // eBag обявява, че винаги изпраща „iss“ (RFC 9207): липсващ или друг издател се отказва
    if (typeof iss !== 'string' || !safeEq(iss.replace(/\/+$/, ''), base)) return failed('iss');
    if (error) return error === 'access_denied' ? { locale, outcome: 'denied' } : failed('error');
    if (typeof code !== 'string' || !code || code.length > 2000) return failed('code');
    let t, c;
    try { c = await client(); t = await exchangeCode(fetchFn, base, c, { code, verifier: decrypt(secret, row.verifier_enc, VERIFIER), redirectUri }); }
    catch (e) { if (e instanceof EbagError) { forgetClient(e); return failed(e.code); } throw e; }
    const old = linkOf(user.id), now = Date.now();
    db.run('INSERT OR REPLACE INTO ebag_links (user_id, rev, tokens_enc, expires_at, connected_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', user.id, randomToken(9), seal(t), t.expiresAt, now, now);
    if (old) await revoke(fetchFn, base, c, tokensOf(old).refresh);
    ctx.audit(`user:${user.id}`, 'ebag.connected', String(user.id));
    return { locale, outcome: 'connected' };
  }

  /** Изключване: записите тук се изтриват винаги; revoked казва дали и eBag е потвърдил. */
  async function disconnect(userId) {
    const row = linkOf(userId);
    db.tx(() => { for (const t of ['ebag_links', 'ebag_oauth_states', 'ebag_choices', 'ebag_applies']) db.run(`DELETE FROM ${t} WHERE user_id = ?`, userId); });
    for (const k of searches.keys()) if (k.startsWith(`${userId}|`)) searches.delete(k);
    if (!row) return { revoked: true };
    const c = readClient(), revoked = c ? await revoke(fetchFn, base, c, tokensOf(row).refresh) : false;
    ctx.audit(`user:${userId}`, 'ebag.disconnected', String(userId), { revoked });
    return { revoked };
  }

  // ---------- търсене ----------
  async function search(userId, q, language) {
    const k = `${userId}|${language}|${q.toLowerCase()}`, hit = searches.get(k);
    if (hit && hit.at > Date.now() - SEARCH_TTL) return hit.v;
    const v = adapter.products(await tool(userId, 'search_products', { query: q, limit: 20, language }), base);
    searches.delete(k); searches.set(k, { at: Date.now(), v });
    if (searches.size > 500) searches.delete(searches.keys().next().value);
    return v;
  }
  /** Предложения за съставките, по най-много 4 търсения едновременно. Отказ на eBag за една съставка не спира останалите. */
  async function suggest(userId, needs, language) {
    const choice = new Map(db.all('SELECT need_key, product_id FROM ebag_choices WHERE user_id = ?', userId).map((r) => [r.need_key, r.product_id]));
    const out = new Array(needs.length); let next = 0;
    const worker = async () => {
      while (next < needs.length) {
        const i = next++, n = needs[i];
        try { out[i] = { key: n.key, products: rank(n, await search(userId, n.q, language), choice.get(n.key) ?? null) }; }
        catch (e) { if (e.code !== 'tool') throw e; out[i] = { key: n.key, products: [] }; }
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, needs.length) }, worker));
    return out;
  }

  // ---------- количка ----------
  /** Отпечатък на количката, която потребителят е видял: ако междувременно се е променила, се пита отново */
  const stampOf = (cart) => crypto.createHash('sha256').update(JSON.stringify(cart.items.map((i) => [i.id, i.quantity]).sort())).digest('base64url').slice(0, 22);
  async function getCart(userId, language) {
    const cart = adapter.cart(await tool(userId, 'get_cart', { language }), base);
    return { ...cart, stamp: stampOf(cart) };
  }
  const qtyIn = (cart, id) => clean(cart.items.filter((i) => i.id === id).reduce((n, i) => n + i.quantity, 0));

  async function setItem(userId, id, target, unit, language) {
    for (let i = 0; ; i++) {
      try { await tool(userId, 'update_cart_item', { id, action: 'set', quantity: target, unit, language }); return; } catch (e) {
        if (e.code !== 'unavailable') throw e;
        // не се знае дали е изпълнено: първо се чете количката
        if (qtyIn(await getCart(userId, language), id) === target) return;
        if (i >= 1) throw e;
      }
    }
  }

  /**
   * Добавя избраните продукти към количката. Изпраща „set“ с крайното количество (имащото + избраното), затова повторение не удвоява.
   * Останалите продукти в количката не се пипат.
   */
  async function apply(userId, { key, stamp, items, language }) {
    if (typeof key !== 'string' || !/^[\w-]{16,64}$/.test(key)) return { status: 400, error: 'Невалидна заявка.' };
    const done = db.get('SELECT result FROM ebag_applies WHERE user_id = ? AND idem_key = ?', userId, key);
    if (done?.result) return { ok: true, repeated: true, ...JSON.parse(done.result) };
    if (applying.has(userId)) return { status: 409, code: 'busy', error: 'Количката вече се обновява. Изчакайте малко и проверете отново.' };
    if (!Array.isArray(items) || !items.length || items.length > MAX_ITEMS) return { status: 400, error: 'Изберете поне един продукт.' };
    const sum = new Map();
    for (const it of items) {
      if (typeof it?.id !== 'string' || !ID.test(it.id) || typeof it.quantity !== 'number' || !(it.quantity > 0)) return { status: 400, error: 'Невалидна заявка.' };
      sum.set(it.id, clean((sum.get(it.id) ?? 0) + it.quantity)); // еднакъв продукт за две съставки
    }
    applying.add(userId);
    try {
      const before = await getCart(userId, language);
      if (before.stamp !== stamp) return { status: 409, code: 'cart_changed', error: 'Количката в eBag се е променила. Прегледайте я отново и потвърдете.', cart: before };
      db.run('INSERT OR REPLACE INTO ebag_applies (user_id, idem_key, result, created_at) VALUES (?, ?, NULL, ?)', userId, key, Date.now());
      const rows = []; let stop = null;
      for (const [id, add] of sum) {
        if (stop) { rows.push({ id, outcome: 'skipped' }); continue; }
        const row = { id, outcome: 'added' };
        rows.push(row);
        try {
          // текущите граници и наличност – преди всяка промяна
          const p = adapter.product(await tool(userId, 'get_product', { id, language }), base);
          if (!p || p.id !== id) throw new EbagError('schema', 'get_product');
          const target = clean(qtyIn(before, id) + add);
          row.name = p.name;
          if (!p.available) row.outcome = 'unavailable';
          else if (!validQuantity(add, p) || !validQuantity(target, p)) Object.assign(row, { outcome: 'limit', min: p.min, max: p.max, step: p.step });
          else { row.target = target; await setItem(userId, id, target, p.unit, language); }
        } catch (e) {
          if (!(e instanceof EbagError)) throw e;
          row.outcome = e.code === 'tool' ? 'refused' : 'failed';
          if (e.code !== 'tool') stop = e.code;
        }
      }
      // крайното състояние се чете от eBag, а не се предполага
      let cart = null;
      try { cart = await getCart(userId, language); } catch { /* резултатът казва, че количката не е проверена */ }
      for (const r of rows) if (r.target !== undefined) r.outcome = !cart ? (r.outcome === 'added' ? 'unchecked' : r.outcome) : qtyIn(cart, r.id) === r.target ? 'added' : r.outcome === 'added' ? 'changed' : r.outcome;
      const result = { items: rows, cart, problem: stop };
      db.run('UPDATE ebag_applies SET result = ? WHERE user_id = ? AND idem_key = ?', JSON.stringify(result), userId, key);
      ctx.audit(`user:${userId}`, 'ebag.cart', String(userId), { sent: rows.length, added: rows.filter((r) => r.outcome === 'added').length });
      return { ok: true, ...result };
    } finally {
      applying.delete(userId);
      db.run('DELETE FROM ebag_applies WHERE user_id = ? AND idem_key = ? AND result IS NULL', userId, key);
    }
  }

  /** Помни избора за следващия път: съставка → продукт */
  function remember(userId, choices) {
    if (!Array.isArray(choices)) return;
    const t = Date.now();
    db.tx(() => {
      for (const c of choices.slice(0, MAX_ITEMS)) if (typeof c?.key === 'string' && c.key.length <= 80 && typeof c.id === 'string' && ID.test(c.id))
        db.run('INSERT OR REPLACE INTO ebag_choices (user_id, need_key, product_id, updated_at) VALUES (?, ?, ?, ?)', userId, c.key, c.id, t);
      db.run('DELETE FROM ebag_choices WHERE user_id = ? AND need_key NOT IN (SELECT need_key FROM ebag_choices WHERE user_id = ? ORDER BY updated_at DESC LIMIT 500)', userId, userId);
    });
  }

  return { status, startConnect, finishConnect, disconnect, suggest, getCart, apply, remember, cartUrl: `${base}/cart/` };
}
