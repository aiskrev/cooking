// Неразрушителен инвентар на всички снимки (Фаза B). Само ЧЕТЕ: нито една снимка не се променя.
// Употреба (в контейнер, виж tools/image-protection/run.sh inventory):
//   node tools/image-protection/inventory.mjs --content src/content/recipes --out reports/image-protection [--tracked tracked.txt] [--dist dist]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import YAML from 'yaml';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const CONTENT = arg('content', 'src/content/recipes');
const OUT = arg('out', 'reports/image-protection');
const TRACKED = arg('tracked', '');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const tracked = TRACKED && fs.existsSync(TRACKED) ? new Set(fs.readFileSync(TRACKED, 'utf8').split(/\r?\n/).filter(Boolean)) : null;

function front(file) {
  if (!fs.existsSync(file)) return null;
  const m = fs.readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return m ? YAML.parse(m[1]) : null;
}

const rows = [];
const slugs = fs.readdirSync(CONTENT).filter((d) => fs.statSync(path.join(CONTENT, d)).isDirectory()).sort();
for (const slug of slugs) {
  const dir = path.join(CONTENT, slug);
  const bg = front(path.join(dir, 'index.md'));
  const en = front(path.join(dir, 'index.en.md'));
  const mf = fs.existsSync(path.join(dir, 'manifest.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')) : { photos: {} };
  const pdir = path.join(dir, 'photos');
  if (!fs.existsSync(pdir)) continue;
  const files = fs.readdirSync(pdir).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const stepPhotos = new Set((bg?.steps ?? []).map((s) => s.photo).filter(Boolean));
  const carousel = new Set(bg?.carousel ?? []);
  for (const f of files) {
    const p = path.join(pdir, f);
    const buf = fs.readFileSync(p);
    let meta = {};
    try { meta = await sharp(buf).metadata(); } catch (e) { meta = { error: String(e.message) }; }
    const ph = bg?.photos?.[f];
    const mfp = mf.photos?.[f] ?? {};
    const roles = [];
    if (bg?.cover === f) roles.push('cover');
    if (bg?.hero === f) roles.push('hero');
    if (bg?.social === f) roles.push('social');
    if (carousel.has(f)) roles.push('carousel');
    if (stepPhotos.has(f)) roles.push('step');
    if (!roles.length) roles.push('gallery');
    rows.push({
      assetId: `${slug}/${f}`, slug, file: f, ext: path.extname(f).slice(1).toLowerCase(), bytes: buf.length,
      width: meta.width ?? null, height: meta.height ?? null, orientation: meta.orientation ?? 1,
      shape: meta.width && meta.height ? (meta.width === meta.height ? 'square' : meta.width > meta.height ? 'landscape' : 'portrait') : null,
      sha256: sha(buf), path: p.replace(/\\/g, '/'), roles,
      isCover: bg?.cover === f || (!bg?.cover && files[0] === f), isHero: bg?.hero === f, isSocial: bg?.social === f,
      isCarousel: carousel.has(f), isStep: stepPhotos.has(f), order: ph?.order ?? null,
      hasBg: !!bg, hasEn: !!en, enPhotoMeta: !!en?.photos?.[f],
      sharedBgEn: !!bg && !!en, // снимките са общи (photos/ е една папка за двата езика)
      provenance: mfp.provenance ?? null, sourceSha256: mfp.sourceSha256 ?? null, sourceSize: mfp.sourceSize ?? null,
      trackedInGit: tracked ? tracked.has(p.replace(/\\/g, '/').replace(/^.*?(src\/content\/)/, '$1')) : null,
      publicStaticPath: false, // photos/ не е в public/ и не се копира в dist (проверява се отделно в public-url-inventory)
    });
  }
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'source-inventory.json'), JSON.stringify({ generatedBy: 'tools/image-protection/inventory.mjs', recipes: slugs.length, images: rows.length, items: rows }, null, 1));
const cols = ['assetId', 'slug', 'file', 'ext', 'bytes', 'width', 'height', 'orientation', 'shape', 'sha256', 'roles', 'order', 'hasBg', 'hasEn', 'provenance', 'trackedInGit', 'publicStaticPath'];
const esc = (v) => { const s = Array.isArray(v) ? v.join('|') : String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
fs.writeFileSync(path.join(OUT, 'source-inventory.csv'), [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n') + '\n');

// Обобщение
const sum = (a) => a.reduce((x, y) => x + y, 0);
const by = (k) => rows.reduce((m, r) => ((m[r[k]] = (m[r[k]] ?? 0) + 1), m), {});
const dup = new Map(); for (const r of rows) (dup.get(r.sha256) ?? dup.set(r.sha256, []).get(r.sha256)).push(r.assetId);
const longEdge = rows.map((r) => Math.max(r.width ?? 0, r.height ?? 0));
const summary = {
  recipes: slugs.length, images: rows.length, totalBytes: sum(rows.map((r) => r.bytes)), ext: by('ext'), shape: by('shape'), provenance: by('provenance'),
  longEdge: { min: Math.min(...longEdge), max: Math.max(...longEdge), over1600: longEdge.filter((x) => x > 1600).length, over1920: longEdge.filter((x) => x > 1920).length },
  roleCounts: rows.reduce((m, r) => { for (const x of r.roles) m[x] = (m[x] ?? 0) + 1; return m; }, {}),
  trackedInGit: tracked ? rows.filter((r) => r.trackedInGit).length : 'unknown',
  duplicateShaGroups: [...dup.values()].filter((v) => v.length > 1).length,
  withoutAlt: rows.filter((r) => !r.hasBg).length,
};
fs.writeFileSync(path.join(OUT, 'source-inventory-summary.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
