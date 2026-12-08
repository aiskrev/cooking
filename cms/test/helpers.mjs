// Помощници за тестовете: временна папка с данни и рецепти; контекстът се създава след задаване на променливите на средата.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export async function makeCtx({ recipes = {} } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cms-test-'));
  process.env.DATA_DIR = path.join(root, 'data');
  process.env.CONTENT_DIR = path.join(root, 'content');
  process.env.RELEASES_DIR = path.join(root, 'releases');
  process.env.APP_DIR = process.cwd();
  fs.mkdirSync(process.env.CONTENT_DIR, { recursive: true });
  fs.mkdirSync(process.env.RELEASES_DIR, { recursive: true });
  const { createContext } = await import('../lib/ctx.mjs');
  const rec = await import('../lib/recipes.mjs');
  const ctx = createContext();
  for (const [slug, data] of Object.entries(recipes)) rec.writeRecipe(ctx, slug, { ...minimal(slug), ...data }, '');
  return { ctx, root, rec, cleanup: () => { try { ctx.db.close(); } catch { /* вече е затворена */ } fs.rmSync(root, { recursive: true, force: true }); } };
}

export const minimal = (slug) => ({
  title: `Рецепта ${slug}`, description: 'Описание на тестова рецепта, достатъчно дълго.', date: '2026-01-01', status: 'reconstruction', review: false, illustrative: false, featured: false,
  publication: 'published', collection: 'traditional', category: 'Основни ястия', method: [], tags: [], prepTime: 10, cookTime: 20, restTime: 0, servings: 4, photos: {},
  mise: [], ingredients: [{ items: [{ name: 'вода', amount: 1, unit: 'л', scale: true }] }], steps: [{ text: 'Сварете водата.' }], tips: [], mistakes: [], substitutions: [], allergens: [],
});

/** „Браузър“ на администратор: бисквитки, вход през истинската форма, CSRF токен от страницата. */
export function adminClient(app, { ip = '203.0.113.50', extraHeaders = {} } = {}) {
  const jar = new Map();
  const b = {
    csrf: null, jar,
    async raw(method, path, { body, form, headers = {}, json = true } = {}) {
      const h = { 'x-forwarded-for': ip, ...extraHeaders, ...headers };
      if (jar.size) h.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
      let payload;
      if (form instanceof FormData) payload = form;
      else if (form) { h['content-type'] = 'application/x-www-form-urlencoded'; payload = new URLSearchParams(form).toString(); }
      else if (body !== undefined) { h['content-type'] = 'application/json'; payload = JSON.stringify(body); }
      if (b.csrf && method !== 'GET' && !('x-csrf-token' in h)) h['x-csrf-token'] = b.csrf;
      const res = await app.request(path, { method, headers: h, body: payload, redirect: 'manual' });
      for (const sc of res.headers.getSetCookie()) {
        const [pair, ...attrs] = sc.split(';');
        const [k, ...v] = pair.split('=');
        if (attrs.some((a) => /max-age=0/i.test(a)) || v.join('=') === '') jar.delete(k.trim()); else jar.set(k.trim(), v.join('='));
      }
      let data = null;
      if (json) { try { data = await res.clone().json(); } catch { /* не е JSON */ } }
      return { status: res.status, data, res, location: res.headers.get('location') };
    },
    req: (method, path, body, headers) => b.raw(method, path, { body, headers }),
    /** Вход с имейл и парола; при включен втори фактор – подайте {code}. */
    async login(email, password, { code, next = '/admin', formHeaders = {} } = {}) {
      const page = await b.raw('GET', '/admin/login', { json: false, headers: formHeaders });
      if (page.status !== 200) return page;
      const html = await page.res.text();
      const tok = /name="_csrf" value="([^"]+)"/.exec(html)?.[1];
      let r = await b.raw('POST', '/admin/login', { form: { _csrf: tok, email, password, next }, json: false, headers: formHeaders });
      if (r.status === 302 && /\/admin\/login\/mfa/.test(r.location ?? '') && code) {
        const mp = await b.raw('GET', '/admin/login/mfa', { json: false, headers: formHeaders });
        const mt = /name="_csrf" value="([^"]+)"/.exec(await mp.res.text())?.[1];
        r = await b.raw('POST', '/admin/login/mfa', { form: { _csrf: mt, code, next }, json: false, headers: formHeaders });
      }
      if (r.status === 302 && !/\/admin\/login/.test(r.location ?? '')) await b.refreshCsrf(formHeaders);
      return r;
    },
    async refreshCsrf(headers = {}) {
      const p = await b.raw('GET', '/admin/settings', { json: false, headers });
      const html = await p.res.text();
      b.csrf = /name="csrf-token" content="([^"]+)"/.exec(html)?.[1] ?? null;
      return b.csrf;
    },
  };
  return b;
}
