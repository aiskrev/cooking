// Браузърни проверки на вида „Готварски албум“: рамки и подредба на всички ширини, 15-те движения (номерата са от docs/MOTION.md),
// режимите на анимациите, без JavaScript, клавиатура, увеличение 200 %, липсващи и бавни снимки. Само срещу локална сглобена версия.
//   BASE=http://localhost:4400 BROWSER=chromium|firefox|webkit PART=layout|pages|motion1|motion2|access|axe node tools/qa/e2e-album.mjs
import * as pw from 'playwright-core';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:4400';
const NAME = process.env.BROWSER || 'chromium';
const PART = process.env.PART || 'all';
const OUT = process.env.OUT || './qa-album';
if (!/^(localhost|127\.0\.0\.1|album-[a-z]+)$/.test(new URL(BASE).hostname)) throw new Error('само локална версия');
fs.mkdirSync(OUT, { recursive: true });
const RECIPE = process.env.RECIPE || 'beef-wellington';
const P = {
  bg: { home: '/bg/', catalog: '/bg/recepti/', categories: '/bg/kategorii/', recipe: `/bg/recepti/${RECIPE}/`, search: '/bg/tursene/', xmas: '/bg/balgarska-koledna-trapeza/', fav: '/bg/lyubimi/' },
  en: { home: '/en/', catalog: '/en/recipes/', categories: '/en/categories/', recipe: `/en/recipes/${RECIPE}/`, search: '/en/search/', xmas: '/en/bulgarian-christmas-table/', fav: '/en/favorites/' },
};
const MORE = {
  bg: ['/bg/mezhdunarodna-koledna-trapeza/', '/bg/spisak/', '/bg/vhod/', '/bg/registratsia/', '/bg/zabravena-parola/', '/bg/profil/', '/bg/poveritelnost/', '/bg/biskvitki/', '/404.html'],
  en: ['/en/international-christmas-table/', '/en/shopping-list/', '/en/sign-in/', '/en/register/', '/en/forgot-password/', '/en/account/', '/en/privacy/', '/en/cookies/'],
};
const results = [];
const ok = (cond, msg, extra) => { results.push({ ok: !!cond, msg, extra }); console.log(`${cond ? '  ✔' : '  ✘'} ${msg}${!cond && extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 500) : ''}`); };
const browser = await pw[NAME].launch(NAME === 'chromium' ? { args: ['--no-sandbox'] } : {});

async function open(url, opts = {}) {
  const { init, route, clock, cookies = false, ...ctxOpts } = opts;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...ctxOpts });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.errs = [];
  // Без сървър за профилите адресите /api/… връщат 404 – това е очаквано в статичния преглед
  page.on('console', (m) => { if (m.type() === 'error' && !/\/api\/|status of 404|404 \(/.test(m.text() + ' ' + (m.location().url ?? ''))) page.errs.push(m.text()); });
  page.on('pageerror', (e) => page.errs.push(String(e)));
  if (clock) await page.clock.install({ time: clock });
  if (route) await route(page);
  await page.goto(BASE + url, { waitUntil: 'load' });
  if (!cookies) await dismiss(page);
  return { ctx, page };
}
async function dismiss(page) { const b = page.locator('.cookie-card button').last(); if (await b.isVisible().catch(() => false)) { await b.click(); await page.evaluate(() => document.activeElement?.blur()); } }
const settle = (page, ms = 350) => page.waitForTimeout(ms);
const until = (page, fn, arg, timeout = 6000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
const noSmooth = (page) => page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null; // напр. ONLY="^0[1-3]"
const section = (name, fn) => (ONLY && !ONLY.test(name)) ? Promise.resolve() : fn().catch((e) => ok(false, `${name}: изключение`, String(e).slice(0, 400)));
const clean = (page, what) => ok(page.errs.length === 0, `${what}: без грешки в конзолата`, page.errs);

// ---------- Подредба, рамки, заглавка ----------
const inspect = (page) => page.evaluate(() => {
  const food = [...document.querySelectorAll('main img')].filter((i) => !i.classList.contains('lqip') && /_astro\//.test(i.currentSrc || i.src) && i.getClientRects().length);
  const count = (el) => { let n = 0; for (let e = el; e; e = e.parentElement) if (e.hasAttribute('data-frame')) n++; return n; };
  const scrolls = '.story-track,.story-thumbs,.rail-track,.cat-rail,.journey-viewport,.page-nav,.footer-marquee,.tablewrap,.home-hero,.dhero,.recipe-head,[hidden],.sr-only';
  const wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest(scrolls) && getComputedStyle(e).position !== 'fixed'; }).slice(0, 3).map((e) => `${e.tagName}.${e.className}`);
  const rows = new Set([...document.querySelectorAll('.header-inner :is(.brand, .menu-toggle, .account, .lang-switch)')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return Math.round((r.top + r.height / 2) / 14); }));
  const brand = document.querySelector('.brand-text'), lines = brand ? Math.round(brand.getBoundingClientRect().height / parseFloat(getComputedStyle(brand).lineHeight)) : 0;
  const small = [...document.querySelectorAll('main button, main .btn, .site-header button, .site-header a, main select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility === 'visible' && !e.closest('.sr-only,.card-title,p,.breadcrumb,.story-thumbs') && (r.width < 24 || r.height < 24); }).map((e) => `${e.tagName}.${e.className}`).slice(0, 3);
  return { w: innerWidth, over: document.documentElement.scrollWidth - innerWidth, food: food.length, unframed: food.filter((i) => count(i) !== 1).map((i) => i.src).slice(0, 3), wide, rows: rows.size, lines, small, bold: [...document.querySelectorAll('body *')].filter((e) => Number(getComputedStyle(e).fontWeight) > 400 && e.textContent.trim()).length };
});
const verdict = (r, k, bad, photos = true) => {
  if (r.over > 0) bad.push(`${k}: хоризонтално превъртане ${r.over}px ${r.wide}`);
  if (r.unframed.length) bad.push(`${k}: снимка без точно една рамка ${r.unframed}`);
  if (r.rows > 1 || r.lines > (r.w < 340 ? 3 : 2)) bad.push(`${k}: заглавката не е на един ред (${r.rows}/${r.lines})`);
  if (r.bold) bad.push(`${k}: удебелен текст ×${r.bold}`);
  if (r.small.length) bad.push(`${k}: бутон под 24 px ${r.small}`);
  if (photos && !r.food) bad.push(`${k}: няма снимки`);
};
async function pool(jobs, run, n = 3) { const q = [...jobs]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await run(q.shift()); })); }
async function layout() {
  const jobs = [];
  for (const [i, w] of [320, 360, 390, 768, 1024, 1440, 1920].entries()) for (const lang of ['bg', 'en']) jobs.push([w, lang, (i + (lang === 'en')) % 2 ? 'dark' : 'light']);
  await pool(jobs, ([w, lang, scheme]) => section(`${w} ${lang}`, async () => {
    const { ctx, page } = await open(P[lang].home, { viewport: { width: w, height: w < 700 ? 760 : 900 }, colorScheme: scheme });
    const bad = [];
    for (const [k, url] of Object.entries(P[lang])) {
      if (k !== 'home') await page.goto(BASE + url, { waitUntil: 'load' });
      if (k === 'search') await page.locator('.results .result').first().waitFor({ timeout: 15000 }).catch(() => bad.push('търсенето няма резултати'));
      if (k === 'categories') await page.locator('.dres').first().waitFor({ timeout: 15000 }).catch(() => bad.push('няма резултати във филтрите'));
      await settle(page, 150);
      verdict(await inspect(page), k, bad, k !== 'fav');
    }
    if (page.errs.length) bad.push('конзола: ' + page.errs.slice(0, 2).join(' | '));
    ok(!bad.length, `${w} px, ${lang}, ${scheme === 'dark' ? 'тъмна' : 'светла'}: 7 страници без преливане, всяка снимка в една рамка, заглавка на един ред, без удебелен текст и грешки`, bad);
    await ctx.close();
  }));
  // Имената на кухните идват от съдържанието на сървъра: слагаме най-дългото известно във всяка карта и гледаме да не се чупи, да не излиза и да не стига до стрелката
  await section('дълги имена', async () => {
    const { ctx, page } = await open(P.bg.categories); const bad = [];
    const n = await page.evaluate(() => { const t = [...document.querySelectorAll('.dcard-md .dcard-title')]; t.forEach((e) => { e.textContent = 'Южноафриканска'; }); return t.length; });
    for (const w of [320, 344, 360, 390, 412, 500, 639, 640, 700, 768, 900, 1023, 1024, 1100, 1200, 1280, 1440, 1920, 2560]) {
      await page.setViewportSize({ width: w, height: 900 }); await settle(page, 80);
      const r = await page.evaluate(() => { const c = { 'скъсани': 0, 'извън картата': 0, 'до стрелката': 0, 'страница': Math.max(0, document.documentElement.scrollWidth - innerWidth) }; for (const e of document.querySelectorAll('.dcard-md .dcard-title')) { if (!e.getClientRects().length) continue; const g = document.createRange(); g.selectNodeContents(e); const b = [...g.getClientRects()], right = Math.max(...b.map((x) => x.right)), card = e.closest('.dcard'), a = card.querySelector('.dcard-arrow'); if (new Set(b.map((x) => Math.round(x.top))).size > 1) c['скъсани']++; if (right > card.getBoundingClientRect().right + 0.5) c['извън картата']++; else if (a?.getClientRects().length && right > a.getBoundingClientRect().left + 0.5) c['до стрелката']++; } return c; });
      if (Object.values(r).some(Boolean)) bad.push(`${w}: ${JSON.stringify(r)}`);
    }
    ok(n && !bad.length, `„Южноафриканска“ в ${n} карти на „Категории“ се събира на един ред при 19 ширини (320–2560 px)`, bad);
    await ctx.close();
  });
}
// Останалите шаблони и рецепти с различни галерии
async function pages() {
  await pool([[360, 'bg', 'light'], [1024, 'en', 'dark'], [1440, 'bg', 'dark'], [390, 'en', 'light']], ([w, lang, scheme]) => section(`други ${w}`, async () => {
    const { ctx, page } = await open(MORE[lang][0], { viewport: { width: w, height: 800 }, colorScheme: scheme });
    const bad = []; const first = await page.goto(BASE + P[lang].catalog).then(() => page.evaluate(() => [...document.querySelectorAll('a[href*="etiketi"],a[href*="/tags/"],.breadcrumb a')].map((a) => a.pathname)[0]));
    for (const u of [...MORE[lang], ...(first ? [first] : [])]) { await page.goto(BASE + u, { waitUntil: 'load' }); await settle(page, 120); verdict(await inspect(page), u, bad, false); }
    if (page.errs.length) bad.push('конзола: ' + page.errs.slice(0, 2).join(' | '));
    ok(!bad.length, `${w} px, ${lang}: още ${MORE[lang].length} шаблона (сезонна, списък, вход, профил, информационни, 404) без преливане и грешки`, bad);
    await ctx.close();
  }));
  await section('галерии', async () => {
    const { ctx, page } = await open(P.bg.catalog);
    const urls = await page.evaluate(() => [...document.querySelectorAll('[data-grid] .card-title a')].map((a) => ({ u: a.pathname, t: a.textContent.trim() })));
    const longest = [...urls].sort((a, b) => b.t.length - a.t.length).slice(0, 2).map((x) => x.u); const some = urls.filter((_, i) => i % 5 === 0).map((x) => x.u);
    const seen = { портретни: 0, пейзажни: 0, смесени: 0 }, counts = new Set(), bad = [];
    for (const u of new Set([...longest, ...some])) {
      for (const w of [360, 1440]) {
        await page.setViewportSize({ width: w, height: 820 }); await page.goto(BASE + u, { waitUntil: 'load' }); verdict(await inspect(page), `${u} ${w}`, bad);
        const g = await page.evaluate(() => [...document.querySelectorAll('.story-slide img:not(.lqip)')].map((i) => { const r = i.getBoundingClientRect(); return { a: i.getAttribute('width') / i.getAttribute('height'), shown: r.width / r.height, fit: getComputedStyle(i).objectFit }; }));
        if (g.some((x) => x.fit !== 'contain' && Math.abs(x.a - x.shown) > 0.03)) bad.push(`${u} ${w}: кадър в галерията не се вижда цял`);
        if (w === 360) { const P1 = g.filter((x) => x.a < 0.97).length, L = g.filter((x) => x.a > 1.03).length; seen[P1 && L ? 'смесени' : L ? 'пейзажни' : 'портретни']++; counts.add(g.length); }
      }
    }
    ok(!bad.length, `галерии при 360 и 1440 px: ${JSON.stringify(seen)}, брой кадри ${[...counts].sort((a, b) => a - b).join('/')}, най-дългото заглавие е ${Math.max(...urls.map((x) => x.t.length))} знака`, bad);
    await ctx.close();
  });
}

// ---------- Движенията 01–08 ----------
async function motion1() {
  await section('01', async () => {
    const { ctx, page } = await open(P.bg.home, { init: () => addEventListener('DOMContentLoaded', () => { if (!document.querySelector('.hero-media')) return; const t = (s) => [...document.querySelectorAll(s)].flatMap((e) => e.getAnimations({ subtree: true })).map((a) => [a.animationName, a.effect.getComputedTiming().endTime, a.effect.getKeyframes()[0].transform]); window.__a = { frame: t('.hero-media .draw'), line: t('.title-line'), title: t('.hero-title'), more: t('.hero-more').length, lcp: Number(getComputedStyle(document.querySelector('.hero-media .photo')).opacity), click: getComputedStyle(document.querySelector('.hero-media .draw')).pointerEvents }; }) });
    const a = await page.evaluate(() => window.__a); const end = Math.max(...a.frame.map((x) => x[1]));
    ok(a.frame.length === 4 && end >= 650 && end <= 850 && a.line.length === 1, `01. медната рамка се изрисува с 4 линии за ${end} ms и продължава под заглавието`, a);
    ok(/10px/.test(a.title[0]?.[2] ?? '') && a.more > 0 && a.lcp === 1 && a.click === 'none', '01. заглавието се повдига с 10 px, после идват текстът и бутоните; снимката е видима и може да се натисне от началото', a);
    clean(page, '01. начална'); await ctx.close();
  });
  await section('02', async () => {
    const list = await (await fetch(BASE + '/hero-recipes.json')).json(); const T = Math.ceil(Date.now() / list.intervalMs) * list.intervalMs - 20_000; // 20 s преди границата
    // Скриптът сверява часовника на посетителя със сървъра: тестовият сървър отговаря с тестовото време
    const serverTime = async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, headers: { ...x.headers(), date: new Date(T + 1000).toUTCString() } }); };
    const state = () => { const l = document.querySelector('[data-hero-layer]:not(.is-entering)'); const c = l.closest('a'); return { href: c.pathname, id: c.dataset.recipeId, title: l.querySelector('[data-hero-title]').textContent, alt: l.querySelector('img:not(.lqip)').alt, frames: c.querySelectorAll('[data-frame]').length }; };
    const { ctx, page } = await open(P.bg.home, { clock: T, route: (p) => p.route('**/hero-recipes.json', serverTime) });
    await until(page, () => document.querySelector('[data-hero-layer] img:not(.lqip)')?.complete); await page.clock.runFor(1500);
    const a = await page.evaluate(state), row = (id) => list.recipes.find((r) => r.id === id)?.bg;
    await page.clock.fastForward(25_000);
    await until(page, (h) => { const c = document.querySelector('.hero-media'); return c && c.pathname !== h; }, a.href, 15000);
    const dur = await page.evaluate(() => getComputedStyle(document.querySelector('.hero-layer.is-in')).transitionDuration);
    const b = await page.evaluate(state); await page.clock.runFor(1200);
    ok(b.id !== a.id && b.title === row(b.id)?.title && b.href === row(b.id)?.href && b.alt === row(b.id)?.alt && b.frames === 1, `02. на границата на 30-те минути се сменят заедно снимка, име, връзка и описание (${a.title} → ${b.title})`, { a, b });
    ok(/^0\.(4[5-9]|5\d|60?)\d*s/.test(dur) && await page.locator('.hero-frame > .hero-layer').count() === 1, `02. преливане ${dur}, старият лист е махнат`);
    clean(page, '02. смяна'); await ctx.close();
    let block = false; const x = await open(P.bg.home, { clock: T, route: async (p) => { await p.route('**/hero-recipes.json', serverTime); await p.route(/\/_astro\/.*\.(avif|webp)$/, (r) => (block ? r.abort() : r.continue())); } });
    await until(x.page, () => document.querySelector('[data-hero-layer] img:not(.lqip)')?.complete); await x.page.clock.runFor(1500); const c = await x.page.evaluate(state); block = true; await x.page.clock.fastForward(25_000); await settle(x.page, 1500);
    const d = await x.page.evaluate(state); ok(d.id === c.id && d.title === c.title && await x.page.locator('.hero-frame > .hero-layer').count() === 1, '02. при неуспешна снимка остава предишният кадър'); await x.ctx.close();
  });
  await section('03', async () => {
    const { ctx, page } = await open(P.bg.home);
    const top = await page.evaluate(() => [...document.querySelectorAll('.rv')].every((e) => e.getBoundingClientRect().top > innerHeight * 0.9)); const n = await page.locator('.rv').count(), u = await page.locator('.underlined.is-waiting').count();
    const delays = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-reveal-group] > *')].map((e) => Math.round(parseFloat(getComputedStyle(Object.assign(e, {})).getPropertyValue('--rv-i') || 0) * 55)))].sort((a, b) => a - b));
    ok(n > 3 && top && u > 1 && Math.max(...delays) <= 240, `03. при превъртане: ${n} елемента и ${u} подчертавания чакат под екрана, закъснения ${delays.join('/')} ms`, { top });
    await noSmooth(page); await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); // скок направо до края
    const left = await until(page, () => !document.querySelector('.rv, .is-waiting') && [...document.querySelectorAll('[data-reveal],[data-reveal-group]>*')].every((e) => !e.getClientRects().length || Number(getComputedStyle(e).opacity) > 0.99));
    ok(left, '03. и след скок до края няма нищо скрито', await page.locator('.rv').count()); await ctx.close();
  });
  await section('04', async () => {
    const { ctx, page } = await open(P.bg.catalog);
    const card = page.locator('[data-grid] > li:not([hidden]) .card').nth(0); const f0 = await card.locator('.frame').boundingBox(), s0 = await card.locator('.frame').evaluate((e) => getComputedStyle(e).boxShadow);
    await card.hover(); await until(page, () => /1\.035/.test(getComputedStyle(document.querySelector('.card:hover picture img')).transform)); await settle(page, 250);
    const r = await card.evaluate((c) => ({ img: getComputedStyle(c.querySelector('picture img')).transform, go: getComputedStyle(c.querySelector('.card-go')).transform, frame: getComputedStyle(c.querySelector('.frame')).transform, shadow: getComputedStyle(c.querySelector('.frame')).boxShadow })); const f1 = await card.locator('.frame').boundingBox();
    ok(/1\.035/.test(r.img) && r.frame === 'none' && f0.width === f1.width && r.shadow !== s0 && /, 3, 0\)$/.test(r.go), '04. посочване: рамката светва, снимката става 1,035, стрелката се мести 3 px, рамката стои', r);
    await page.mouse.move(2, 2); const link = card.locator('.card-title a'); await link.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
    ok(await card.evaluate((c) => { const s = getComputedStyle(c); return s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 3; }), '04. клавиатура: ясен контур около цялата карта'); await ctx.close();
  });
  await section('05', async () => {
    const { ctx, page } = await open(P.bg.catalog, { init: () => { addEventListener('pagereveal', (e) => { if (location.protocol !== 'http:') return; const v = e.viewTransition; sessionStorage.setItem('vt', String(!!v)); v?.ready.then(() => sessionStorage.setItem('vt-photo', String(document.getAnimations().some((a) => /recipe-photo/.test(a.effect?.pseudoElement ?? '')))), () => {}); }); } });
    const can = await page.evaluate(() => 'onpagereveal' in window && 'onpageswap' in window);
    const link = page.locator('[data-grid] > li:not([hidden]) .card-title a').nth(1); const href = await link.getAttribute('href');
    await noSmooth(page); await page.evaluate(() => scrollTo(0, 300)); const y0 = await page.evaluate(() => scrollY);
    const go = async (act) => { await page.evaluate(() => { sessionStorage.removeItem('vt'); sessionStorage.removeItem('vt-photo'); }); await act(); await page.waitForLoadState('load'); await settle(page, 700); return page.evaluate(() => ({ vt: sessionStorage.getItem('vt'), photo: sessionStorage.getItem('vt-photo'), left: [...document.querySelectorAll('.photo')].filter((e) => e.style.viewTransitionName).length })); };
    let a; // браузърът сам пропуска прехода, ако новата страница се забави (претоварена машина): до три опита
    for (let i = 0; i < 3; i++) { if (i) { await page.goto(BASE + P.bg.catalog); await noSmooth(page); await page.evaluate(() => scrollTo(0, 300)); await settle(page, 300); } a = await go(async () => { await link.click(); await page.waitForURL('**' + href); }); a.attempt = i + 1; if (!can || a.vt === 'true') break; }
    if (can) ok(a.vt === 'true' && a.photo === 'true' && a.left === 0, '05. карта → рецепта: избраният кадър преминава плавно и името му се освобождава', a); else ok(new URL(page.url()).pathname === href, `05. ${NAME} не поддържа прехода – рецептата се отваря нормално`);
    const b = await go(async () => { await page.goBack(); await page.waitForURL('**' + P.bg.catalog); });
    if (can) ok(b.vt === 'true' && b.photo === 'true' && b.left === 0, '05. „Назад“: кадърът се връща в същата карта', b);
    ok(Math.abs(await page.evaluate(() => scrollY) - y0) < 60 && await page.locator('.rv').count() === 0, '05. „Назад“: същото място в списъка, без повторна поява', await page.evaluate(() => scrollY));
    const quick = page.locator('[data-grid] > li:not([hidden]) .card-title a').nth(2); const h2 = await quick.getAttribute('href'); await quick.click({ clickCount: 3, delay: 0, noWaitAfter: true }).catch(() => {}); for (let i = 0; i < 40 && !page.url().endsWith(h2); i++) await settle(page, 150); await page.waitForLoadState('load').catch(() => {}); await settle(page, 500);
    ok(new URL(page.url()).pathname === h2 && (await page.locator('h1').textContent()).length > 2, '05. бързи кликове: отваря се избраната рецепта, веднъж');
    await page.goto(BASE + P.bg.catalog); const [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }), page.locator('[data-grid] > li:not([hidden]) .card-title a').nth(1).click({ modifiers: ['ControlOrMeta'] })]).catch(() => [null]);
    ok(tab && (await tab.waitForLoadState(), new URL(tab.url()).pathname === href) && new URL(page.url()).pathname === P.bg.catalog, '05. отваряне в нов раздел: списъкът остава отворен'); clean(page, '05'); await ctx.close();
  });
  await section('06', async () => {
    const { ctx, page } = await open(P.bg.catalog);
    const r = await page.evaluate(async () => {
      const s = document.querySelector('#f-sort'), list = () => [...document.querySelectorAll('[data-grid] > li:not([hidden])')]; const set = (v) => { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); };
      set('title'); const moving = list().filter((l) => l.getAnimations().length), n = moving.length, d = Math.max(0, ...moving.flatMap((l) => l.getAnimations().map((a) => a.effect.getTiming().duration))), off = moving.filter((l) => { const b = l.getBoundingClientRect(); return b.bottom < -innerHeight || b.top > 2 * innerHeight; }).length;
      set('time'); set('new'); set('title'); const most = Math.max(...list().map((l) => l.getAnimations().length)); await new Promise((r) => setTimeout(r, 600));
      return { n, d, off, most, left: list().filter((l) => l.getAnimations().length).length };
    });
    ok(r.n > 0 && r.d >= 180 && r.d <= 260 && !r.off && r.most <= 1 && r.left === 0, `06. каталог: ${r.n} видими карти се пренареждат за ${r.d} ms; бързите смени не се трупат`, r);
    const q = page.locator('#f-q, [data-filters] input[type=search], .f-search input').first(); await q.focus(); await q.pressSequentially('със', { delay: 15 }); await settle(page, 700); ok(await q.evaluate((e) => e === document.activeElement), '06. при писане фокусът остава в полето');
    await page.goto(BASE + P.bg.categories); await page.locator('.dres').first().waitFor(); const n0 = await page.locator('.dres').count(); await page.locator('[data-form] input[type=checkbox]').first().check(); await settle(page, 600);
    ok(await page.locator('.dres').count() <= n0 && await page.locator('.dchip').count() > 0 && await page.evaluate(() => [...document.querySelectorAll('.dres')].every((d) => d.querySelectorAll('[data-frame]').length === 1)), '06. „Категории“: избраният филтър се вижда, картите пазят по една рамка');
    await page.goto(BASE + P.bg.search); await page.locator('.results .result').first().waitFor({ timeout: 15000 }); const s = page.locator('main input[type=search]').first(); await s.fill('телешко'); await settle(page, 1200);
    ok(await page.locator('.results .result').count() > 0 && await page.evaluate(() => [...document.querySelectorAll('.results .result')].every((d) => d.querySelectorAll('[data-frame]').length === 1)), '06. „Търсене“ (Pagefind): резултатите идват в рамки'); await s.fill('щщщ'); await settle(page, 1200); ok(await page.locator('.results .result').count() === 0 && (await page.locator('main').innerText()).length > 20, '06. без резултати: страницата показва съобщение'); clean(page, '06'); await ctx.close();
  });
  await section('07–09', async () => {
    const { ctx, page } = await open(P.bg.recipe); await noSmooth(page);
    await page.evaluate(() => document.querySelector('#stapka-2').scrollIntoView({ block: 'center' })); await until(page, () => document.querySelector('.step.is-current')); await settle(page, 400);
    const r = await page.evaluate(() => ({ read: Number(document.querySelector('[data-read-line]').style.getPropertyValue('--read')), h: document.querySelector('[data-read-line]').offsetHeight, pe: getComputedStyle(document.querySelector('[data-read-line]')).pointerEvents, active: document.querySelector('.page-nav a.is-active')?.hash, ind: !!document.querySelector('.page-nav .ind.is-on'), cur: document.querySelector('.step.is-current')?.id, n: document.querySelectorAll('.step.is-current').length, frame: getComputedStyle(document.querySelector('.step.is-current .frame')).boxShadow, other: getComputedStyle(document.querySelector('.step:not(.is-current) .frame')).boxShadow }));
    ok(r.read > 0.05 && r.read < 0.95 && r.h <= 3 && r.pe === 'none' && r.active === '#prigotvyane' && r.ind, '07. линията за четене и указателят на разделите следват превъртането и не пречат на натискането', r);
    ok(/stapka-/.test(r.cur ?? '') && r.n === 1 && r.frame !== r.other, '09. текущата стъпка: номерът и рамката на нейния кадър се открояват заедно', r);
    const box = page.locator('.ing-check').first(); await box.scrollIntoViewIfNeeded(); await box.check(); ok(await until(page, () => /inset\(-\d+px\)/.test(getComputedStyle(document.querySelector('.ing-check:checked'), '::after').clipPath)), '08. отметката на продукт се изрисува');
    const q = await page.evaluate(() => { const t = () => [...document.querySelectorAll('.ing-text')].map((e) => e.textContent); const a = t(); document.querySelector('[data-plus]').click(); const ch = [...document.querySelectorAll('.ing-text.is-changed')], b = t(); return { ch: ch.length, diff: a.filter((x, i) => x !== b[i]).length, ms: getComputedStyle(ch[0]).animationDuration, out: document.querySelector('[data-servings]').textContent, base: document.querySelector('[data-recipe]').dataset.baseServings }; });
    ok(q.ch > 0 && q.ch === q.diff && q.ms === '0.18s' && Number(q.out) === Number(q.base) + 1, `08. порции: за 180 ms се открояват само ${q.ch}-те променени количества`, q); await page.locator('[data-reset]').click(); ok(await until(page, () => !document.querySelector('.is-changed')), '08. открояването изчезва'); clean(page, '07–09'); await ctx.close();
  });
}

// ---------- Движенията 10–15 ----------
async function motion2() {
  await section('10', async () => {
    const { ctx, page } = await open(P.bg.recipe); await page.locator('.recipe-head [data-cook-open]').click(); await settle(page, 400);
    const t0 = await page.locator('.ck-title').first().textContent();
    const d = await page.evaluate(() => { document.querySelector('.ck-next').click(); const a = document.querySelector('.ck-page:not(.is-old)').getAnimations()[0]; return { old: document.querySelectorAll('.ck-page.is-old').length, ms: a?.effect.getTiming().duration, from: a?.effect.getKeyframes()[0].transform }; }); await settle(page, 500);
    ok(d.old === 1 && d.ms >= 220 && d.ms <= 300 && /translateX\((1[6-9]|2[0-4])px\)/.test(d.from) && await until(page, () => document.querySelectorAll('.ck-page').length === 1) && (await page.locator('.ck-title').textContent()) !== t0, `10. „Готвене“: страницата се прелиства за ${d.ms} ms с отместване ${d.from}`, d);
    await page.evaluate(() => { for (let i = 0; i < 4; i++) document.querySelector('.ck-next').click(); }); ok(await until(page, () => document.querySelectorAll('.ck-page').length === 1) && /(^|\D)6\D/.test(await page.locator('.ck-progress').textContent()), '10. четири бързи натискания: всяко се брои, нищо не се трупа', await page.locator('.ck-progress').textContent());
    await settle(page, 900); ok(/(^|\D)6\D/.test(await page.locator('.ck-progress').textContent()), '10. стъпките не се сменят сами'); await page.keyboard.press('Escape'); ok(await page.evaluate(() => document.activeElement?.hasAttribute('data-cook-open')), '10. фокусът се връща на бутона'); clean(page, '10'); await ctx.close();
  });
  await section('10 таймер', async () => {
    const { ctx, page } = await open(P.bg.recipe, { clock: new Date('2026-12-24T10:00:00Z') }); await page.locator('.recipe-head [data-cook-open]').click(); await page.clock.runFor(500);
    let at = -1; for (let i = 0; i < 20; i++) { if (await page.locator('.ck-page:not(.is-old) .ck-timer').isVisible()) { at = i; break; } await page.keyboard.press('ArrowRight'); await page.clock.runFor(400); await settle(page, 300); }
    const sec = async () => { const [m, s] = (await page.locator('.ck-page:not(.is-old) .ck-clock').textContent()).split(':').map(Number); return m * 60 + s; }; const a = await sec(); await page.locator('.ck-page:not(.is-old) .ck-start').click(); await page.clock.runFor(2000);
    await page.keyboard.press('ArrowRight'); await page.clock.runFor(400); await settle(page, 300); const chip = await page.locator('.ck-running').isVisible(); await page.clock.fastForward(60_000); await page.clock.runFor(1100); // скок: разделът е бил на заден план
    await page.locator('.ck-running').click(); await page.clock.runFor(500); await settle(page, 300); const b = await sec(); ok(at >= 0 && chip && a - b >= 62 && a - b <= 68, `10. таймерът върви и на друга стъпка, и след връщане от скрит раздел (${a} s → ${b} s)`, { at, chip }); clean(page, '10. таймер'); await ctx.close();
  });
  await section('11', async () => {
    const { ctx, page } = await open(P.bg.recipe); await noSmooth(page); await page.evaluate(() => document.querySelector('.story').scrollIntoView()); await settle(page, 200);
    await page.locator('[data-thumbs] button').nth(4).click(); await until(page, () => document.querySelectorAll('[data-thumbs] button')[4]?.hasAttribute('aria-current') || document.querySelector('.story-track').scrollLeft > 100); await settle(page, 900);
    const s = await page.evaluate(() => { const t = document.querySelector('.story-track'), b = [...document.querySelectorAll('[data-thumbs] button')]; return { all: b.length === t.querySelectorAll('.story-slide').length && b.every((x) => x.querySelectorAll('.frame').length === 1 && x.getAttribute('aria-label') && x.querySelector('img').alt === ''), left: t.scrollLeft, cur: b.findIndex((x) => x.hasAttribute('aria-current')), ind: document.querySelector('.story-thumbs .ind-box')?.style.transform, snap: getComputedStyle(t).scrollSnapType, touch: getComputedStyle(t).touchAction }; }); ok(s.all && s.left > 100 && s.cur >= 3 && s.ind && /x/.test(s.snap), '11. галерия: миниатюрата води до кадъра, контурът се мести; лентата се плъзга с пръст', s);
    const z = await page.evaluate((i) => { const a = document.querySelectorAll('.story-slide a[data-lightbox]')[i]; const r = a.querySelector('.photo').getBoundingClientRect(); a.click(); const f = document.querySelector('.lb-picture > *'), an = f.getAnimations()[0]; an.pause(); an.currentTime = 0; const g = f.getBoundingClientRect(); an.play(); return { ms: an.effect.getTiming().duration, dx: Math.abs(g.left + g.width / 2 - r.left - r.width / 2), dy: Math.abs(g.top + g.height / 2 - r.top - r.height / 2) }; }, Math.min(s.cur, 5)); ok(z.ms <= 300 && z.dx < 3 && z.dy < 3, `11. увеличаването тръгва точно от миниатюрата (${z.ms} ms, отклонение ${z.dx.toFixed(1)}/${z.dy.toFixed(1)} px)`, z);
    await settle(page, 500); const c0 = await page.locator('.lb-count').textContent(); await page.keyboard.press('ArrowRight'); await settle(page, 150); ok((await page.locator('.lb-count').textContent()) !== c0 && await page.locator('.lightbox[open] [data-frame=full] img').count() === 1, '11. стрелките сменят кадъра'); await page.keyboard.press('Escape'); ok(await until(page, () => !document.querySelector('.lightbox[open]') && document.activeElement?.matches('a[data-lightbox]')), '11. Escape затваря и фокусът се връща');
    await page.evaluate(() => { const a = document.querySelector('.story-slide a[data-lightbox]'); a.click(); document.querySelector('.lightbox .lb-close').click(); a.click(); }); await settle(page, 700); ok(await page.evaluate(() => document.querySelectorAll('.lightbox .frame-full').length <= 1), '11. бързо отваряне и затваряне не чупи прозореца'); clean(page, '11'); await ctx.close();
  });
  await section('12', async () => {
    const { ctx, page } = await open(P.bg.recipe); await page.locator('.recipe-head [data-fav-toggle]').click(); ok(await page.locator('[data-fav-toggle] .confirm-mark').count() === 1 && (await page.locator('[data-nav-count="favorites"]').first().textContent()) === '1', '12. любими: иконата и броячът потвърждават след записа'); await page.locator('[data-add-list]').click(); ok(await page.locator('[data-add-list] .confirm-mark').count() === 1 && (await page.locator('[data-nav-count="shopping"]').first().textContent()) === '1', '12. списък за пазаруване: същото');
    await page.goto(BASE + P.bg.fav); ok(await until(page, () => document.querySelectorAll('[data-fav-item]:not([hidden])').length === 1), '12. рецептата е в „Любими“'); await ctx.close();
    const b = await open(P.bg.recipe, { init: () => { Storage.prototype.setItem = function () { throw new DOMException('пълно', 'QuotaExceededError'); }; } }); await b.page.locator('.recipe-head [data-fav-toggle]').click(); await b.page.locator('[data-add-list]').click(); ok(await b.page.locator('.confirm-mark').count() === 0 && await b.page.locator('.recipe-head [data-fav-toggle]').getAttribute('aria-pressed') !== 'true', '12. неуспешен запис: няма потвърждение и бутонът показва истинското състояние', await b.page.locator('.recipe-head [data-fav-toggle]').getAttribute('aria-pressed')); await b.ctx.close();
  });
  await section('13', async () => {
    const { ctx, page } = await open(P.bg.recipe, { viewport: { width: 390, height: 780 }, hasTouch: true }); const first = page.locator('.main-nav a').first(), t = page.locator('[data-menu-toggle]'); ok(!(await first.isVisible()), '13. телефон: менюто е прибрано'); await t.click(); await settle(page, 400); ok(await first.isVisible() && await t.getAttribute('aria-expanded') === 'true' && await page.evaluate(() => !!document.querySelector('.main-nav .ind.is-on')), '13. менюто се отваря, указателят е на текущия раздел'); await page.keyboard.press('Escape'); ok(await until(page, () => getComputedStyle(document.querySelector('#site-menu')).visibility === 'hidden' && document.activeElement?.hasAttribute('data-menu-toggle')) && !(await first.isVisible()), '13. Escape го затваря и връща фокуса'); await page.evaluate(() => document.activeElement?.blur()); await noSmooth(page);
    const scroll = (dy, n) => page.evaluate(async ([dy, n]) => { for (let i = 0; i < n; i++) { scrollBy(0, dy); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); } }, [dy, n]); await scroll(60, 45); ok(await until(page, () => document.querySelector('.site-header.is-tucked') && document.querySelector('.quick-bar.is-on')), '13. четене надолу: заглавката се прибира, бързите бутони се появяват'); await settle(page, 350);
    const bar = await page.locator('.quick-bar').boundingBox(); ok(bar.y + bar.height <= 781 && bar.x >= 0 && bar.x + bar.width <= 391, '13. бързите бутони са изцяло в екрана', bar); await page.locator('.quick-bar [data-cook-open]').click(); ok(await page.locator('dialog.cook[open], .cook[open]').count() === 1, '13. „Готвене“ от бързите бутони отваря режима'); await page.keyboard.press('Escape'); await scroll(-40, 5); ok(await until(page, () => !document.querySelector('.site-header.is-tucked')), '13. при връщане нагоре заглавката се показва'); clean(page, '13'); await ctx.close();
    const c = await open(P.bg.recipe, { viewport: { width: 390, height: 780 }, cookies: true }); await noSmooth(c.page); await c.page.evaluate(() => scrollTo(0, 2500)); await settle(c.page, 700); const k = await c.page.evaluate(() => { const a = document.querySelector('.cookie-card')?.getBoundingClientRect(), b = document.querySelector('.quick-bar').getBoundingClientRect(), on = document.querySelector('.quick-bar.is-on') && getComputedStyle(document.querySelector('.quick-bar')).visibility === 'visible'; return { a: a && [a.top, a.bottom], b: [b.top, b.bottom], on }; }); ok(!k.a || !k.a[1] || !k.on || k.b[0] >= k.a[1] - 1 || k.b[1] <= k.a[0] + 1, '13. бързите бутони и картата за бисквитки не се застъпват', k); await c.ctx.close();
  });
  await section('14', async () => {
    const { ctx, page } = await open(P.bg.home, { colorScheme: 'light' }); const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor); const a = await bg(); const calm = () => until(page, () => !document.documentElement.classList.contains('theme-reveal') && !document.getAnimations().some((a) => /view-transition/.test(a.effect?.pseudoElement ?? ''))); await page.locator('[data-theme-toggle]').click(); await settle(page, 200); await calm(); const b = await bg(); ok(a === 'rgb(246, 241, 231)' && b === 'rgb(23, 22, 20)' && await page.evaluate(() => localStorage.theme) === 'dark' && await page.locator('html.theme-reveal').count() === 0, '14. темата се сменя и се записва', [a, b]);
    await page.evaluate(async () => { for (let i = 0; i < 3; i++) { document.querySelector('[data-theme-toggle]').click(); await new Promise((r) => setTimeout(r, 60)); } }); await settle(page, 300); await calm(); ok(await bg() === a && await page.locator('html.theme-reveal').count() === 0, '14. три бързи смени: крайното състояние е вярно'); await page.reload(); ok(await page.evaluate(() => document.documentElement.dataset.theme) === 'light', '14. изборът остава след презареждане'); clean(page, '14'); await ctx.close();
    const d = await open(P.bg.home, { colorScheme: 'light', init: () => { try { localStorage.setItem('theme', 'dark'); } catch {} new MutationObserver((_, o) => { if (document.body) { o.disconnect(); window.__first = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() + '|' + document.documentElement.dataset.theme; } }).observe(document, { childList: true, subtree: true }); } }); ok(/dark$/.test(await d.page.evaluate(() => window.__first)), '14. запомнената тъмна тема е на място още преди първото рисуване', await d.page.evaluate(() => window.__first)); await d.ctx.close();
  });
  await section('15', async () => {
    const { ctx, page } = await open(P.bg.home); await noSmooth(page); const n = await page.locator('svg.ornament').count(), w = await page.locator('svg.ornament.is-waiting').count(); await page.locator('svg.ornament').first().scrollIntoViewIfNeeded(); ok(n > 0 && w > 0 && await until(page, () => !document.querySelector('svg.ornament').classList.contains('is-waiting')) && await page.evaluate(() => !document.querySelector('.photo svg, .frame svg')), '15. шевицата се рисува веднъж при влизане в кадър и не е върху снимките', { n, w }); await page.evaluate(() => scrollTo(0, 0)); await settle(page, 200); ok(await page.locator('svg.ornament.is-waiting').count() < w, '15. при връщане не се рисува наново'); await ctx.close();
    for (const u of [P.bg.xmas, P.en.xmas]) { const x = await open(u); ok(await x.page.locator('svg.ornament').count() > 0, `15. мотивът е и на ${u}`); await x.ctx.close(); }
  });
  await section('цял път', async () => {
    const { ctx, page } = await open(P.bg.home); await page.locator('.main-nav a[href*="kategorii"]').click(); await page.locator('.dres').first().waitFor(); await page.locator('[data-form] input[type=checkbox]').first().check(); await settle(page, 600); const card = page.locator('a.dres').first(); const h = await card.getAttribute('href'); await card.click(); await page.waitForURL('**' + h); await page.locator('.story-slide a[data-lightbox]').first().click(); await settle(page, 400); await page.keyboard.press('Escape'); await settle(page, 400); await page.locator('#stapka-1').scrollIntoViewIfNeeded(); await page.locator('.recipe-head [data-cook-open]').click(); await page.locator('.ck-next').click(); await page.locator('.ck-close').click(); await page.goBack(); await page.locator('.dres').first().waitFor(); ok(/kategorii/.test(page.url()) && await page.locator('.dchip').count() > 0, 'цял път: начало → категории → филтър → рецепта → галерия → стъпка → „Готвене“ → назад със запазен филтър', page.url()); clean(page, 'цял път'); await ctx.close();
  });
}

// ---------- Настройка на движението, достъпност, устойчивост ----------
async function access() {
  await section('настройка', async () => {
    const { ctx, page } = await open(P.bg.home); const mode = () => page.evaluate(() => document.documentElement.dataset.motion); ok(await mode() === 'full', 'настройка: по подразбиране следва системата'); const sel = page.locator('[data-motion-select]'); await sel.scrollIntoViewIfNeeded(); ok((await sel.locator('option').allTextContents()).join() === 'Системни,Пълни,Намалени,Изключени', 'настройка: четири възможности'); await sel.selectOption('off');
    ok(await mode() === 'off' && await page.locator('.rv, .is-waiting').count() === 0 && await page.evaluate(() => getComputedStyle(document.querySelector('.marquee-track')).animationName) === 'none', '„Изключени“ важи веднага, без презареждане'); await page.goto(BASE + P.bg.recipe); ok(await mode() === 'off' && await page.evaluate(() => document.getAnimations().length) === 0, 'изборът важи и на следващата страница, още от първия кадър');
    await page.locator('.recipe-head [data-cook-open]').click(); await page.locator('.ck-next').click(); ok(await page.evaluate(() => document.querySelectorAll('.ck-page').length === 1 && document.getAnimations().length === 0), '„Изключени“: „Готвене“ се прелиства мигновено'); await page.keyboard.press('Escape'); await page.locator('.hero-photo').first().click(); ok(await page.locator('.lightbox[open]').count() === 1 && await page.evaluate(() => document.getAnimations().length) === 0, '„Изключени“: снимката се увеличава мигновено'); ok(await page.evaluate(() => [...document.querySelectorAll('.frame, .draw, a, button, summary')].every((e) => [null, '::before', '::after'].every((x) => { const s = getComputedStyle(e, x); return s.animationName === 'none' && s.transitionDuration.split(',').every((d) => parseFloat(d) === 0); }))), '„Изключени“: и линиите на рамките, и всички псевдоелементи са без преход'); await page.keyboard.press('Escape'); ok(await until(page, () => !document.querySelector('.lightbox[open]'), null, 400), '„Изключени“: и се затваря мигновено'); await page.locator('[data-motion-select]').selectOption('system'); ok(await mode() === 'full' && await page.evaluate(() => localStorage.getItem('motion')) === null, '„Системни“ изтрива записа'); clean(page, 'настройка'); await ctx.close();
    const r = await open(P.en.home, { reducedMotion: 'reduce' }); const m = (v) => until(r.page, (x) => document.documentElement.dataset.motion === x, v, 2500); ok(await m('reduced') && await r.page.locator('.rv').count() === 0 && await r.page.evaluate(() => !document.getAnimations().some((a) => a.effect.getKeyframes().some((k) => k.transform && k.transform !== 'none'))), 'система с намалено движение: без премествания и мащабиране'); ok((await r.page.locator('[data-motion-select] option').allTextContents()).join() === 'System,Full,Reduced,Off', 'настройката е и на английски'); await r.page.locator('[data-motion-select]').selectOption('full'); ok(await m('full'), 'изрично „Пълни“ има предимство пред системата'); await r.page.locator('[data-motion-select]').selectOption('system'); ok(await m('reduced'), 'връщане на „Системни“'); await r.page.emulateMedia({ reducedMotion: 'no-preference' }); ok(await m('full'), 'смяна в системата важи без презареждане'); await r.ctx.close();
  });
  await section('лента', async () => {
    // Мери се истинско преместване в сглобената страница: веднъж правилото изпадна при сглобяването и лентата стоеше неподвижна
    const at = (page) => page.evaluate(() => document.querySelector('.marquee-track').getBoundingClientRect().left); const { ctx, page } = await open(P.bg.home); await noSmooth(page); await page.locator('.footer-marquee').scrollIntoViewIfNeeded(); await page.mouse.move(5, 5);
    const a = await at(page); await settle(page, 1000); const b = await at(page); const half = await page.evaluate(() => document.querySelector('.marquee-track').offsetWidth / 2), perSec = half / 110; /* скоростта зависи от броя имена */ ok(a - b > perSec * 0.6, 'лентата с кухните тече сама, без превъртане', { a, b }); ok(await page.evaluate(() => { const t = document.querySelector('.marquee-track'), n = t.children.length / 2; return Math.abs(t.children[n].getBoundingClientRect().left - t.getBoundingClientRect().left - t.getBoundingClientRect().width / 2) < 1; }), 'лентата се повтаря без скок');
    await page.locator('.footer-marquee').hover(); await settle(page, 100); const c = await at(page); await settle(page, 600); ok(Math.abs(await at(page) - c) < 1, 'лентата спира под мишката'); await page.mouse.move(5, 5); await settle(page, 600); ok(c - await at(page) > perSec * 0.3, 'лентата продължава, щом мишката излезе'); await ctx.close();
    const r = await open(P.bg.home, { reducedMotion: 'reduce' }); const d = await at(r.page); await settle(r.page, 600); ok(await at(r.page) === d, 'при намалено движение лентата стои'); await r.ctx.close();
  });
  await section('плочки', async () => {
    for (const lang of ['bg', 'en']) {
      const { ctx, page } = await open(P[lang].categories, { clock: new Date('2026-12-25T09:20:00Z') }); await noSmooth(page);
      const lists = await page.evaluate(async () => (await fetch(document.querySelector('[data-tiles-src]').dataset.tilesSrc)).json());
      const want = (h) => Object.fromEntries(Object.entries(lists).filter(([, r]) => r.length).map(([k, r]) => [k, r[(Math.floor(Date.parse('2026-12-25T09:20:00Z') / 3600e3) + h) % r.length].id]));
      const now = () => page.evaluate(() => [...document.querySelectorAll('[data-tile-rotation] > li')].map((li) => { const i = li.querySelector('picture img'); return { key: li.dataset.tile, id: li.dataset.recipeId, src: i?.currentSrc, ok: !!i && i.complete && i.naturalWidth > 0, text: li.innerText, href: li.querySelector('a').href }; }));
      const wait = (w) => until(page, (x) => [...document.querySelectorAll('[data-tile-rotation] > li')].every((li) => !x[li.dataset.tile] || (li.dataset.recipeId === x[li.dataset.tile] && !li.classList.contains('is-swapping') && li.querySelector('picture img').naturalWidth > 0)), w, 15000);
      await page.locator('[data-tile-rotation]').first().scrollIntoViewIfNeeded(); for (const li of await page.locator('[data-tile-rotation] > li').all()) await li.scrollIntoViewIfNeeded(); await page.mouse.move(2, 2);
      ok(await wait(want(0)), `плочки (${lang}): рецептите за текущия час`, { want: want(0), now: await now() }); const a = await now();
      await page.clock.fastForward(41 * 60e3); for (const li of await page.locator('[data-tile-rotation] > li').all()) await li.scrollIntoViewIfNeeded();
      ok(await wait(want(1)), `плочки (${lang}): в началото на часа всички плочки са сменени`, { want: want(1), now: await now() }); const b = await now();
      ok(a.every((x, i) => (lists[x.key]?.length ?? 0) < 2 || (x.id !== b[i].id && x.src !== b[i].src)), `плочки (${lang}): всяка плочка е с друга снимка`); ok(a.every((x, i) => x.text === b[i].text && x.href === b[i].href), `плочки (${lang}): името, броят и връзката са същите`);
      for (const f of ['dish', 'cuisine', 'ingredient', 'style']) ok(b.some((x) => x.key.startsWith(f + ':')), `плочки (${lang}): има от ${f}`);
      ok(new Set(b.map((x) => x.src)).size === b.length, `плочки (${lang}): без еднакви снимки едновременно`, b.map((x) => x.id)); clean(page, `плочки (${lang})`); await ctx.close();
    }
  });
  await section('без JavaScript', async () => {
    const { ctx, page } = await open(P.bg.home, { javaScriptEnabled: false, viewport: { width: 390, height: 780 }, cookies: true }); const v = (s) => page.locator(s).first().isVisible(); ok(await v('.main-nav a') && await v('.hero-media img:not(.lqip)') && await v('.card-title a'), 'без JavaScript: меню, заглавна снимка и карти са видими'); ok(!(await v('[data-menu-toggle]')) && !(await v('[data-motion-select]')), 'без JavaScript: бутоните, които не биха работили, са скрити'); await page.goto(BASE + P.bg.recipe); ok(await v('.ing-text') && await v('.step-text') && await v('.step-photo img:not(.lqip)') && !(await v('.quick-bar')) && !(await v('.story-thumbs')), 'без JavaScript: рецептата е цяла'); await ctx.close();
  });
  await section('клавиатура', async () => {
    const { ctx, page } = await open(P.bg.home); await page.goto(BASE + P.bg.home); const seen = []; for (let i = 0; i < 16; i++) { await page.keyboard.press(NAME === 'webkit' ? 'Alt+Tab' : 'Tab'); seen.push(await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), s = getComputedStyle(e); return { t: String(e.className || e.tagName), vis: r.width > 0 && r.height > 0, out: s.outlineStyle !== 'none' || !!e.closest('.card, .feature') }; })); } ok(seen.every((x) => x.vis && x.out) && seen.some((x) => /hero-media/.test(x.t)), 'клавиатура: фокусът минава през заглавката и заглавната снимка и винаги се вижда', seen.filter((x) => !x.vis || !x.out)); await ctx.close();
  });
  await section('200 %', async () => { const { ctx, page } = await open(P.bg.recipe, { viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 }); const bad = []; for (const u of Object.values(P.bg)) { await page.goto(BASE + u); const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) bad.push(`${u} ${o}`); } ok(!bad.length, 'увеличение 200 % (1280 × 800): всички страници без хоризонтално превъртане', bad); await ctx.close(); });
  await section('снимки', async () => {
    const { ctx, page } = await open(P.bg.home, { route: (p) => p.route(/_astro\/.*\.(avif|webp)/, (r) => r.abort()) }); const r = await page.evaluate(() => ({ f: document.querySelector('.hero-frame').getBoundingClientRect().height, c: document.querySelector('.card .frame').getBoundingClientRect().height, t: document.querySelector('[data-hero-title]').getClientRects().length })); ok(r.f > 300 && r.c > 100 && r.t > 0, 'липсващи снимки: рамките и текстът пазят мястото си', r); await ctx.close();
    const s = await open(P.bg.recipe, { init: () => { window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {} }, route: (p) => p.route(/_astro\/.*\.(avif|webp)/, async (r) => { await new Promise((x) => setTimeout(x, 900)); await r.continue().catch(() => {}); }) }); await settle(s.page, 1200); const cls = await s.page.evaluate(() => window.__cls); ok(cls <= 0.1, `бавни снимки: разместване ${cls.toFixed(3)}`); await s.ctx.close();
  });
  await section('печат', async () => { const { ctx, page } = await open(P.bg.recipe); await page.emulateMedia({ media: 'print' }); const r = await page.evaluate(() => ({ hidden: ['.site-header', '.site-footer', '.quick-bar', '.read-line', '.actions', '.story', '.draw'].filter((s) => [...document.querySelectorAll(s)].some((e) => getComputedStyle(e).display !== 'none')), steps: [...document.querySelectorAll('.step')].every((e) => Number(getComputedStyle(e).opacity) === 1), ing: document.querySelector('.ing-text').getClientRects().length })); ok(!r.hidden.length && r.steps && r.ing, 'печат: само рецептата, без бутони и движение', r); await ctx.close(); });
}
async function axe() {
  if (NAME !== 'chromium') return;
  const src = fs.readFileSync(new URL(import.meta.resolve('axe-core/axe.min.js')), 'utf8');
  const jobs = ['light', 'dark'].flatMap((s) => [...Object.values(P.bg), P.en.recipe, ...MORE.bg.slice(0, 5)].map((u) => [s, u]));
  await pool(jobs, ([scheme, u]) => section(`axe ${u}`, async () => { const { ctx, page } = await open(u, { colorScheme: scheme, reducedMotion: 'reduce', bypassCSP: true, viewport: { width: scheme === 'dark' ? 390 : 1280, height: 850 } }); await settle(page, 500); await page.evaluate(src); const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map((x) => `${x.id}×${x.nodes.length}: ${x.nodes[0].target} ${(x.nodes[0].failureSummary ?? '').slice(0, 160)}`)); ok(!v.length, `достъпност ${u} (${scheme === 'dark' ? 'тъмна, телефон' : 'светла, компютър'}): без нарушения по WCAG 2.2 AA`, v); await ctx.close(); }), 4);
}

const parts = { layout, pages, motion1, motion2, access, axe };
for (const [k, fn] of Object.entries(parts)) if (PART === 'all' || PART.split(',').includes(k)) await fn();
await browser.close();
const failed = results.filter((r) => !r.ok);
fs.writeFileSync(`${OUT}/e2e-${NAME}-${PART}.json`, JSON.stringify(results, null, 1));
console.log(`\n${NAME} ${PART}: ${results.length - failed.length}/${results.length} успешни`);
for (const f of failed) console.log('  НЕУСПЕХ: ' + f.msg + ' → ' + JSON.stringify(f.extra ?? '').slice(0, 400));
process.exit(failed.length ? 1 : 0);
