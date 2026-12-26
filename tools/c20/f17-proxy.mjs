// :8080 – /api/ към администрацията (:3000), всичко друго към статичния сайт (:8081). Само за f17-account.sh.
import http from 'node:http';
http.createServer((req, res) => {
  const up = http.request({ host: '127.0.0.1', port: req.url.startsWith('/api/') ? 3000 : 8081, method: req.method, path: req.url, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  up.on('error', () => { res.writeHead(502); res.end(); });
  req.pipe(up);
}).listen(8080);
