// Минимален статичен сървър за сглобената стейджинг версия (само за изолираната проверка в run-v5-staging.sh).
//   node static-serve.mjs <папка> [порт=8080]   GET /__find?q=<част от пътя> → { pages: ['/път/до/страница/', …] }
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2] || '/srv';
const port = Number(process.argv[3] || 8080);
let root = dir; // папката (напр. releases/current) може да се появи едва след публикуването – пътят се разрешава при всяка заявка
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name === 'index.html' ? [path.relative(root, d)] : []));
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  try { root = fs.realpathSync(dir); } catch { res.writeHead(503); return res.end('още няма публикувана версия'); }
  if (u.pathname === '/__find') {
    const q = u.searchParams.get('q') || '';
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ pages: walk(root).filter((p) => p.split(path.sep).includes(q)).map((p) => '/' + p.split(path.sep).join('/') + '/') }));
  }
  let p = path.join(root, decodeURIComponent(u.pathname));
  if (!p.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(port, () => console.log(`static ${root} :${port}`));
