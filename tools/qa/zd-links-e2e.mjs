// Всички връзки в администрацията: тръгва от менюто и обхожда ВСЕКИ вътрешен адрес, до който се стига с връзка (всички инстанции, не извадка).
// За всяка: отговор 200, собствена страница (не вход), заглавие h1; за #котва: елементът наистина съществува след зареждане в браузъра.
// Външни връзки: само проверка на схемата и rel (не се отварят). ROLE=owner|admin|… Само четене.
import fs from 'node:fs';
import { BASE, launch, newPage, login, expect, summary, PASSWORD } from './lib.mjs';

const ROLE = process.env.ROLE || 'owner', OUT = process.env.OUT || '/out', MAX = 1500;
const browser = await launch();
const { ctx, page } = await newPage(browser);
await login(page, { email: `qa-${ROLE}@example.invalid`, password: PASSWORD });
expect(/\/admin\/?$/.test(page.url()), 'вход');

const visited = new Map(), instances = [], anchors = new Map(), external = [];
const queue = ['/admin', '/admin/recipes?view=grid', '/admin/ratings?slug=qa-recipe-b', '/admin/media?recipe=qa-recipe-a'].map((u) => [u, '(начало)']);
const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
async function visit(u, from) {
  visited.set(u, null);
  const res = await ctx.request.get(BASE + u, { maxRedirects: 0 });
  const type = res.headers()['content-type'] || '';
  const html = type.includes('text/html') ? await res.text() : '';
  visited.set(u, { status: res.status(), type, from, ids: new Set([...html.matchAll(/\s(?:id|name)="([^"]+)"/g)].map((m) => m[1])), h1: /<h1[\s>]/.test(html), location: res.headers().location || '' });
  if (!html || !u.startsWith('/admin')) return;
  for (const m of html.matchAll(/<a\b([^>]*)>/g)) {
    const raw = m[1].match(/\shref="([^"]*)"/)?.[1]; if (raw === undefined) { instances.push({ page: u, href: null }); continue; }
    const href = unesc(raw), abs = new URL(href, BASE + u);
    instances.push({ page: u, href });
    if (!/^https?:$/.test(abs.protocol)) { external.push({ page: u, href, ok: /^(mailto|tel):$/.test(abs.protocol) }); continue; }
    if (abs.origin !== new URL(BASE).origin) { external.push({ page: u, href, ok: abs.protocol === 'https:' || abs.hostname === new URL(process.env.SITE || BASE).hostname || abs.hostname === 'localhost', rel: !/target="_blank"/.test(m[1]) || /noopener|noreferrer/.test(m[1]) }); continue; }
    if (abs.hash) anchors.set(abs.pathname + abs.search + abs.hash, u);
    if (abs.pathname.startsWith('/admin')) queue.push([abs.pathname + abs.search, u]);
    else external.push({ page: u, href, ok: true, rel: true, site: true }); // публичният сайт (друг контейнер в тестовата среда)
  }
}
while (queue.length && visited.size < MAX) { // по 6 едновременно
  const batch = []; while (queue.length && batch.length < 6) { const q = queue.shift(); if (!visited.has(q[0]) && !batch.some((b) => b[0] === q[0])) batch.push(q); }
  await Promise.all(batch.map(([u, from]) => visit(u, from)));
}
const pages = [...visited].map(([u, v]) => ({ u, ...v, ids: undefined }));
expect(visited.size < MAX, `обходът е завършен (${visited.size} адреса)`);
// началните адреси са еднакви за всички роли: 403 там е правилен отказ; до адрес, показан от самия интерфейс, отказ няма
const denied = pages.filter((p) => p.from === '(начало)' && p.status === 403);
const bad = pages.filter((p) => p.status !== 200 && !denied.includes(p));
expect(!bad.length, `всички ${pages.length - denied.length} вътрешни адреса отговарят с 200${denied.length ? ` (правилно отказани начални: ${denied.length})` : ''}` + (bad.length ? ': ' + bad.slice(0, 8).map((b) => `${b.status} ${b.u} ← ${b.from}`).join(' ; ') : ''));
const noH1 = pages.filter((p) => p.status === 200 && p.type.includes('html') && !p.h1);
expect(!noH1.length, 'всяка страница има заглавие h1' + (noH1.length ? ': ' + noH1.slice(0, 8).map((x) => x.u).join(' ; ') : ''));
const noHref = instances.filter((x) => !x.href);
expect(!noHref.length, `няма връзка без адрес (${instances.length} връзки общо)` + (noHref.length ? ': ' + [...new Set(noHref.map((x) => x.page))].slice(0, 6).join(' ; ') : ''));
const badExt = external.filter((x) => !x.ok || x.rel === false);
expect(!badExt.length, `външните връзки са с безопасна схема и rel (${external.length})` + (badExt.length ? ': ' + badExt.slice(0, 5).map((x) => `${x.href} ← ${x.page}`).join(' ; ') : ''));

// котвите: всички – първо в HTML от сървъра; ако ги няма там (редакторът се изгражда със скрипт), в истинския браузър
const byBrowser = []; let inHtml = 0;
for (const [a, from] of anchors) { const [pg, id] = a.split('#'); if (visited.get(pg)?.ids.has(decodeURIComponent(id))) inHtml++; else byBrowser.push([a, from]); }
const missing = []; let checked = 0;
for (const [a, from] of byBrowser) {
  await page.goto(BASE + a, { waitUntil: 'domcontentloaded' });
  const id = decodeURIComponent(a.split('#')[1]); checked++;
  const ok = await page.waitForFunction((x) => !!document.getElementById(x) || document.querySelector(`[name="${CSS.escape(x)}"]`), id, { timeout: 5000 }).then(() => true, () => false);
  if (process.env.DEBUG) console.log(`    ${ok ? 'има' : 'НЯМА'} ${a} (${Math.round(performance.now() / 1000)} с)`);
  if (!ok) missing.push(`${a} ← ${from}`);
}
expect(!missing.length, `котвите водят до съществуващ елемент (${inHtml} в HTML + ${checked} в браузъра = ${anchors.size})` + (missing.length ? ': ' + missing.slice(0, 8).join(' ; ') : ''));
fs.writeFileSync(`${OUT}/links-${ROLE}.json`, JSON.stringify({ role: ROLE, pages, instances: instances.length, anchors: anchors.size, anchorsChecked: checked + inHtml, external, missing }, null, 1));
await browser.close();
process.exit(summary(`Връзки (${ROLE})`) ? 1 : 0);
