// Lighthouse (лабораторно) за адреси от URLS=… (по запетая), RUNS повторения (по подразбиране 3), FORM=mobile|desktop; печата медианите.
// Лабораторните числа НЕ са полеви показатели (Core Web Vitals от реални посетители).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const urls = (process.env.URLS || '').split(',').filter(Boolean);
const runs = Number(process.env.RUNS || 3), form = process.env.FORM || 'mobile', tag = process.env.TAG || 'run';
fs.mkdirSync('/out/lighthouse', { recursive: true });
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const all = [];
for (const u of urls) {
  const rows = [];
  for (let i = 1; i <= runs; i++) {
    const file = `/out/lighthouse/${tag}-${form}-${u.replace(/[^a-z0-9]+/gi, '_').slice(-40)}-${i}.json`;
    const args = [u, '--quiet', '--output=json', `--output-path=${file}`, '--chrome-flags=--headless=new --no-sandbox --disable-gpu --host-resolver-rules="MAP localhost host.docker.internal"', '--only-categories=performance,accessibility,best-practices,seo'];
    if (form === 'desktop') args.push('--preset=desktop');
    execFileSync('npx', ['lighthouse', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
    const j = JSON.parse(fs.readFileSync(file, 'utf8')); const a = j.audits; const sc = (k) => Math.round(j.categories[k].score * 100);
    rows.push({ perf: sc('performance'), a11y: sc('accessibility'), bp: sc('best-practices'), seo: sc('seo'), lcp: Math.round(a['largest-contentful-paint'].numericValue), cls: +a['cumulative-layout-shift'].numericValue.toFixed(3), tbt: Math.round(a['total-blocking-time'].numericValue), kb: Math.round(a['total-byte-weight'].numericValue / 1024) });
    console.log(u, JSON.stringify(rows[rows.length - 1]));
  }
  const m = Object.fromEntries(Object.keys(rows[0]).map((k) => [k, med(rows.map((r) => r[k]))]));
  all.push({ url: u, form, runs, median: m }); console.log('МЕДИАНА', form, u, JSON.stringify(m));
}
fs.writeFileSync(`/out/lighthouse-${tag}-${form}.json`, JSON.stringify(all, null, 1));
