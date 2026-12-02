// Минимален статичен сървър за сглобената версия (dist) при локални тестове: каталози с index.html, правилни типове, 404.html.
import http from 'node:http'; import zlib from 'node:zlib'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(process.argv[2] || '/dist'), port = Number(process.argv[3] || 8081);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon' };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); let f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' }); return res.end(); } f = path.join(f, 'index.html'); }
  if (!fs.existsSync(f)) { res.writeHead(404, { 'Content-Type': types['.html'] }); return res.end(fs.existsSync(root + '/404.html') ? fs.readFileSync(root + '/404.html') : 'not found'); }
  const ext = path.extname(f); const long = /\/_astro\//.test(p);
  const enc = String(req.headers['accept-encoding'] || '');
  const text = ['.html', '.css', '.js', '.json', '.svg', '.xml', '.txt'].includes(ext);
  const br = enc.includes('br'), gz = enc.includes('gzip');
  const head = { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': long ? 'public, max-age=31536000, immutable' : 'no-cache' };
  if (text && (br || gz)) { res.writeHead(200, { ...head, 'Content-Encoding': br ? 'br' : 'gzip', Vary: 'Accept-Encoding' }); const s = fs.createReadStream(f); s.pipe(br ? zlib.createBrotliCompress({ params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }) : zlib.createGzip()).pipe(res); return; }
  res.writeHead(200, head); fs.createReadStream(f).pipe(res);
}).listen(port, '0.0.0.0', () => console.log('serving', root, port));
