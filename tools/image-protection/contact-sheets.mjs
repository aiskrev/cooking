// Контактни листове за одобрение от собственика (Фаза „Визуален QA“): ОРИГИНАЛ | A | B | C за представителни снимки,
// плюс листове по роли (герой десктоп/мобилен, галерия, стъпка, карта, социална), светъл/тъмен знак и степени на прозрачност.
// Само ЧЕТЕ оригиналите; пише в reports/image-protection/owner-preview/. Употреба: node tools/image-protection/contact-sheets.mjs <content> <out>
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { normalizeSettings } from '../../src/lib/watermark/config.mjs';
import { resolveParams, composeWatermark } from '../../src/lib/watermark/render.mjs';
import { layoutText } from '../../src/lib/watermark/mark.mjs';
import { capToRole } from '../../src/lib/watermark/geometry.mjs';

const [, , CONTENT = 'src/content/recipes', OUT = 'reports/image-protection/owner-preview'] = process.argv;
fs.mkdirSync(OUT, { recursive: true });
const inv = JSON.parse(fs.readFileSync('reports/image-protection/source-inventory.json', 'utf8')).items;

// ---- подбор на представителни снимки (детерминирано) ----
async function stat(it) {
  const f = path.join(CONTENT, it.slug, 'photos', it.file);
  const { data, info } = await sharp(f).rotate().resize(48, 48, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  let s = 0, s2 = 0, n = 0, edge = 0;
  for (let i = 0; i < data.length; i += info.channels) { const l = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255; s += l; s2 += l * l; n++; }
  const mean = s / n;
  return { ...it, f, mean, sd: Math.sqrt(Math.max(0, s2 / n - mean * mean)) };
}
const sample = inv.filter((_, i) => i % 7 === 0); // ~490 за анализ
const stats = [];
for (const it of sample) stats.push(await stat(it));
const used = new Set();
const take = (arr, n, why) => arr.filter((x) => !used.has(x.slug)).slice(0, n).map((x) => (used.add(x.slug), { ...x, why }));
const land = stats.filter((x) => x.shape === 'landscape'), port = stats.filter((x) => x.shape === 'portrait'), sq = stats.filter((x) => x.shape === 'square');
const byMean = (a) => [...a].sort((p, q) => p.mean - q.mean);
const byDetail = (a) => [...a].sort((p, q) => q.sd - p.sd);
const picks = [
  ...take(byMean(land), 4, 'тъмно ястие/тъмен фон'),
  ...take(byMean(land).reverse(), 4, 'светла чиния/светъл фон'),
  ...take(byDetail(land), 3, 'много текстура/детайл'),
  ...take(byMean(port), 2, 'портрет, тъмно'), ...take(byMean(port).reverse(), 2, 'портрет, светло'), ...take(byDetail(port), 2, 'портрет, много детайл'),
  ...take(sq, 2, 'квадрат'),
  ...take(land.filter((x) => x.sd < 0.12), 2, 'ниска контрастност (близък план)'),
  ...take(land.filter((x) => x.mean > 0.35 && x.mean < 0.6), 3, 'средна яркост'),
];
console.log('избрани:', picks.length);

// ---- помощници ----
const labelSvg = (text, w, h = 26, size = 16, color = '#222') => {
  const { items, width } = layoutText(text, 0.01);
  const k = size / 1000, x0 = 8;
  const body = items.map((it) => `<path transform="translate(${(x0 + it.x * k).toFixed(2)} ${(h - 8).toFixed(2)}) scale(${k})" d="${it.d}"/>`).join('');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#f4efe8"/><g fill="${color}">${body}</g></svg>`);
};
async function derive(f, role, variant, opts = {}) {
  const meta = await sharp(f).metadata();
  const sw = (meta.orientation ?? 1) >= 5 ? meta.height : meta.width, sh = (meta.orientation ?? 1) >= 5 ? meta.width : meta.height;
  const { settings } = normalizeSettings({ variant, ...(opts.settings ?? {}) });
  const outW = opts.width ?? capToRole(sw, sh, settings.roleMax[role]).width;
  let pipe = sharp(f).rotate();
  if (opts.crop) pipe = pipe.resize({ width: opts.crop[0], height: opts.crop[1], fit: 'cover' }); else pipe = pipe.resize({ width: Math.min(outW, sw), withoutEnlargement: true });
  const raw = await pipe.raw().toBuffer({ resolveWithObject: true });
  if (variant === 'original') return sharp(raw.data, { raw: { width: raw.info.width, height: raw.info.height, channels: raw.info.channels } }).jpeg({ quality: 86 }).toBuffer();
  const p = resolveParams(settings, role, opts.override ?? null, raw.info.width, raw.info.height);
  const r = await composeWatermark(raw.data, raw.info, p);
  return sharp(r.data, { raw: { width: r.info.width, height: r.info.height, channels: r.info.channels } }).jpeg({ quality: 86 }).toBuffer();
}
async function sheet(cells, cellW, file, title) {
  // cells: [{ label, buf }]; всеки кадър се умалява до cellW по ширина
  const prepared = [];
  for (const c of cells) { const b = await sharp(c.buf).resize({ width: cellW }).jpeg({ quality: 82 }).toBuffer(); const m = await sharp(b).metadata(); prepared.push({ ...c, b, h: m.height }); }
  const H = Math.max(...prepared.map((p) => p.h)), lh = 26, th = title ? 30 : 0, gap = 6;
  const W = prepared.length * cellW + (prepared.length - 1) * gap, T = th + lh + H;
  const comp = [];
  if (title) comp.push({ input: labelSvg(title, W, th, 17, '#6b4a2b'), left: 0, top: 0 });
  prepared.forEach((p, i) => { const x = i * (cellW + gap); comp.push({ input: labelSvg(p.label, cellW, lh), left: x, top: th }, { input: p.b, left: x, top: th + lh }); });
  await sharp({ create: { width: W, height: T, channels: 3, background: '#f4efe8' } }).composite(comp).jpeg({ quality: 84 }).toFile(file);
  return { file: path.basename(file), w: W, h: T };
}

// ---- 1) по една лента за снимка: ОРИГИНАЛ | A | B | C (десктоп герой 1440) ----
const index = [];
let n = 0;
for (const p of picks) {
  n++;
  const id = String(n).padStart(2, '0');
  const cells = [{ label: 'ОРИГИНАЛ (частен)', buf: await derive(p.f, 'hero', 'original', { width: 1440 }) }];
  for (const [v, l] of [['signature', 'A · подпис'], ['monogram', 'B · монограма'], ['dual', 'C · двупластов (препоръчан)']]) cells.push({ label: l, buf: await derive(p.f, 'hero', v, { width: 1440 }) });
  const s = await sheet(cells, 480, path.join(OUT, `${id}-${p.slug}-${p.file.replace(/\.[^.]+$/, '')}.jpg`), `${id} · ${p.why} · ${p.slug}/${p.file} · ${p.width}×${p.height}`);
  index.push({ id, ...s, slug: p.slug, file: p.file, why: p.why, mean: +p.mean.toFixed(2), shape: p.shape, sha256: p.sha256 });
}

// ---- 2) по роли (вариант C): герой десктоп 1440, герой мобилен 780, галерия 1000, стъпка 800, карта 480, социална 1200×630 ----
const roleSheets = [];
for (const p of picks.slice(0, 4)) {
  const f = p.f;
  const cells = [
    { label: 'герой десктоп 1440', buf: await derive(f, 'hero', 'dual', { width: 1440 }) },
    { label: 'герой мобилен 780', buf: await derive(f, 'hero', 'dual', { width: 780 }) },
    { label: 'галерия 1000', buf: await derive(f, 'gallery', 'dual', { width: 1000 }) },
    { label: 'стъпка 800', buf: await derive(f, 'step', 'dual', { width: 800 }) },
    { label: 'карта 480', buf: await derive(f, 'card', 'dual', { width: 480 }) },
    { label: 'социална 1200×630', buf: await derive(f, 'social', 'dual', { width: 1200, crop: [1200, 630] }) },
  ];
  roleSheets.push(await sheet(cells, 400, path.join(OUT, `роли-${p.slug}-${p.file.replace(/\.[^.]+$/, '')}.jpg`), `Роли · ${p.slug}/${p.file}`));
}

// ---- 3) светъл/тъмен знак и степени на прозрачност (вариант A и C) върху тъмна и светла снимка ----
const tune = [];
for (const p of [picks[0], picks[4]]) {
  const cells = [];
  for (const [mode, op] of [['light', 0.12], ['light', 0.2], ['light', 0.3], ['dark', 0.12], ['dark', 0.2], ['dark', 0.3]]) cells.push({ label: `${mode === 'light' ? 'светъл' : 'тъмен'} · ${op}`, buf: await derive(p.f, 'hero', 'dual', { width: 1200, settings: { primaryOpacity: op, mode, secondaryOpacity: Math.max(0.04, op * 0.4) } }) });
  tune.push(await sheet(cells, 400, path.join(OUT, `контраст-прозрачност-${p.slug}-${p.file.replace(/\.[^.]+$/, '')}.jpg`), `Светъл/тъмен и прозрачност · ${p.slug}/${p.file}`));
}

// ---- 4) 100% изрязване: детайл на знака в естествен размер (1440 герой) ----
const zoomCells = [];
for (const p of picks.slice(0, 3)) {
  const full = await derive(p.f, 'hero', 'dual', { width: 1440 });
  const m = await sharp(full).metadata();
  zoomCells.push({ label: `100 % · долу вдясно · ${p.slug.slice(0, 22)}`, buf: await sharp(full).extract({ left: m.width - 480, top: m.height - 200, width: 480, height: 200 }).jpeg({ quality: 90 }).toBuffer() });
}
const zoom = await sheet(zoomCells, 480, path.join(OUT, 'детайл-100-процента.jpg'), 'Основният знак в естествен размер (1440 px)');

fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ picks: index, roleSheets, tune, zoom }, null, 1));
const rows = [...index.map((x) => `<h3>${x.id} · ${x.why}</h3><p>${x.slug}/${x.file} · ${x.shape}</p><img src="${x.file}" style="max-width:100%">`), '<h2>По роли</h2>', ...roleSheets.map((x) => `<img src="${x.file}" style="max-width:100%">`), '<h2>Светъл/тъмен и прозрачност</h2>', ...tune.map((x) => `<img src="${x.file}" style="max-width:100%">`), '<h2>Детайл</h2>', `<img src="${zoom.file}" style="max-width:100%">`];
fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Контактни листове – защита на снимките</title><body style="font-family:system-ui;background:#f4efe8;max-width:1500px;margin:1rem auto"><h1>Контактни листове за одобрение (wm-v1)</h1><p>Само преглед – нищо не е внедрено. Оригиналите са непроменени.</p>${rows.join('\n')}</body>`);
console.log('готово:', index.length, 'ленти,', roleSheets.length, 'по роли,', tune.length, 'контраст,', 'детайл');
