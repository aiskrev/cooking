// Опис на съдържанието за одита на v5 (само четене): рецепти, снимки (SHA-256, размери), роли, стъпки, BG/EN, регистър.
//   node tools/qa/audit-inventory-v5.mjs <папка-рецепти> <изходна-папка> <BEFORE|AFTER>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parse } from 'yaml';
import sharp from 'sharp';

const [root, outDir, tag = 'BEFORE'] = process.argv.slice(2);
const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const fm = (f) => { const t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); const m = /^---\n([\s\S]*?)\n---/.exec(t); return m ? parse(m[1]) : null; };
const IMG = /\.(webp|jpe?g|png|avif)$/i;
const slugs = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('.')).map((d) => d.name).sort();

const recipes = [['slug', 'publication', 'title_bg', 'title_en', 'has_en', 'category', 'cuisine', 'photos', 'cover', 'hero', 'social', 'step_photos', 'carousel', 'index_md_sha256', 'index_en_md_sha256']];
const media = [['slug', 'file', 'sha256', 'bytes', 'width', 'height', 'order_bg', 'order_en', 'roles', 'steps']];
const assoc = {};
const issues = { brokenCover: [], brokenHero: [], brokenSocial: [], brokenStep: [], brokenCarousel: [], metaWithoutFile: [], fileWithoutMeta: [], enKeyMismatch: [], enOrderMismatch: [], staleManifest: [], orderGaps: [], parseErrors: [] };
const hashes = new Map();
const counts = { recipes: 0, published: 0, draft: 0, archived: 0, other: 0, bg: 0, en: 0, photos: 0, categories: new Set(), cuisines: new Set(), trashNotesNA: true };

for (const slug of slugs) {
  const dir = path.join(root, slug);
  const bgf = path.join(dir, 'index.md'), enf = path.join(dir, 'index.en.md');
  if (!fs.existsSync(bgf)) continue;
  let d, e = null;
  try { d = fm(bgf) ?? {}; } catch (err) { issues.parseErrors.push(`${slug}: ${err.message}`); continue; }
  try { e = fs.existsSync(enf) ? fm(enf) : null; } catch (err) { issues.parseErrors.push(`${slug} (en): ${err.message}`); }
  counts.recipes++; counts.bg++; if (e) counts.en++;
  const pub = d.publication ?? 'published'; counts[['published', 'draft', 'archived'].includes(pub) ? pub : 'other']++;
  if (d.category) counts.categories.add(d.category); if (d.cuisine) counts.cuisines.add(d.cuisine);
  const pdir = path.join(dir, 'photos');
  const files = fs.existsSync(pdir) ? fs.readdirSync(pdir).filter((f) => IMG.test(f)).sort() : [];
  const meta = d.photos ?? {}, emeta = e?.photos ?? {};
  const order = Object.keys(meta).sort((a, b) => (meta[a]?.order ?? 1e9) - (meta[b]?.order ?? 1e9) || a.localeCompare(b));
  const has = new Set(files);
  for (const k of Object.keys(meta)) if (!has.has(k)) issues.metaWithoutFile.push(`${slug}/${k}`);
  for (const f of files) if (!(f in meta)) issues.fileWithoutMeta.push(`${slug}/${f}`);
  if (e && e.photos) {
    const a = Object.keys(meta).sort().join('|'), b = Object.keys(emeta).sort().join('|');
    if (a !== b) issues.enKeyMismatch.push(slug);
    else if (order.some((k) => (emeta[k]?.order ?? null) !== (meta[k]?.order ?? null))) issues.enOrderMismatch.push(slug);
  }
  const ords = order.map((k) => meta[k]?.order).filter((x) => x != null);
  if (ords.length && ords.some((v, i) => v !== i + 1)) issues.orderGaps.push(slug);
  for (const [k, list] of [['cover', issues.brokenCover], ['hero', issues.brokenHero], ['social', issues.brokenSocial]]) if (d[k] && !has.has(d[k])) list.push(`${slug}/${d[k]}`);
  const stepPhotos = (d.steps ?? []).map((s, i) => [i + 1, s?.photo]).filter(([, p]) => p);
  for (const [i, p] of stepPhotos) if (!has.has(p)) issues.brokenStep.push(`${slug}#${i}/${p}`);
  for (const p of d.carousel ?? []) if (!has.has(p)) issues.brokenCarousel.push(`${slug}/${p}`);
  const mf = path.join(dir, 'manifest.json');
  if (fs.existsSync(mf)) {
    try {
      const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
      const list = Array.isArray(m.photos) ? m.photos : Array.isArray(m) ? m : [];
      for (const it of list) { const f = it?.file ?? it?.target ?? it?.name; if (f && IMG.test(f) && !has.has(path.basename(f))) issues.staleManifest.push(`${slug}/${path.basename(f)}`); }
    } catch (err) { issues.parseErrors.push(`${slug}/manifest.json: ${err.message}`); }
  }
  for (const f of files) {
    const buf = fs.readFileSync(path.join(pdir, f));
    const h = sha(buf);
    let w = '', hh = '';
    try { const md = await sharp(buf).metadata(); w = md.width; hh = md.height; } catch { /* */ }
    const roles = ['cover', 'hero', 'social'].filter((k) => d[k] === f);
    const steps = stepPhotos.filter(([, p]) => p === f).map(([i]) => i);
    media.push([slug, f, h, buf.length, w, hh, meta[f]?.order ?? '', emeta[f]?.order ?? '', roles.join('+'), steps.join('+')]);
    if (!hashes.has(h)) hashes.set(h, []); hashes.get(h).push(`${slug}/${f}`);
    counts.photos++;
  }
  assoc[slug] = { order, cover: d.cover ?? null, hero: d.hero ?? null, social: d.social ?? null, steps: Object.fromEntries(stepPhotos), carousel: d.carousel ?? null };
  const fsha = (f) => (fs.existsSync(f) ? sha(fs.readFileSync(f)) : '');
  recipes.push([slug, pub, d.title ?? '', e?.title ?? '', e ? 1 : 0, d.category ?? '', d.cuisine ?? '', files.length, d.cover ?? '', d.hero ?? '', d.social ?? '', stepPhotos.length, (d.carousel ?? []).length, fsha(bgf), fsha(enf)]);
}
const dup = [...hashes.entries()].filter(([, v]) => v.length > 1).map(([h, v]) => ({ sha256: h, files: v }));
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, `RECIPE-INVENTORY-${tag}.csv`), recipes.map((r) => r.map(q).join(',')).join('\n') + '\n');
fs.writeFileSync(path.join(outDir, `MEDIA-INVENTORY-${tag}.csv`), media.map((r) => r.map(q).join(',')).join('\n') + '\n');
fs.writeFileSync(path.join(outDir, `IMAGE-ASSOCIATIONS-${tag}.json`), JSON.stringify(assoc, null, 1));
const summary = {
  generatedAt: new Date().toISOString(), source: root, recipes: counts.recipes, published: counts.published, draft: counts.draft, archived: counts.archived, otherPublication: counts.other,
  bgVersions: counts.bg, enVersions: counts.en, categories: counts.categories.size, cuisines: counts.cuisines.size, photoFiles: counts.photos,
  duplicateContentGroups: dup.length, duplicateFiles: dup.reduce((s, g) => s + g.files.length, 0),
  issueCounts: Object.fromEntries(Object.entries(issues).map(([k, v]) => [k, v.length])), issues, duplicates: dup.slice(0, 200),
  note: 'Media trash entries, revisions and originals live in the CMS data volume (production server) and are not part of this repository snapshot.',
};
fs.writeFileSync(path.join(outDir, tag === 'BEFORE' ? 'DATA-INTEGRITY-BASELINE.json' : 'DATA-INTEGRITY-AFTER.json'), JSON.stringify(summary, null, 1));
console.log(JSON.stringify({ ...summary, issues: undefined, duplicates: undefined }));
