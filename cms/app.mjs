// Сглобяване на HTTP приложението (без пускане на сървър) – използва се от server.mjs и от тестовете.
import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { serveStatic } from '@hono/node-server/serve-static';
import { clientIp, deleteCookie, getCookie, isHttps, originOk, securityHeaders, readSessionToken, UNSAFE } from './lib/http.mjs';
import { getSession, csrfOk } from './lib/auth.mjs';
import { requestLocale, translateBody } from './lib/i18n.mjs';
import { cfAccessSettings, verifyCfJwt } from './lib/cfaccess.mjs';
import { requiredPermission, permissionsOf } from './lib/rbac.mjs';
import { registerAuthRoutes } from './routes/auth.mjs';
import { registerPages } from './routes/pages.mjs';
import { registerLifecycle } from './routes/lifecycle.mjs';
import { registerApi } from './routes/api.mjs';
import { registerPublic } from './routes/public.mjs';
import { registerAccount } from './routes/account.mjs';
import { registerModeration } from './routes/mod.mjs';
import { registerAccess } from './routes/access.mjs';
import { registerCuisines } from './routes/cuisines.mjs';
import { registerOrigin } from './routes/origin.mjs';
import { registerOps } from './routes/ops.mjs';
import { registerProtection } from './routes/protection.mjs';
import { registerWorkflow } from './routes/workflow.mjs';
import { registerPhotoOps } from './routes/photos.mjs';
import { registerQuality } from './routes/quality.mjs';
import { registerSeasons } from './routes/seasons.mjs';
import { registerRegions } from './routes/regions.mjs';
import { registerAssist } from './routes/assist.mjs';

export function createApp(ctx) {
  const app = new Hono();
  // Обща горна граница на тялото; отделните маршрути имат и по-малки. Без нея една заявка може да изчерпи паметта.
  const tooLarge = (c) => c.json({ error: 'Заявката е твърде голяма.' }, 413);
  const formBody = bodyLimit({ maxSize: 64 * 1024, onError: tooLarge });
  const jsonBody = bodyLimit({ maxSize: 6 * 1024 * 1024, onError: tooLarge });
  const uploadBody = bodyLimit({ maxSize: ctx.config.upload.maxBatchBytes + 1024 * 1024, onError: tooLarge });

  app.use('*', async (c, next) => {
    const p = c.req.path;
    securityHeaders(c, { admin: p.startsWith('/admin') });
    if (p.startsWith('/api/')) c.header('Cache-Control', 'no-store'); // снимките от дневника задават и „private“
    // бисквитка от времето преди профилите – вече не е нужна и се изтрива от браузъра
    if (getCookie(c, 'rguest')) deleteCookie(c, 'rguest', { path: '/', secure: isHttps(ctx, c) });
    await next();
  });

  // Съобщенията на API се превеждат според заглавката x-site-language (само bg/en); данните и сигурността не зависят от езика.
  app.use('/api/*', async (c, next) => {
    await next();
    const locale = requestLocale(c);
    if (locale === 'bg' || !(c.res.headers.get('content-type') || '').includes('application/json') || c.res.headers.get('content-disposition')) return;
    let data;
    try { data = await c.res.clone().json(); } catch { return; }
    const headers = new Headers(c.res.headers);
    headers.delete('content-length');
    headers.append('Vary', 'X-Site-Language');
    c.res = new Response(JSON.stringify(translateBody(data, locale)), { status: c.res.status, headers });
  });

  app.get('/api/health', (c) => c.json({ ok: true }));

  // Статични файлове на администрацията (стилове, скриптове) – публични, без тайни
  app.use('/admin/assets/*', serveStatic({ root: './cms/public', rewriteRequestPath: (p) => p.replace(/^\/admin\/assets/, ''), onFound: (_p, c) => c.header('Cache-Control', 'no-cache') }));
  app.get('/admin/assets/site.css', (c) => {
    const f = path.join(ctx.config.appDir, 'src/styles/global.css');
    return c.body(fs.readFileSync(f), 200, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'no-cache' });
  });

  // ---- Защита на /admin/** (освен вход) ----
  const OPEN = new Set(['/admin/login', '/admin/login/mfa', '/admin/logout']); // сами проверяват сесията и CSRF
  const cf = cfAccessSettings(ctx.config);
  // Страници, достъпни и преди смяна на началната парола / включване на втори фактор
  const SELF_ONLY = /^\/admin\/(settings$|api\/(password|mfa\/(setup|enable|disable)|sessions(\/.*)?)$)/;
  app.use('/admin/*', async (c, next) => {
    const p = c.req.path;
    if (cf && !p.startsWith('/admin/assets/')) {
      const r = await verifyCfJwt(c.req.header('cf-access-jwt-assertion'), cf, { fetchKeys: ctx.cfFetchKeys });
      if (!r.ok) { ctx.audit('system', 'access.denied', p.slice(0, 120), { reason: r.reason }, clientIp(c)); return c.text('Достъпът е отказан.', 403); }
      c.set('cfEmail', r.email);
    }
    if (p.startsWith('/admin/assets/') || OPEN.has(p)) return next();
    const isApi = p.startsWith('/admin/api/');
    const session = getSession(ctx, readSessionToken(c));
    const deny = (status, msg) => (isApi ? c.json({ error: msg }, status) : status === 401 ? c.redirect('/admin/login?next=' + encodeURIComponent(c.req.method === 'GET' ? p + new URL(c.req.url).search : '/admin')) : c.text(msg, status));
    if (!session) return deny(401, 'Необходим е вход.');
    if (!session.mfa_verified) return isApi ? c.json({ error: 'Необходим е вторият фактор.' }, 401) : c.redirect('/admin/login/mfa');
    if (UNSAFE.has(c.req.method)) {
      if (!originOk(ctx, c)) return deny(403, 'Заявката е от друг произход.');
      let token = c.req.header('x-csrf-token');
      if (!token && (c.req.header('content-type') || '').startsWith('application/x-www-form-urlencoded')) {
        const over = await formBody(c, async () => { token = (await c.req.parseBody())._csrf; });
        if (over) return over;
      }
      if (!csrfOk(session, token)) return deny(403, 'Невалиден или липсващ CSRF токен. Презаредете страницата.');
    }
    if (cf && ctx.config.cfAccess.bindEmail && (!c.get('cfEmail') || c.get('cfEmail') !== session.email)) return deny(403, 'Идентичността от Cloudflare Access не съвпада с акаунта.');
    const user = { id: session.user_id, email: session.email, display_name: session.display_name, totp_enabled: session.totp_enabled, role: session.role, status: session.status, can_publish: session.can_publish, must_change_password: session.must_change_password };
    c.set('session', session);
    c.set('user', user);
    c.set('ip', clientIp(c));
    if (!SELF_ONLY.test(p) && (user.must_change_password || (ctx.config.requireMfa && !user.totp_enabled))) {
      const why = user.must_change_password ? 'Първо сменете началната си парола (Настройки).' : 'Необходимо е да включите двустепенна защита (Настройки).';
      return isApi ? c.json({ error: why }, 403) : c.redirect('/admin/settings');
    }
    // Право за маршрута; път без запис в таблицата е отказан по подразбиране
    const need = requiredPermission(c.req.method === 'HEAD' ? 'GET' : c.req.method, p);
    if (need === undefined || (need && !permissionsOf(user).has(need))) {
      ctx.audit(user.email, 'authz.denied', `${c.req.method} ${p}`.slice(0, 160), { need: need ?? 'no-rule', role: user.role }, clientIp(c));
      return deny(403, 'Нямате право за това действие.');
    }
    return next();
  });

  // след проверката на сесията: само влезли администратори стигат до четене на големи тела
  app.use('/admin/api/*', (c, next) => ((c.req.header('content-type') || '').startsWith('multipart/form-data') ? uploadBody : jsonBody)(c, next));

  registerAuthRoutes(app, ctx);
  registerLifecycle(app, ctx); // V6: списък на рецептите, кошче, масови действия, център за публикуване (преди страниците)
  registerPages(app, ctx);
  registerPhotoOps(app, ctx);
  registerApi(app, ctx);
  registerAccess(app, ctx);
  registerCuisines(app, ctx);
  registerOrigin(app, ctx);
  registerOps(app, ctx);
  registerQuality(app, ctx);
  registerSeasons(app, ctx);
  registerRegions(app, ctx);
  registerProtection(app, ctx);
  registerWorkflow(app, ctx);
  registerPublic(app, ctx);
  registerAccount(app, ctx);
  registerAssist(app, ctx);
  registerModeration(app, ctx);

  app.notFound((c) => (c.req.path.startsWith('/api/') || c.req.path.startsWith('/admin/api/') ? c.json({ error: 'Не е намерено.' }, 404) : c.text('Не е намерено.', 404)));
  app.onError((err, c) => {
    console.error('[cms] грешка:', err?.stack || err);
    const msg = 'Възникна вътрешна грешка.'; // без подробности към клиента
    return c.req.path.startsWith('/api/') || c.req.path.startsWith('/admin/api/') ? c.json({ error: msg }, 500) : c.text(msg, 500);
  });
  return app;
}
