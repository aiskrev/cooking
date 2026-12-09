// Строг одит на администрацията v5 в истински браузър (Chromium). Само в изолираната среда от run-v5-audit.sh.
// PHASE=main – всички проверки; PHASE=post – след рестарт на CMS: трайност, повторен вход, кошче.
// Резултат: /out/audit-<PHASE>-run<RUN>.json (id, описание, PASS/FAIL/NOT VERIFIED, подробности).
import fs from 'node:fs';
import { BASE, launch, newPage, login, makePng } from './lib.mjs';

const OUT = process.env.OUT || '/tmp', RUN = process.env.RUN || '1', PHASE = process.env.PHASE || 'main';
const PW = process.env.E2E_ADMIN_PASSWORD;
const seed = JSON.parse(fs.readFileSync(`${OUT}/audit-seed.json`, 'utf8'));
const F = (k) => seed.ids[k];                       // 'audit-a:IMG10' → файл
const label = Object.fromEntries(Object.entries(seed.ids).map(([k, v]) => [v, k.split(':')[1]]));
const L = (arr) => arr.map((f) => label[f] ?? f).join(',');
const R = [];
const t0 = Date.now();
async function T(id, desc, fn) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(id)) return; // само за отстраняване на грешки; пълните прогони са без филтър
  const s = Date.now();
  try {
    const r = await fn();
    const [ok, detail] = Array.isArray(r) ? r : [r, ''];
    const status = ok === true ? 'PASS' : ok === false ? 'FAIL' : String(ok);
    R.push({ id, desc, status, detail: String(detail ?? ''), ms: Date.now() - s });
  } catch (e) { R.push({ id, desc, status: 'FAIL', detail: 'exception: ' + e.message.split('\n')[0], ms: Date.now() - s }); }
  const x = R.at(-1);
  if (x.status === 'FAIL') await globalThis.__page?.screenshot({ path: `${OUT}/audit-run${RUN}-fail-${id}.png` }).catch(() => {});
  console.log(`${x.status === 'PASS' ? '✔' : x.status === 'FAIL' ? '✘' : '•'} ${id} ${desc}${x.detail ? ' — ' + x.detail.slice(0, 160) : ''}`);
}
const shot = (page, name) => page.screenshot({ path: `${OUT}/audit-run${RUN}-${name}.png` }).catch(() => {});
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- помощници към сървъра (през браузъра, със сесията и CSRF токена) ----------
const call = (page, method, url, body) => page.evaluate(async ([m, u, b]) => {
  const csrf = document.querySelector('meta[name=csrf-token]')?.content;
  const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json', ...(csrf ? { 'x-csrf-token': csrf } : {}) }, body: b == null ? undefined : JSON.stringify(b) });
  let data = null; try { data = await r.json(); } catch { /* */ }
  return { status: r.status, data };
}, [method, url, body]);
const order = async (page, slug) => (await call(page, 'GET', `/admin/api/recipes/${slug}/photos`)).data.items.map((i) => i.file);
const recipe = async (page, slug) => (await call(page, 'GET', `/admin/api/recipes/${slug}`)).data;
const translation = async (page, slug) => (await call(page, 'GET', `/admin/api/recipes/${slug}/translation`)).data;
const imgOk = (page, url) => page.evaluate(async (u) => (await fetch(u)).status, url);

// ---------- помощници към интерфейса ----------
const dom = (page) => page.$$eval('.vgal .vcard', (xs) => xs.map((x) => x.dataset.file));
const nums = (page) => page.$$eval('.vgal .vcard .vnum', (xs) => xs.map((x) => x.textContent.trim()));
const card = (page, i) => page.locator('.vgal .vcard').nth(i);
const cardOf = (page, f) => page.locator(`.vgal .vcard[data-file="${f}"]`);
const saved = (page, ms = 8000) => page.waitForFunction(() => document.querySelector('.gal-save')?.dataset.state === 'saved', null, { timeout: ms }).then(() => true, () => false);
const count = (page, n, ms = 6000) => page.waitForFunction((k) => document.querySelectorAll('.vgal .vcard').length === k, n, { timeout: ms }).then(() => true, () => false);
async function open(page, slug) {
  await page.goto(`${BASE}/admin/recipes/${slug}/edit`, { waitUntil: 'load' });
  await page.waitForSelector('.vgal', { timeout: 10000 });
  await page.locator('.vgal').scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
}
const blur = (page) => page.evaluate(() => document.activeElement?.blur());
/** Влачене с мишка от `src` (локатор) до лявата/дясната половина на `dst` (локатор); с превъртане при нужда. */
async function drag(page, src, dst, { side = 'left', release = true, via = null } = {}) {
  await src.scrollIntoViewIfNeeded();
  const a = await src.boundingBox();
  const ax = a.x + a.width / 2, ay = a.y + a.height / 2;
  await page.mouse.move(ax, ay); await page.mouse.down();
  await page.mouse.move(ax + 8, ay - 8); await page.mouse.move(ax + 16, ay - 16);
  const vh = page.viewportSize().height;
  const inView = async () => { const b = await dst.boundingBox(); return b && b.y > 40 && b.y + b.height < vh - 10 ? b : null; };
  let b = await inView();
  for (let k = 0; !b && k < 80; k++) {
    const t = await dst.boundingBox(); const up = !t || t.y < 0;
    await page.mouse.move(ax, up ? 15 : vh - 15); await page.waitForTimeout(40); b = await inView();
  }
  b = b || await dst.boundingBox();
  const tx = b.x + b.width * (side === 'left' ? 0.2 : 0.85), ty = b.y + b.height / 2;
  if (via) await page.mouse.move(via.x, via.y, { steps: 4 });
  await page.mouse.move(tx, ty, { steps: 8 });
  await page.waitForTimeout(60);
  if (release) await page.mouse.up();
}
const moveTo = (arr, f, i) => { const r = arr.filter((x) => x !== f); r.splice(i, 0, f); return r; };
const groupTo = (arr, g, i) => { const gs = arr.filter((x) => g.includes(x)); const r = arr.filter((x) => !g.includes(x)); r.splice(Math.min(i, r.length), 0, ...gs); return r; };
async function check(page, slug, want, what) {
  const d = await dom(page); await saved(page); const s = await order(page, slug);
  const n = await nums(page);
  const okNum = n.every((x, i) => Number(x) === i + 1);
  const ok = same(d, want) && same(s, want) && okNum && new Set(d).size === d.length;
  return [ok, ok ? `${what}: ${L(d)}` : `екран ${L(d)} | сървър ${L(s)} | очаквано ${L(want)} | номера ${okNum}`];
}

const browser = await launch();
const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
// предупреждението „Незапазени промени“ при напускане се приема (иначе навигацията се отказва); броят се записва в доклада
const unloadWarnings = [];
const onDialog = (d) => { if (d.type() === 'beforeunload') { unloadWarnings.push(d.page?.()?.url?.() ?? ''); d.accept().catch(() => {}); } else d.dismiss().catch(() => {}); };
page.on('dialog', onDialog); ctx.on('page', (p) => p.on('dialog', onDialog));
globalThis.__unloadWarnings = unloadWarnings;
try {
  await login(page, { email: process.env.E2E_ADMIN_EMAIL, password: PW });
  if (PHASE === 'post') {
    // ---------- след рестарт на CMS ----------
    const want = JSON.parse(fs.readFileSync(`${OUT}/audit-state-run${RUN}.json`, 'utf8'));
    for (const [slug, o] of Object.entries(want.orders)) await T(`PERSIST-RESTART-${slug}`, `редът на ${slug} е същият след рестарт и нов вход`, async () => { await open(page, slug); const d = await dom(page); return [same(d, o) && same(await order(page, slug), o), L(d)]; });
    await T('PERSIST-RESTART-ROLES', 'заглавна/герой/социална на А са същите след рестарт', async () => { const r = (await recipe(page, 'audit-a')).data; const ok = r.cover === want.roles.cover && (r.hero ?? null) === want.roles.hero && (r.social ?? null) === want.roles.social; return [ok, JSON.stringify({ cover: label[r.cover], hero: label[r.hero], social: label[r.social] })]; });
    await T('TRASH-RESTART', 'кошчето е същото след рестарт; връщане след рестарт', async () => {
      await page.goto(BASE + '/admin/media/trash'); const n = await page.locator('#trash-grid .tcard').count();
      if (n !== want.trash) return [false, `кошче ${n}, очаквано ${want.trash}`];
      if (!n) return ['NOT VERIFIED', 'кошчето е празно – няма какво да се върне'];
      const it = await page.locator('#trash-grid .tcard').first().getAttribute('data-item');
      const r = await call(page, 'POST', '/admin/api/media/trash/restore-bulk', { items: [JSON.parse(it)] });
      return [r.status === 200 && r.data.restored === 1, `върнати ${r.data?.restored}`];
    });
  } else {
    await import('./audit-v5-main.mjs').then((m) => m.run({ T, page, ctx, browser, call, order, recipe, translation, imgOk, dom, nums, card, cardOf, saved, count, open, blur, drag, moveTo, groupTo, check, shot, same, F, L, label, seed, OUT, RUN, PW, BASE, newPage, login, makePng }));
  }
} catch (e) {
  R.push({ id: 'HARNESS', desc: 'одитът прекъсна', status: 'FAIL', detail: e.message.split('\n')[0] });
} finally {
  await browser.close();
}
const tally = R.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {});
console.log(`\nОдит v5 (${PHASE}, повторение ${RUN}): ${JSON.stringify(tally)} за ${((Date.now() - t0) / 1000).toFixed(1)} s`);
fs.writeFileSync(`${OUT}/audit-${PHASE}-run${RUN}.json`, JSON.stringify({ phase: PHASE, run: RUN, at: new Date().toISOString(), ms: Date.now() - t0, tally, results: R }, null, 1));
process.exit(R.some((r) => r.status === 'FAIL') ? 1 : 0);
