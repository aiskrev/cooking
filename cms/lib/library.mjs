// Глобална медийна библиотека (спецификация §21) и кошче за снимки. Само четене и безопасно връщане; нищо не се трие от тук без явно действие.
import fs from 'node:fs';
import path from 'node:path';
import { slugs, readRecipe, listPhotoFiles, photoDir, normalize, writeRecipe, recordRevision, PLACEHOLDER_ALT, SLUG_RE } from './recipes.mjs';
import { moveSync } from './util.mjs';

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
    for (const name of fs.readdirSync(dir)) {
      const m = TRASH_RE.exec(name); if (!m) continue;
      const st = fs.statSync(path.join(dir, name));
      out.push({ slug, name, file: m[2], at: Number(m[1]), bytes: st.size, recipeExists: !!readRecipe(ctx, slug) });
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

function locate(ctx, slug, name) {
  if (!SLUG_RE.test(slug) || !TRASH_RE.test(name)) return null;
  const p = path.join(ctx.paths.trash, slug, name);
  return fs.existsSync(p) ? p : null;
}

/** Връща снимка от кошчето в рецептата с временно описание (чака собствено описание преди публикуване). */
export function restoreTrashed(ctx, slug, name, userId) {
  const src = locate(ctx, slug, name); if (!src) return { status: 404, error: 'Файлът не е намерен в кошчето.' };
  const r = readRecipe(ctx, slug); if (!r || r.error) return { status: 409, error: 'Рецептата вече не съществува – снимката не може да се върне.' };
  const file = TRASH_RE.exec(name)[2];
  if (listPhotoFiles(ctx, slug).includes(file)) return { status: 409, error: `В рецептата вече има снимка „${file}“.` };
  fs.mkdirSync(photoDir(ctx, slug), { recursive: true });
  moveSync(src, path.join(photoDir(ctx, slug), file));
  const d = normalize({ ...r.data, photos: { ...(r.data.photos ?? {}), [file]: { alt: PLACEHOLDER_ALT } } }, r.data);
  d.date = String(r.data.date).slice(0, 10);
  writeRecipe(ctx, slug, d, r.body);
  recordRevision(ctx, slug, 'save', d, r.body, userId);
  return { ok: true, slug, file };
}

/** Окончателно изтриване на файл от кошчето (необратимо). */
export function purgeTrashed(ctx, slug, name) {
  const src = locate(ctx, slug, name); if (!src) return { status: 404, error: 'Файлът не е намерен в кошчето.' };
  fs.rmSync(src);
  return { ok: true };
}
