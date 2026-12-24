// Тест в браузър на смяната на заглавната рецепта (Chromium + Playwright, с управляван часовник – без чакане на 30 минути).
//   docker run --rm -v <dist>:/dist:ro -v <out>:/out -v $PWD/tools/qa:/t:ro recipes-qa:latest \
//     sh -c 'node /t/static-serve.mjs /dist 8080 & sleep 1; cd /qa && node /t/e2e-hero-rotation.mjs http://127.0.0.1:8080 /dist /out'
// Пише /out/hero-e2e.json (всеки сценарий с PASS/FAIL и данни) и снимки на екрана в /out/hero-*.png.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('/qa/');
const { chromium } = require('playwright-core');

const BASE = process.argv[2] || 'http://127.0.0.1:8080';
const DIST = process.argv[3] || '/dist';
const OUT = process.argv[4] || '/out';
const INTERVAL = 30 * 60_000;
const manifest = JSON.parse(fs.readFileSync(path.join(DIST, 'hero-recipes.json'), 'utf8'));
const list = manifest.recipes;
const n = list.length;
const slotAt = (t) => Math.floor(t / INTERVAL);
const expectAt = (t) => list[((slotAt(t) % n) + n) % n];
// Фиксирано „днес“ близо до реалното време (сървърът връща истинска заглавка Date; тя се маха в тестовете, освен в сценария за часовника)
const DAY = Math.floor(Date.now() / 86_400_000) * 86_400_000;
const T = (hh, mm, ss = 0) => DAY + ((hh * 60 + mm) * 60 + ss) * 1000;

const results = [];
const record = (id, name, ok, evidence = {}) => { results.push({ id, name, status: ok ? 'PASS' : 'FAIL', ...evidence }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${name}${ok ? '' : ' ' + JSON.stringify(evidence)}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });

/** Нова страница с фалшив часовник, без заглавка Date (за да не се „поправя“ часовникът), със събиране на грешки и заявки. */
async function open(lang, time, opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport ?? { width: 1280, height: 900 }, colorScheme: opts.colorScheme ?? 'light', reducedMotion: opts.reducedMotion ?? 'no-preference' });
  const page = await ctx.newPage();
  const log = { errors: [], console: [], requests: [], bad: [], navigations: 0, manifestRequests: 0 };
  page.on('pageerror', (e) => log.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.console.push(`${m.type()}: ${m.text()}`); });
  page.on('request', (r) => { log.requests.push(r.url()); if (r.url().includes('/hero-recipes.json')) log.manifestRequests++; });
  // /api/* (оценки, профил) няма в тази среда – статичният сървър няма CMS услуга; останалите 4xx/5xx са грешка
  page.on('response', (r) => { if (r.status() >= 400 && !new URL(r.url()).pathname.startsWith('/api/') && !(opts.allowBad ?? []).some((p) => r.url().includes(p))) log.bad.push(`${r.status()} ${r.url()}`); });
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) log.navigations++; });
  await page.route('**/hero-recipes.json', opts.manifestRoute ?? (async (route) => {
    const res = await route.fetch();
    const headers = { ...res.headers() }; delete headers.date;
    await route.fulfill({ response: res, headers });
  }));
  await page.clock.install({ time });
  await page.goto(`${BASE}/${lang}/`, { waitUntil: 'load' });
  await page.clock.pauseAt(time + 5000);
  return { ctx, page, log };
}

/** Чака, докато заглавната рецепта стане очакваната (реално време; часовникът на страницата е спрян). */
async function waitFor(page, id, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const cur = await page.evaluate(() => document.querySelector('[data-hero-card]')?.getAttribute('data-recipe-id'));
    if (cur === id) return true;
    await page.clock.runFor(50).catch(() => {});
    await sleep(100);
  }
  return false;
}

/** Състоянието на картата: всичко видимо трябва да е за една и съща рецепта. */
async function state(page) {
  return page.evaluate(() => {
    const a = document.querySelector('[data-hero-card]');
    const layers = [...a.querySelectorAll('.hero-frame > .hero-layer')];
    const vis = a.querySelector('[data-hero-layer]:not(.is-entering)');
    const img = vis?.querySelector('picture img');
    return {
      id: a.getAttribute('data-recipe-id'), href: a.getAttribute('href'),
      title: vis?.querySelector('[data-hero-title]')?.textContent ?? null,
      note: vis?.querySelector('.hero-caption small')?.textContent ?? null,
      alt: img?.getAttribute('alt'), src: img?.currentSrc || img?.getAttribute('src'),
      srcset: img?.getAttribute('srcset'), avif: vis?.querySelector('source')?.getAttribute('srcset'),
      layers: layers.length, entering: layers.filter((l) => l.classList.contains('is-entering')).length,
      nodes: a.querySelectorAll('*').length, focused: document.activeElement === a,
    };
  });
}
const lang = (page) => page.url().includes('/en/') ? 'en' : 'bg';
async function consistent(page) {
  const s = await state(page);
  const e = list.find((r) => r.id === s.id);
  const l = lang(page);
  const files = [...(e?.image.webp ?? []), ...(e?.image.avif ?? [])];
  const ok = !!e && s.href === e[l].href && s.title === e[l].title && s.alt === e[l].alt
    && files.some((f) => (s.src ?? '').endsWith(f)) && (s.srcset ?? '').includes(e.image.webp[0]) && (s.avif ?? '').includes(e.image.avif[0])
    && (e.illustrative ? !!s.note : s.note === null);
  return { ok, s };
}

try {
  // ---------- Начално състояние и граници ----------
  {
    const t0 = T(10, 0, 0);
    const { ctx, page, log } = await open('bg', t0);
    const A = expectAt(t0), B = expectAt(T(10, 30)), C = expectAt(T(11, 0));
    record('E2E-01', 'BG начална страница: рецептата за интервала 10:00', await waitFor(page, A.id), { expected: A.id });
    record('E2E-02', 'снимка, заглавие, описание, бележка и връзка са на една рецепта', (await consistent(page)).ok, (await consistent(page)).s);
    await page.clock.pauseAt(T(10, 29, 59));
    await page.clock.runFor(500);
    await sleep(500);
    record('E2E-03', '10:29:59 – още същата (без преждевременна смяна)', (await state(page)).id === A.id, { got: (await state(page)).id });
    await page.locator('[data-hero-card]').focus();
    await page.clock.runFor(2000); // минава границата 10:30 (+250 ms)
    const okB = await waitFor(page, B.id);
    record('E2E-04', '10:30:00 – сменя се към следващата', okB && B.id !== A.id, { expected: B.id, got: (await state(page)).id });
    await page.clock.runFor(1000); await sleep(200);
    const c = await consistent(page);
    record('E2E-05', 'след смяната: всичко съвпада, остава един слой', c.ok && c.s.layers === 1 && c.s.entering === 0, c.s);
    record('E2E-06', 'фокусът на връзката не се губи при смяна', c.s.focused, { focused: c.s.focused });
    await page.clock.pauseAt(T(10, 59, 59)); await page.clock.runFor(200); await sleep(300);
    record('E2E-07', '10:59:59 – още B', (await state(page)).id === B.id);
    await page.clock.runFor(2000);
    record('E2E-08', '11:00:00 – C', await waitFor(page, C.id), { expected: C.id });
    record('E2E-09', 'без презареждане на страницата при смяна', log.navigations === 1, { navigations: log.navigations });
    record('E2E-10', 'без грешки в JavaScript и без 4xx/5xx', log.errors.length === 0 && log.bad.length === 0, { errors: log.errors, bad: log.bad, console: log.console });
    // Клик → страницата на рецептата
    const s = await state(page);
    await Promise.all([page.waitForURL(`**${s.href}`), page.locator('[data-hero-card]').click()]);
    const h1 = await page.locator('h1').first().textContent();
    record('E2E-11', 'клик → правилната рецепта', new URL(page.url()).pathname === s.href && h1.trim().includes(s.title.trim().slice(0, 20)), { url: page.url(), h1, title: s.title });
    await ctx.close();
  }

  // ---------- Езици, презареждане, няколко посетители ----------
  {
    const t = T(14, 12);
    const want = expectAt(t);
    const a = await open('bg', t), b = await open('en', t), c = await open('bg', t);
    const ok = (await waitFor(a.page, want.id)) && (await waitFor(b.page, want.id)) && (await waitFor(c.page, want.id));
    record('E2E-12', 'BG и EN в същия интервал – същата рецепта (различни посетители)', ok, { want: want.id, bg: (await state(a.page)).id, en: (await state(b.page)).id, bg2: (await state(c.page)).id });
    const en = await consistent(b.page);
    record('E2E-13', 'EN: английско заглавие, описание и адрес /en/recipes/…/', en.ok && en.s.href === `/en/recipes/${want.id}/`, en.s);
    await a.page.reload({ waitUntil: 'load' });
    record('E2E-14', 'презареждане в същия интервал – същата рецепта', await waitFor(a.page, want.id));
    for (const x of [a, b, c]) await x.ctx.close();
  }

  // ---------- Спрял раздел / сън: без повтаряне на пропуснатите смени ----------
  {
    const t = T(6, 5);
    const { ctx, page, log } = await open('bg', t);
    await waitFor(page, expectAt(t).id);
    await page.evaluate(() => { window.__heroChanges = 0; new MutationObserver(() => window.__heroChanges++).observe(document.querySelector('[data-hero-card]'), { attributes: true, attributeFilter: ['data-recipe-id'] }); });
    const later = T(9, 47); // 7 пропуснати граници
    await page.clock.setSystemTime(later);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const ok = await waitFor(page, expectAt(later).id);
    const changes = await page.evaluate(() => window.__heroChanges);
    record('E2E-15', 'след „сън“: веднага текущата рецепта, една смяна (не седем)', ok && changes === 1, { expected: expectAt(later).id, changes });
    record('E2E-16', 'без грешки след събуждане', log.errors.length === 0, { errors: log.errors });
    await ctx.close();
  }

  // ---------- Бавна мрежа ----------
  {
    const t = T(12, 1);
    const { ctx, page, log } = await open('bg', t, {
      manifestRoute: async (route) => { await sleep(3000); const res = await route.fetch(); const h = { ...res.headers() }; delete h.date; await route.fulfill({ response: res, headers: h }); },
    });
    const before = await state(page);
    const staticOk = !!before.id && before.href === `/bg/recepti/${before.id}/` && before.layers === 1;
    const ok = await waitFor(page, expectAt(t).id, 20000);
    record('E2E-17', 'бавна мрежа: валидна статична карта, после правилната рецепта', staticOk && ok, { before: before.id, after: (await state(page)).id });
    await ctx.close();
  }

  // ---------- Списъкът не е достъпен ----------
  {
    const t = T(12, 31);
    const { ctx, page, log } = await open('bg', t, { manifestRoute: (route) => route.abort('failed'), allowBad: ['hero-recipes.json'] });
    await page.clock.runFor(2000); await sleep(800);
    const s = await state(page);
    const html = fs.readFileSync(path.join(DIST, 'bg', 'index.html'), 'utf8');
    const staticId = html.match(/data-recipe-id="([^"]+)"/)[1];
    const warns = log.console.filter((x) => x.includes('hero-rotation'));
    record('E2E-18', 'без списък: остава статичната рецепта, връзката работи, без грешки', s.id === staticId && s.layers === 1 && log.errors.length === 0, { id: s.id, staticId, errors: log.errors });
    record('E2E-19', 'грешката се записва веднъж (без шум в конзолата)', warns.length === 1, { warns });
    // Ограничени повторни опити: в рамките на 10 минути – най-много 1 + 3 заявки
    await page.clock.runFor(10 * 60_000); await sleep(500);
    record('E2E-20', 'ограничени повторни опити (без цикъл от заявки)', log.manifestRequests <= 4, { manifestRequests: log.manifestRequests });
    await ctx.close();
  }

  // ---------- Неуспешна снимка ----------
  {
    const t = T(15, 0, 10);
    const A = expectAt(t), B = expectAt(T(15, 30));
    const blocked = new Set([...B.image.avif, ...B.image.webp]);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route('**/_astro/**', (route) => (blocked.has(new URL(route.request().url()).pathname) ? route.fulfill({ status: 404, body: '' }) : route.continue()));
    await page.route('**/hero-recipes.json', async (route) => { const res = await route.fetch(); const h = { ...res.headers() }; delete h.date; await route.fulfill({ response: res, headers: h }); });
    await page.clock.install({ time: t });
    await page.goto(`${BASE}/bg/`, { waitUntil: 'load' });
    // на бавна машина зареждането трае над секунда, а часовникът не може да се върне назад
    await page.clock.pauseAt(Math.max(t + 1000, (await page.evaluate(() => Date.now())) + 250));
    await waitFor(page, A.id);
    await page.clock.pauseAt(T(15, 29, 59)); await page.clock.runFor(3000); await sleep(3000); await page.clock.runFor(1000); await sleep(500);
    const c = await consistent(page);
    record('E2E-21', 'снимката на следващата не се зарежда: остава текущата, цяла и съгласувана', c.ok && c.s.id === A.id && c.s.layers === 1 && errors.length === 0, { ...c.s, errors });
    await ctx.close();
  }

  // ---------- Нова версия на сайта: рецептата е махната, нов каталог ----------
  {
    const t = T(16, 10);
    const cur = expectAt(t);
    let served = 0;
    const { ctx, page, log } = await open('bg', t, {
      manifestRoute: async (route) => {
        const res = await route.fetch(); const body = await res.json(); served++;
        if (served > 1) { body.recipes = body.recipes.filter((r) => r.id !== cur.id); body.count = body.recipes.length; body.catalogVersion = 'changed-' + served; }
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      },
    });
    await waitFor(page, cur.id);
    const later = T(16, 20); // същият интервал, но нов списък без текущата рецепта
    await page.clock.setSystemTime(later + INTERVAL); // следващият интервал → нова заявка
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await sleep(1500); await page.clock.runFor(1000); await sleep(500);
    const newList = list.filter((r) => r.id !== cur.id);
    const want = newList[((slotAt(later + INTERVAL) % newList.length) + newList.length) % newList.length];
    const ok = await waitFor(page, want.id);
    record('E2E-22', 'нова версия без текущата рецепта: махнатата не се показва, нов ред', ok && (await state(page)).id !== cur.id, { want: want.id, got: (await state(page)).id, served });
    await ctx.close();
  }

  // ---------- Непознат формат: без цикъл от презареждания ----------
  {
    const t = T(17, 5);
    const { ctx, page, log } = await open('bg', t, { manifestRoute: (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ schemaVersion: 99, recipes: [] }) }) });
    await page.clock.runFor(3 * INTERVAL); await sleep(800);
    const s = await state(page);
    record('E2E-23', 'непозната версия на списъка: статичната остава, без презареждане и без таймери', log.navigations === 1 && s.layers === 1 && log.manifestRequests === 1 && log.errors.length === 0, { navigations: log.navigations, manifestRequests: log.manifestRequests });
    await ctx.close();
  }

  // ---------- Поправка на часовника по заглавката Date ----------
  {
    const fakeNow = T(8, 0);
    const serverNow = fakeNow + 2 * 3600_000 + 7 * 60_000; // часовникът на посетителя изостава с 2 ч 7 мин
    const { ctx, page } = await open('bg', fakeNow, {
      manifestRoute: async (route) => { const res = await route.fetch(); const h = { ...res.headers() }; h.date = new Date(serverNow).toUTCString(); delete h.age; await route.fulfill({ response: res, headers: h }); },
    });
    const ok = await waitFor(page, expectAt(serverNow).id);
    record('E2E-24', 'грешен часовник на посетителя се поправя по времето на сървъра', ok, { want: expectAt(serverNow).id, got: (await state(page)).id, wouldBeWithoutCorrection: expectAt(fakeNow).id });
    await ctx.close();
  }

  // ---------- Теми, размери, намалено движение, разместване ----------
  for (const [name, viewport] of [['mobile', { width: 375, height: 812 }], ['tablet', { width: 768, height: 1024 }], ['desktop', { width: 1440, height: 900 }]]) {
    for (const scheme of ['light', 'dark']) {
      const t = T(18, 10);
      const { ctx, page, log } = await open('bg', t, { viewport, colorScheme: scheme });
      await page.evaluate(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
      const box0 = await page.locator('.hero-frame').boundingBox();
      await page.evaluate(() => { window.__cls = 0; });
      await page.clock.pauseAt(T(18, 29, 59)); await page.clock.runFor(2000);
      const ok = await waitFor(page, expectAt(T(18, 30)).id);
      await page.clock.runFor(1000); await sleep(300);
      const box1 = await page.locator('.hero-frame').boundingBox();
      const cls = await page.evaluate(() => window.__cls);
      const colors = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('[data-hero-layer] .hero-caption')); return { color: c.color, bg: c.backgroundImage.slice(0, 60) }; });
      await page.screenshot({ path: path.join(OUT, `hero-${name}-${scheme}.png`), clip: { x: 0, y: 0, width: viewport.width, height: Math.min(viewport.height, 1100) } });
      const same = box0 && box1 && Math.abs(box0.width - box1.width) < 0.5 && Math.abs(box0.height - box1.height) < 0.5 && Math.abs(box0.y - box1.y) < 0.5;
      record(`E2E-25-${name}-${scheme}`, `${name}/${scheme}: смяна без разместване (CLS от смяната = 0), картата видима`, ok && same && cls === 0 && box1.width > 200 && log.errors.length === 0, { cls, box0, box1, colors });
      await ctx.close();
    }
  }
  {
    const t = T(19, 10);
    const { ctx, page } = await open('bg', t, { reducedMotion: 'reduce' });
    await page.clock.pauseAt(T(19, 29, 59)); await page.clock.runFor(2000);
    const ok = await waitFor(page, expectAt(T(19, 30)).id);
    await page.clock.runFor(10); await sleep(100);
    const s = await state(page);
    const tr = await page.evaluate(() => getComputedStyle(document.querySelector('[data-hero-layer]')).transitionDuration);
    record('E2E-26', 'намалено движение: смяна без преливане', ok && s.layers === 1 && (tr === '0s' || tr === ''), { transitionDuration: tr, layers: s.layers });
    await ctx.close();
  }

  // ---------- Бутоните и навигацията на началната страница ----------
  {
    const { ctx, page, log } = await open('bg', T(20, 0));
    const links = await page.$$eval('.home-hero .actions a, .site-header a[href^="/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
    const statuses = [];
    for (const h of links) { const r = await ctx.request.get(BASE + h); statuses.push([h, r.status()]); }
    record('E2E-27', 'бутоните и навигацията работят (без 4xx/5xx)', statuses.every(([, st]) => st < 400) && links.length >= 3, { statuses });
    const lang = await page.$eval('a[hreflang="en"], a[lang="en"]', (a) => a.getAttribute('href')).catch(() => null);
    record('E2E-28', 'превключване на езика сочи към /en/', !!lang && lang.startsWith('/en/'), { lang });
    await ctx.close();
  }

  // ---------- 48 поредни граници: памет, DOM, заявки ----------
  {
    const t = T(0, 1);
    const { ctx, page, log } = await open('bg', t);
    await waitFor(page, expectAt(t).id);
    const cdp = await ctx.newCDPSession(page);
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    const listeners = async () => { const { result } = await cdp.send('Runtime.evaluate', { expression: 'window' }); const r = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId }); return r.listeners.length; };
    for (let i = 0; i < 40 && (await state(page)).layers !== 1; i++) { await page.clock.runFor(100); await sleep(50); } // началната смяна свършва преди броенето, иначе се брои и изчезващият кадър
    const h0 = await heap(), l0 = await listeners(), n0 = (await state(page)).nodes;
    let fails = 0, inconsistent = 0;
    const req0 = log.manifestRequests;
    for (let k = 1; k <= 48; k++) {
      const b = T(0, 0) + k * INTERVAL;
      await page.clock.pauseAt(b - 1000);
      await page.clock.runFor(1500);
      if (!(await waitFor(page, expectAt(b).id))) fails++;
      await page.clock.runFor(1000); await sleep(50);
      if (!(await consistent(page)).ok || (await state(page)).layers !== 1) inconsistent++;
    }
    const h1 = await heap(), l1 = await listeners(), n1 = (await state(page)).nodes;
    record('E2E-29', '48 поредни граници: всички смени навреме и съгласувани', fails === 0 && inconsistent === 0, { fails, inconsistent });
    record('E2E-30', '48 граници: без натрупване (DOM, слушатели, памет, заявки)', n1 === n0 && l1 === l0 && h1 - h0 < 2_000_000 && log.manifestRequests - req0 <= 48 && log.errors.length === 0,
      { nodes: [n0, n1], listeners: [l0, l1], heapBytes: [h0, h1], manifestRequests: log.manifestRequests - req0, imageRequests: log.requests.filter((u) => /\/_astro\/.*\.(avif|webp)/.test(u)).length });
    await ctx.close();
  }
} catch (err) {
  record('E2E-XX', 'неочаквана грешка в теста', false, { error: String(err?.stack ?? err) });
} finally {
  await browser.close();
  const summary = { base: BASE, recipes: n, pass: results.filter((r) => r.status === 'PASS').length, fail: results.filter((r) => r.status === 'FAIL').length, results };
  fs.writeFileSync(path.join(OUT, 'hero-e2e.json'), JSON.stringify(summary, null, 2));
  console.log(`\nОбщо: ${summary.pass} PASS, ${summary.fail} FAIL`);
  process.exit(summary.fail ? 1 : 0);
}
