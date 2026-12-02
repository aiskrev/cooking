// Екранни снимки: матрица от ширини × език × тема (цяла страница) + състояния на новата страница.  TAG=before|after BASE=… STATES=1
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:4321', TAG = process.env.TAG || 'after', OUT = `/out/shots/${TAG}`;
fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '1920,1440,1280,1024,768,430,390,360,320').split(',').map(Number);
const PATH = { bg: '/bg/kategorii/', en: '/en/categories/' };
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--host-resolver-rules=MAP localhost host.docker.internal'] });
const settle = async (p) => {
  await p.evaluate(async () => { document.querySelectorAll('.rv').forEach((e) => { e.classList.remove('rv'); }); document.querySelectorAll('[data-reveal],[data-reveal-group]>*').forEach((e) => { e.style.transition = 'none'; e.style.opacity = '1'; e.style.transform = 'none'; });
    document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }); const h = document.body.scrollHeight; for (let y = 0; y < h; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } window.scrollTo(0, 0); });
  await p.waitForTimeout(1200);
};
const open = async (loc, w, theme, extra = {}) => { const c = await b.newContext({ viewport: { width: w, height: extra.h || 900 }, colorScheme: theme, locale: loc === 'bg' ? 'bg-BG' : 'en-GB', reducedMotion: 'reduce' }); const p = await c.newPage(); await p.goto(BASE + PATH[loc] + (extra.query || ''), { waitUntil: 'networkidle', timeout: 120000 }).catch(() => {}); const ck = p.locator('.cookie-notice button').first(); if (await ck.count()) await ck.click().catch(() => {}); return p; };
for (const loc of ['bg', 'en']) for (const theme of ['dark', 'light']) for (const w of WIDTHS) {
  const p = await open(loc, w, theme); if (TAG === 'after') { await p.waitForSelector('[data-ready]', { timeout: 60000 }); }
  await settle(p); await p.screenshot({ path: `${OUT}/${loc}-${theme}-${w}.png`, fullPage: true }); await p.context().close(); console.log('shot', loc, theme, w);
}
if (process.env.STATES) {
  const S = `${OUT}/states`; fs.mkdirSync(S, { recursive: true });
  for (const loc of ['bg', 'en']) {
    const p = await open(loc, 1440, 'dark'); await p.waitForSelector('[data-ready]'); await p.locator('#ds-input').fill(loc === 'bg' ? 'пилешко' : 'lamb'); await p.waitForSelector('#ds-list [role=option]'); await p.keyboard.press('ArrowDown'); await p.locator('#tarsene').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${S}/${loc}-autocomplete.png` });
    await p.keyboard.press('Escape'); await p.locator('#ds-input').fill(''); await p.locator('input[name=cuisine][value=japanese]').check(); await p.locator('input[name=ingredient][value=fish]').check(); await p.waitForTimeout(600); await p.locator('#filtri').scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await p.screenshot({ path: `${S}/${loc}-active-filters.png` });
    await p.locator('input[name=cuisine][value=korean]').check(); await p.locator('input[name=dish][value=desserts]').check(); await p.waitForTimeout(500); await p.locator('#rezultati').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${S}/${loc}-empty-result.png` });
    await p.context().close();
    const m = await open(loc, 390, 'dark'); await m.waitForSelector('[data-ready]'); await m.locator('[data-open]').scrollIntoViewIfNeeded(); await m.locator('[data-open]').click(); await m.waitForTimeout(600); await m.screenshot({ path: `${S}/${loc}-mobile-drawer.png` }); await m.context().close();
    const t = await open(loc, 1440, 'dark'); await t.waitForSelector('[data-ready]'); await t.locator('[data-alltags] summary').click(); await t.waitForTimeout(500); await t.locator('[data-alltags]').scrollIntoViewIfNeeded(); await t.screenshot({ path: `${S}/${loc}-tag-directory-open.png` });
    await t.locator('.dcard').nth(2).hover(); await t.locator('.dcard').nth(2).scrollIntoViewIfNeeded(); await t.waitForTimeout(700); await t.screenshot({ path: `${S}/${loc}-card-hover.png` });
    await t.keyboard.press('Tab'); for (let i = 0; i < 6; i++) await t.keyboard.press('Tab'); await t.screenshot({ path: `${S}/${loc}-keyboard-focus.png` }); await t.context().close();
  }
}
await b.close();
