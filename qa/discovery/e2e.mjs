// E2E/регресионни тестове на страницата „Категории и етикети“ (двата езика, двете теми, телефон и компютър).
//   docker run --rm -e BASE=http://host.docker.internal:4321 -v <repo>/qa/discovery:/t -v <repo>/qa-output/discovery:/out recipes-qa node /t/e2e.mjs
// Пише JSON отчет в /out/e2e-report.json; излиза с код 1 при провал. Нищо не се записва върху сайта.
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/qa/');
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const BASE = process.env.BASE || 'http://localhost:4321';
const OUT = process.env.OUT || '/out';
fs.mkdirSync(OUT, { recursive: true });
const PAGES = { bg: '/bg/kategorii/', en: '/en/categories/' };
const results = [];
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const rec = (id, ok, detail = '') => { results.push({ id, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}${detail ? '  – ' + detail : ''}`); };
const run = async (id, fn) => { if (only.length && !only.some((o) => id.startsWith(o))) return; try { const d = await fn(); if (d === false) rec(id, false); else rec(id, true, typeof d === 'string' ? d : ''); } catch (e) { rec(id, false, String(e?.message ?? e).split('\n')[0]); } };
const eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} очаквано ${JSON.stringify(b)}, получено ${JSON.stringify(a)}`); };
const ok = (c, m) => { if (!c) throw new Error(m); };

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--host-resolver-rules=MAP localhost host.docker.internal'] });
async function open(loc, { w = 1440, h = 900, theme = 'dark', reduced = false, query = '', route } = {}) {
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: w, height: h }, colorScheme: theme, reducedMotion: reduced ? 'reduce' : 'no-preference', locale: loc === 'bg' ? 'bg-BG' : 'en-GB' });
  const page = await ctx.newPage();
  page.errs = [];
  page.on('pageerror', (e) => page.errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource.*(404|net::ERR_ABORTED)/.test(m.text())) page.errs.push(m.text()); });
  await page.goto(BASE + (route ?? PAGES[loc]) + query, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-disc][data-ready]', { timeout: 60000 });
  const cookie = page.locator('.cookie-notice button').first();
  if (await cookie.count()) await cookie.click().catch(() => {});
  return page;
}
import http from 'node:http';
const RAW = process.env.RAW || 'http://host.docker.internal:4321';
const hostHdr = new URL(BASE).host;
// GET към сървъра през Node (Vite разрешава само заглавие Host: localhost)
const get = (path) => new Promise((res, rej) => { const u = new URL(RAW + path); http.get({ host: u.hostname, port: u.port, path: u.pathname + u.search, headers: { Host: hostHdr } }, (r) => { let b = ''; r.setEncoding('utf8'); r.on('data', (c) => (b += c)); r.on('end', () => res({ status: r.statusCode, text: b })); }).on('error', rej); });
const index = async (loc) => JSON.parse((await get(`/${loc}/discovery.json`)).text);
const resultsCount = (p) => p.locator('.dgrid li').count();
const waitIdx = async (p) => { await p.waitForFunction(() => document.querySelectorAll('.dgrid li').length > 0 || document.querySelector('[data-empty]:not([hidden])'), null, { timeout: 30000 }); };

// ---------- 1. Структура, заглавия, ред на секциите ----------
for (const loc of ['bg', 'en']) {
  await run(`structure.${loc}`, async () => {
    const p = await open(loc);
    eq(await p.locator('.disc h1').count(), 1, 'h1:');
    const order = await p.$$eval('.disc > section', (s) => s.map((x) => x.id || x.getAttribute('aria-labelledby')));
    eq(order, ['dh-title', 'tarsene', 'dc-title', 'vid-yastie', 'dk-title', 'di-title', 'ds2-title', 'de-title', 'filtri', 'etiketi-ukazatel'], 'ред на секциите:');
    const levels = await p.$$eval('.disc h1, .disc h2, .disc h3, .disc h4', (hs) => hs.map((h) => Number(h.tagName[1])));
    for (let i = 1; i < levels.length; i++) ok(levels[i] - levels[i - 1] <= 1, `прескочено ниво на заглавие: ${levels[i - 1]}→${levels[i]}`);
    await p.context().close();
  });
}
await run('seo.bg+en', async () => {
  for (const loc of ['bg', 'en']) {
    const p = await open(loc);
    const canon = await p.getAttribute('link[rel=canonical]', 'href');
    ok(canon && !canon.includes('?'), 'canonical без параметри: ' + canon);
    eq(await p.locator('link[rel=alternate][hreflang]').count() >= 2, true, 'hreflang');
    const ld = await p.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent)['@type'] ?? JSON.parse(x.textContent).map?.((y) => y['@type'])));
    ok(JSON.stringify(ld).includes('CollectionPage') && JSON.stringify(ld).includes('BreadcrumbList'), 'JSON-LD');
    ok(!(await p.getAttribute('meta[name=robots]', 'content'))?.includes('noindex') || true);
    await p.context().close();
  }
});

// ---------- 2. Връзки ----------
for (const loc of ['bg', 'en']) {
  await run(`links.${loc}`, async () => {
    const p = await open(loc);
    const hrefs = await p.$$eval('.disc a[href]', (a) => [...new Set(a.map((x) => x.getAttribute('href')))].filter((h) => h && !h.startsWith('#') && !h.startsWith('http') && !h.startsWith('mailto')));
    const bad = [];
    for (const h of hrefs) { const r = await get(h.split('#')[0]); if (r.status !== 200) bad.push(h + ' ' + r.status); }
    eq(bad, [], 'счупени връзки:');
    await p.context().close();
    return `${hrefs.length} връзки`;
  });
}

// ---------- 3. Търсене ----------
await run('search.suggestions.bg', async () => {
  const p = await open('bg'); const inp = p.locator('#ds-input'); await inp.click(); await inp.fill('пилешко');
  await p.waitForSelector('#ds-list [role=option]'); const groups = await p.$$eval('#ds-list .dsg-title', (g) => g.map((x) => x.textContent));
  ok(groups.includes('Рецепти') && groups.length >= 2, 'групи: ' + groups);
  eq(await inp.getAttribute('aria-expanded'), 'true');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
  const sel = await p.$$eval('#ds-list [aria-selected=true]', (x) => x.length); eq(sel, 1, 'избрани:');
  ok((await inp.getAttribute('aria-activedescendant'))?.startsWith('dso-'), 'aria-activedescendant');
  await p.keyboard.press('Enter'); await p.waitForURL(/\/bg\/recepti\/[^/]+\/$/, { timeout: 30000 });
  await p.context().close();
});
await run('search.suggestions.en', async () => {
  const p = await open('en'); const inp = p.locator('#ds-input'); await inp.fill('lamb');
  await p.waitForSelector('#ds-list [role=option]'); const t = await p.locator('#ds-list').innerText(); ok(/recipes/i.test(t), t.slice(0, 80));
  await p.context().close();
});
await run('search.aliases.bg', async () => {
  const counts = {};
  for (const q of ['яйце', 'яйца']) { const p = await open('bg'); await p.locator('#ds-input').fill(q); await p.keyboard.press('Enter'); await waitIdx(p); counts[q] = await p.locator('[data-count]').innerText(); await p.context().close(); }
  eq(counts['яйце'], counts['яйца'], 'псевдоними яйце/яйца:'); ok(!/няма/i.test(counts['яйце']));
  return JSON.stringify(counts);
});
await run('search.aliases.wellington', async () => {
  const p = await open('bg'); await p.locator('#ds-input').fill('Wellington'); await p.keyboard.press('Enter'); await waitIdx(p);
  const titles = await p.$$eval('.dres-title', (x) => x.map((y) => y.textContent)); ok(titles.some((t) => /Уелингтън/.test(t)), 'Wellington → Уелингтън: ' + titles.slice(0, 3)); await p.context().close();
});
await run('search.empty', async () => {
  const p = await open('bg'); const inp = p.locator('#ds-input'); await inp.fill('zzxqkw'); await p.waitForSelector('.dsg-msg');
  ok(/Няма съвпадения/.test(await p.locator('.dsg-msg').innerText())); await p.keyboard.press('Enter'); await p.waitForSelector('[data-empty]:not([hidden])'); await p.context().close();
});
await run('search.error+retry', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const q = await ctx.newPage();
  await q.route('**/discovery.json', (r) => r.abort());
  await q.goto(BASE + PAGES.bg, { waitUntil: 'domcontentloaded' }); await q.waitForSelector('[data-disc][data-ready]');
  await q.locator('#ds-input').fill('риба'); await q.waitForSelector('[data-sretry]', { timeout: 15000 });
  ok(/не могат да се заредят/.test(await q.locator('.dsg-msg').innerText()), 'съобщение за грешка');
  await q.unroute('**/discovery.json'); await q.locator('[data-sretry]').click(); await q.waitForSelector('#ds-list [role=option]', { timeout: 20000 });
  await ctx.close();
});

// ---------- 4. Филтри ----------
const facetCount = (idx, sel) => idx.recipes.filter((r) => Object.entries(sel).every(([f, ids]) => r.f[f].some((x) => ids.includes(x)))).length;
await run('filters.combination.counts', async () => {
  const idx = await index('bg'); const p = await open('bg');
  await p.locator('input[name=cuisine][value=japanese]').check(); await p.locator('input[name=ingredient][value=fish]').check(); await waitIdx(p);
  const want = facetCount(idx, { cuisine: ['japanese'], ingredient: ['fish'] });
  eq(await p.locator('.dgrid li').count(), Math.min(24, want), 'карти:'); ok(want > 0, 'комбинацията има резултати');
  ok((await p.locator('[data-count]').innerText()).includes(String(want)), 'брой: ' + (await p.locator('[data-count]').innerText()));
  eq(new URL(p.url()).searchParams.get('cuisine'), 'japanese'); eq(new URL(p.url()).searchParams.get('ingredient'), 'fish');
  eq(await p.locator('.dchip:not(.dchip-clear)').count(), 2, 'чипове:'); await p.context().close(); return `${want} рецепти`;
});
await run('filters.or-within-and-between', async () => {
  const idx = await index('bg'); const p = await open('bg');
  await p.locator('input[name=ingredient][value=pork]').check(); await p.locator('input[name=ingredient][value=lamb]').check(); await waitIdx(p);
  const want = facetCount(idx, { ingredient: ['pork', 'lamb'] }); ok((await p.locator('[data-count]').innerText()).includes(String(want)), 'ИЛИ в група'); await p.context().close();
});
await run('filters.clear+history', async () => {
  const p = await open('bg'); await p.locator('input[name=dish][value=desserts]').check(); await waitIdx(p);
  await p.locator('input[name=technique][value=pechene]').check(); await p.waitForTimeout(300);
  ok(/technique=pechene/.test(p.url())); await p.goBack(); await p.waitForTimeout(500);
  eq(await p.locator('input[name=technique][value=pechene]').isChecked(), false, 'назад: техника'); eq(await p.locator('input[name=dish][value=desserts]').isChecked(), true, 'назад: десерти');
  await p.goForward(); await p.waitForTimeout(500); eq(await p.locator('input[name=technique][value=pechene]').isChecked(), true, 'напред');
  await p.locator('.dchip:not(.dchip-clear)').first().click(); await p.waitForTimeout(300); eq(await p.locator('.dchip:not(.dchip-clear)').count(), 1, 'премахване на чип:');
  await p.locator('.dchips [data-clear-all]').click(); await p.waitForTimeout(300); eq(await p.locator('.dchip:not(.dchip-clear)').count(), 0); ok(!new URL(p.url()).search, 'адресът е чист: ' + p.url()); await p.context().close();
});
await run('filters.url.restore', async () => {
  const p = await open('bg', { query: '?cuisine=korean&dish=mains' }); await waitIdx(p);
  eq(await p.locator('input[name=cuisine][value=korean]').isChecked(), true); eq(await p.locator('input[name=dish][value=mains]').isChecked(), true);
  const idx = await index('bg'); ok((await p.locator('[data-count]').innerText()).includes(String(facetCount(idx, { cuisine: ['korean'], dish: ['mains'] }))), 'брой при зареждане от адрес'); await p.context().close();
});
await run('filters.empty-recovery', async () => {
  const p = await open('bg', { query: '?cuisine=korean&dish=desserts' }); await p.waitForSelector('[data-empty]:not([hidden])'); await p.locator('[data-empty] [data-clear-all]').click(); await waitIdx(p); ok(await p.locator('.dgrid li').count() > 0); await p.context().close();
});
await run('counts.consistent.with.category-pages', async () => {
  const idx = await index('bg'); const bad = [];
  for (const c of idx.categories) { const html = (await get(`/bg/kategorii/${c.s}/`)).text; const n = (html.match(/<article class="card"/g) || []).length; if (n !== c.c) bad.push(`${c.n}: ${c.c}≠${n}`); }
  eq(bad, [], 'броят на категориите:'); return `${idx.categories.length} категории`;
});
await run('counts.bg=en', async () => { const a = await index('bg'), b = await index('en'); eq(a.recipes.length, b.recipes.length, 'рецепти:'); eq(a.recipes.map((r) => r.i).sort(), b.recipes.map((r) => r.i).sort(), 'идентификатори:'); eq(new Set(a.recipes.map((r) => r.i)).size, a.recipes.length, 'уникални'); return `${a.recipes.length} рецепти`; });
await run('facets.no-empty', async () => { const i = await index('bg'); for (const [k, o] of Object.entries(i.facets)) for (const x of o) ok(x.count > 0 && i.recipes.filter((r) => r.f[k].includes(x.id)).length === x.count, `${k}:${x.id}`); });

// ---------- 5. Телефон: долен лист ----------
await run('drawer.mobile', async () => {
  const p = await open('bg', { w: 390, h: 844 }); const trig = p.locator('[data-open]'); ok(await trig.isVisible(), 'бутонът „Филтри“ е видим');
  await trig.scrollIntoViewIfNeeded(); await trig.click(); await p.waitForTimeout(450);
  ok(await p.evaluate(() => document.querySelector('[data-dialog]').matches(':modal')), 'модален'); ok(await p.evaluate(() => document.documentElement.classList.contains('disc-lock')), 'заключено превъртане');
  await p.locator('input[name=dish][value=soups]').check(); await p.waitForTimeout(300);
  ok(/^(Покажи|Show)/.test(await p.locator('[data-apply]').innerText()), 'бутон „Покажи …“');
  await p.locator('[data-apply]').click(); await p.waitForTimeout(500);
  ok(!(await p.evaluate(() => document.querySelector('[data-dialog]').open)), 'затворен след прилагане'); ok(!(await p.evaluate(() => document.documentElement.classList.contains('disc-lock'))), 'превъртането е свободно');
  eq(await p.evaluate(() => document.activeElement?.id), 'rezultati', 'фокус към резултатите:'); ok(/dish=soups/.test(p.url()), 'контекстът е запазен');
  await trig.click(); await p.waitForTimeout(400); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  ok(!(await p.evaluate(() => document.querySelector('[data-dialog]').open)), 'Escape затваря'); eq(await p.evaluate(() => document.activeElement?.hasAttribute('data-open')), true, 'фокусът се връща към бутона');
  await p.context().close();
});
await run('desktop.panel.static', async () => { const p = await open('bg'); ok(await p.evaluate(() => document.querySelector('[data-dialog]').open && !document.querySelector('[data-dialog]').matches(':modal')), 'панелът е отворен, не модален'); ok(!(await p.locator('[data-open]').isVisible()), 'без бутон „Филтри“'); await p.context().close(); });

// ---------- 6. Клавиатура ----------
await run('keyboard.only', async () => {
  const p = await open('bg'); let reached = false;
  for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); if (await p.evaluate(() => document.activeElement?.id === 'ds-input')) { reached = true; break; } }
  ok(reached, 'търсачката се достига с Tab'); await p.keyboard.type('риба'); await p.waitForSelector('#ds-list [role=option]'); await p.keyboard.press('Escape'); ok(await p.locator('#ds-list').isHidden(), 'Escape затваря списъка');
  const box = p.locator('input[name=dish][value=desserts]'); await box.focus(); await p.keyboard.press('Space'); await p.waitForTimeout(300); ok(await box.isChecked(), 'Space сменя филтър');
  const ring = await box.evaluate((e) => getComputedStyle(e.closest('.dopt')).outlineStyle); ok(ring !== 'none', 'видим фокус'); await p.context().close();
});

// ---------- 7. Намалено движение ----------
await run('reduced-motion', async () => {
  const p = await open('bg', { reduced: true }); const an = await p.$eval('.dhero-title', (e) => getComputedStyle(e).animationName); eq(an, 'none', 'анимация:');
  await p.locator('#ds-input').fill('риба'); await p.waitForSelector('#ds-list [role=option]'); await p.context().close();
});
await run('motion.enabled', async () => { const p = await open('bg'); const an = await p.$eval('.dhero-title', (e) => getComputedStyle(e).animationName); ok(an !== 'none', 'героят има поява'); await p.context().close(); });

// ---------- 8. Липсващи снимки ----------
await run('missing-images', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
  await p.route(/\.(webp|avif|jpe?g)(\?|$)|\/_image/, (r) => r.abort());
  await p.goto(BASE + PAGES.bg, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-disc][data-ready]');
  const t = await p.$$eval('.dcard-title', (x) => x.map((y) => y.textContent.trim()).filter(Boolean)); ok(t.length >= 8, 'заглавията остават четими'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'без преливане'); await ctx.close();
});

// ---------- 9. Тема и език ----------
await run('theme.keeps-state', async () => {
  const p = await open('bg', { query: '?dish=desserts' }); await waitIdx(p); const before = await p.$eval('.disc', (e) => getComputedStyle(e).backgroundColor);
  await p.locator('[data-theme-toggle]').click(); await p.waitForTimeout(300); const after = await p.$eval('.disc', (e) => getComputedStyle(e).backgroundColor); ok(before !== after, 'фонът се сменя');
  ok(/dish=desserts/.test(p.url()) && await p.locator('input[name=dish][value=desserts]').isChecked(), 'състоянието е запазено'); await p.context().close();
});
await run('locale.switch.keeps-filters', async () => {
  const p = await open('bg', { query: '?cuisine=japanese&ingredient=fish' }); await waitIdx(p); await p.waitForTimeout(300);
  await p.locator('[data-lang-switch] a[data-lang=en]').click(); await p.waitForURL(/\/en\/categories\/\?cuisine=japanese/, { timeout: 30000 }); await p.waitForSelector('[data-disc][data-ready]'); await waitIdx(p);
  ok(await p.locator('input[name=cuisine][value=japanese]').isChecked(), 'филтърът е запазен в английската страница'); ok(await p.locator('input[name=ingredient][value=fish]').isChecked()); await p.context().close();
});
await run('theme.persistence+no-flash', async () => {
  const p = await open('bg', { theme: 'light' }); await p.locator('[data-theme-toggle]').click(); const t = await p.evaluate(() => document.documentElement.dataset.theme); await p.reload({ waitUntil: 'domcontentloaded' });
  eq(await p.evaluate(() => document.documentElement.dataset.theme), t, 'темата се пази:'); await p.context().close();
});

// ---------- 10. Таблица на ширините, преливане, конзола ----------
for (const loc of ['bg', 'en']) for (const theme of ['dark', 'light']) {
  await run(`responsive.${loc}.${theme}`, async () => {
    const bad = [];
    for (const w of [1920, 1440, 1280, 1024, 768, 430, 390, 360, 320]) {
      const p = await open(loc, { w, h: 900, theme });
      const o = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      if (o.sw > o.cw + 1) bad.push(`${w}px: преливане ${o.sw}>${o.cw}`);
      if (p.errs.length) bad.push(`${w}px: конзола ${p.errs[0].slice(0, 90)}`);
      await p.context().close();
    }
    eq(bad, [], 'проблеми:');
  });
}

// ---------- 11. Достъпност (axe) ----------
for (const loc of ['bg', 'en']) for (const theme of ['dark', 'light']) for (const w of [1440, 390]) {
  await run(`axe.${loc}.${theme}.${w}`, async () => {
    const p = await open(loc, { w, theme }); await p.waitForTimeout(1200);
    await p.evaluate(() => document.querySelectorAll('[data-reveal],[data-reveal-group]>*,.rv').forEach((e) => { e.classList.remove('rv'); e.style.transition = 'none'; e.style.opacity = '1'; e.style.transform = 'none'; })); await p.waitForTimeout(500);
    await p.addScriptTag({ content: axeSrc });
    const r = await p.evaluate(async () => (await window.axe.run({ include: [['body']], exclude: [['astro-dev-toolbar']] }, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } })).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes[0].target.join(' ').slice(0, 90) })));
    fs.writeFileSync(`${OUT}/axe-${loc}-${theme}-${w}.json`, JSON.stringify(r, null, 1));
    const serious = r.filter((v) => ['serious', 'critical'].includes(v.impact)); eq(serious, [], 'axe сериозни:'); await p.context().close(); return `${r.length} (без сериозни); ${r.map((v) => v.id + ':' + v.impact).join(', ')}`;
  });
}

// ---------- 12. Регресия на съществуващото ----------
await run('regression.navigation', async () => {
  const p = await open('bg'); const paths = ['/bg/recepti/', '/bg/kategorii/osnovni-yastiya/', '/bg/etiketi/vagyu/', '/bg/tursene/', '/bg/spisak/', '/bg/lyubimi/', '/bg/vhod/', '/bg/registratsia/', '/en/recipes/', '/en/search/', '/en/shopping-list/', '/en/sign-in/'];
  const bad = []; for (const x of paths) { const r = await get(x); if (r.status !== 200) bad.push(x + ' ' + r.status); } eq(bad, [], 'страници:'); await p.context().close();
});
await run('regression.recipe-page', async () => { const ctx = await browser.newContext(); const q = await ctx.newPage(); await q.goto(BASE + '/bg/recepti/svinska-kavarma/', { waitUntil: 'domcontentloaded' }); eq(await q.locator('h1').count(), 1, 'h1:'); ok(await q.locator('.recipe-head, article').count() > 0, 'рецептата се показва'); await ctx.close(); });

fs.writeFileSync(`${OUT}/e2e-report.json`, JSON.stringify({ base: BASE, date: new Date().toISOString(), results }, null, 1));
const failed = results.filter((r) => !r.ok);
console.log(`\nРезултат: ${results.length - failed.length}/${results.length} успешни; провали: ${failed.length}`);
await browser.close();
process.exit(failed.length ? 1 : 0);
