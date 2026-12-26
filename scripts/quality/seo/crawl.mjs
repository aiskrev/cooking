// Обход на сглобения сайт (dist): паралелно четене с работни нишки. Връща фактите за всяка страница, картата на сайта и robots.txt.
import { Worker } from 'node:worker_threads';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SKIP = new Set(['_astro', 'pagefind', 'mobile', 'admin', 'brand']);
export function htmlFiles(dist) {
  const out = [];
  (function walk(rel) { for (const e of fs.readdirSync(path.join(dist, rel), { withFileTypes: true })) { const r = rel ? `${rel}/${e.name}` : e.name; if (e.isDirectory()) { if (rel || !SKIP.has(e.name)) walk(r); } else if (e.name.endsWith('.html')) out.push(r); } })('');
  return out.sort();
}
export const urlOf = (file) => '/' + file.replace(/(^|\/)index\.html$/, '$1');
export function sitemapUrls(dist) {
  const files = fs.readdirSync(dist).filter((f) => /^sitemap-\d+\.xml$/.test(f));
  return { index: fs.existsSync(path.join(dist, 'sitemap-index.xml')), urls: files.flatMap((f) => [...fs.readFileSync(path.join(dist, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replaceAll('&amp;', '&'))) };
}

export async function crawl(ctx, onProgress = () => {}) {
  const dist = path.resolve(ctx.distDir), t0 = Date.now(), files = htmlFiles(dist), old = ctx.cache?.old?.pages ?? {}, next = ctx.cache?.next?.pages ?? {};
  const sitemap = sitemapUrls(dist), robots = fs.existsSync(path.join(dist, 'robots.txt')) ? fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8') : '';
  // Собственият адрес на сайта: от картата, иначе от каноничния адрес на началото
  const home = fs.existsSync(path.join(dist, 'bg/index.html')) ? fs.readFileSync(path.join(dist, 'bg/index.html'), 'utf8') : '';
  const base = sitemap.urls[0] ?? /<link rel="canonical" href="([^"]+)"/.exec(home)?.[1] ?? 'http://localhost:8080/', origin = new URL(base).origin;
  const jobs = files.map((file) => ({ url: urlOf(file), file, was: old[urlOf(file)]?.sha })), pages = new Map();
  const n = Math.max(1, Math.min(ctx.threads ?? Math.max(1, (os.availableParallelism?.() ?? 2) - 1), 8, Math.ceil(jobs.length / 8))), size = Math.max(1, Math.min(25, Math.ceil(jobs.length / n / 2)));
  let at = 0, read = 0;
  await Promise.all(Array.from({ length: jobs.length ? n : 0 }, () => new Promise((resolve, reject) => {
    const w = new Worker(new URL('./crawl-worker.mjs', import.meta.url), { workerData: { dist, origins: [origin] } });
    const stop = (e) => { ctx.signal?.removeEventListener('abort', abort); void w.terminate(); e ? reject(e) : resolve(); }, abort = () => stop(new Error('Прекратено.'));
    const feed = () => { if (at >= jobs.length) return stop(); const part = jobs.slice(at, (at += size)); w.postMessage(part); };
    ctx.signal?.addEventListener('abort', abort, { once: true });
    w.on('error', stop);
    w.on('message', (list) => {
      for (const { url, sha, assets, missing, facts } of list) { const f = facts ?? old[url].facts; if (facts) read++; next[url] = { sha, facts: f }; pages.set(url, { ...f, assets, missing }); }
      onProgress(pages.size, jobs.length); feed();
    });
    ctx.signal?.aborted ? abort() : feed();
  })));
  if (ctx.stats) { ctx.stats.pages = pages.size; ctx.stats.pagesRead = read; }
  return { pages: new Map([...pages].sort((a, b) => (a[0] < b[0] ? -1 : 1))), origin, sitemap, robots, noindexBuild: /^Disallow: \/\s*$/m.test(robots), ms: Date.now() - t0 };
}
