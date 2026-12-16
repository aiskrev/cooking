// Бисквитки и съгласие – проверка в истински браузър (виж docs/COOKIE-CONSENT-TEST-REPORT.md).
//   node consent-e2e.mjs notice    – режим А (както е на живо): само известие
//   node consent-e2e.mjs consent   – режим Б: копие, сглобено с CONSENT_FIXTURE=1; измислените услуги се подават от самия тест
//   BROWSER=chromium|firefox|webkit, BASE=http://localhost:8080, OUT=/out/consent
import fs from 'node:fs';
import axe from 'axe-core';
import * as pw from 'playwright-core';

const MODE = process.argv[2] || 'notice';
const BROWSER = process.env.BROWSER || 'chromium';
const BASE = process.env.BASE || 'http://localhost:8080';
const OUT = (process.env.OUT || '/out/consent') + `/${MODE}-${BROWSER}`;
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const ok = (tc, cond, msg) => { results.push({ tc, ok: !!cond, msg }); console.log(`  ${cond ? '✔' : '✘'} ${tc} ${msg}`); };
const NOTICE = 'cookie-notice-v2', CONSENT = 'cookie-consent-v1';
const L = {
  bg: { home: '/bg/', recipe: '/bg/recepti/tarator/', cookies: '/bg/biskvitki/', privacy: '/bg/poveritelnost/', catalog: '/bg/recepti/', login: '/bg/vhod/', title: 'Вашата поверителност', ok: 'Разбрах', footer: 'Политика за бисквитките', footerPrivacy: 'Политика за поверителност', accept: 'Приеми всички', reject: 'Отхвърли всички', settings: 'Настройки на бисквитките', save: 'Запази настройките', withdraw: 'Оттегли съгласието', close: 'Затвори', ctitle: 'Вашата поверителност е важна',
    text: 'Използваме строго необходими бисквитки и локално съхранение, за да осигурим работата на сайта и функциите, които заявявате. Не използваме рекламни или проследяващи бисквитки. Повече информация можете да намерите в нашата Политика за бисквитките и Политика за поверителност.' },
  en: { home: '/en/', recipe: '/en/recipes/tarator/', cookies: '/en/cookies/', privacy: '/en/privacy/', catalog: '/en/recipes/', login: '/en/sign-in/', title: 'Your privacy', ok: 'Understood', footer: 'Cookie Policy', footerPrivacy: 'Privacy Policy', accept: 'Accept all', reject: 'Reject all', settings: 'Cookie settings', save: 'Save preferences', withdraw: 'Withdraw consent', close: 'Close', ctitle: 'Your privacy matters',
    text: 'We use strictly necessary cookies and local storage to operate the website and provide the features you request. We do not use advertising or tracking cookies. You can find more information in our Cookie Policy and Privacy Policy.' },
};

const browser = await pw[BROWSER].launch(BROWSER === 'chromium' && fs.existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] } : {});

// Измислените услуги: записват точно това, което е описано във fixture.ts, и „пулсират“, докато работят
const MOCK = {
  '/consent-mock/analytics.js': `document.cookie='_mock_stat=1; path=/; max-age=3600';document.cookie='_mock_stat_X7=1; path=/; max-age=3600';localStorage.setItem('mock-stat','1');window.__stat=(window.__stat||0)+1;fetch('/consent-mock/beacon?s=analytics').catch(()=>{});`,
  '/consent-mock/marketing.js': `document.cookie='_mock_ad=1; path=/; max-age=3600';sessionStorage.setItem('mock-ad','1');window.__ad=1;fetch('/consent-mock/beacon?s=marketing').catch(()=>{});`,
};
async function open(opts = {}, { store, embed = false, init } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  const net = [];
  ctx.on('request', (r) => net.push(r.url()));
  await ctx.route('**/consent-mock/**', (r) => { const p = new URL(r.request().url()).pathname; return MOCK[p] ? r.fulfill({ contentType: 'text/javascript', body: MOCK[p] }) : r.fulfill({ status: 204, body: '' }); });
  // вградено съдържание, което чака съгласие (в самия сайт няма такова – тестът го добавя в страницата)
  if (embed) await ctx.route(/\/(bg|en)\/(recepti|recipes)\/tarator\/$/, async (r) => {
    // без компресия: Firefox приема zstd, а Playwright не може да го разкодира
    const res = await r.fetch({ headers: { ...r.request().headers(), 'accept-encoding': 'identity' } }); const html = await res.text();
    const headers = res.headers(); delete headers['content-encoding']; delete headers['content-length']; delete headers['transfer-encoding'];
    return r.fulfill({ status: res.status(), headers, body: html.replace('</main>', '<script type="text/plain" data-consent-service="mock-video"><img data-video src="/consent-mock/video.gif" alt=""></script><script type="text/plain" data-consent-service="nepoznata"><img data-unknown src="/consent-mock/unknown.gif" alt=""></script></main>') });
  });
  if (store) await ctx.addInitScript((s) => { if (!sessionStorage.getItem('__seed')) { sessionStorage.setItem('__seed', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); } }, store);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.errs = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errs.push(m.text()); });
  page.on('pageerror', (e) => page.errs.push('pageerror: ' + e.message));
  return { ctx, page, net };
}
const go = async (page, path) => { await page.goto(BASE + path, { waitUntil: 'load' }); await page.waitForTimeout(500); };
const snap = async ({ ctx, page, net }) => ({
  cookies: (await ctx.cookies()).map((c) => c.name).sort(),
  local: (await page.evaluate(() => Object.keys(localStorage))).sort(),
  session: (await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k !== '__seed'))).sort(),
  external: [...new Set(net.filter((u) => /^https?:/.test(u) && !u.startsWith(BASE)).map((u) => new URL(u).origin))],
  optional: [...new Set(net.filter((u) => u.includes('/consent-mock/')).map((u) => new URL(u).pathname + new URL(u).search))].sort(),
});
const axeRun = async (page, tc, label) => {
  await page.evaluate(axe.source);
  const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.filter((x) => !['region'].includes(x.id)).map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
  ok(tc, v.length === 0, `${label}: axe (WCAG 2.2 AA) без нарушения ${v.join('; ')}`);
};
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png` });
const audit = {};
// WebKit (Safari) по подразбиране прескача връзките с Tab – там те се обхождат с Alt+Tab
const TAB = BROWSER === 'webkit' ? 'Alt+Tab' : 'Tab';

if (MODE === 'notice') {
  for (const lang of ['bg', 'en']) {
    const T = L[lang], tc = lang === 'bg' ? 'TC-001' : 'TC-002';
    const s = await open(); const { page } = s;
    await go(page, T.home);
    const box = page.locator('[data-cookie-notice]');
    ok(tc, await box.isVisible() && (await box.locator('h2').innerText()) === T.title, `${lang}: известието се показва при първо посещение`);
    ok('TC-003', (await box.locator('.cookie-text').innerText()).replace(/\s+/g, ' ').trim() === T.text, `${lang}: точният одобрен текст`);
    ok('TC-003', (await box.locator('button').allInnerTexts()).join() === T.ok, `${lang}: единствен бутон „${T.ok}“`);
    const hrefs = await box.locator('a').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
    ok('TC-045', hrefs[0] === T.cookies, `${lang}: връзка към политиката за бисквитките`); ok('TC-044', hrefs[1] === T.privacy, `${lang}: връзка към политиката за поверителност`);
    ok('TC-005', await page.locator('[data-consent], [data-consent-dialog], [data-consent-category]').count() === 0, `${lang}: няма измислени категории и избор`);
    ok('TC-059', !/съгласи|приеми|приемам|consent|accept/i.test(await box.innerText()), `${lang}: известието не иска съгласие`);
    ok('TC-046', await page.locator('.cookie-card').count() === 1, `${lang}: една карта на страница`);
    let st = await snap(s); audit[`${lang}: преди действие`] = st;
    ok('TC-012', st.cookies.length === 0 && st.local.length === 0 && st.session.length === 0, `${lang}: преди действие – нито една бисквитка и запис`);
    ok('TC-052', st.external.length === 0, `${lang}: няма заявки към чужди адреси ${st.external.join()}`);
    await box.getByRole('button', { name: T.ok }).click();
    ok('TC-004', !(await box.isVisible()), `${lang}: „${T.ok}“ скрива известието`);
    ok('TC-034', await page.evaluate(() => document.activeElement?.id === 'main'), `${lang}: фокусът продължава от съдържанието`);
    ok('TC-004', await page.evaluate(() => getComputedStyle(document.body).paddingBottom) === '0px', `${lang}: мястото под картата се освобождава`);
    st = await snap(s); audit[`${lang}: след „${T.ok}“`] = st;
    ok('TC-004', st.local.join() === NOTICE && /^\d{4}-\d\d-\d\d$/.test(await page.evaluate((k) => localStorage.getItem(k), NOTICE)) && st.cookies.length === 0, `${lang}: записва се само датата, без бисквитка`);
    await page.reload(); await page.waitForTimeout(400);
    ok('TC-021', !(await box.isVisible()), `${lang}: след презареждане не се показва`);
    for (const p of [T.recipe, T.catalog]) { await go(page, p); ok('TC-023', !(await box.isVisible()), `${lang}: не се показва и на ${p}`); }
    audit[`${lang}: след обхождане`] = await snap(s);
    const other = L[lang === 'bg' ? 'en' : 'bg'];
    await go(page, T.recipe); await page.locator(`[data-lang-switch] a[data-lang="${lang === 'bg' ? 'en' : 'bg'}"]`).click(); await page.waitForURL('**' + other.recipe); await page.waitForTimeout(400);
    ok('TC-019', !(await box.isVisible()), `${lang}: смяната на езика пази избора`);
    st = await snap(s); audit[`${lang}: след смяна на езика`] = st;
    ok('TC-019', st.local.join() === NOTICE, `${lang}: смяната на езика не записва нищо`);
    const th = page.locator('[data-theme-toggle]'); await th.click();
    ok('TC-020', (await snap(s)).local.join() === `${NOTICE},theme`, `${lang}: темата се записва само при натискане`);
    await page.reload(); await page.waitForTimeout(300);
    ok('TC-020', await page.evaluate(() => document.documentElement.dataset.theme === localStorage.getItem('theme')) && !(await box.isVisible()), `${lang}: темата и избраното се пазят след презареждане`);
    ok('TC-047', page.errs.length === 0, `${lang}: без грешки в конзолата ${page.errs.join(' ; ').slice(0, 300)}`);
    await s.ctx.close();

    // директно отваряне на рецепта; връзки в долната част
    const d = await open(); await go(d.page, T.recipe);
    ok('TC-022', await d.page.locator('[data-cookie-notice]').isVisible() && (await d.page.locator('h1').innerText()).length > 3, `${lang}: известието и рецептата при директно отваряне`);
    const f = await d.page.locator('.site-footer .footer-links a').evaluateAll((a) => a.map((x) => [x.textContent.trim(), x.getAttribute('href')]));
    ok('TC-043', f.some(([n, h]) => n === T.footer && h === T.cookies) && f.some(([n, h]) => n === T.footerPrivacy && h === T.privacy), `${lang}: постоянни връзки в долната част`);
    for (const [p, tcid] of [[T.cookies, 'TC-045'], [T.privacy, 'TC-044']]) {
      await go(d.page, p);
      const m = await d.page.evaluate(() => ({ h1: document.querySelectorAll('h1').length, canon: document.querySelector('link[rel=canonical]')?.href, langs: [...document.querySelectorAll('link[hreflang]')].map((l) => l.hreflang + '=' + new URL(l.href).pathname), desc: document.querySelector('meta[name=description]')?.content.length, ov: document.documentElement.scrollWidth - document.documentElement.clientWidth, mail: [...document.querySelectorAll('main a[href^="mailto:"]')].length, txt: document.querySelector('main').innerText }));
      ok(tcid, m.h1 === 1 && m.canon.endsWith(p) && m.ov <= 0 && m.mail === 1, `${lang}: ${p} – заглавие, адрес, връзка с администратора`);
      ok('TC-050', m.langs.length === 3 && m.desc > 40, `${lang}: ${p} – описание и hreflang ${m.langs.join(' ')}`);
      ok(tcid, !/електронните съобщения|Electronic Communications|rguest/.test(m.txt), `${lang}: ${p} – без стари сведения`);
      if (p === T.cookies) ok('TC-045', ['__Host-msid', 'mstate', 'theme', 'favorites', 'shopping-list', NOTICE, '__cf_bm'].every((n) => m.txt.includes(n)), `${lang}: таблиците са пълни`);
      await axeRun(d.page, 'TC-056', `${lang} ${p}`);
    }
    await d.ctx.close();
  }

  // любими и списък за пазаруване
  {
    const s = await open(); await go(s.page, L.bg.recipe);
    await s.page.locator('[data-cookie-ok]').click();
    await s.page.locator('[data-fav-toggle]').first().click();
    ok('TC-038', (await s.page.evaluate(() => localStorage.getItem('favorites'))).includes('tarator'), 'любима рецепта се записва в браузъра');
    await go(s.page, '/bg/lyubimi/'); ok('TC-038', await s.page.locator('[data-fav-item]:visible').count() === 1, 'страницата „Любими“ я показва');
    await go(s.page, L.bg.recipe);
    await s.page.locator('[data-add-list]').first().click(); await s.page.waitForTimeout(200);
    ok('TC-039', (await s.page.evaluate(() => localStorage.getItem('shopping-list') || '')).includes('tarator'), 'списъкът за пазаруване се записва');
    await go(s.page, '/bg/spisak/'); ok('TC-039', (await s.page.locator('main').innerText()).includes('Таратор'), 'страницата „Пазаруване“ го показва');
    audit['с любими и списък'] = await snap(s);
    await s.ctx.close();
  }
  // галерия и режим „готвене“ при видимо известие: прозорците са над него
  {
    const s = await open(); await go(s.page, L.bg.recipe);
    const top = () => s.page.evaluate(() => { const b = document.querySelector('[data-cookie-notice]').getBoundingClientRect(); const e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return { dialog: !!document.querySelector('dialog[open]'), over: !!e?.closest('dialog') || e?.tagName === 'DIALOG' }; });
    await s.page.locator('main [data-lightbox]').first().click({ timeout: 5000 }).catch(() => {});
    await s.page.waitForTimeout(500); let t = await top();
    ok('TC-040', t.dialog && t.over, `галерията се отваря над известието ${JSON.stringify(t)}`); if (t.dialog) await shot(s.page, 'galeria');
    await s.page.keyboard.press('Escape'); await s.page.waitForTimeout(300);
    await s.page.locator('[data-cook-open]').first().click(); await s.page.waitForTimeout(400); t = await top();
    ok('TC-041', t.dialog && t.over, `режимът „готвене“ се отваря над известието ${JSON.stringify(t)}`);
    await s.page.keyboard.press('Escape'); await s.ctx.close();
  }
  // старото известие и старият запис за език
  {
    const s = await open({}, { store: { 'cookie-notice-v1': 'ok', lang: 'en', theme: 'dark', favorites: '["tarator"]', 'shopping-list': '[]' } });
    await go(s.page, L.bg.home); const st = await snap(s);
    ok('TC-055', await s.page.locator('[data-cookie-notice]').isVisible(), 'старото „Разбрах“ не важи за новия текст: показва се веднъж');
    ok('TC-055', st.local.join() === 'favorites,shopping-list,theme', `старите записи са изтрити, останалите са запазени (${st.local})`);
    await s.ctx.close();
  }
  for (const [tc, v, label] of [['TC-025', 'ok', 'невалиден'], ['TC-026', '{"x":', 'повреден'], ['TC-027', '2024-01-01', 'изтекъл']]) {
    const s = await open({}, { store: { [NOTICE]: v } }); await go(s.page, L.bg.home);
    ok(tc, await s.page.locator('[data-cookie-notice]').isVisible(), `${label} запис на известието → показва се отново`); await s.ctx.close();
  }
  // без съхранение в браузъра
  {
    const s = await open({}, { init: () => { for (const n of ['localStorage', 'sessionStorage']) Object.defineProperty(window, n, { get() { throw new DOMException('blocked', 'SecurityError'); } }); } });
    await go(s.page, L.bg.recipe); const b = s.page.locator('[data-cookie-notice]');
    ok('TC-048', await b.isVisible(), 'без съхранение: известието се показва'); await s.page.locator('[data-cookie-ok]').click();
    ok('TC-048', !(await b.isVisible()) && !s.page.errs.some((e) => /pageerror/.test(e)), `без съхранение: бутонът работи, без грешки ${s.page.errs.join().slice(0, 200)}`); await s.ctx.close();
  }
  // без JavaScript: рецептата се чете, нищо не се записва
  {
    const s = await open({ javaScriptEnabled: false }); await s.page.goto(BASE + L.bg.recipe);
    ok('TC-048', !(await s.page.locator('[data-cookie-notice]').isVisible()) && (await s.ctx.cookies()).length === 0, 'без JavaScript: няма известие и няма записи'); await s.ctx.close();
  }
  // два раздела
  {
    const s = await open(); const p2 = await s.ctx.newPage(); await go(s.page, L.bg.home); await go(p2, L.bg.recipe);
    await s.page.bringToFront(); await s.page.locator('[data-cookie-ok]').click(); await p2.waitForTimeout(500);
    ok('TC-024', !(await p2.locator('[data-cookie-notice]').isVisible()), 'затваряне в единия раздел скрива известието и в другия'); await s.ctx.close();
  }
  // вход: изпращането на „Запомни ме“ (отговорът на сървъра е проверен в cms/test/accounts.test.mjs)
  for (const lang of ['bg', 'en']) {
    const s = await open(); const bodies = [];
    await s.ctx.route('**/api/account/login', (r) => { bodies.push(r.request().postDataJSON()); return r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"x"}' }); });
    await go(s.page, L[lang].login); await s.page.locator('[data-cookie-ok]').click();
    const cb = s.page.locator('input[name=remember]');
    ok('TC-035', !(await cb.isChecked()), `${lang}: „Запомни ме“ е изключено по подразбиране`);
    await s.page.fill('#a-email', 'test@example.invalid'); await s.page.fill('#a-pw', 'test-only-value');
    await s.page.locator('[data-form] [type=submit]').click(); await s.page.waitForTimeout(300); await cb.check(); await s.page.locator('[data-form] [type=submit]').click(); await s.page.waitForTimeout(300);
    ok('TC-035', bodies.length === 2 && bodies[0].remember === false && bodies[1].remember === true, `${lang}: изборът стига до сървъра`);
    await axeRun(s.page, 'TC-056', `${lang} вход`); await s.ctx.close();
  }
  // истински вход и изход (само когато е монтиран томът с локалните писма: -v <cms-data>:/cmsdata:ro)
  if (fs.existsSync('/cmsdata/outbox')) {
    const { waitMail, tokenIn } = await import('./lib.mjs');
    const email = `biskvitki-${Date.now().toString(36)}@example.invalid`, password = crypto.randomUUID() + crypto.randomUUID();
    const s = await open(); const since = Date.now() - 1000; const post = (p, data) => s.ctx.request.post(BASE + '/api/account/' + p, { data });
    ok('TC-037', (await post('register', { email, password, displayName: 'Проба Бисквитки', locale: 'bg', acceptTerms: true })).status() === 202 && (await post('verify', { token: tokenIn(await waitMail(email, since)) })).ok(), 'регистрацията и потвърждаването работят');
    ok('TC-037', (await s.ctx.cookies()).length === 0, 'регистрацията не записва бисквитки');
    for (const remember of [false, true]) {
      await go(s.page, L.bg.login); if (await s.page.locator('[data-cookie-ok]').isVisible()) await s.page.locator('[data-cookie-ok]').click();
      await s.page.fill('#a-email', email); await s.page.fill('#a-pw', password); if (remember) await s.page.locator('input[name=remember]').check();
      await Promise.all([s.page.waitForURL('**/bg/profil/'), s.page.locator('[data-form] [type=submit]').click()]); await s.page.waitForTimeout(800);
      const c = (await s.ctx.cookies()).filter((x) => /msid|mstate/.test(x.name)), left = c.map((x) => Math.round((x.expires - Date.now() / 1000) / 86400));
      ok('TC-035', c.length === 2 && (remember ? left.every((d) => d === 30) : c.every((x) => x.expires === -1)), `вход ${remember ? 'с „Запомни ме“: бисквитките са за 30 дни' : 'без отметка: бисквитките са до затваряне на браузъра'}`);
      audit[`след вход (${remember ? 'запомнен' : 'без отметка'})`] = await snap(s);
      if (remember) { await s.page.reload(); await s.page.waitForTimeout(600); ok('TC-053', s.page.url().endsWith('/bg/profil/') && (await s.ctx.request.get(BASE + '/api/account/me')).ok(), 'входът остава след презареждане'); }
      await s.page.locator('.account-btn').click(); await s.page.locator('#account-menu button').last().click(); await s.page.waitForTimeout(1000);
      const st = await snap(s); audit[`след изход (${remember ? 'запомнен' : 'без отметка'})`] = st;
      ok('TC-036', st.cookies.length === 0 && st.local.includes(NOTICE), 'изходът изтрива бисквитките за вход; изборът за известието остава');
    }
    const l = await (await post('login', { email, password })).json(); // почистване: изтриване на пробния профил
    ok('TC-037', (await s.ctx.request.post(BASE + '/api/account/delete', { data: { password }, headers: { 'x-csrf-token': l.csrf } })).ok(), 'пробният профил е изтрит'); await s.ctx.close();
  }
}

if (MODE === 'consent') {
  const banner = (p) => p.locator('[data-consent-banner]'), dlg = (p) => p.locator('[data-consent-dialog]');
  const stored = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), CONSENT);
  const btn = (scope, name) => scope.getByRole('button', { name, exact: true });
  for (const lang of ['bg', 'en']) {
    const T = L[lang];
    // преди избор, затваряне без избор
    const s = await open({}, { embed: true }); const { page } = s; await go(page, T.recipe);
    ok(lang === 'bg' ? 'TC-001' : 'TC-002', await banner(page).isVisible() && (await banner(page).locator('h2').innerText()) === T.ctitle, `${lang}: картата с избора се показва`);
    ok('TC-046', await page.locator('.cookie-card').count() === 1, `${lang}: една карта`);
    let st = await snap(s); audit[`${lang}: преди избор`] = st;
    ok('TC-012', st.cookies.length === 0, `${lang}: преди избор – без бисквитки`); ok('TC-014', st.local.length === 0 && st.session.length === 0, `${lang}: преди избор – без записи`);
    ok('TC-013', st.optional.length === 0 && st.external.length === 0, `${lang}: преди избор – без заявки към услуги ${st.optional}`);
    const style = await banner(page).locator('button').evaluateAll((b) => b.map((x) => { const c = getComputedStyle(x), r = x.getBoundingClientRect(); return [c.backgroundColor, c.color, c.borderColor, c.fontSize, c.fontWeight, Math.round(r.height), Math.round(r.width)].join('|'); }));
    ok('TC-057', style.length === 3 && style[0] === style[1], `${lang}: „${T.accept}“ и „${T.reject}“ са с еднакъв вид и размер`);
    ok('TC-057', (await banner(page).locator('button').allInnerTexts()).join() === [T.accept, T.reject, T.settings].join(), `${lang}: трите избора са на първия екран`);
    await btn(banner(page), T.settings).click();
    ok('TC-010', await dlg(page).evaluate((d) => d.open && d.matches(':modal')), `${lang}: настройките се отварят като прозорец`);
    ok('TC-008', (await dlg(page).locator('[data-consent-category]').evaluateAll((i) => i.map((x) => x.checked))).join() === 'false,false,false', `${lang}: всичко незадължително е изключено`);
    ok('TC-005', (await dlg(page).locator('[data-consent-category]').evaluateAll((i) => i.map((x) => x.dataset.consentCategory))).join() === 'analytics,marketing,external-media', `${lang}: показани са само категориите с услуги`);
    await axeRun(page, 'TC-033', `${lang} настройки`); await shot(page, `${lang}-nastroyki`);
    await page.keyboard.press('Escape');
    ok('TC-034', await page.evaluate(() => document.activeElement?.hasAttribute('data-consent-open')), `${lang}: Esc връща фокуса на бутона`);
    await btn(banner(page), T.settings).click(); await btn(dlg(page), T.close).click();
    st = await snap(s); audit[`${lang}: отворени и затворени настройки`] = st;
    ok('TC-058', await stored(page) === null && st.optional.length === 0 && st.cookies.length === 0 && await banner(page).isVisible(), `${lang}: отваряне и затваряне не е съгласие`);
    // отказ
    await btn(banner(page), T.reject).click(); await page.waitForTimeout(300);
    st = await snap(s); audit[`${lang}: „${T.reject}“`] = st; let r = await stored(page);
    ok('TC-007', r?.method === 'reject-all' && !Object.values(r.choices).some(Boolean) && !(await banner(page).isVisible()), `${lang}: отказът се записва`);
    await page.reload(); await page.waitForTimeout(400); await go(page, T.home); st = await snap(s); audit[`${lang}: след презареждане (отказ)`] = st;
    ok('TC-016', !(await banner(page).isVisible()) && st.optional.length === 0 && st.cookies.length === 0 && st.local.join() === CONSENT, `${lang}: отказът се помни, услугите остават спрени`);
    // избор по категории от долната част на страницата
    const foot = page.locator('.site-footer [data-consent-open]');
    ok('TC-043', (await foot.innerText()) === T.settings && await foot.isVisible(), `${lang}: „${T.settings}“ в долната част`);
    await foot.click(); await dlg(page).locator('[data-consent-category=analytics]').check(); await btn(dlg(page), T.save).click(); await page.waitForTimeout(600);
    st = await snap(s); audit[`${lang}: само статистика`] = st; r = await stored(page);
    ok('TC-009', r.method === 'custom' && r.choices.analytics && !r.choices.marketing && !r.choices['external-media'], `${lang}: изборът по категории се записва`);
    ok('TC-015', st.optional.includes('/consent-mock/analytics.js') && st.cookies.join() === '_mock_stat,_mock_stat_X7', `${lang}: тръгва само разрешената услуга`);
    ok('TC-016', !st.optional.some((x) => /marketing|video/.test(x)) && !st.session.includes('mock-ad'), `${lang}: неразрешените остават спрени`);
    ok('TC-034', await page.evaluate(() => document.activeElement?.matches('.site-footer [data-consent-open]')), `${lang}: фокусът се връща на връзката в долната част`);
    await page.locator('[data-theme-toggle]').click(); await page.reload(); await page.waitForTimeout(400);
    ok('TC-020', (await stored(page)).method === 'custom' && !(await banner(page).isVisible()), `${lang}: смяната на темата пази избора`);
    await page.locator(`[data-lang-switch] a[data-lang="${lang === 'bg' ? 'en' : 'bg'}"]`).click(); await page.waitForLoadState(); await page.waitForTimeout(500);
    st = await snap(s); audit[`${lang}: след смяна на езика`] = st;
    ok('TC-019', !(await banner(page).isVisible()) && !st.optional.some((x) => /marketing/.test(x)), `${lang}: смяната на езика пази избора`);
    await s.ctx.close();

    // приемане → оттегляне
    const a = await open({}, { embed: true, store: { favorites: '["tarator"]', 'shopping-list': '[]' } }); await a.ctx.addCookies([{ name: 'msid', value: 'proba', url: BASE, httpOnly: true, sameSite: 'Lax' }]);
    const p = a.page; await go(p, T.recipe); await btn(banner(p), T.accept).click(); await p.waitForTimeout(700);
    st = await snap(a); audit[`${lang}: „${T.accept}“`] = st; r = await stored(p);
    ok('TC-006', r.method === 'accept-all' && Object.values(r.choices).every(Boolean) && Math.round((Date.parse(r.exp) - Date.parse(r.at)) / 86400e3) === 180, `${lang}: приемането се записва за 180 дни`);
    ok('TC-015', ['/consent-mock/analytics.js', '/consent-mock/marketing.js', '/consent-mock/video.gif'].every((x) => st.optional.includes(x)) && await p.locator('[data-video]').count() === 1, `${lang}: след съгласие тръгват и трите услуги`);
    ok('TC-060', !st.optional.includes('/consent-mock/unknown.gif') && await p.locator('[data-unknown]').count() === 0, `${lang}: ненастроена услуга не се зарежда и при пълно съгласие`);
    ok('TC-049', !p.errs.some((e) => /Content Security Policy/i.test(e)), `${lang}: без нарушения на CSP ${p.errs.join().slice(0, 200)}`);
    ok('TC-018', !/@|\d+\.\d+\.\d+\.\d+|Mozilla/.test(JSON.stringify(r)), `${lang}: записът е без лични данни`);
    const before = a.net.length;
    await p.locator('.site-footer [data-consent-open]').click(); ok('TC-011', await btn(dlg(p), T.withdraw).isVisible(), `${lang}: „${T.withdraw}“ е в настройките`);
    await btn(dlg(p), T.withdraw).click(); await p.waitForTimeout(1200);
    st = await snap(a); audit[`${lang}: след оттегляне`] = { ...st, optional: [...new Set(a.net.slice(before).filter((u) => u.includes('/consent-mock/')))] };
    ok('TC-011', (await stored(p)).method === 'withdrawn', `${lang}: оттеглянето се записва`);
    ok('TC-018', st.cookies.join() === 'msid' && !st.local.includes('mock-stat') && !st.session.includes('mock-ad'), `${lang}: незадължителните записи са изтрити (${st.cookies}; ${st.local})`);
    ok('TC-053', st.cookies.includes('msid') && st.local.includes('favorites') && st.local.includes('shopping-list'), `${lang}: входът, любимите и списъкът остават`);
    ok('TC-017', audit[`${lang}: след оттегляне`].optional.length === 0 && await p.evaluate(() => !window.__stat && !window.__ad && !document.querySelector('[data-video]')), `${lang}: след оттегляне нищо не работи и не се зарежда`);
    ok('TC-047', p.errs.length === 0, `${lang}: без грешки в конзолата ${p.errs.join().slice(0, 300)}`);
    await a.ctx.close();

    const c = await open(); await go(c.page, T.cookies);
    ok('TC-045', (await c.page.locator('main').innerText()).includes('_mock_stat') && await c.page.locator('main [data-consent-open]').isVisible(), `${lang}: политиката описва настроените услуги и отваря настройките`);
    await axeRun(c.page, 'TC-056', `${lang} карта с избор`); await c.ctx.close();
  }

  // повредени, изтекли и стари записи
  {
    const g = await open(); await go(g.page, L.bg.home); await btn(banner(g.page), L.bg.accept).click(); await g.page.waitForTimeout(300); const good = await stored(g.page); await g.ctx.close();
    const days = (n) => new Date(Date.now() + n * 86400e3).toISOString();
    for (const [tc, v, label] of [
      ['TC-025', JSON.stringify({ ...good, choices: { ...good.choices, analytics: 'true' } }), 'невалиден'], ['TC-025', JSON.stringify({ ...good, exp: days(9999) }), 'с подправен срок'],
      ['TC-026', '{"v":1,', 'повреден'], ['TC-027', JSON.stringify({ ...good, at: days(-200), exp: days(-20) }), 'изтекъл'],
      ['TC-028', JSON.stringify({ ...good, policy: '0.9' }), 'за стара политика'], ['TC-060', JSON.stringify({ ...good, services: '000000000000' }), 'за друг набор услуги'],
    ]) {
      const s = await open({}, { store: { [CONSENT]: v } }); await go(s.page, L.bg.recipe); const st = await snap(s);
      ok(tc, await banner(s.page).isVisible() && st.optional.length === 0 && st.cookies.length === 0, `запис „${label}“: пита се отново и нищо не се зарежда`); await s.ctx.close();
    }
  }
  // два раздела: оттегляне в единия спира другия
  {
    const s = await open(); const p2 = await s.ctx.newPage(); await go(s.page, L.bg.home); await btn(banner(s.page), L.bg.accept).click(); await s.page.waitForTimeout(300); await go(p2, L.bg.recipe);
    ok('TC-024', await p2.evaluate(() => window.__stat === 1), 'вторият раздел ползва същия избор');
    await s.page.bringToFront(); await s.page.locator('.site-footer [data-consent-open]').click(); await btn(dlg(s.page), L.bg.withdraw).click(); await p2.waitForTimeout(1500);
    ok('TC-024', await p2.evaluate(() => !window.__stat && !document.cookie.includes('_mock')), 'оттегляне в единия раздел спира и другия'); await s.ctx.close();
  }
  // без съхранение: изборът важи само за страницата
  {
    const s = await open({}, { init: () => { for (const n of ['localStorage', 'sessionStorage']) Object.defineProperty(window, n, { get() { throw new DOMException('blocked', 'SecurityError'); } }); } });
    await go(s.page, L.bg.recipe); await btn(banner(s.page), L.bg.reject).click();
    ok('TC-048', !(await banner(s.page).isVisible()) && !s.page.errs.some((e) => /pageerror/.test(e)), `без съхранение: отказът работи ${s.page.errs.join().slice(0, 200)}`);
    ok('TC-048', !(await s.ctx.cookies()).length, 'без съхранение: няма бисквитки'); await s.ctx.close();
  }
}

// ---- Общи за двата режима: размери, теми, клавиатура ----
for (const lang of ['bg', 'en']) for (const theme of ['light', 'dark']) for (const [tc, name, w, h] of [['TC-029', 'desktop', 1440, 900], ['TC-030', 'tablet', 768, 1024], ['TC-031', 'mobile', 375, 667], ['TC-031', 'mobile-320', 320, 568]]) {
  const s = await open({ viewport: { width: w, height: h }, colorScheme: theme, reducedMotion: 'reduce' }); await go(s.page, L[lang].recipe);
  const m = await s.page.evaluate(() => { const c = document.querySelector('.cookie-card'), r = c.getBoundingClientRect(), b = [...c.querySelectorAll('button')].map((x) => x.getBoundingClientRect()); return { share: Math.round((r.height / innerHeight) * 100), inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.top >= 0, ov: document.documentElement.scrollWidth - document.documentElement.clientWidth, target: Math.min(...b.map((x) => Math.min(x.height, x.width))), seen: b.every((x) => x.bottom <= innerHeight && x.top >= 0), pad: parseFloat(getComputedStyle(document.body).paddingBottom) >= r.height }; });
  ok(tc, m.inside && m.ov <= 0 && m.target >= 44 && m.seen && m.pad, `${lang} ${theme} ${name}: картата е цяла на екрана, бутони ≥ 44 px, без хоризонтално превъртане (${m.share} % от височината)`);
  await shot(s.page, `${lang}-${theme}-${name}`);
  if (name === 'desktop' || name === 'mobile') await axeRun(s.page, 'TC-056', `${lang} ${theme} ${name}`);
  await s.ctx.close();
}
{ // нисък екран (телефон настрани / увеличение 400 %): картата е в началото, не закрива
  const s = await open({ viewport: { width: 640, height: 320 } }); await go(s.page, L.bg.recipe);
  ok('TC-031', await s.page.evaluate(() => getComputedStyle(document.querySelector('.cookie-card')).position === 'relative' && document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'нисък екран: картата не закрива съдържанието'); await shot(s.page, 'nisak-ekran'); await s.ctx.close();
}
{ // клавиатура
  const s = await open(); await go(s.page, L.bg.recipe); const seq = [];
  for (let i = 0; i < 6; i++) { await s.page.keyboard.press(TAB); seq.push(await s.page.evaluate(() => { const e = document.activeElement, c = getComputedStyle(e); return { card: !!e.closest('.cookie-card'), tag: e.tagName, ring: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2 }; })); }
  const inCard = seq.filter((x) => x.card);
  ok('TC-032', inCard.length >= 3 && inCard.every((x) => x.ring), `картата се обхожда с Tab преди съдържанието, с видим фокус (${inCard.length} спирки)`);
  const modal = await s.page.evaluate(() => { const c = document.querySelector('.cookie-card'); return { name: document.getElementById(c.getAttribute('aria-labelledby'))?.textContent, tag: c.tagName, modal: c.getAttribute('aria-modal') }; });
  ok('TC-033', modal.name && modal.tag === 'SECTION' && !modal.modal, `картата е назован раздел, не прихваща страницата („${modal.name}“)`);
  // елемент с фокус не остава под картата
  const hid = await s.page.evaluate(async () => { const card = document.querySelector('.cookie-card').getBoundingClientRect(); const bad = []; for (const e of [...document.querySelectorAll('main a, main button')].filter((x) => x.offsetParent && !x.closest('dialog')).slice(0, 60)) { e.focus(); await new Promise((r) => setTimeout(r, 15)); const r = e.getBoundingClientRect(); if (r.left >= card.left && r.right <= card.right && r.top >= card.top && r.bottom <= card.bottom) bad.push(e.textContent.trim().slice(0, 30)); } return bad; });
  ok('TC-032', hid.length === 0, `елемент с фокус не остава изцяло под картата ${hid.join(', ')}`);
  await s.ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify({ mode: MODE, browser: BROWSER, at: new Date().toISOString(), results, audit }, null, 1));
console.log(`\nБисквитки (${MODE}, ${BROWSER}): ${results.length - failed.length}/${results.length} проверки са успешни`);
for (const f of failed) console.log(`  НЕУСПЕХ: ${f.tc} ${f.msg}`);
process.exit(failed.length ? 1 : 0);
