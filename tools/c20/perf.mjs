// Производителност на сглобен сайт: node perf.mjs <папка dist> [--json изход.json] [--before преди.json] [--runs 3]; обвивка: bash tools/c20/perf.sh
// Телефон 390×844, процесор ×4 по-бавен, връзка 1,6 Mbit/s и 150 ms (както „бавно 4G“ в Lighthouse), празен кеш. Медиана от N отваряния.
// Числата са за сравнение на две сборки на същата машина – не са измерване на живия сайт (няма Caddy, HTTP/2 и Cloudflare).
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf(`--${n}`); return i < 0 ? d : a[i + 1]; };
const dist = a[0], runs = Number(opt('runs', 3)), PORT = 8099; if (!dist || !fs.existsSync(path.join(dist, 'bg/index.html'))) { console.error('Няма сглобен сайт: node perf.mjs <папка dist>'); process.exit(2); }
const before = opt('before') ? JSON.parse(fs.readFileSync(opt('before'), 'utf8')) : null;
// „Дълга рецепта“: същата като в „преди“, иначе тази с най-голяма страница
const size = (s) => { try { return fs.statSync(path.join(dist, 'bg/recepti', s, 'index.html')).size; } catch { return 0; } };
const long = [before?.long, ...fs.readdirSync(path.join(dist, 'bg/recepti')).filter((s) => size(s)).sort((x, y) => size(y) - size(x))].find((s) => s && size(s));
const PAGES = { 'начална': '/bg/', 'каталог': '/bg/recepti/', 'дълга рецепта': `/bg/recepti/${long}/` };
const srv = spawn(process.execPath, [new URL('serve.mjs', import.meta.url).pathname, dist, String(PORT)], { stdio: 'inherit' }); await new Promise((r) => setTimeout(r, 700));
const mid = (l) => [...l].sort((x, y) => x - y)[Math.floor(l.length / 2)], browser = await chromium.launch(), out = {};
async function once(url) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'bg-BG', serviceWorkers: 'block' }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const got = []; page.on('response', (r) => got.push((async () => { try { const b = await r.body(), type = r.request().resourceType(); return { type, raw: b.length, sent: ['image', 'font', 'media'].includes(type) ? b.length : zlib.gzipSync(b).length }; } catch { return null; } })()));
  await page.addInitScript(() => {
    globalThis.__p = { lcp: 0, cls: 0, inp: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) __p.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) __p.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) __p.inp = Math.max(__p.inp, e.duration); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  });
  await page.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'load', timeout: 90_000 }); await page.waitForTimeout(1500); const load = await page.evaluate(() => ({ lcp: __p.lcp, dom: document.querySelectorAll('*').length }));
  // реакция: истински докосвания на бутони, които не водят другаде (меню, тема, порции)
  const spots = await page.evaluate(() => [...document.querySelectorAll('button')].map((b) => [b, b.getBoundingClientRect()]).filter(([b, r]) => r.height >= 20 && r.top >= 0 && r.bottom <= 800 && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))).slice(0, 4).map(([, r]) => [r.x + r.width / 2, r.y + r.height / 2]));
  for (const [x, y] of spots) { await page.touchscreen.tap(x, y); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
  await page.evaluate(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 6000); y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } }); const p = await page.evaluate(() => __p);
  const all = (await Promise.all(got)).filter(Boolean), sum = (f, k) => all.filter(f).reduce((s, x) => s + x[k], 0); await ctx.close();
  return { заявки: all.length, 'JS KB': sum((x) => x.type === 'script', 'raw') / 1024, 'JS gzip KB': sum((x) => x.type === 'script', 'sent') / 1024, 'HTML gzip KB': sum((x) => x.type === 'document', 'sent') / 1024, 'CSS gzip KB': sum((x) => x.type === 'stylesheet', 'sent') / 1024, 'общо KB': sum(() => true, 'sent') / 1024, 'LCP ms': load.lcp, CLS: p.cls, 'реакция ms': p.inp, 'елементи': load.dom, докосвания: spots.length };
}
try {
  for (const [name, url] of Object.entries(PAGES)) { const l = []; for (let i = 0; i < runs; i++) l.push(await once(url)); out[name] = Object.fromEntries(Object.keys(l[0]).map((k) => [k, Math.round(mid(l.map((x) => x[k])) * (k === 'CLS' ? 1000 : 10)) / (k === 'CLS' ? 1000 : 10)])); }
} finally { await browser.close(); srv.kill(); }
for (const [name, m] of Object.entries(out)) { console.log(`\n${name}  ${PAGES[name]}`); for (const [k, v] of Object.entries(m)) { const b = before?.pages?.[name]?.[k]; console.log(`  ${k.padEnd(14)} ${String(v).padStart(9)}${b === undefined ? '' : `   преди ${b}  (${v - b >= 0 ? '+' : ''}${Math.round((v - b) * 1000) / 1000})`}`); } }
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ utc: new Date().toISOString(), runs, long, pages: out }, null, 1));
