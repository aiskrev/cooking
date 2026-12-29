// :8080 – /api/ и /admin към администрацията (:3000), всичко друго към сглобения сайт (:8081). Само за local.sh.
import http from 'node:http';
http.createServer((req, res) => {
  const cms = /^\/(api\/|admin(\/|$|\?))/.test(req.url);
  const up = http.request({ host: '127.0.0.1', port: cms ? 3000 : 8081, method: req.method, path: req.url, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  up.on('error', () => { res.writeHead(502); res.end(); });
  req.pipe(up);
}).listen(8080);
