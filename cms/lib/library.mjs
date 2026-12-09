// Глобална медийна библиотека (спецификация §21) и кошче за снимки. Само четене и безопасно връщане; нищо не се трие от тук без явно действие.
import fs from 'node:fs';
import path from 'node:path';
import { slugs, readRecipe, listPhotoFiles, photoDir, normalize, writeRecipe, recordRevision, PLACEHOLDER_ALT, SLUG_RE } from './recipes.mjs';
import { moveSync } from './util.mjs';
import { readTrashNote, removeTrashNote, putManifestEntries, restoreMediaRow } from './photostore.mjs';
import { readTranslation, writeTranslation, afterSourceSaved } from './translations.mjs';

export const PER_PAGE = 48;

export function libraryItems(ctx) {
  const out = [];
  for (const slug of slugs(ctx)) {
    const r = readRecipe(ctx, slug);
    if (!r || r.error) continue;
    const d = r.data, meta = d.photos ?? {};
    const stepOf = new Map((d.steps ?? []).map((s, i) => [s.photo, i + 1]).filter(([p]) => p));
    for (const file of listPhotoFiles(ctx, slug)) {
      const alt = meta[file]?.alt ?? '';
      out.push({
        slug, title: d.title ?? slug, category: d.category ?? '', publication: d.publication ?? 'published', file, ext: path.extname(file).slice(1).toLowerCase(),
        alt, noAlt: alt.length < 5, placeholder: alt.includes(PLACEHOLDER_ALT), isCover: d.cover === file, step: stepOf.get(file) ?? null, inFrames: (d.carousel ?? []).includes(file),
      });
    }
  }
  return out;
}

export function filterLibrary(items, { q = '', category = '', ext = '', flag = '' } = {}) {
  const s = q.trim().toLowerCase();
  return items.filter((i) => {
    if (s && !(i.slug.includes(s) || i.title.toLowerCase().includes(s) || i.file.toLowerCase().includes(s))) return false;
    if (category && i.category !== category) return false;
    if (ext && i.ext !== ext) return false;
    if (flag === 'noalt' && !i.noAlt) return false;
    if (flag === 'placeholder' && !i.placeholder) return false;
    if (flag === 'cover' && !i.isCover) return false;
    if (flag === 'step' && !i.step) return false;
    if (flag === 'plain' && (i.isCover || i.step || i.inFrames)) return false;
    return true;
  });
}

// ---------- Кошче ----------
const TRASH_RE = /^(\d{10,})-([A-Za-z0-9._-]+)$/;
export function listTrash(ctx) {
  if (!fs.existsSync(ctx.paths.trash)) return [];
  const out = [];
  for (const slug of fs.readdirSync(ctx.paths.trash)) {
    const dir = path.join(ctx.paths.trash, slug);
    if (!SLUG_RE.test(slug) || !fs.statSync(dir).isDirectory()) continue;
    const recipe = readRecipe(ctx, slug);
    for (const name of fs.readdirSync(dir)) {
      const m = TRASH_RE.exec(name); if (!m) continue;
      const st = fs.statSync(path.join(dir, name));
      if (!st.isFile()) continue;
      // бележката от изтриването (v5): описание, място, роли, стъпки, кой е изтрил; при стари записи липсва
      const note = readTrashNote(ctx, slug, name);
      const roles = Array.isArray(note?.roles) ? note.roles : Object.keys(note?.roles ?? {}).filter((k) => note.roles[k]);
      out.push({
        slug, name, file: m[2], at: Number(m[1]), bytes: st.size, recipeExists: !!recipe, title: recipe?.data?.title ?? '',
        alt: note?.bg?.alt && !String(note.bg.alt).includes(PLACEHOLDER_ALT) ? String(note.bg.alt) : '', position: note?.bg?.order ?? null,
        roles, steps: Array.isArray(note?.steps) ? note.steps.map((i) => Number(i) + 1).filter((n) => n > 0) : [], by: note?.by ?? null, hasNote: !!note,
        originalName: note?.media?.original_name ? String(note.media.original_name) : null,
      });
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

function locate(ctx, slug, name) {
  if (!SLUG_RE.test(slug) || !TRASH_RE.test(name)) return null;
  const p = path.join(ctx.paths.trash, slug, name);
  return fs.existsSync(p) ? p : null;
}

/**
 * Връща снимка от кошчето в рецептата. Ако има бележка от изтриването – със старите описания (BG/EN), мястото в историята,
 * записа в регистъра на произхода и връзката с оригинала; иначе с временно описание (чака собствено описание преди публикуване).
 * Ролите (заглавна, стъпка) не се връщат автоматично, ако междувременно са заети от друга снимка – освен при отмяна (reclaimRoles).
 */
export function restoreTrashed(ctx, slug, name, userId, { reclaimRoles = false } = {}) {
  const src = locate(ctx, slug, name); if (!src) return { status: 404, error: 'Файлът не е намерен в кошчето.' };
  const r = readRecipe(ctx, slug); if (!r || r.error) return { status: 409, error: 'Рецептата вече не съществува – снимката не може да се върне.' };
  const file = TRASH_RE.exec(name)[2];
  if (listPhotoFiles(ctx, slug).includes(file)) return { status: 409, error: `В рецептата вече има снимка „${file}“.` };
  const note = readTrashNote(ctx, slug, name);
  fs.mkdirSync(photoDir(ctx, slug), { recursive: true });
  moveSync(src, path.join(photoDir(ctx, slug), file));
  const photos = { ...(r.data.photos ?? {}) };
  const meta = note?.bg ? { ...note.bg } : { alt: PLACEHOLDER_ALT };
  // старото място: снимките от това място нататък се изместват с една позиция
  const ordered = listPhotoFiles(ctx, slug).filter((f) => f !== file).sort((x, y) => (photos[x]?.order ?? 1e9) - (photos[y]?.order ?? 1e9) || x.localeCompare(y, 'en', { numeric: true }));
  const at = Number.isInteger(meta.order) ? Math.max(0, Math.min(ordered.length, meta.order - 1)) : ordered.length;
  ordered.splice(at, 0, file);
  photos[file] = meta;
  ordered.forEach((f, i) => { photos[f] = { ...(photos[f] ?? { alt: PLACEHOLDER_ALT }), order: i + 1 }; });
  const next = { ...r.data, photos };
  for (const role of note?.roles ?? []) if (reclaimRoles || !r.data[role] || !listPhotoFiles(ctx, slug).includes(r.data[role])) next[role] = file;
  if (note?.steps?.length) next.steps = (r.data.steps ?? []).map((s, i) => (note.steps.includes(i) && !s.photo ? { ...s, photo: file } : s));
  if (note?.carousel && !(r.data.carousel ?? []).includes(file) && (r.data.carousel ?? []).length < 10) next.carousel = [...(r.data.carousel ?? []), file];
  const d = normalize(next, r.data);
  d.date = String(r.data.date).slice(0, 10);
  writeRecipe(ctx, slug, d, r.body);
  recordRevision(ctx, slug, 'save', d, r.body, userId);
  if (note?.manifest) putManifestEntries(ctx, slug, { [file]: note.manifest });
  if (note?.media) restoreMediaRow(ctx, slug, file, note.media);
  const en = readTranslation(ctx, slug);
  if (note?.en && en && !en.error && !en.data.photos?.[file]) writeTranslation(ctx, slug, { ...en.data, photos: { ...(en.data.photos ?? {}), [file]: note.en } }, en.body);
  afterSourceSaved(ctx, slug, d, r.body, userId);
  removeTrashNote(ctx, slug, name);
  return { ok: true, slug, file, position: at + 1, full: !!note };
}

/** Окончателно изтриване на файл от кошчето (необратимо). */
export function purgeTrashed(ctx, slug, name) {
  const src = locate(ctx, slug, name); if (!src) return { status: 404, error: 'Файлът не е намерен в кошчето.' };
  fs.rmSync(src);
  removeTrashNote(ctx, slug, name);
  return { ok: true };
}
