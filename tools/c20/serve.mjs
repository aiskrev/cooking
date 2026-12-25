// Малък статичен сървър за проверките: node serve.mjs <папка> <порт>. Липсваща страница → 404.html със статус 404; /api → 404 JSON (като изключена услуга).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [dir, port] = process.argv.slice(2);
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', avif: 'image/avif', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2', wasm: 'application/wasm', xml: 'application/xml', webmanifest: 'application/manifest+json' };
http.createServer((q, s) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (u.startsWith('/api/')) { s.writeHead(404, { 'Content-Type': 'application/json' }); return s.end('{"error":"off"}'); }
  let f = path.join(dir, path.normalize(u)); if (!f.startsWith(path.normalize(dir))) { s.writeHead(403); return s.end(); }
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch { /* */ }
  fs.readFile(f, (e, b) => { if (e) { let n = 'not found'; try { n = fs.readFileSync(path.join(dir, '404.html')); } catch { /* */ } s.writeHead(404, { 'Content-Type': T.html }); return s.end(n); } s.writeHead(200, { 'Content-Type': T[path.extname(f).slice(1)] ?? 'application/octet-stream' }); s.end(b); });
}).listen(Number(port));
