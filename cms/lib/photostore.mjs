// Странична информация за снимките извън index.md: регистърът на произхода (manifest.json на рецептата) и бележки в кошчето.
// Когато снимка отиде в кошчето, нейният запис от регистъра на произхода, описанията (BG/EN) и връзката с оригинала се пазят до
// файла в кошчето, за да може връщането да е пълно, а регистърът да не сочи липсващ файл (това спираше публикуването).
import fs from 'node:fs';
import path from 'node:path';
import { photoDir } from './recipes.mjs';

const FILE_RE = /^[A-Za-z0-9._-]+$/;
const manifestPath = (ctx, slug) => path.join(path.dirname(photoDir(ctx, slug)), 'manifest.json');

function writeJsonAtomic(file, obj) {
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

export function readManifest(ctx, slug) {
  const p = manifestPath(ctx, slug);
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } // повреден регистър не се пипа
}

/** Изважда записите за `files` от регистъра на произхода и ги връща ({файл: запис}). Без регистър или без записи – {}. */
export function takeManifestEntries(ctx, slug, files) {
  const man = readManifest(ctx, slug);
  if (!man?.photos) return {};
  const out = {};
  for (const f of files) if (man.photos[f]) { out[f] = man.photos[f]; delete man.photos[f]; }
  if (Object.keys(out).length) writeJsonAtomic(manifestPath(ctx, slug), man);
  return out;
}

/** Връща записи в регистъра на произхода (само ако регистърът съществува или има какво да се върне). Съществуващ запис не се презаписва. */
export function putManifestEntries(ctx, slug, entries) {
  const keys = Object.keys(entries ?? {});
  if (!keys.length) return;
  const man = readManifest(ctx, slug) ?? { slug, photos: {} };
  man.photos ??= {};
  for (const f of keys) if (!man.photos[f]) man.photos[f] = entries[f];
  writeJsonAtomic(manifestPath(ctx, slug), man);
}

// ---------- Бележки в кошчето: trash/<рецепта>/.meta/<име в кошчето>.json ----------
const metaDir = (ctx, slug) => path.join(ctx.paths.trash, slug, '.meta');

export function writeTrashNote(ctx, slug, trashName, note) {
  if (!FILE_RE.test(trashName)) return;
  fs.mkdirSync(metaDir(ctx, slug), { recursive: true });
  writeJsonAtomic(path.join(metaDir(ctx, slug), trashName + '.json'), note);
}

export function readTrashNote(ctx, slug, trashName) {
  if (!FILE_RE.test(trashName)) return null;
  try { return JSON.parse(fs.readFileSync(path.join(metaDir(ctx, slug), trashName + '.json'), 'utf8')); } catch { return null; }
}

export function removeTrashNote(ctx, slug, trashName) {
  if (!FILE_RE.test(trashName)) return;
  fs.rmSync(path.join(metaDir(ctx, slug), trashName + '.json'), { force: true });
}

/** Връща връзката с оригинала (ред в media_assets), ако снимката е била качена през администрацията и редът липсва. */
export function restoreMediaRow(ctx, slug, file, row) {
  if (!row || ctx.db.get('SELECT id FROM media_assets WHERE recipe_slug = ? AND file = ?', slug, file)) return;
  ctx.db.run('INSERT INTO media_assets (recipe_slug, file, original_sha256, original_name, original_path, original_bytes, width, height, dhash, uploaded_by, created_at, crop, rotation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    slug, file, row.original_sha256, row.original_name, row.original_path, row.original_bytes, row.width, row.height, row.dhash, row.uploaded_by ?? null, row.created_at ?? Date.now(), row.crop ?? null, row.rotation ?? 0);
}
