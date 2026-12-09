// Глобална медийна библиотека (спецификация §21) и кошче за снимки. Само четене и безопасно връщане; нищо не се трие от тук без явно действие.
import fs from 'node:fs';
import path from 'node:path';
import { slugs, readRecipe, listPhotoFiles, photoDir, normalize, writeRecipe, recordRevision, PLACEHOLDER_ALT, SLUG_RE } from './recipes.mjs';
import { moveSync } from './util.mjs';
import { readTrashNote, removeTrashNote, putManifestEntries, restoreMediaRow } from './photostore.mjs';
import { readTranslation, writeTranslation, afterSourceSaved } from './translations.mjs';
import { readRegistry } from './cuisine-store.mjs';

export const PER_PAGE = 48;

export function libraryItems(ctx, { dupes = [] } = {}) {
  const out = [];
  const reg = readRegistry(ctx);
  const cuisineName = new Map((reg?.cuisines ?? []).map((c) => [c.id, c.bg ?? c.id]));
  // §29: „свързани рецепти“ – същото съдържание (SHA-256) в други рецепти, по таблицата с хешове (дубликати)
  const twins = new Map();
  for (const g of dupes) for (const p of g.files) twins.set(p, g.files.filter((x) => x !== p));
  for (const slug of slugs(ctx)) {
    const r = readRecipe(ctx, slug);
    if (!r || r.error) continue;
    const d = r.data, meta = d.photos ?? {};
    const stepOf = new Map((d.steps ?? []).map((s, i) => [s.photo, i + 1]).filter(([p]) => p));
    const cuisines = (reg?.assignments?.[slug] ?? []).map((id) => ({ id, name: cuisineName.get(id) ?? id }));
    for (const file of listPhotoFiles(ctx, slug)) {
      const alt = meta[file]?.alt ?? '';
      let st = null; try { st = fs.statSync(path.join(photoDir(ctx, slug), file)); } catch { /* изчезнал файл */ }
      const also = (twins.get(`${slug}/${file}`) ?? []).map((x) => x.split('/')[0]).filter((x) => x !== slug);
      out.push({
        slug, title: d.title ?? slug, category: d.category ?? '', publication: d.publication ?? 'published', file, ext: path.extname(file).slice(1).toLowerCase(),
        alt, noAlt: alt.length < 5, placeholder: alt.includes(PLACEHOLDER_ALT), isCover: d.cover === file, step: stepOf.get(file) ?? null, inFrames: (d.carousel ?? []).includes(file),
        cuisines, bytes: st?.size ?? 0, mtime: st?.mtimeMs ?? 0, orphan: !meta[file], dup: twins.has(`${slug}/${file}`), alsoIn: [...new Set(also)],
        roleHero: d.hero === file, roleSocial: d.social === file, caption: meta[file]?.caption ?? '', stage: meta[file]?.stage ?? '',
      });
    }
  }
  return out;
}

/** §29: подредба на библиотеката. */
export const LIBRARY_SORTS = { recipe: 'По рецепта', name: 'По име на файла', newest: 'Най-нови', oldest: 'Най-стари', size: 'Най-големи' };
const natural = new Intl.Collator('bg', { numeric: true, sensitivity: 'base' });
export function sortLibrary(items, sort = 'recipe') {
  const a = items.slice();
  if (sort === 'name') a.sort((x, y) => natural.compare(x.file, y.file) || x.slug.localeCompare(y.slug));
  else if (sort === 'newest') a.sort((x, y) => y.mtime - x.mtime);
  else if (sort === 'oldest') a.sort((x, y) => x.mtime - y.mtime);
  else if (sort === 'size') a.sort((x, y) => y.bytes - x.bytes);
  return a;
}

export function filterLibrary(items, { q = '', category = '', ext = '', flag = '', cuisine = '', since = '', now = Date.now() } = {}) {
  const s = q.trim().toLowerCase();
  const days = { 7: 7, 30: 30, 365: 365 }[since] ?? 0;
  return items.filter((i) => {
    if (cuisine && !(i.cuisines ?? []).some((c) => c.id === cuisine)) return false;
    if (days && !(i.mtime && now - i.mtime <= days * 864e5)) return false;
    if (flag === 'orphan' && !i.orphan) return false;
    if (flag === 'dup' && !i.dup) return false;
    if (flag === 'archived' && i.publication !== 'archived') return false;
    if (flag === 'draft' && i.publication !== 'draft') return false;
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
export function restoreTrashed(ctx, slug, name, userId, { reclaimRoles = false, target = '' } = {}) {
  const src = locate(ctx, slug, name); if (!src) return { status: 404, error: 'Файлът не е намерен в кошчето.' };
  if (target && target !== slug) return restoreToOther(ctx, slug, name, src, target, userId);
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

/** Свободно име в рецептата: никога не презаписва друга снимка със същото име (§26/§19). */
export function freeName(taken, file) {
  if (!taken.has(file)) return file;
  const dot = file.lastIndexOf('.'), base = dot > 0 ? file.slice(0, dot) : file, ext = dot > 0 ? file.slice(dot) : '';
  for (let i = 2; i < 1000; i++) { const n = `${base}-${i}${ext}`; if (!taken.has(n)) return n; }
  return null;
}

/**
 * Връщане от кошчето в ДРУГА рецепта (§19 „Възстанови в друга рецепта“). Снимката отива последна в галерията
 * на целевата рецепта с описанието си; ролите (заглавна и пр.) и връзките със стъпки НЕ се пренасят – те се
 * отнасят до старата рецепта. При съвпадение на името файлът получава ново име (без презаписване).
 */
function restoreToOther(ctx, slug, name, src, target, userId) {
  if (!SLUG_RE.test(target)) return { status: 400, error: 'Невалидна целева рецепта.' };
  const r = readRecipe(ctx, target); if (!r || r.error) return { status: 404, error: 'Целевата рецепта не съществува.' };
  const orig = TRASH_RE.exec(name)[2];
  const files = listPhotoFiles(ctx, target);
  const file = freeName(new Set(files), orig); if (!file) return { status: 409, error: 'Няма свободно име за снимката.' };
  const note = readTrashNote(ctx, slug, name);
  fs.mkdirSync(photoDir(ctx, target), { recursive: true });
  moveSync(src, path.join(photoDir(ctx, target), file));
  const photos = { ...(r.data.photos ?? {}) };
  const { order: _o, ...bg } = note?.bg ?? { alt: PLACEHOLDER_ALT };
  const ordered = files.slice().sort((x, y) => (photos[x]?.order ?? 1e9) - (photos[y]?.order ?? 1e9) || x.localeCompare(y, 'en', { numeric: true }));
  ordered.push(file);
  photos[file] = bg.alt ? bg : { ...bg, alt: PLACEHOLDER_ALT };
  ordered.forEach((f, i) => { photos[f] = { ...(photos[f] ?? { alt: PLACEHOLDER_ALT }), order: i + 1 }; });
  const d = normalize({ ...r.data, photos }, r.data);
  d.date = String(r.data.date).slice(0, 10);
  writeRecipe(ctx, target, d, r.body);
  recordRevision(ctx, target, 'save', d, r.body, userId);
  if (note?.manifest) putManifestEntries(ctx, target, { [file]: note.manifest });
  const en = readTranslation(ctx, target);
  if (note?.en && en && !en.error && !en.data.photos?.[file]) { const { order: _e, ...enMeta } = note.en; writeTranslation(ctx, target, { ...en.data, photos: { ...(en.data.photos ?? {}), [file]: enMeta } }, en.body); }
  afterSourceSaved(ctx, target, d, r.body, userId);
  removeTrashNote(ctx, slug, name);
  return { ok: true, slug: target, from: slug, file, renamed: file !== orig, position: ordered.length, full: !!note };
}

/** Окончателно изтриване на файл от кошчето (необратимо). */
export function purgeTrashed(ctx, slug, name) {
  const src = locate(ctx, slug, name); if (!src) return { status: 404, error: 'Файлът не е намерен в кошчето.' };
  fs.rmSync(src);
  removeTrashNote(ctx, slug, name);
  return { ok: true };
}
