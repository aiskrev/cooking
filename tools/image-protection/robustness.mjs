// Устойчивост на знака при изрязване и прекодиране (Фаза „Crop/recompression“). Целта НЕ е да докаже, че премахването е невъзможно,
// а да измери дали знакът остава в пикселите. Метод: еднаква трансформация върху производната със знак и върху контролна без знак;
// остава ли разликата (≥ праг) в същата област => знакът е запазен.
// Употреба: node tools/image-protection/robustness.mjs <content> <out.json>
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { normalizeSettings } from '../../src/lib/watermark/config.mjs';
import { resolveParams, composeWatermark } from '../../src/lib/watermark/render.mjs';

const [, , CONTENT = 'src/content/recipes', OUT = 'reports/image-protection/robustness.json'] = process.argv;
const idx = JSON.parse(fs.readFileSync('reports/image-protection/owner-preview/index.json', 'utf8')).picks.slice(0, 12);
const W = 1440;
const THRESH = 0.35; // средна разлика (0–255) в областта на знака, над която я смятаме за „запазена“

const tests = [
  { id: 'crop5', label: 'изрязване 5 % от всеки ръб', t: (s) => s.extract(box(0.05, 0.05, 0.9, 0.9)), map: (b) => cropMap(b, 0.05, 0.05, 0.9, 0.9) },
  { id: 'crop10', label: 'изрязване 10 % от всеки ръб', t: (s) => s.extract(box(0.1, 0.1, 0.8, 0.8)), map: (b) => cropMap(b, 0.1, 0.1, 0.8, 0.8) },
  { id: 'crop20', label: 'изрязване 20 % от всеки ръб', t: (s) => s.extract(box(0.2, 0.2, 0.6, 0.6)), map: (b) => cropMap(b, 0.2, 0.2, 0.6, 0.6) },
  { id: 'cropSE10', label: 'изрязване 10 % отдясно и отдолу (насочено срещу основния знак)', t: (s) => s.extract(box(0, 0, 0.9, 0.9)), map: (b) => cropMap(b, 0, 0, 0.9, 0.9) },
  { id: 'cropSE20', label: 'изрязване 20 % отдясно и отдолу', t: (s) => s.extract(box(0, 0, 0.8, 0.8)), map: (b) => cropMap(b, 0, 0, 0.8, 0.8) },
  { id: 'jpeg60', label: 'JPEG q60', t: (s) => s, post: (s) => s.jpeg({ quality: 60 }), map: (b) => ({ ...b, inside: true }) },
  { id: 'webp50', label: 'WebP q50', t: (s) => s, post: (s) => s.webp({ quality: 50 }), map: (b) => ({ ...b, inside: true }) },
  { id: 'down50', label: 'умаляване до 50 %', t: (s) => s.resize({ width: Math.round(IW / 2) }), map: (b) => scaleMap(b, 0.5) },
  { id: 'screenshot', label: 'екранна снимка: умаляване 75 % + JPEG q85 (имитация)', t: (s) => s.resize({ width: Math.round(IW * 0.75) }), post: (s) => s.jpeg({ quality: 85 }), map: (b) => scaleMap(b, 0.75) },
];
let H0, IW = 1440;
function box(l, t, w, h) { return { left: Math.round(l * IW), top: Math.round(t * H0), width: Math.round(w * IW), height: Math.round(h * H0) }; }
function cropMap(b, l, t, w, h) { const L = l * IW, T = t * H0; return { left: b.left - L, top: b.top - T, w: b.w, h: b.h, inside: b.left >= L && b.top >= T && b.left + b.w <= (l + w) * IW && b.top + b.h <= (t + h) * H0 }; }
function scaleMap(b, k) { return { left: b.left * k, top: b.top * k, w: b.w * k, h: b.h * k, inside: true }; }

async function meanDiff(a, b, info, r) {
  const x0 = Math.max(0, Math.round(r.left)), y0 = Math.max(0, Math.round(r.top)), x1 = Math.min(info.width, Math.round(r.left + r.w)), y1 = Math.min(info.height, Math.round(r.top + r.h));
  let s = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * info.width + x) * info.channels; s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n += 3; }
  return n ? s / n : 0;
}
const results = [];
for (const it of idx) {
  const f = path.join(CONTENT, it.slug, 'photos', it.file);
  const clean = await sharp(f).rotate().resize({ width: W, withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
  H0 = clean.info.height; IW = clean.info.width;
  const { settings } = normalizeSettings({});
  const p = resolveParams(settings, 'hero', null, clean.info.width, clean.info.height);
  const wm = await composeWatermark(Buffer.from(clean.data), clean.info, p);
  const layers = Object.fromEntries(wm.report.layers.map((l) => [l.role, l]));
  const mk = (buf) => sharp(buf, { raw: { width: clean.info.width, height: clean.info.height, channels: clean.info.channels } });
  for (const t of tests) {
    const run = async (buf) => { let s = t.t(mk(buf)); if (t.post) { const enc = await t.post(s).toBuffer(); s = sharp(enc); } return s.raw().toBuffer({ resolveWithObject: true }); };
    const a = await run(wm.data), b = await run(clean.data);
    const row = { image: `${it.slug}/${it.file}`, test: t.id };
    for (const role of ['primary', 'secondary']) {
      const l = layers[role]; if (!l) continue;
      const m = t.map(l);
      const d = m.inside ? await meanDiff(a.data, b.data, a.info, m) : 0;
      row[role] = { inside: m.inside, diff: +d.toFixed(2), kept: m.inside && d >= THRESH };
    }
    results.push(row);
  }
}
const summary = {};
for (const t of tests) {
  const rows = results.filter((r) => r.test === t.id);
  const pct = (role) => { const rr = rows.filter((r) => r[role]); return rr.length ? Math.round(100 * rr.filter((r) => r[role].kept).length / rr.length) : null; };
  summary[t.id] = { label: t.label, images: rows.length, primaryKeptPct: pct('primary'), secondaryKeptPct: pct('secondary'), eitherKeptPct: Math.round(100 * rows.filter((r) => r.primary?.kept || r.secondary?.kept).length / rows.length) };
}
fs.writeFileSync(OUT, JSON.stringify({ threshold: THRESH, note: 'Мярка за наличие на знак в пикселите, не доказателство за невъзможност на премахване.', summary, results }, null, 1));
console.table(Object.fromEntries(Object.entries(summary).map(([k, v]) => [k, { тест: v.label, 'основен %': v.primaryKeptPct, 'вторичен %': v.secondaryKeptPct, 'поне един %': v.eitherKeptPct }])));
