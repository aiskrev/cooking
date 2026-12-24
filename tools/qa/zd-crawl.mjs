// Обход на администрацията в истински браузър: за всяка роля отваря всяка страница, описва контролите и натиска всеки бутон.
// Отбелязва: бутон без никакъв ефект, заявка с грешка (401/403/4xx/5xx), грешки в конзолата, вътрешни връзки, които не се отварят.
// Само срещу ИЗОЛИРАНАТА среда. Променя тестовите данни (бутоните без потвърждение се изпълняват наистина).
//   ROLE=owner node zd-crawl.mjs        (OUT=/out, BASE, E2E_ADMIN_PASSWORD)
import fs from 'node:fs';
import { launch, newPage, login, BASE, PASSWORD } from './lib.mjs';

const ROLE = process.env.ROLE || 'owner';
const OUT = process.env.OUT || '/out';
const ONLY = (process.env.PAGES || '').split(',').filter(Boolean);
const PAGES = [
  '/admin', '/admin/recipes', '/admin/recipes/new', '/admin/recipes/qa-recipe-a/edit', '/admin/recipes/qa-recipe-c/edit', '/admin/recipes/qa-no-photo/edit',
  '/admin/recipes/qa-recipe-a/translation', '/admin/recipes/qa-recipe-c/translation', '/admin/recipes/qa-recipe-a/story', '/admin/recipes/qa-recipe-a/preview',
  '/admin/recipes/qa-recipe-a/watermark', '/admin/recipes/trash', '/admin/publish', '/admin/workflow', '/admin/translations', '/admin/categories', '/admin/cuisines',
  '/admin/media', '/admin/media?recipe=qa-recipe-a', '/admin/media/library', '/admin/media/trash', '/admin/comments', '/admin/comments?status=approved', '/admin/ratings',
  '/admin/reports', '/admin/seo', '/admin/duplicates', '/admin/import', '/admin/backups', '/admin/site-settings', '/admin/media-protection', '/admin/users',
  '/admin/audit', '/admin/settings',
];
const CONTROLS = 'button, input:not([type=hidden]), select, textarea, summary, a[href], [role=button], [draggable=true]';
const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/\d+/g, '#').replace(/qa-[a-z0-9-]+/g, 'qa-*').trim().slice(0, 70);

/** Описание на всеки контрол в основната част на страницата (страничното меню се проверява веднъж за ролята). */
const describe = (page, scope) => page.$$eval(CONTROLS, (els, scope) => els.map((el, i) => {
  if (scope === 'main' && el.closest('aside.side')) return null;
  if (scope === 'dialog' && !el.closest('dialog[open]')) return null;
  const data = [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name).sort().join(' ');
  const lab = el.labels?.[0]?.textContent;
  return {
    i, tag: el.tagName.toLowerCase(), type: el.getAttribute('type') || '', data, id: el.id || '', href: el.getAttribute('href'),
    label: (el.getAttribute('aria-label') || (['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName) ? lab || el.name || el.placeholder : el.innerText || el.textContent) || el.title || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 80),
    disabled: el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true', title: el.title || '', visible: el.checkVisibility ? el.checkVisibility() : !!el.getClientRects().length,
    cls: el.className?.toString?.().slice(0, 60) || '', pressed: el.getAttribute('aria-pressed') === 'true',
  };
}).filter(Boolean), scope);
const keyOf = (c) => `${c.tag}|${c.type}|${c.data}|${norm(c.id)}|${norm(c.label)}`;

const browser = await launch();
const { ctx, page } = await newPage(browser);
const result = { role: ROLE, pages: [], nav: [], links: {}, controls: [] };
// Особености на тестовата среда, не на приложението: шрифтовете /fonts/* се раздават от уеб сървъра пред CMS (проверено в производството: 200),
// а Chromium пренебрегва COOP по HTTP адрес, различен от localhost.
const ENV_ARTIFACT = /\/fonts\/[\w-]+\.woff2|Cross-Origin-Opener-Policy/;
const save = () => fs.writeFileSync(`${OUT}/crawl-${ROLE}.json`, JSON.stringify(result, null, 1));
await login(page, { email: `qa-${ROLE}@example.invalid`, password: PASSWORD });
if (!/\/admin\/?$/.test(page.url())) throw new Error('входът не успя: ' + page.url());

// меню: всяка видима връзка трябва да се отваря
await page.goto(BASE + '/admin');
const nav = await page.$$eval('aside.side nav a', (a) => a.map((x) => x.getAttribute('href')));
for (const h of nav) result.nav.push({ href: h, status: (await ctx.request.get(BASE + h, { maxRedirects: 0 })).status() });

async function settle() {
  await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
}
async function open(path) {
  page.problems.length = 0;
  const res = await page.goto(BASE + path, { waitUntil: 'load' }).catch((e) => ({ status: () => 0, err: e.message }));
  await settle();
  // предишно натискане е оставило местна чернова: въпросът „Да се върнат ли?“ закрива страницата – отговаря се с „Отказ“ и се отбелязва
  const ask = page.locator('dialog[open]', { hasText: /незаписани промени|автозапис/ });
  if (await ask.count()) { await ask.getByRole('button', { name: 'Отказ' }).click(); result.draftPrompts = (result.draftPrompts ?? 0) + 1; await settle(); }
  return res?.status() ?? 200;
}

/** Натиска един контрол и описва какво се е случило. */
async function act(c, extra = {}) {
  const ev = { requests: [], responses: [], dialogs: [], nav: null, download: false, chooser: false, popup: false, mutations: 0, toast: '' };
  const onReq = (r) => { const u = r.url(); if (!u.startsWith(BASE)) return; if (/\/admin\/assets\/|favicon|\/media\/(thumb|card|photo|trash-thumb|recipe-trash-thumb|wm-preview)\//.test(u) && r.method() === 'GET') return; ev.requests.push(`${r.method()} ${u.slice(BASE.length)}`); };
  const onRes = (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) ev.responses.push(`${r.status()} ${r.request().method()} ${r.url().slice(BASE.length)}`); };
  const onDl = (d) => { ev.download = true; d.cancel().catch(() => {}); };
  const onFc = () => { ev.chooser = true; };
  const onPop = (p) => { ev.popup = true; p.close().catch(() => {}); };
  const onDlg = (d) => { ev.dialogs.push('native: ' + d.message()); d.dismiss().catch(() => {}); };
  page.on('request', onReq); page.on('response', onRes); page.on('download', onDl); page.on('filechooser', onFc); page.on('popup', onPop); page.on('dialog', onDlg);
  const loc = page.locator(CONTROLS).nth(c.i);
  const before = page.url();
  try {
    await page.evaluate(() => { window.__mut = 0; window.__mo?.disconnect(); window.__mo = new MutationObserver((l) => { window.__mut += l.length; }); window.__mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true }); });
    const state = await loc.evaluate((e) => [e.checked, e.value, e.closest('details')?.open, document.activeElement === e]);
    await loc.click({ timeout: 4000 });
    await page.waitForTimeout(700);
    await settle();
    if (page.url() !== before) ev.nav = page.url().replace(BASE, '');
    ev.mutations = await page.evaluate(() => window.__mut ?? -1).catch(() => -1);
    ev.stateChanged = await loc.evaluate((e, s) => e.checked !== s[0] || e.value !== s[1] || e.closest('details')?.open !== s[2], state, { timeout: 1000 }).catch(() => true);
    ev.toast = await page.locator('.toast:not([hidden])').innerText({ timeout: 300 }).catch(() => '');
    const dlg = page.locator('dialog[open]').first();
    if (await dlg.count()) {
      ev.dialogs.push((await dlg.innerText()).replace(/\s+/g, ' ').slice(0, 300));
      if (extra.collectDialog) ev.dialogControls = await describe(page, 'dialog');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      ev.dialogStuck = (await page.locator('dialog[open]').count()) > 0;
    }
  } catch (e) { ev.clickError = e.message.split('\n')[0].slice(0, 200); }
  page.off('request', onReq); page.off('response', onRes); page.off('download', onDl); page.off('filechooser', onFc); page.off('popup', onPop); page.off('dialog', onDlg);
  ev.responses = ev.responses.filter((x) => !ENV_ARTIFACT.test(x));
  ev.problems = page.problems.filter((x) => !ENV_ARTIFACT.test(x)).slice(0, 6);
  ev.effect = !!(ev.requests.length || ev.dialogs.length || ev.nav || ev.download || ev.chooser || ev.popup || ev.mutations > 0 || ev.stateChanged);
  return ev;
}

for (const path of PAGES) {
  if (ONLY.length && !ONLY.includes(path)) continue;
  const status = await open(path);
  const final = page.url().replace(BASE, '');
  const list = status < 400 ? await describe(page, 'main') : [];
  const h1 = await page.locator('h1').first().innerText({ timeout: 500 }).catch(() => '');
  result.pages.push({ path, status, final, h1, controls: list.length, problems: page.problems.filter((x) => !ENV_ARTIFACT.test(x) && !/Failed to load resource.*404/.test(x)).slice(0, 8) });
  if (status >= 400) continue;
  // вътрешни връзки: адресът трябва да отговаря без грешка
  for (const c of list) {
    if (c.tag !== 'a' || !c.href || /^(https?:|mailto:|#|javascript:)/.test(c.href)) continue;
    const u = new URL(c.href, BASE + path).href;
    if (!u.startsWith(BASE + '/admin') || u.includes('#')) continue;
    if (result.links[u.slice(BASE.length)] === undefined) result.links[u.slice(BASE.length)] = { status: (await ctx.request.get(u)).status(), from: path };
  }
  const seen = new Map();
  for (const c of list) {
    const key = keyOf(c);
    if (seen.has(key)) { seen.get(key).count++; continue; }
    const row = { page: path, key, ...c, count: 1 };
    seen.set(key, row);
    result.controls.push(row);
  }
  for (const row of seen.values()) {
    const button = row.tag === 'button' || row.tag === 'summary' || (row.tag === 'input' && ['checkbox', 'radio', 'button', 'submit'].includes(row.type));
    if (!button) { row.kind = row.tag === 'a' ? 'link' : 'field'; continue; }
    row.kind = 'action';
    if (row.disabled) { row.result = 'disabled'; continue; }
    if (!row.visible) { row.result = 'hidden'; continue; }
    await open(path);
    const now = (await describe(page, 'main')).find((x) => keyOf(x) === row.key);
    if (!now) { row.result = 'vanished'; continue; }
    const ev = await act(now, { collectDialog: true });
    row.ev = ev;
    row.result = ev.clickError ? 'not-clickable' : ev.responses.length ? 'http-error' : !ev.effect ? (now.pressed ? 'already-active' : 'no-effect') : ev.dialogStuck ? 'dialog-stuck' : 'ok';
  }
  save();
  const bad = [...seen.values()].filter((r) => r.result && !['ok', 'disabled', 'hidden'].includes(r.result));
  console.log(`${ROLE} ${path}: ${status}, контроли ${list.length} (уникални ${seen.size}), за преглед ${bad.length}`);
}
save();
const tally = result.controls.reduce((a, r) => { if (r.kind === 'action') a[r.result] = (a[r.result] || 0) + 1; return a; }, {});
console.log(`ОБХОД ${ROLE}: страници ${result.pages.length}, уникални контроли ${result.controls.length}, действия ${JSON.stringify(tally)}, връзки ${Object.keys(result.links).length}`);
await browser.close();
