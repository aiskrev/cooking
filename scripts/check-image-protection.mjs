// Проверка на защитата на снимките в СГЛОБЕНА версия на сайта (етап на публикуването: ако падне, версията НЕ се включва).
// Употреба: node scripts/check-image-protection.mjs <dist> [--content src/content/recipes] [--csv файл.csv] [--json файл.json]
//
// Проверява (по метаданни и по сравнение на контролни суми – НЕ „по око“ върху пикселите):
//  1. всяка снимка в dist носи метаданни на обработката: нужната версия на знака (WATERMARK_VERSION) и watermarkApplied=true;
//  2. нито един файл в dist не е байт-за-байт копие на оригинал от photos/ (контролна сума SHA-256);
//  3. всяка снимка, към която сочат HTML/XML/JSON/JS/CSS (img, srcset, <source>, лайтбокс, og:image, twitter:image, JSON-LD,
//     RSS, sitemap, търсене), реално съществува и е със знак; няма външни/стари/чисти адреси;
//  4. в dist няма папки photos/ или пътища към оригиналите.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { WATERMARK_VERSION } from '../src/lib/watermark/config.mjs';
import { parseXmp } from '../src/lib/watermark/xmp.mjs';

const args = process.argv.slice(2);
const dist = args.find((a) => !a.startsWith('--'));
const opt = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : null; };
if (!dist || !fs.existsSync(dist)) { console.error('Употреба: node scripts/check-image-protection.mjs <dist>'); process.exit(2); }
const contentDir = opt('content') ?? (fs.existsSync('src/content/recipes') ? 'src/content/recipes' : null);

const IMG = /\.(webp|avif|jpe?g|png|gif)$/i;
const BRAND_OK = new Set(['/brand/og-logo.jpg', '/brand/mark-80.webp', '/brand/mark-120.webp', '/favicon-32.png', '/icon-192.png', '/apple-touch-icon.png']);
const errors = [], notes = [];
const fail = (m) => errors.push(m);

function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const files = walk(dist);
const rel = (p) => '/' + path.relative(dist, p).split(path.sep).join('/');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

// 4) пътища към оригиналите
for (const p of files) if (/\/photos\//.test(rel(p)) || /src\/content/.test(rel(p))) fail(`Път към оригиналите в dist: ${rel(p)}`);

// 2) сравнение с контролните суми на оригиналите
let sourceHashes = null;
if (contentDir && fs.existsSync(contentDir)) {
  sourceHashes = new Set();
  for (const slug of fs.readdirSync(contentDir)) {
    const pd = path.join(contentDir, slug, 'photos');
    if (fs.existsSync(pd) && fs.statSync(pd).isDirectory()) for (const f of fs.readdirSync(pd)) sourceHashes.add(sha(fs.readFileSync(path.join(pd, f))));
  }
} else notes.push('Папката с оригиналите не е налична – сравнението по контролна сума е пропуснато.');

// 1) метаданни на всяка снимка в dist
const imgFiles = files.filter((p) => IMG.test(p) && !BRAND_OK.has(rel(p)));
const status = new Map(); // /път -> { ok, meta }
for (const p of imgFiles) {
  const buf = fs.readFileSync(p);
  if (sourceHashes?.has(sha(buf))) fail(`Файл в dist е идентичен с оригинал: ${rel(p)}`);
  let meta = null;
  try { meta = parseXmp((await sharp(buf).metadata()).xmp); } catch (e) { fail(`Не може да се прочете: ${rel(p)} (${e.message})`); continue; }
  const ok = !!meta && meta.watermarkVersion === WATERMARK_VERSION && meta.watermarkApplied === 'true';
  if (!ok) fail(`Снимка без (текущ) знак: ${rel(p)}${meta ? ` [версия ${meta.watermarkVersion}, приложен ${meta.watermarkApplied}]` : ' [няма метаданни]'}`);
  status.set(rel(p), { ok, meta, bytes: buf.length });
}

// 3) всички препратки към снимки
const TEXT = /\.(html|xml|json|js|mjs|css|txt|webmanifest|svg)$/i;
const refs = []; // { page, url, surface }
const URL_RE = /(?<![A-Za-z0-9_.%@-])(?:https?:\/\/[^\s"'<>()\\,]+)?\/[A-Za-z0-9_\-./%@]+\.(?:webp|avif|jpe?g|png|gif)/gi;
const surfaceOf = (ctx, file) => {
  if (/og:image/.test(ctx)) return 'og:image';
  if (/twitter:image/.test(ctx)) return 'twitter:image';
  if (/application\/ld\+json/.test(ctx) || /"@type"/.test(ctx)) return 'json-ld';
  if (/data-avif|data-webp/.test(ctx)) return 'lightbox';
  if (/data-src|pagefind-meta/.test(ctx)) return 'search-thumb';
  if (/<source/.test(ctx)) return 'picture-source';
  if (/srcset/.test(ctx)) return 'srcset';
  if (/\.xml$/i.test(file)) return 'xml';
  if (/\.(js|mjs)$/i.test(file)) return 'script';
  if (/\.json$/i.test(file)) return 'json';
  if (/<img/.test(ctx)) return 'img';
  return 'other';
};
for (const p of files.filter((f) => TEXT.test(f))) {
  const txt = fs.readFileSync(p, 'utf8');
  for (const m of txt.matchAll(URL_RE)) {
    let u = m[0];
    try { if (/^https?:/i.test(u)) { const x = new URL(u); if (!/(^|\.)ai-commercestudio\.com$|^localhost$/i.test(x.hostname)) { fail(`Външен адрес на снимка в ${rel(p)}: ${u}`); continue; } u = x.pathname; } } catch { /* пропуск */ }
    u = decodeURIComponent(u);
    if (BRAND_OK.has(u)) continue;
    const ctx = txt.slice(Math.max(0, m.index - 140), m.index + u.length + 4);
    refs.push({ page: rel(p), url: u, surface: surfaceOf(ctx, p) });
  }
}
const bySurface = {};
for (const r of refs) {
  const s = status.get(r.url);
  (bySurface[r.surface] ??= { refs: 0, ok: 0 }).refs++;
  if (!fs.existsSync(path.join(dist, r.url))) fail(`Препратка към липсващ файл: ${r.url} (в ${r.page})`);
  else if (!s) fail(`Препратка към снимка извън контрола: ${r.url} (в ${r.page})`);
  else if (!s.ok) { /* вече отчетена по-горе */ }
  else bySurface[r.surface].ok++;
}
const referenced = new Set(refs.map((r) => r.url));
const orphans = [...status.keys()].filter((u) => !referenced.has(u));
if (orphans.length) notes.push(`Снимки в dist, към които няма препратка (всички са със знак): ${orphans.length}`);

const summary = { dist, watermarkVersion: WATERMARK_VERSION, imagesInDist: status.size, withWatermark: [...status.values()].filter((x) => x.ok).length, references: refs.length, bySurface, orphans: orphans.length, errors: errors.length };
console.log(JSON.stringify(summary, null, 2));
notes.forEach((n) => console.log('i ' + n));
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ summary, errors, notes }, null, 1));
if (opt('csv')) {
  const rows = [['url', 'surface', 'page', 'watermarkApplied', 'watermarkVersion', 'variant', 'role', 'width', 'height', 'format', 'bytes', 'sha256']];
  const seen = new Set();
  for (const r of refs) {
    const k = r.url + '|' + r.surface + '|' + r.page; if (seen.has(k)) continue; seen.add(k);
    const s = status.get(r.url); const m = s?.meta ?? {};
    rows.push([r.url, r.surface, r.page, s?.ok ?? false, m.watermarkVersion ?? '', m.variant ?? '', m.role ?? '', m.outputWidth ?? '', m.outputHeight ?? '', m.format ?? '', s?.bytes ?? '', s ? sha(fs.readFileSync(path.join(dist, r.url))).slice(0, 16) : '']);
  }
  fs.writeFileSync(opt('csv'), rows.map((r) => r.map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n');
}
if (errors.length) { console.error(`\nПРОВАЛ: ${errors.length} нарушения (първите 25):`); errors.slice(0, 25).forEach((e) => console.error(' ✗ ' + e)); process.exit(1); }
console.log('\nОК: всички снимки в сглобената версия са със знак; няма копия на оригинали.');
