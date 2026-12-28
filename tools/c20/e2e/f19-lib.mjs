// Общото за f19-sync и t07-two-clients: две отделни браузърни среди (отделни профили на браузъра) срещу истинската администрация.
import { BASE, eq, ok, start } from './lib.mjs';
export const R = 'kozunak', R2 = 'mish-mash', R3 = 'mekitsi', PW = process.env.E2E_PW, ONE = 'purvi@example.invalid', TWO = 'vtori@example.invalid';
export const ALL = ['favorites', 'list', 'menu', 'diary', 'notes', 'last'], SETTINGS = '/bg/profil/#nastroyki';
export const until = async (fn, m, ms = 25000) => { const end = Date.now() + ms; let last; for (;;) { try { last = await fn(); if (last) return last; } catch (e) { last = e.message; } if (Date.now() > end) throw new Error(`не се случи: ${m} (${String(JSON.stringify(last)).slice(0, 200)})`); await new Promise((r) => setTimeout(r, 200)); } };
export async function client(name, opt) {
  const t = await start(name, opt), P = () => t.page;
  const c = {
    t, get page() { return P(); },
    go: async (u, p = P()) => { await p.goto('about:blank'); await p.goto(BASE + u, { waitUntil: 'load' }); },
    api: (url, method = 'GET', body, headers = {}) => P().evaluate(async ([u, m, b, h]) => { const me = await (await fetch('/api/account/me')).json(); const r = await fetch(u, { method: m, headers: { ...(b === undefined ? {} : { 'content-type': 'application/json' }), ...(me.csrf ? { 'x-csrf-token': me.csrf } : {}), ...h }, ...(b === undefined ? {} : { body: JSON.stringify(b) }) }); return { status: r.status, body: await r.json().catch(() => null) }; }, [url, method, body, headers]),
    login: async (email) => { await c.go('/bg/recepti/'); eq((await c.api('/api/account/login', 'POST', { email, password: PW })).status, 200, 'вход'); },
    /** Изход с бутона в менюто на профила – както го прави човек */
    logout: async () => { await c.go('/bg/recepti/'); await P().locator('.account-btn').click(); const home = P().waitForURL(BASE + '/bg/'); await P().locator('.account-menu').getByRole('button', { name: 'Изход' }).click(); await until(() => P().evaluate(() => !/(^|; )mstate=/.test(document.cookie)), 'изход').catch((e) => { if (!/navigation|destroyed/.test(e.message)) throw e; }); await home; await P().waitForLoadState('load'); },
    get: (k) => P().evaluate((x) => JSON.parse(localStorage.getItem(x) ?? 'null'), k),
    set: (k, v) => P().evaluate(([x, y]) => localStorage.setItem(x, JSON.stringify(y)), [k, v]),
    raw: () => P().evaluate(() => JSON.stringify({ ...localStorage })),
    list: async () => { const e = await c.get('shopping-list') ?? [], x = await c.get('shopping-extra'); return { slugs: e.map((i) => i.slug).sort(), rows: Object.values(x?.m ?? {}).filter((m) => m.t).map((m) => m.t).sort() }; },
    server: async (kinds) => (await c.api(`/api/account/sync/v1/changes?kinds=${kinds}&limit=500`)).body.changes.filter((x) => !x.deleted),
    status: async () => (await P().locator('[data-snc-status]').textContent()).trim(),
    done: async (p = P()) => { const state = () => p.evaluate(() => { const f = JSON.parse(localStorage.getItem('profile-sync') ?? 'null'), s = f && JSON.parse(localStorage.getItem(`profile-sync-data:${f.u}`) ?? 'null'); return f?.ok && s ? [s.done > 0, s.mine, s.send.length, s.photos, s.fail] : f; }); await until(async () => { const s = await state(); return s?.[0] && !Object.keys(s[1]).length && !s[2] && !Object.keys(s[3]).length; }, 'нищо не чака').catch(async (e) => { throw new Error(`${e.message} ${JSON.stringify(await state())}`); }); },
    /** Нова синхронизация, започната след това място */
    fresh: async (p = P()) => { const from = await p.evaluate(() => Date.now()); await p.evaluate(() => window.dispatchEvent(new Event('online'))); await until(() => p.evaluate((d) => { const f = JSON.parse(localStorage.getItem('profile-sync') ?? 'null'); return JSON.parse(localStorage.getItem(`profile-sync-data:${f.u}`) ?? '{}').done >= d; }, from), 'нова синхронизация'); await c.done(p); },
    panel: async () => { await c.go(SETTINGS); await P().locator('[data-snc-form]').waitFor(); await until(async () => (await c.status()) !== '', 'състояние'); },
    look: async (cats) => { for (const b of await P().locator('[data-snc-form] [name=cat]').all()) { const v = await b.getAttribute('value'); if (await b.isEnabled()) await b.setChecked(cats.includes(v)); } for (const v of cats) await P().locator(`[data-snc-form] [value=${v}]`).check(); await P().locator('[data-snc-look]').click(); await P().locator('[data-snc-review]').waitFor(); },
    row: async (cat) => (await P().locator(`[data-snc-row="${cat}"] td`).allTextContents()).map(Number),
    enable: async (cats, prefer = 'profile') => { await c.panel(); await c.look(cats); const radio = P().locator(`[name=snc-prefer][value=${prefer}]`); if (await radio.isVisible()) await radio.check(); await P().locator('[data-snc-merge]').click(); await until(async () => /^Синхронизирано в/.test(await c.status()), 'включване'); await c.done(); },
    diary: async (p = P()) => { await c.go('/bg/dnevnik/', p); await p.waitForFunction(() => !/Зареждаме/.test(document.querySelector('[data-diary-status]').textContent)); },
    note: async (text, p = P(), n = 0) => { await p.waitForTimeout(550); await p.locator('[data-diary-entry]').nth(n).getByRole('button', { name: /^Редактирай/ }).click(); await p.locator('.diary-form [name=note]').fill(text); await p.locator('.diary-form').getByRole('button', { name: 'Запази' }).click(); await p.waitForFunction(() => /Записано/.test(document.querySelector('[data-diary-status]').textContent)); },
    manual: async (text, p = P()) => { await p.locator('#shop-new').fill(text); await p.locator('#shop-new').press('Enter'); await until(() => p.evaluate((x) => (localStorage.getItem('shopping-extra') ?? '').includes(x), text), 'ръчен ред'); },
    offline: (on) => t.context.setOffline(on),
  };
  return c;
}
/** Нормална грешка в конзолата при нарочно спряна мрежа, отказ или прекъсната заявка */
export const quiet = (...cs) => { for (const c of cs) c.t.errors.length = 0; };
export const finish = async (a, b) => { a.t.errors.push(...b.t.errors); await b.t.context.close(); await a.t.end(); };
export { eq, ok, BASE };
