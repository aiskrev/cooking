// Общи помощници за сценариите. const t = await start('име'); await t.step('…', async () => {…}); await t.end();
import { chromium, firefox, webkit } from 'playwright'; import fs from 'node:fs';
export const BASE = process.env.BASE ?? 'http://localhost:8080', OUT = process.env.OUT ?? '/tmp', BROWSER = process.env.BROWSER ?? 'chromium';
export const ok = (v, m) => { if (!v) throw new Error(m ?? 'очаквано вярно'); };
export const eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} очаквано ${JSON.stringify(b)}, получено ${JSON.stringify(a)}`); };
export async function start(name, { dir, ...ctx } = {}) {
  const type = { chromium, firefox, webkit }[BROWSER];
  let page, context;
  const errors = [], results = []; let shooting = false; // WebKit: Playwright слага собствен стил за снимката, а CSP на сайта го отказва
  // постоянен профил: „затвори и отвори браузъра“ = t.reopen()
  const profile = dir ?? fs.mkdtempSync('/tmp/p-');
  const open = async () => { const c = await type.launchPersistentContext(profile, { viewport: { width: 1280, height: 900 }, locale: 'bg-BG', timezoneId: 'Europe/Sofia', ...ctx }); c.setDefaultTimeout(BROWSER === 'webkit' ? 45000 : 20000); c.on('weberror', (e) => errors.push(String(e.error()))); c.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|404/.test(m.text()) && !(shooting && /Refused to apply a stylesheet/.test(m.text()))) errors.push(`${new URL(page?.url() ?? 'about:blank').pathname}: ${m.text()}`); }); await c.addInitScript(() => { try { localStorage.getItem('cookie-notice-v2') ?? localStorage.setItem('cookie-notice-v2', new Date().toISOString().slice(0, 10)); } catch {} }); return c; };
  context = await open(); page = context.pages()[0] ?? await context.newPage();
  const t = {
    get page() { return page; }, set page(p) { page = p; }, get context() { return context; }, errors,
    go: (u) => page.goto(BASE + u, { waitUntil: 'load' }),
    async reopen() { await context.close(); context = await open(); page = context.pages()[0] ?? await context.newPage(); return page; },
    async shot(n, o = {}) { shooting = true; try { await page.screenshot({ path: `${OUT}/${BROWSER}-${n}.png`, ...o }); await page.waitForTimeout(150); } finally { shooting = false; } },
    async step(title, fn) { const s = Date.now(); try { await fn(); results.push({ title, status: 'PASS', ms: Date.now() - s }); console.log(`PASS  ${title}`); } catch (e) { results.push({ title, status: 'FAIL', ms: Date.now() - s, error: String(e.message ?? e).slice(0, 600) }); console.log(`FAIL  ${title}\n      ${String(e.message ?? e).split('\n').slice(0, 6).join('\n      ')}`); await t.shot(`fail-${results.length}`).catch(() => {}); } },
    async end() { if (errors.length) { results.push({ title: 'без грешки в конзолата', status: 'FAIL', error: errors.slice(0, 5).join(' | ') }); console.log('FAIL  грешки в конзолата:', errors.slice(0, 5)); } await context.close(); fs.writeFileSync(`${OUT}/${BROWSER}-${name}.json`, JSON.stringify({ name, browser: BROWSER, utc: new Date().toISOString(), results }, null, 1)); const bad = results.filter((r) => r.status !== 'PASS').length; console.log(`${name} (${BROWSER}): ${results.length - bad}/${results.length}`); process.exit(bad ? 1 : 0); },
  };
  return t;
}
