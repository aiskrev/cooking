// Снимки и кратки записи за доклада, от локалния преглед (tools/c20/local.sh). Само емулиран браузър, без истински телефон.
import { chromium } from 'playwright'; import fs from 'node:fs';
const BASE = process.env.BASE ?? 'http://localhost:8080', OUT = '/out';
const PAGES = { '01-home': '/bg/', '02-pantry': '/bg/kakvo-imam/', '03-menu': '/bg/sedmichno-menyu/', '04-list': '/bg/spisak/', '05-search': '/bg/tursene/?q=' + encodeURIComponent('без мляко до 30 минути'), '06-world': '/bg/karta-na-sveta/', '07-bulgaria': '/bg/karta-na-balgariya/', '08-season': '/bg/sezonen-kalendar/', '09-plan': '/bg/plan-za-gotvene/', '10-diary': '/bg/dnevnik/', '11-products': '/bg/produkti/', '12-recipe': '/bg/recepti/banitsa-sas-sirene/', '13-en-home': '/en/' };
const SIZES = { phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, desktop: { viewport: { width: 1366, height: 900 } } };
const browser = await chromium.launch(), report = [];
const consent = () => { try { localStorage.setItem('cookie-notice-v2', new Date().toISOString().slice(0, 10)); } catch {} };
for (const [size, o] of Object.entries(SIZES)) for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ ...o, colorScheme: theme, locale: 'bg-BG' }); await ctx.addInitScript(consent); const p = await ctx.newPage();
  for (const [n, u] of Object.entries(PAGES)) {
    if (theme === 'dark' && !['01-home', '04-list', '12-recipe'].includes(n)) continue;
    const errs = []; const h = (e) => errs.push(String(e)); p.on('pageerror', h);
    const r = await p.goto(BASE + u, { waitUntil: 'load' }); await p.waitForTimeout(900);
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await p.screenshot({ path: `${OUT}/${n}-${size}-${theme}.png` }); p.off('pageerror', h);
    report.push({ n, size, theme, status: r.status(), overflow: wide, errors: errs.length });
  }
  await ctx.close();
}
const flows = {
  search: async (p) => { await p.goto(BASE + '/bg/tursene/'); await p.fill('#q', 'бърза вечеря без яйца'); await p.press('#q', 'Enter'); await p.waitForTimeout(3000); await p.mouse.wheel(0, 700); await p.waitForTimeout(1500); },
  surprise: async (p) => { await p.goto(BASE + '/bg/'); const b = p.locator('[data-surprise-open] button').first(); await b.scrollIntoViewIfNeeded(); await p.waitForTimeout(800); await b.click(); await p.waitForTimeout(1200); const go = p.locator('dialog.surprise[open] button.btn').filter({ hasNotText: 'Затвори' }).first(); await go.click().catch(() => {}); await p.waitForTimeout(3000); },
  cook: async (p) => { await p.goto(BASE + '/bg/recepti/banitsa-sas-sirene/'); await p.waitForTimeout(800); await p.getByRole('button', { name: /готв/i }).first().click(); await p.waitForTimeout(1500); for (let i = 0; i < 3; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1200); } },
};
for (const [size, o] of Object.entries(SIZES)) for (const [n, fn] of Object.entries(flows)) {
  const ctx = await browser.newContext({ ...o, locale: 'bg-BG', recordVideo: { dir: `${OUT}/v`, size: o.viewport } }); await ctx.addInitScript(consent); const p = await ctx.newPage(); let err = '';
  try { await fn(p); await p.screenshot({ path: `${OUT}/flow-${n}-${size}-end.png` }); } catch (e) { err = String(e.message).slice(0, 200); }
  const v = p.video(); await ctx.close(); await v.saveAs(`${OUT}/flow-${n}-${size}.webm`); report.push({ flow: n, size, error: err });
}
fs.rmSync(`${OUT}/v`, { recursive: true, force: true }); await browser.close(); fs.writeFileSync(`${OUT}/tour.json`, JSON.stringify(report, null, 1));
const bad = report.filter((r) => r.error || r.errors || r.overflow > 0 || (r.status && r.status !== 200)); console.log(report.length, 'записа;', bad.length, 'с проблем'); for (const b of bad) console.log(JSON.stringify(b));
