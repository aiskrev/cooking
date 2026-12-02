// Диагностика на хоризонтално преливане: кои елементи излизат извън прозореца при дадена ширина.  WIDTH=320 LOC=bg
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const w = Number(process.env.WIDTH || 320), loc = process.env.LOC || 'bg';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--host-resolver-rules=MAP localhost host.docker.internal'] });
const p = await (await b.newContext({ viewport: { width: w, height: 800 } })).newPage();
await p.goto(`${BASE}/${loc}/${loc === 'bg' ? 'kategorii' : 'categories'}/`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-ready]'); await p.waitForTimeout(800);
console.log(JSON.stringify(await p.evaluate(() => { const vw = document.documentElement.clientWidth; return [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > vw + 1 && r.width > 0 && !e.closest('picture,.photo,.dres'); }).slice(0, 12).map((e) => `${e.tagName}.${String(e.className).slice(0, 30)} ${Math.round(e.getBoundingClientRect().left)}..${Math.round(e.getBoundingClientRect().right)} "${(e.textContent || '').trim().slice(0, 30)}"`); }), null, 1));
await b.close();
