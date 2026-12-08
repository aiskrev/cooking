// Пълен инвентар на съдържанието (само четене): рецепти, снимки (SHA-256), липсващи/счупени препратки, BG/EN несъответствия.
// node tools/qa/audit-inventory.mjs <папка-рецепти> <изход>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parse } from 'yaml';

const root = process.argv[2], out = process.argv[3];
const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const fm = (f) => { const t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); const m = /^---\n([\s\S]*?)\n---/.exec(t); return m ? parse(m[1]) : null; };
const slugs = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const rec = [['slug', 'title_bg', 'title_en', 'publication', 'category', 'cuisine_field', 'has_en', 'photo_files', 'photo_meta', 'cover', 'cover_ok', 'orders_complete', 'en_order_equal', 'step_photo_refs', 'broken_refs', 'steps', 'ingredient_items']];
const med = [['slug', 'file', 'bytes', 'sha256', 'order_bg', 'order_en']];
const diff = [['slug', 'kind', 'detail']];
const sha = new Map(); let totalFiles = 0, broken = 0, enMismatch = 0, noOrder = 0;
for (const s of slugs) {
  const dir = path.join(root, s), bgf = path.join(dir, 'index.md');
  if (!fs.existsSync(bgf)) { diff.push([s, 'no-index', 'няма index.md']); continue; }
  let d; try { d = fm(bgf); } catch (e) { diff.push([s, 'bad-yaml', String(e.message).slice(0, 80)]); continue; }
  const enf = path.join(dir, 'index.en.md'); let e = null; if (fs.existsSync(enf)) { try { e = fm(enf); } catch { diff.push([s, 'bad-yaml-en', '']); } }
  const pd = path.join(dir, 'photos'); const files = fs.existsSync(pd) ? fs.readdirSync(pd).filter((f) => !f.startsWith('.')).sort() : [];
  const meta = d.photos ?? {};
  const refs = new Set([d.cover, ...(d.steps ?? []).map((x) => x.photo), ...(d.carousel ?? [])].filter(Boolean));
  const brokenRefs = [...refs].filter((r) => !files.includes(r)); const metaMissing = Object.keys(meta).filter((k) => !files.includes(k));
  const ordersComplete = files.every((f) => typeof meta[f]?.order === 'number');
  if (!ordersComplete && files.length) noOrder++;
  const enEq = e ? files.every((f) => (e.photos?.[f]?.order ?? null) === (meta[f]?.order ?? null)) : null;
  if (e && !enEq) { enMismatch++; diff.push([s, 'en-order-differs', 'order в EN ≠ BG']); }
  if (brokenRefs.length || metaMissing.length) { broken += brokenRefs.length + metaMissing.length; diff.push([s, 'broken-ref', [...brokenRefs, ...metaMissing].join(';')]); }
  rec.push([s, q(d.title), q(e?.title ?? ''), d.publication ?? 'published', d.category ?? '', d.cuisine ?? '', e ? 1 : 0, files.length, Object.keys(meta).length, d.cover ?? '', !d.cover || files.includes(d.cover) ? 1 : 0, ordersComplete ? 1 : 0, enEq === null ? '' : enEq ? 1 : 0, (d.steps ?? []).filter((x) => x.photo).length, brokenRefs.length + metaMissing.length, (d.steps ?? []).length, (d.ingredients ?? []).reduce((n, g) => n + (g.items?.length ?? 0), 0)]);
  for (const f of files) {
    const b = fs.readFileSync(path.join(pd, f)); const h = crypto.createHash('sha256').update(b).digest('hex'); totalFiles++;
    sha.set(h, [...(sha.get(h) ?? []), `${s}/${f}`]);
    med.push([s, f, b.length, h, meta[f]?.order ?? '', e?.photos?.[f]?.order ?? '']);
  }
}
const dups = [...sha.values()].filter((v) => v.length > 1);
for (const g of dups) diff.push([g[0].split('/')[0], 'identical-bytes', g.join(' = ')]);
fs.writeFileSync(path.join(out, 'RECIPE-INVENTORY.csv'), rec.map((r) => r.join(',')).join('\n'));
fs.writeFileSync(path.join(out, 'MEDIA-INVENTORY.csv'), med.map((r) => r.join(',')).join('\n'));
fs.writeFileSync(path.join(out, 'CONTENT-DIFFERENCES.csv'), diff.map((r) => r.map(q).join(',')).join('\n'));
const pub = {}; rec.slice(1).forEach((r) => { pub[r[3]] = (pub[r[3]] ?? 0) + 1; });
console.log(JSON.stringify({ directories: slugs.length, recipes: rec.length - 1, byPublication: pub, withEnglish: rec.slice(1).filter((r) => r[6] === 1).length, photoFiles: totalFiles, uniqueByHash: sha.size, identicalByteGroups: dups.length, brokenRefs: broken, enOrderMismatch: enMismatch, recipesWithoutCompleteOrder: noOrder }));
