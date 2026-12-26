// Нишка на обхода: чете HTML файлове и връща какво има в тях. Непроменена страница (същият отпечатък) не се разчита наново.
import { parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pageFacts, pageRefs } from './page.mjs';

const { dist, origins } = workerData, seen = new Map();
const there = (p) => { if (!seen.has(p)) { let ok = false; try { const t = path.join(dist, decodeURIComponent(p)); ok = t.startsWith(dist) && fs.statSync(t).isFile(); } catch { /* липсва */ } seen.set(p, ok); } return seen.get(p); };
parentPort.on('message', (jobs) => parentPort.postMessage(jobs.map(({ url, file, was }) => {
  const html = fs.readFileSync(path.join(dist, file), 'utf8'), sha = createHash('sha256').update(html).digest('hex').slice(0, 20);
  const { assets } = pageRefs(url, html, origins), missing = assets.filter((a) => !there(a.split(/[?#]/)[0]));
  return { url, sha, assets: assets.length, missing, facts: was === sha ? null : pageFacts(url, html, origins) };
})));
