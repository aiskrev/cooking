// Извлича малък, опростен файл с очертанията на държавите за „Кулинарна карта на света“ (и контура на България за F12).
// Източник: Natural Earth, 1:50m Admin 0 – Countries (ne_50m_admin_0_countries.geojson), обществено достояние (public domain),
// https://www.naturalearthdata.com/about/terms-of-use/ . Изходният файл НЕ влиза в хранилището.
// Употреба: node scripts/worldmap/extract.mjs <ne_50m_admin_0_countries.geojson> <ГГГГ-ММ-ДД на получаване>
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const [src, retrieved] = process.argv.slice(2);
if (!src || !/^\d{4}-\d\d-\d\d$/.test(retrieved ?? '')) throw new Error('Употреба: extract.mjs <geojson> <ГГГГ-ММ-ДД>');
const root = path.resolve(import.meta.dirname, '../..');
const raw = fs.readFileSync(src);
const geo = JSON.parse(raw);
const meta = { source: 'Natural Earth 1:50m Admin 0 – Countries', file: 'ne_50m_admin_0_countries.geojson', license: 'public domain', url: 'https://www.naturalearthdata.com/', retrieved, sha256: createHash('sha256').update(raw).digest('hex') };

const r1 = (n) => Math.round(n * 10) / 10;
function simplify(pts, tol) { // Дъглас–Пюкер
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); const [ax, ay] = pts[a], dx = pts[b][0] - ax, dy = pts[b][1] - ay, len = dx * dx + dy * dy;
    let max = 0, at = 0;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
      const d = Math.hypot(px - ax - t * dx, py - ay - t * dy);
      if (d > max) { max = d; at = i; }
    }
    if (max > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const area = (pts) => Math.abs(pts.reduce((s, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return s + x * v - u * y; }, 0)) / 2;
const d = (rings) => rings.map((r) => { let out = '', prev = ''; for (const [x, y] of r) { const p = `${r1(x)} ${r1(y)}`; if (p !== prev) out += (out ? 'L' : 'M') + p; prev = p; } return `${out}Z`; }).join('');
const outer = (g) => (g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map((p) => p[0]));

// Свят: еквидистантна цилиндрична проекция в 1000 × 500; без Антарктида.
const project = ([lon, lat]) => [((lon + 180) * 1000) / 360, ((90 - lat) * 1000) / 360];
// Отвъдморски части, които не бива да се оцветяват като кухнята на метрополията: остават фон без код.
const HOME = { FR: ([lon, lat]) => lon > -10 && lon < 15 && lat > 40 };
const PARTS = { Europe: 'europe', Asia: 'asia', Africa: 'africa', 'North America': 'americas', 'South America': 'americas', Oceania: 'oceania' };
const countries = [], sizes = new Map();
for (const f of geo.features) {
  const p = f.properties, code = /^[A-Z]{2}$/.test(p.ISO_A2_EH) ? p.ISO_A2_EH : null;
  if (p.CONTINENT === 'Antarctica') continue;
  let rings = outer(f.geometry), away = [];
  if (HOME[code]) { away = rings.filter((r) => !HOME[code](r[0])); rings = rings.filter((r) => HOME[code](r[0])); }
  const shape = (list) => {
    const all = list.map((r) => simplify(r.map(project), 0.35)).map((r) => ({ r, a: area(r) })).sort((a, b) => b.a - a.a);
    return all.filter((x, i) => i === 0 || x.a >= 0.6).map((x) => x.r);
  };
  const main = shape(rings);
  const label = project([p.LABEL_X, p.LABEL_Y]);
  // Малките държави и острови получават по-голям маркер.
  const entry = { d: d(main), x: r1(label[0]), y: r1(label[1]), part: PARTS[p.CONTINENT] ?? null };
  if (code) entry.c = code;
  if (area(main[0]) < 40) entry.small = 1;
  // Няколко обекта с един код (острови и територии): един запис, маркерът стои при най-голямата част.
  const size = area(main[0]), same = code && countries.find((x) => x.c === code);
  if (!same) { countries.push(entry); sizes.set(entry, size); }
  else {
    const d0 = same.d + entry.d;
    if (size > sizes.get(same)) { sizes.set(same, size); Object.assign(same, entry); if (!entry.small) delete same.small; }
    same.d = d0;
  }
  if (away.length) countries.push({ d: d(shape(away)) });
}
fs.writeFileSync(path.join(root, 'public/geo/world.json'), JSON.stringify({ meta, box: [0, 15, 1000, 390], countries }) + '\n');

// България: контур в собствена равнинна проекция (ширината е свита с cos 42,7°), ширина 1000.
const bg = geo.features.find((f) => f.properties.ISO_A2_EH === 'BG');
const k = Math.cos((42.7 * Math.PI) / 180), rings = outer(bg.geometry).map((r) => r.map(([lon, lat]) => [lon * k, -lat]));
const big = rings.sort((a, b) => area(b) - area(a))[0];
const minX = Math.min(...big.map((q) => q[0])), minY = Math.min(...big.map((q) => q[1]));
const s = 1000 / (Math.max(...big.map((q) => q[0])) - minX);
const fit = simplify(big.map(([x, y]) => [(x - minX) * s, (y - minY) * s]), 1.2);
const height = Math.ceil(Math.max(...fit.map((q) => q[1])));
// lonLat → координати в контура: x = (lon·k − minX)·s, y = (−lat − minY)·s
fs.writeFileSync(path.join(root, 'src/lib/worldmap/bulgaria-outline.json'), JSON.stringify({ meta, width: 1000, height, k, minX, minY, scale: s, d: d([fit]) }) + '\n');
console.log(`държави: ${countries.length}; world.json ${fs.statSync(path.join(root, 'public/geo/world.json')).size} B; България ${fit.length} точки, ${1000}×${height}`);
