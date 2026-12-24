// Статичен договор интерфейс → маршрут: всеки адрес, който разметката или скриптовете викат, трябва да има маршрут със същия метод.
// Пуска се в контейнера на CMS (чете само кода): node tools/qa/zd-contract.mjs [изходен-json]
import fs from 'node:fs';
import path from 'node:path';
import { createContext } from '../../cms/lib/ctx.mjs';
import { createApp } from '../../cms/app.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const app = createApp(createContext());
const routes = app.routes.filter((r) => r.method !== 'ALL' && !r.path.includes('*'));
const rx = (p) => new RegExp('^' + p.replace(/[.+^$|()[\]\\]/g, '\\$&').replace(/:(\w+)(\\\{[^}]*\\\})?|:(\w+)(\{.+?\})?/g, '[^/]+') + '/?$');
const table = routes.map((r) => ({ ...r, re: rx(r.path) }));

const files = ['cms/public', 'cms/routes', 'cms/views'].flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => /\.m?js$/.test(f)).map((f) => `${d}/${f}`));
const calls = [];
const add = (file, line, method, url, kind) => calls.push({ file, line, method, url, kind });
for (const f of files) {
  // коментарите се махат; помощните променливи за адрес се разгръщат, за да се проверят и динамичните извиквания
  const text = fs.readFileSync(path.join(root, f), 'utf8').replace(/^\s*\/\/.*$/gm, '')
    .replace(/\$\{base\(\)\}/g, '/admin/api/recipes/${slug}').replace(/\$\{A\}/g, '/admin/api')
    .replace(/\bautoUrl\(\)/g, '`/admin/api/recipes/${slug}/autosave`').replace(/\+\s*encodeURIComponent\(\w+\)/g, '');
  const lineOf = (i) => text.slice(0, i).split('\n').length;
  const each = (re, fn) => { for (const m of text.matchAll(re)) fn(m, lineOf(m.index)); };
  const client = f.startsWith('cms/public/');
  const methodOf = (m) => /^[^>]*?data-method="(\w+)"/.exec(text.slice(m.index, m.index + 400))?.[1] || 'POST'; // ops.js приема data-method
  each(/data-api="([^"]+)"/g, (m, l) => add(f, l, methodOf(m), m[1], 'data-api'));
  each(/data-api=\\?'([^']+)'/g, (m, l) => add(f, l, 'POST', m[1], 'data-api'));
  each(/\bapi\(\s*(`[^`]*`|'[^']*'|"[^"]*"|[A-Za-z_][\w.]*(?:\s*\+\s*(?:'[^']*'|`[^`]*`))?)\s*(,\s*\{[^}]*?method:\s*['"](\w+)['"])?/g, (m, l) => { if (client) add(f, l, m[3] || 'POST', m[1], 'api()'); });
  each(/\bfetch\(\s*(`[^`]*`|'[^']*'|"[^"]*")\s*(,\s*\{[^}]*?method:\s*['"](\w+)['"])?/g, (m, l) => { if (client) add(f, l, m[3] || 'GET', m[1], 'fetch()'); });
  each(/<form\b[^>]*\baction="([^"]+)"/g, (m, l) => add(f, l, /method="get"/i.test(m[0]) ? 'GET' : 'POST', m[1], 'form'));
  each(/\bhref="(\/admin[^"]*)"/g, (m, l) => add(f, l, 'GET', m[1], 'href'));
  each(/(?:location\.href|location)\s*=\s*(`\/[^`]*`|'\/[^']*')/g, (m, l) => { if (client) add(f, l, 'GET', m[1], 'navigate'); });
}
const out = [];
for (const c of calls) {
  let u = c.url.replace(/^[`'"]|[`'"]$/g, '').replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, '§');
  u = u.split('?')[0].split('#')[0];
  if (/^[A-Za-z_]/.test(u) && !u.startsWith('/')) { out.push({ ...c, status: 'dynamic' }); continue; }
  if (!u.startsWith('/')) { out.push({ ...c, status: u.startsWith('§') ? 'dynamic' : 'external' }); continue; }
  if (u.startsWith('/admin/assets/') || u === '/') continue;
  const probe = u.replace(/§/g, 'x');
  const match = table.find((r) => r.method === c.method && r.re.test(probe));
  // § може да замества и повече от един сегмент или наставка – тогава сравняваме по начало
  const loose = !match && u.includes('§') && table.find((r) => r.method === c.method && new RegExp('^' + u.split('§').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$').test(r.path.replace(/:\w+(\{.+?\})?/g, 'x')));
  out.push({ ...c, url: u, status: match || loose ? 'ok' : 'NO_ROUTE', route: (match || loose)?.path });
}
const used = new Set(out.filter((o) => o.route).map((o) => `${o.route}`));
const unused = table.filter((r) => /^\/admin/.test(r.path) && !used.has(r.path)).map((r) => `${r.method} ${r.path}`);
const count = (s) => out.filter((o) => o.status === s).length;
console.log(`маршрути ${table.length}; извиквания ${out.length}: ok ${count('ok')}, без маршрут ${count('NO_ROUTE')}, динамични ${count('dynamic')}, външни ${count('external')}`);
for (const o of out.filter((x) => x.status === 'NO_ROUTE' || x.status === 'dynamic')) console.log(`${o.status}  ${o.method} ${o.url}  (${o.file}:${o.line}, ${o.kind})`);
console.log('маршрути без извикване от кода (за ръчен преглед):\n  ' + unused.join('\n  '));
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ routes: routes.map((r) => `${r.method} ${r.path}`), calls: out, unused }, null, 1));
