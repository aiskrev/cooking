// Операции със снимки за визуалната галерия (v5): изтриване на група в кошчето, отмяна, роли (заглавна/герой/социална),
// местене и копиране между рецепти. Всяка операция:
//   * проверява версията на рецептата (оптимистична конкурентност – чужда по-нова промяна не се презаписва);
//   * пише index.md веднъж (атомарно), записва ревизия и синхронизира английската версия;
//   * пази файловете: изтритото отива в кошчето с бележка (описания, роли, произход, връзка с оригинала);
//   * при местене/копиране първо подготвя целта и чак след успешен запис пипа източника; при грешка връща целта (компенсация).
import fs from 'node:fs';
import path from 'node:path';
import { slugs, readRecipe, writeRecipe, recordRevision, normalize, listPhotoFiles, photoDir, SLUG_RE, PLACEHOLDER_ALT } from './recipes.mjs';
import { moveToTrash, restoreFromTrash, mediaFor } from './media.mjs';
import { readTranslation, writeTranslation, afterSourceSaved } from './translations.mjs';
import { takeManifestEntries, putManifestEntries, readManifest, restoreMediaRow } from './photostore.mjs';
import { restoreTrashed } from './library.mjs';

const FILE_RE = /^[A-Za-z0-9._-]+$/;
const ROLE_KEYS = ['cover', 'hero', 'social'];
const fail = (status, error, extra = {}) => ({ ok: false, status, error, ...extra });
const byOrder = (photos) => (a, b) => (photos[a]?.order ?? 1e9) - (photos[b]?.order ?? 1e9) || a.localeCompare(b, 'en', { numeric: true });
export const orderOf = (ctx, slug, data) => listPhotoFiles(ctx, slug).sort(byOrder(data.photos ?? {}));

function load(ctx, slug, expectedMtime) {
  if (!SLUG_RE.test(String(slug ?? ''))) return [null, fail(400, 'Невалиден адрес на рецепта.')];
  const r = readRecipe(ctx, slug);
  if (!r || r.error) return [null, fail(404, 'Рецептата не е намерена.')];
  if (typeof expectedMtime === 'number' && Math.abs(expectedMtime - r.mtime) > 1) {
    return [null, fail(409, 'Рецептата е променена от друг раздел или потребител, откакто сте я отворили. Презаредете, за да видите промяната.', { conflict: true, mtime: r.mtime })];
  }
  return [r, null];
}

function checkFiles(ctx, slug, files) {
  if (!Array.isArray(files) || !files.length) return fail(400, 'Не са избрани снимки.');
  if (files.length > 500 || files.some((f) => typeof f !== 'string' || !FILE_RE.test(f))) return fail(400, 'Невалиден списък със снимки.');
  if (new Set(files).size !== files.length) return fail(422, 'Една снимка е посочена повече от веднъж.');
  const have = new Set(listPhotoFiles(ctx, slug));
  const missing = files.filter((f) => !have.has(f));
  if (missing.length) return fail(404, `Снимката „${missing[0]}“ вече не е в рецептата – презаредете страницата.`, { missing });
  return null;
}

/** Записва BG данните (с подредба 1..n по `order`), ревизия и английската версия. `enEdit(photos)` променя снимките в EN преди синхронизацията. */
function commit(ctx, r, next, { action, userId, enEdit }) {
  const order = next.__order; delete next.__order;
  const photos = { ...(next.photos ?? {}) };
  if (order) order.forEach((f, i) => { photos[f] = { ...(photos[f] ?? { alt: PLACEHOLDER_ALT }), order: i + 1 }; });
  const d = normalize({ ...next, photos, publication: r.data.publication }, r.data);
  d.date = String(r.data.date).slice(0, 10);
  if (r.data.updated) d.updated = String(r.data.updated).slice(0, 10);
  writeRecipe(ctx, r.slug, d, r.body);
  const rev = recordRevision(ctx, r.slug, action, d, r.body, userId);
  const en = readTranslation(ctx, r.slug);
  if (enEdit && en && !en.error) {
    const p = enEdit({ ...(en.data.photos ?? {}) });
    if (p) writeTranslation(ctx, r.slug, { ...en.data, photos: p }, en.body);
  }
  const translation = afterSourceSaved(ctx, r.slug, d, r.body, userId);
  const fresh = readRecipe(ctx, r.slug);
  return { rev, data: fresh.data, mtime: fresh.mtime, order: orderOf(ctx, r.slug, fresh.data), files: listPhotoFiles(ctx, r.slug), translation };
}

/** Данните на рецептата без снимките `gone`: роли, стъпки, фото-история и описания се освобождават; заглавната – с изрична резервна. */
function without(ctx, r, gone) {
  const d = r.data; const set = new Set(gone);
  const order = orderOf(ctx, r.slug, d).filter((f) => !set.has(f));
  const next = { ...d, photos: Object.fromEntries(Object.entries(d.photos ?? {}).filter(([f]) => !set.has(f))) };
  const changed = {};
  for (const k of ROLE_KEYS) if (set.has(d[k])) { next[k] = ''; changed[k] = null; }
  // заглавната е задължителна за публикувана рецепта: изрична резервна – първата останала снимка (съобщава се на потребителя)
  if (set.has(d.cover) && order.length) { next.cover = order[0]; changed.cover = order[0]; }
  next.carousel = (d.carousel ?? []).filter((f) => !set.has(f));
  if (!next.carousel.length) delete next.carousel;
  next.steps = (d.steps ?? []).map((s) => (set.has(s.photo) ? { ...s, photo: '' } : s));
  next.__order = order;
  return { next, changed };
}

/** Какво ще засегне премахването на снимки (за ясно потвърждение в интерфейса преди действието). */
export function impactOf(ctx, slug, files) {
  const r = readRecipe(ctx, slug); if (!r || r.error) return null;
  const d = r.data; const set = new Set(files);
  return {
    count: files.length,
    roles: ROLE_KEYS.filter((k) => set.has(d[k])),
    steps: (d.steps ?? []).flatMap((s, i) => (set.has(s.photo) ? [{ step: i + 1, title: s.title || '' }] : [])),
    inStory: (d.carousel ?? []).filter((f) => set.has(f)).length,
  };
}

/** Снимка на текстовите файлове и връзките с оригиналите преди операция; връщането е с най-малко писане, за да стане и при пълен диск. */
function snapshot(ctx, slug, files) {
  const dir = path.dirname(photoDir(ctx, slug));
  const texts = ['index.md', 'index.en.md', 'manifest.json'].map((n) => path.join(dir, n)).filter((p) => fs.existsSync(p)).map((p) => [p, fs.readFileSync(p)]);
  const media = files.map((f) => [f, mediaFor(ctx, slug, f)]);
  return () => {
    const failed = [];
    const step = (what, fn) => { try { fn(); } catch (e) { failed.push(`${what}: ${e.message}`); } };
    const have = () => new Set(listPhotoFiles(ctx, slug));
    for (const f of files) if (!have().has(f)) step(f, () => { if (!restoreFromTrash(ctx, slug, f)) throw new Error('не е в кошчето'); });
    for (const [p, buf] of texts) step(path.basename(p), () => {
      if (fs.existsSync(p) && fs.readFileSync(p).equals(buf)) return;
      const tmp = `${p}.tmp-${process.pid}`; fs.writeFileSync(tmp, buf); fs.renameSync(tmp, p);
    });
    for (const [f, row] of media) if (row) step(f, () => { if (!mediaFor(ctx, slug, f)) restoreMediaRow(ctx, slug, f, row); });
    return failed;
  };
}

// ---------- Изтриване в кошчето (една или група снимки) ----------
export function trashPhotos(ctx, slug, files, { expectedMtime, userId } = {}) {
  const [r, e] = load(ctx, slug, expectedMtime); if (e) return e;
  const bad = checkFiles(ctx, slug, files); if (bad) return bad;
  const d = r.data;
  const en = readTranslation(ctx, slug);
  const pos = orderOf(ctx, slug, d);
  const { next, changed } = without(ctx, r, files);
  const trashed = [];
  const undo = snapshot(ctx, slug, files);
  try {
  for (const f of files) {
    const name = moveToTrash(ctx, slug, f, {
      bg: d.photos?.[f] ? { ...d.photos[f], order: pos.indexOf(f) + 1 } : { alt: PLACEHOLDER_ALT, order: pos.indexOf(f) + 1 },
      en: en && !en.error ? en.data.photos?.[f] ?? null : null,
      roles: ROLE_KEYS.filter((k) => d[k] === f),
      steps: (d.steps ?? []).flatMap((s, i) => (s.photo === f ? [i] : [])),
      carousel: (d.carousel ?? []).includes(f), by: userId ?? null,
    });
    if (!name) { // не би трябвало да се случи (файлът е проверен); връщат се вече преместените, за да няма частично изтриване
      throw new Error(`Снимката „${f}“ не можа да се премести в кошчето.`);
    }
    trashed.push({ file: f, name });
  }
  const out = commit(ctx, r, next, { action: 'photo-trash', userId, enEdit: (p) => { for (const f of files) delete p[f]; return p; } });
  return { ok: true, trashed, coverChanged: changed.cover !== undefined ? changed.cover : undefined, ...out };
  } catch (e) { // напр. пълен диск: снимката не бива да остане в кошчето, докато рецептата още я посочва
    console.error('[photo-trash]', slug, e);
    const failed = undo();
    if (failed.length) return fail(500, `Изтриването не успя и не всичко можа да се върне (${failed.join('; ')}). Освободете място и проверете кошчето.`);
    return fail(500, e.code === 'ENOSPC' ? 'Няма място на диска. Нищо не е изтрито.' : 'Изтриването не успя. Нищо не е изтрито.');
  }
}

/** Отмяна на изтриване: връща снимките от кошчето на старите им места, с ролите им (дори ако междувременно са дадени на резервна). */
export function untrashPhotos(ctx, slug, names, { userId } = {}) {
  if (!Array.isArray(names) || !names.length || names.length > 500) return fail(400, 'Няма какво да се върне.');
  // по възходящ ред на старите места, за да се възстанови точният ред
  const notes = names.map((n) => ({ n, o: noteOrder(ctx, slug, n) })).sort((a, b) => a.o - b.o);
  const prevMtime = readRecipe(ctx, slug)?.mtime; // за редактора: дали някой друг е записвал преди това
  const done = [];
  for (const { n } of notes) {
    const res = restoreTrashed(ctx, slug, String(n), userId, { reclaimRoles: true });
    if (res.error) return fail(res.status ?? 409, res.error, { restored: done });
    done.push(res.file);
  }
  const fresh = readRecipe(ctx, slug);
  return { ok: true, restored: done, data: fresh.data, mtime: fresh.mtime, prevMtime, order: orderOf(ctx, slug, fresh.data), files: listPhotoFiles(ctx, slug) };
}
function noteOrder(ctx, slug, name) {
  try { return JSON.parse(fs.readFileSync(path.join(ctx.paths.trash, slug, '.meta', name + '.json'), 'utf8')).bg?.order ?? 1e9; } catch { return 1e9; }
}

// ---------- Роли: заглавна, отделен герой, социална снимка ----------
/** `roles` = { cover?, hero?, social? }; празен низ маха отделния герой/социалната (тогава важи заглавната). Ред и стъпки не се пипат. */
export function setRoles(ctx, slug, roles, { expectedMtime, userId } = {}) {
  const [r, e] = load(ctx, slug, expectedMtime); if (e) return e;
  const files = listPhotoFiles(ctx, slug);
  const next = { ...r.data };
  for (const k of ROLE_KEYS) {
    if (!(k in (roles ?? {}))) continue;
    const v = roles[k];
    if (v === '' || v === null) { if (k === 'cover') return fail(422, 'Рецептата трябва да има заглавна снимка.'); delete next[k]; continue; }
    if (typeof v !== 'string' || !files.includes(v)) return fail(404, 'Снимката не е намерена в рецептата.');
    next[k] = v;
  }
  const out = commit(ctx, r, next, { action: 'photo-roles', userId });
  return { ok: true, cover: out.data.cover ?? null, hero: out.data.hero ?? null, social: out.data.social ?? null, ...out };
}

// ---------- Местене и копиране между рецепти ----------
function freeName(dir, file, taken) {
  const ext = path.extname(file); const base = file.slice(0, -ext.length);
  let n = file, i = 2;
  while (taken.has(n) || fs.existsSync(path.join(dir, n))) n = `${base}-${i++}${ext}`;
  return n;
}

/**
 * Мести или копира снимки от `from` в `to` и ги поставя от позиция `position` (1-базирана; null = в края).
 * Файлът не се прекодира (същите байтове), описанията BG/EN, произходът и връзката с оригинала се пренасят.
 * Ако в целта има файл със същото име – новото име получава суфикс (-2, -3…); нищо не се презаписва.
 */
export function transferPhotos(ctx, { from, to, files, mode, position = null, expectedMtime, userId } = {}) {
  if (!['move', 'copy'].includes(mode)) return fail(400, 'Изберете „Премести“ или „Копирай“.');
  if (from === to) return fail(422, 'Изберете друга рецепта.');
  const [src, e1] = load(ctx, from, expectedMtime); if (e1) return e1;
  const [dst, e2] = load(ctx, to); if (e2) return e2.status === 404 ? fail(404, 'Рецептата, в която местите, не е намерена.') : e2;
  const bad = checkFiles(ctx, from, files); if (bad) return bad;
  const U = ctx.config.upload;
  if (listPhotoFiles(ctx, to).length + files.length > U.maxPhotosPerRecipe) return fail(422, `В рецептата-цел може да има най-много ${U.maxPhotosPerRecipe} снимки.`);

  const srcOrder = orderOf(ctx, from, src.data);
  const group = srcOrder.filter((f) => files.includes(f)); // запазва се относителният ред
  const dDir = photoDir(ctx, to); fs.mkdirSync(dDir, { recursive: true });
  const enSrc = readTranslation(ctx, from);
  const srcMan = readManifest(ctx, from)?.photos ?? {};
  const map = {}; const written = []; const taken = new Set();
  try {
    for (const f of group) {
      const n = freeName(dDir, f, taken); taken.add(n);
      const tmp = path.join(dDir, `.${n}.tmp-${process.pid}`);
      fs.copyFileSync(path.join(photoDir(ctx, from), f), tmp);
      fs.renameSync(tmp, path.join(dDir, n));
      written.push(n); map[f] = n;
      const m = mediaFor(ctx, from, f);
      if (m) {
        // оригиналът се копира в папката на целта (същото име по sha256) – целта не зависи от съдбата на източника
        let orig = m.original_path;
        try {
          if (fs.existsSync(orig)) { const od = path.join(ctx.paths.originals, to); fs.mkdirSync(od, { recursive: true, mode: 0o700 }); const p = path.join(od, path.basename(orig)); if (!fs.existsSync(p)) fs.copyFileSync(orig, p); orig = p; }
        } catch { /* остава общият път */ }
        restoreMediaRow(ctx, to, n, { ...m, original_path: orig, uploaded_by: userId ?? m.uploaded_by, created_at: Date.now() });
      }
    }
    const dOrder = orderOf(ctx, to, dst.data).filter((f) => !written.includes(f));
    const at = position == null ? dOrder.length : Math.max(0, Math.min(dOrder.length, Number(position) - 1));
    dOrder.splice(at, 0, ...group.map((f) => map[f]));
    const dPhotos = { ...(dst.data.photos ?? {}) };
    for (const f of group) {
      const m = { ...(src.data.photos?.[f] ?? { alt: PLACEHOLDER_ALT }) }; delete m.order;
      dPhotos[map[f]] = m;
    }
    const nextDst = { ...dst.data, photos: dPhotos, __order: dOrder };
    if (!dst.data.cover || !listPhotoFiles(ctx, to).includes(dst.data.cover)) nextDst.cover = dOrder[0];
    const dOut = commit(ctx, dst, nextDst, {
      action: mode === 'move' ? 'photo-move-in' : 'photo-copy-in', userId,
      enEdit: (p) => { if (!enSrc || enSrc.error) return null; for (const f of group) if (enSrc.data.photos?.[f]) { const m = { ...enSrc.data.photos[f] }; delete m.order; p[map[f]] = m; } return p; },
    });
    putManifestEntries(ctx, to, Object.fromEntries(group.filter((f) => srcMan[f]).map((f) => [map[f], srcMan[f]])));
    let sOut = null, coverChanged;
    if (mode === 'move') {
      const { next, changed } = without(ctx, src, group);
      for (const f of group) { fs.rmSync(path.join(photoDir(ctx, from), f)); ctx.db.run('DELETE FROM media_assets WHERE recipe_slug = ? AND file = ?', from, f); }
      takeManifestEntries(ctx, from, group);
      sOut = commit(ctx, src, next, { action: 'photo-move-out', userId, enEdit: (p) => { for (const f of group) delete p[f]; return p; } });
      coverChanged = changed.cover;
    }
    return { ok: true, mode, from, to, map, position: at + 1, coverChanged, source: sOut ?? { mtime: readRecipe(ctx, from).mtime, order: srcOrder, files: listPhotoFiles(ctx, from), data: src.data }, target: { mtime: dOut.mtime, order: dOut.order } };
  } catch (err) {
    // компенсация: целта се връща в предишното състояние (файлове, редове за оригинали, index.md); източникът не е пипан
    for (const n of written) { fs.rmSync(path.join(dDir, n), { force: true }); ctx.db.run('DELETE FROM media_assets WHERE recipe_slug = ? AND file = ?', to, n); }
    try { const cur = readRecipe(ctx, to); if (cur && cur.mtime !== dst.mtime) writeRecipe(ctx, to, dst.data, dst.body); } catch { /* best effort */ }
    ctx.log?.error?.('photo transfer failed', err);
    return fail(500, 'Преместването не успя. Нищо не е променено – опитайте отново.');
  }
}

// ---------- Избор на рецепта (за „Премести/Копирай в друга рецепта“) ----------
export function recipeChoices(ctx, q = '', { limit = 30, exclude = '' } = {}) {
  const s = String(q).trim().toLowerCase();
  const out = [];
  for (const slug of slugs(ctx)) {
    if (slug === exclude) continue;
    const r = readRecipe(ctx, slug); if (!r || r.error) continue;
    const en = readTranslation(ctx, slug);
    const titleEn = en && !en.error ? en.data.title ?? '' : '';
    const hay = `${r.data.title ?? ''} ${titleEn} ${slug} ${r.data.category ?? ''} ${r.data.cuisine ?? ''}`.toLowerCase();
    if (s && !hay.includes(s)) continue;
    const files = listPhotoFiles(ctx, slug);
    out.push({ slug, title: r.data.title ?? slug, titleEn, category: r.data.category ?? '', cuisine: r.data.cuisine ?? '', publication: r.data.publication ?? 'published', photos: files.length, cover: r.data.cover && files.includes(r.data.cover) ? r.data.cover : files[0] ?? null });
    if (out.length >= limit) break;
  }
  return out;
}
