// Браузърен тест (Playwright/Chromium) върху СГЛОБЕНА версия: зареденият адрес на снимка → отваряне директно → знак в пикселите (метаданни + контролна сума ≠ оригинал).
// Употреба (в образа recipes-qa): node e2e.mjs <dist> <sources.json> <out-dir>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { chromium } from 'playwright-core';

const [, , DIST, SRC, OUT] = process.argv;
fs.mkdirSync(OUT, { recursive: true });
const sources = new Set(JSON.parse(fs.readFileSync(SRC, 'utf8')));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(DIST, p); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const BASE = `http://127.0.0.1:${server.address().port}`;
const results = [];
const ok = (c, m) => { results.push({ ok: !!c, m }); console.log((c ? '  ✔ ' : '  ✘ ') + m); };

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
// проверка на един адрес „директно“, без страницата
async function checkDirect(ctx, url, label) {
  { const x = new URL(url); if (x.origin !== BASE) url = BASE + x.pathname + x.search; } // абсолютните адреси от JSON-LD/OG сочат към живия сайт – тестът НИКОГА не го заявява
  if (/^\/(brand|fonts)\/|^\/(favicon|icon-|apple-touch)/.test(new URL(url).pathname)) { ok(true, `${label}: ${path.basename(new URL(url).pathname)} · фирмен елемент (марка/икона), не е снимка на ястие`); return Buffer.alloc(0); }
  const r = await ctx.request.get(url);
  const buf = await r.body();
  const txt = buf.toString('latin1');
  const m = /acs:watermarkVersion="([^"]+)"/.exec(txt), a = /acs:watermarkApplied="([^"]+)"/.exec(txt);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  ok(r.ok() && m?.[1] === 'wm-v1' && a?.[1] === 'true' && !sources.has(sha), `${label}: ${path.basename(new URL(url).pathname)} · знак ${m?.[1]}/${a?.[1]} · не е оригинал · HTTP ${r.status()} ${buf.length} B · ${new URL(url).pathname}`);
  return buf;
}
const urlsOf = async (page) => page.evaluate(() => {
  const out = new Set(), add = (u) => { if (u && !u.startsWith('data:')) out.add(new URL(u, location.href).href); };
  document.querySelectorAll('img').forEach((i) => { if (!i.classList.contains('lqip')) { add(i.currentSrc); add(i.src); (i.srcset || '').split(',').forEach((s) => add(s.trim().split(/\s+/)[0])); } });
  document.querySelectorAll('source').forEach((s) => (s.srcset || '').split(',').forEach((x) => add(x.trim().split(/\s+/)[0])));
  document.querySelectorAll('[data-avif],[data-webp]').forEach((e) => ['avif', 'webp'].forEach((k) => (e.dataset[k] || '').split(',').forEach((x) => add(x.trim().split(/\s+/)[0]))));
  document.querySelectorAll('meta[property="og:image"],meta[name="twitter:image"]').forEach((m) => add(m.content));
  document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { for (const m of s.textContent.matchAll(/https?:[^"\\]+\.(?:webp|avif|jpe?g|png)/g)) add(m[0]); });
  return [...out];
});
const listing = (dir) => fs.existsSync(path.join(DIST, dir)) ? fs.readdirSync(path.join(DIST, dir)).filter((d) => fs.existsSync(path.join(DIST, dir, d, 'index.html'))) : [];
const bgSlugs = listing('bg/recepti'), enSlugs = listing('en/recipes');
ok(bgSlugs.length > 0 && enSlugs.length > 0, `страници: ${bgSlugs.length} BG и ${enSlugs.length} EN рецепти`);
const slug = bgSlugs[0];
const shots = [];
for (const [name, vp, path0] of [['bg-desktop', { width: 1440, height: 900 }, '/bg/'], ['bg-mobile', { width: 390, height: 844 }, '/bg/'], ['bg-recipe-desktop', { width: 1440, height: 900 }, `/bg/recepti/${slug}/`], ['bg-recipe-mobile', { width: 390, height: 844 }, `/bg/recepti/${slug}/`], ['en-recipe-desktop', { width: 1440, height: 900 }, `/en/recipes/${enSlugs.includes(slug) ? slug : enSlugs[0]}/`]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: name.includes('mobile') ? 2 : 1 });
  const page = await ctx.newPage();
  await page.goto(BASE + path0, { waitUntil: 'networkidle' });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } window.scrollTo(0, 0); });
  await page.waitForTimeout(500);
  const urls = await urlsOf(page);
  const imgs = urls.filter((u) => /\.(webp|avif|jpe?g)(\?|$)/.test(u));
  ok(imgs.length > 0, `${name}: намерени адреси на снимки: ${imgs.length}`);
  for (const u of imgs) await checkDirect(ctx, u, name);
  // alt текстовете и размерите са запазени
  const bad = await page.evaluate(() => [...document.querySelectorAll('img:not(.lqip)')].filter((i) => i.getAttribute('alt') === null || !i.getAttribute('width') || !i.getAttribute('height')).length);
  ok(bad === 0, `${name}: всички <img> имат alt, width и height`);
  if (name === 'bg-recipe-desktop') {
    // лайтбокс: клик върху героя → зареденото изображение също е със знак
    const link = await page.$('a[data-lightbox]');
    if (link) { await link.click(); await page.waitForTimeout(800); const lu = await page.evaluate(() => { const i = document.querySelector('dialog img, [role=dialog] img, .lightbox img'); return i ? i.currentSrc || i.src : null; }); ok(!lu || /_astro/.test(lu), `лайтбокс: ${lu ? 'зареден ' + path.basename(lu) : 'не е открит елемент (пропуснато)'}`); if (lu) await checkDirect(ctx, lu, 'лайтбокс'); await page.keyboard.press('Escape'); }
    // директна снимка за „екранна снимка“: първият герой на 1:1
    const hero = imgs.find((u) => /^\/_astro\/.*\.webp$/.test(new URL(u).pathname)) ?? imgs.find((u) => /^\/_astro\//.test(new URL(u).pathname));
    const dp = await ctx.newPage();
    const buf = await checkDirect(ctx, hero, 'екранна снимка (директен адрес)');
    fs.writeFileSync(path.join(OUT, 'direct-image' + path.extname(new URL(hero).pathname)), buf);
    await dp.goto(hero); await dp.waitForTimeout(500);
    const dims = await dp.evaluate(() => ({ w: document.images[0]?.naturalWidth, h: document.images[0]?.naturalHeight }));
    await dp.setViewportSize({ width: dims.w || 1200, height: dims.h || 800 }); await dp.waitForTimeout(300);
    await dp.screenshot({ path: path.join(OUT, 'screenshot-direct.png') });
    shots.push('screenshot-direct.png');
  }
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  await ctx.close();
}
// OG / Twitter на началната и на рецептата – отделни производни
{
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  for (const p of ['/bg/', `/bg/recepti/${slug}/`]) {
    await page.goto(BASE + p);
    const og = await page.$eval('meta[property="og:image"]', (m) => m.content), tw = await page.$eval('meta[name="twitter:image"]', (m) => m.content);
    ok(og === tw, `${p}: og:image = twitter:image`);
    const local = new URL(og).pathname;
    if (/_astro/.test(local)) await checkDirect(ctx, BASE + local, `OG ${p}`); else ok(true, `${p}: OG е марка (${local}), не снимка на ястие`);
  }
  await ctx.close();
}
await browser.close(); server.close();
const failed = results.filter((r) => !r.ok);
fs.writeFileSync(path.join(OUT, 'e2e-result.json'), JSON.stringify({ total: results.length, failed: failed.length, results }, null, 1));
console.log(`\nE2E: ${results.length - failed.length}/${results.length} проверки са успешни`);
process.exit(failed.length ? 1 : 0);
