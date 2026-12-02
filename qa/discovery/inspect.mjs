// Диагностика на карта: размери на кутиите вътре в първата карта на дадена секция. SEL=".dcuis .dcard" BASE=…
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:8081', SEL = process.env.SEL || '.dcuis .dcard';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--host-resolver-rules=MAP localhost host.docker.internal'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto(BASE + '/bg/kategorii/', { waitUntil: 'networkidle' });
const el = p.locator(SEL).nth(1); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
console.log(JSON.stringify(await el.evaluate((c) => { const r = (e) => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return `${e.tagName}.${String(e.className).slice(0, 18)} ${Math.round(b.width)}x${Math.round(b.height)} pos=${cs.position} disp=${cs.display} of=${cs.objectFit} h=${cs.height}`; }; return [c, ...c.querySelectorAll('.dcard-media, .photo, picture, img')].map(r); }), null, 1));
await b.close();
