// API за eBag: /api/ebag/*. Само при ENABLE_EBAG_SYNC=1; иначе всички адреси връщат 404.
// Защитата е като на /api/account/*: сесия, същият произход, JSON и CSRF токен за всяка промяна. Кодовете от eBag не напускат сървъра.
import { bodyLimit } from 'hono/body-limit';
import { clientIp, readMemberToken } from '../lib/http.mjs';
import { getUserSession } from '../lib/members.mjs';
import { allow } from '../lib/community.mjs';
import { requestLocale } from '../lib/i18n.mjs';
import { EbagError } from '../lib/ebag/client.mjs';
import { createEbag } from '../lib/ebag/service.mjs';
import { getShoppingList, putShoppingList } from '../lib/shopping.mjs';

const PAGE = { bg: '/bg/ebag-kolichka/', en: '/en/ebag-cart/' };
const ERRORS = {
  auth: [409, 'Връзката с eBag вече не важи. Свържете профила си отново.'],
  rate: [429, 'eBag получи твърде много заявки. Изчакайте минута и опитайте отново.'],
  unavailable: [502, 'eBag не отговаря в момента. Опитайте по-късно.'],
  schema: [502, 'eBag отговори по непознат начин. Нищо не е променено; можете да копирате списъка и да поръчате в ebag.bg.'],
  tool: [502, 'eBag не изпълни заявката. Опитайте отново.'],
};

/** Нуждите от браузъра: само очакваните полета, в разумни граници */
export function readNeeds(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 8) return null;
  const out = [];
  for (const n of raw) {
    if (typeof n?.key !== 'string' || !n.key || n.key.length > 80 || typeof n.q !== 'string') return null;
    const q = n.q.replace(/[^\p{L}\p{N} .,%-]/gu, ' ').replace(/\s+/g, ' ').trim();
    if (q.length < 2 || q.length > 80) return null;
    const need = { key: n.key, q };
    for (const k of ['g', 'ml', 'pcs', 'perMl', 'perPc']) if (n[k] !== undefined) { if (typeof n[k] !== 'number' || !(n[k] > 0) || n[k] > 1e6) return null; need[k] = n[k]; }
    out.push(need);
  }
  return out;
}

export function registerEbag(app, ctx, { guard, fetch } = {}) {
  if (!ctx.config.ebag.enabled) return null;
  const ebag = createEbag(ctx, { fetch });
  const { member, writeJson } = guard;
  const small = bodyLimit({ maxSize: 32 * 1024, onError: (c) => c.json({ error: 'Заявката е твърде голяма.' }, 413) });
  const list = bodyLimit({ maxSize: 1024 * 1024, onError: (c) => c.json({ error: 'Списъкът е твърде голям.' }, 413) });
  const fail = (c, r) => c.json({ error: r.error, code: r.code, ...(r.cart ? { cart: r.cart } : {}) }, r.status ?? 400);
  /** Грешките на eBag стават разбираеми съобщения; в журнала – само видът им, без данни */
  const guarded = (fn) => async (c) => {
    try { return await fn(c); } catch (e) {
      if (!(e instanceof EbagError)) throw e;
      if (e.code !== 'auth' && e.code !== 'rate') console.error('[ebag]', e.message);
      const [status, error] = ERRORS[e.code];
      return c.json({ error, code: `ebag_${e.code}` }, status);
    }
  };
  const limited = (c, what, userId, max) => (allow(ctx, `ebag:${what}:${userId}`, max, 10 * 60e3) ? null : c.json({ error: ERRORS.rate[1], code: 'ebag_rate' }, 429));

  app.get('/api/ebag/status', async (c) => {
    const s = await member(c); if (s instanceof Response) return s;
    return c.json(ebag.status(s.id));
  });

  app.post('/api/ebag/connect', small, guarded(async (c) => {
    const [e, s] = await writeJson(c); if (e) return e;
    const r = await ebag.startConnect(s, requestLocale(c));
    return r.ok ? c.json({ url: r.url }) : fail(c, r);
  }));

  // Връщане от eBag: обикновено отваряне на страница. Защитата е еднократният „state“, вързан към сесията.
  app.get('/api/ebag/callback', async (c) => {
    const user = getUserSession(ctx, readMemberToken(c));
    const r = await ebag.finishConnect(user, { state: c.req.query('state'), code: c.req.query('code'), iss: c.req.query('iss'), error: c.req.query('error') });
    if (r.outcome === 'failed') ctx.audit(user ? `user:${user.id}` : 'visitor', 'ebag.connect_failed', null, { why: r.why }, clientIp(c));
    c.header('Referrer-Policy', 'no-referrer');
    return c.redirect(`${PAGE[r.locale]}#${r.outcome}`, 303);
  });

  app.post('/api/ebag/disconnect', small, async (c) => {
    const [e, s] = await writeJson(c); if (e) return e;
    const r = await ebag.disconnect(s.id);
    return c.json({ ok: true, revoked: r.revoked, message: r.revoked ? 'Връзката с eBag е прекратена.' : 'Връзката е изтрита от сайта, но eBag не потвърди прекратяването. Проверете „Свързани агенти“ в профила си в eBag.' });
  });

  app.post('/api/ebag/suggest', small, guarded(async (c) => {
    const [e, s, b] = await writeJson(c); if (e) return e;
    const needs = readNeeds(b.needs);
    if (!needs) return c.json({ error: 'Невалидна заявка.' }, 400);
    return limited(c, 'suggest', s.id, 60) ?? c.json({ results: await ebag.suggest(s.id, needs, requestLocale(c)) });
  }));

  app.get('/api/ebag/cart', guarded(async (c) => {
    const s = await member(c); if (s instanceof Response) return s;
    return limited(c, 'cart', s.id, 60) ?? c.json({ cart: await ebag.getCart(s.id, requestLocale(c)), url: ebag.cartUrl });
  }));

  app.post('/api/ebag/cart', small, guarded(async (c) => {
    const [e, s, b] = await writeJson(c); if (e) return e;
    const over = limited(c, 'apply', s.id, 20); if (over) return over;
    const r = await ebag.apply(s.id, { key: b.key, stamp: b.stamp, items: b.items, language: requestLocale(c) });
    if (!r.ok) return fail(c, r);
    const added = new Set(r.items.filter((i) => i.outcome === 'added').map((i) => i.id));
    if (!r.repeated) ebag.remember(s.id, (Array.isArray(b.items) ? b.items : []).filter((i) => added.has(i.id)).flatMap((i) => (Array.isArray(i.keys) ? i.keys : []).map((key) => ({ key, id: i.id }))));
    return c.json({ ...r, url: ebag.cartUrl });
  }));

  // ---------- списък за пазаруване в профила ----------
  app.get('/api/account/shopping', async (c) => {
    const s = await member(c); if (s instanceof Response) return s;
    return c.json(getShoppingList(ctx, s.id));
  });
  app.put('/api/account/shopping', list, async (c) => {
    const [e, s, b] = await writeJson(c); if (e) return e;
    const over = limited(c, 'list', s.id, 200); if (over) return over;
    const r = putShoppingList(ctx, s.id, b);
    return r.ok ? c.json(r) : c.json({ error: r.error, code: r.code, ...(r.current ?? {}) }, r.status);
  });
  return ebag;
}
