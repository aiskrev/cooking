// Изолирано „стейджинг“ публикуване и проверка на резервно копие (само в средата от run-v5-staging.sh).
//   PHASE=publish – подредба през интерфейса, публикуване и очакваният ред в /out/staging-expected.json
//   PHASE=mutate  – запомня реда и изтрива 2 снимки (за да провери възстановяването от копието)
//   PHASE=verify  – след възстановяването: вход, ред и роли като преди изтриването, снимките се зареждат
import fs from 'node:fs';
import { BASE, launch, newPage, login, publishAndWait } from './lib.mjs';

const OUT = process.env.OUT || '/tmp', PHASE = process.env.PHASE;
const R = [];
const rec = (id, ok, detail = '') => { R.push({ id, status: ok === true ? 'PASS' : ok === false ? 'FAIL' : String(ok), detail: String(detail) }); console.log(`${ok === true ? '✔' : '✘'} ${id} ${detail}`); };
const call = (page, method, url, body) => page.evaluate(async ([m, u, b]) => {
  const csrf = document.querySelector('meta[name=csrf-token]')?.content;
  const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json', ...(csrf ? { 'x-csrf-token': csrf } : {}) }, body: b == null ? undefined : JSON.stringify(b) });
  let data = null; try { data = await r.json(); } catch { /* */ } return { status: r.status, data };
}, [method, url, body]);
const order = async (page, s) => (await call(page, 'GET', `/admin/api/recipes/${s}/photos`)).data.items.map((i) => i.file);
const browser = await launch();
const { page } = await newPage(browser);
page.on('dialog', (d) => (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}));
try {
  await login(page, { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD });
  if (PHASE === 'publish') {
    await page.goto(`${BASE}/admin/recipes/audit-a/edit`); await page.waitForSelector('.vgal .vcard');
    await page.locator('.vgal .vcard').first().focus(); await page.keyboard.press('Alt+End');          // IMG01 в края
    await page.waitForFunction(() => document.querySelector('.gal-save')?.dataset.state === 'saved', null, { timeout: 8000 });
    const o = await order(page, 'audit-a'); const d = (await call(page, 'GET', '/admin/api/recipes/audit-a')).data.data;
    rec('STAGE-ORDER', o.at(-1) === Object.keys(d.photos).find((k) => d.photos[k].alt.endsWith('IMG01')), 'IMG01 е последна в галерията');
    await page.goto(`${BASE}/admin/publish`);
    const j = await publishAndWait(page, 30 * 60 * 1000);
    rec('STAGE-PUBLISH', j?.status === 'succeeded', `задача: ${j?.status}${j?.error ? ' – ' + j.error : ''}`);
    fs.writeFileSync(`${OUT}/staging-expected.json`, JSON.stringify({ order: o.map((f) => d.photos[f].alt), cover: d.photos[d.cover]?.alt, hero: d.hero ? d.photos[d.hero]?.alt : null, job: j }, null, 1));
  } else if (PHASE === 'mutate') {
    const o = await order(page, 'audit-a'); const d = (await call(page, 'GET', '/admin/api/recipes/audit-a')).data.data;
    fs.writeFileSync(`${OUT}/backup-before.json`, JSON.stringify({ order: o, cover: d.cover, hero: d.hero ?? null, social: d.social ?? null }, null, 1));
    const victims = o.filter((f) => ![d.cover, d.hero, d.social].includes(f)).slice(0, 2);
    const r = await call(page, 'POST', '/admin/api/recipes/audit-a/photos/trash', { files: victims });
    rec('BACKUP-MUTATE', r.status === 200 && (await order(page, 'audit-a')).length === o.length - 2, `изтрити след копието: ${victims.length}`);
  } else if (PHASE === 'verify') {
    const want = JSON.parse(fs.readFileSync(`${OUT}/backup-before.json`, 'utf8'));
    const o = await order(page, 'audit-a'); const d = (await call(page, 'GET', '/admin/api/recipes/audit-a')).data.data;
    rec('BACKUP-LOGIN', true, 'вход след възстановяването');
    rec('BACKUP-ORDER', JSON.stringify(o) === JSON.stringify(want.order), `${o.length} снимки, ред като преди изтриването: ${JSON.stringify(o) === JSON.stringify(want.order)}`);
    rec('BACKUP-ROLES', d.cover === want.cover && (d.hero ?? null) === want.hero && (d.social ?? null) === want.social, 'заглавна/герой/социална');
    const st = await page.evaluate(async (fs_) => Promise.all(fs_.map(async (f) => (await fetch(`/admin/media/card/audit-a/${f}`)).status)), o);
    rec('BACKUP-IMAGES', st.every((s) => s === 200), `миниатюри HTTP: ${[...new Set(st)].join(',')}`);
  }
} catch (e) { rec('STAGE-HARNESS', false, e.message.split('\n')[0]); }
await browser.close();
fs.writeFileSync(`${OUT}/staging-${PHASE}.json`, JSON.stringify(R, null, 1));
process.exit(R.some((r) => r.status === 'FAIL') ? 1 : 0);
