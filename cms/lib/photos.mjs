// Подредба и роли на снимките на рецепта. Редът е в полето photos.<файл>.order на българския оригинал (английската страница го взема оттам);
// файловете никога не се преименуват. Всички промени са атомарни (един запис на index.md) и с оптимистична конкурентност.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { photoDir, listPhotoFiles, normalize, validate, writeRecipe, readRecipe, recordRevision, getRevision } from './recipes.mjs';
import { afterSourceSaved } from './translations.mjs';

const byOrder = (photos) => (a, b) => (photos[a]?.order ?? 1e9) - (photos[b]?.order ?? 1e9) || a.localeCompare(b, 'en', { numeric: true });

/** Файловете на рецептата в показвания ред. */
export const orderedFiles = (ctx, slug, data) => listPhotoFiles(ctx, slug).sort(byOrder(data.photos ?? {}));

/** Модел за редактора: карта на всяка снимка с позиция, размери, роли, свързани стъпки и пълнота на описанията. */
export async function photoModel(ctx, slug, r) {
  const d = r.data;
  const files = orderedFiles(ctx, slug, d);
  const media = new Map(ctx.db.all('SELECT * FROM media_assets WHERE recipe_slug = ?', slug).map((m) => [m.file, m]));
  const cover = d.cover && files.includes(d.cover) ? d.cover : files[0] ?? null;
  const stepsOf = (f) => (d.steps ?? []).flatMap((s, i) => (s.photo === f ? [i + 1] : []));
  const items = [];
  for (const [i, f] of files.entries()) {
    const m = media.get(f);
    const meta = d.photos?.[f] ?? {};
    let width = m?.width ?? null, height = m?.height ?? null;
    const full = path.join(photoDir(ctx, slug), f);
    const bytes = fs.statSync(full).size;
    if (!width) { try { const x = await sharp(full).metadata(); width = x.width ?? null; height = x.height ?? null; } catch { /* повреден – без размери */ } }
    items.push({
      file: f, position: i + 1, order: meta.order ?? null, width, height, bytes,
      originalName: m?.original_name ?? null, uploadedAt: m?.created_at ?? null, hasOriginal: !!(m && fs.existsSync(m.original_path)),
      alt: meta.alt ?? '', caption: meta.caption ?? '', session: meta.session ?? '', provenance: meta.provenance ?? '',
      altOk: (meta.alt ?? '').length >= 5 && !(meta.alt ?? '').includes('(добавете описание)'), captionOk: !!meta.caption,
      cover: f === cover, hero: f === (d.hero && files.includes(d.hero) ? d.hero : cover), social: f === (d.social && files.includes(d.social) ? d.social : cover), steps: stepsOf(f), crop: m?.crop ? JSON.parse(m.crop) : null,
    });
  }
  return { slug, mtime: r.mtime, cover, hero: d.hero && files.includes(d.hero) ? d.hero : null, social: d.social && files.includes(d.social) ? d.social : null, items };
}

const fail = (status, error, extra = {}) => ({ ok: false, status, error, ...extra });

/**
 * Записва новия ред (и по желание заглавната снимка). `order` е пълният списък файлове – всеки точно веднъж.
 * Не пипа стъпките, описанията и фото-историята; не преименува файлове.
 */
export function applyLayout(ctx, slug, { order, cover, expectedMtime, action = 'photo-order' }, userId) {
  const r = readRecipe(ctx, slug);
  if (!r || r.error) return fail(404, 'Рецептата не е намерена.');
  if (typeof expectedMtime === 'number' && Math.abs(expectedMtime - r.mtime) > 1) {
    // повторно изпратена подредба, която вече е записана (изгубен отговор): не е чужда промяна и не създава нова ревизия.
    // Важи само ако последният запис е точно такава подредба от същия потребител – иначе новото mtime би скрило чужда редакция на текста.
    const last = ctx.db.get('SELECT action, author_id FROM recipe_revisions WHERE slug = ? ORDER BY rev DESC LIMIT 1', slug);
    const own = last?.action === action && (last.author_id ?? null) === (userId ?? null);
    const now = orderedFiles(ctx, slug, r.data);
    if (own && Array.isArray(order) && order.length === now.length && order.every((f, i) => f === now[i]) && (cover === undefined || cover === (r.data.cover ?? ''))) {
      return { ok: true, unchanged: true, mtime: r.mtime, order: now, cover: r.data.cover ?? null };
    }
    return fail(409, 'Рецептата е променена от друго място, откакто сте я отворили. Презаредете, за да не загубите чужда промяна.', { conflict: true, mtime: r.mtime, current: orderedFiles(ctx, slug, r.data) });
  }
  const files = listPhotoFiles(ctx, slug);
  if (!Array.isArray(order) || order.some((f) => typeof f !== 'string')) return fail(400, 'Невалиден ред на снимките.');
  const set = new Set(order);
  if (set.size !== order.length) return fail(422, 'Една снимка е посочена повече от веднъж.');
  const unknown = order.filter((f) => !files.includes(f));
  if (unknown.length) return fail(422, `Непознати снимки в реда: ${unknown.slice(0, 3).join(', ')}.`);
  const missing = files.filter((f) => !set.has(f));
  if (missing.length) return fail(422, `В реда липсват ${missing.length} снимки – презаредете страницата.`, { missing });
  if (cover !== undefined && cover !== '' && !files.includes(cover)) return fail(422, 'Заглавната снимка не съществува.');

  const photos = { ...(r.data.photos ?? {}) };
  order.forEach((f, i) => { photos[f] = { ...(photos[f] ?? { alt: '' }), order: i + 1 }; });
  const next = { ...r.data, photos };
  if (cover !== undefined) { if (cover) next.cover = cover; else delete next.cover; }
  const d = normalize({ ...next, publication: r.data.publication }, r.data);
  d.date = String(r.data.date).slice(0, 10);
  d.updated = r.data.updated ? String(r.data.updated).slice(0, 10) : d.updated;
  const v = validate(ctx, slug, d, { checkTitleAgainstOthers: false });
  // Подредбата не бива да се блокира от несвързани стари грешки (напр. липсващо описание на друга снимка) – блокират само грешки по самата подредба
  const own = v.errors.filter((e) => e.field === 'cover' || e.field === 'photos');
  const photosOnly = own.filter((e) => !/описанието \(alt\)/.test(e.msg));
  if (photosOnly.length) return fail(422, photosOnly[0].msg, { errors: photosOnly });
  writeRecipe(ctx, slug, d, r.body);
  const rev = recordRevision(ctx, slug, action, d, r.body, userId);
  const translation = afterSourceSaved(ctx, slug, d, r.body, userId);
  const fresh = readRecipe(ctx, slug);
  return { ok: true, rev, mtime: fresh.mtime, order: orderedFiles(ctx, slug, d), cover: d.cover ?? null, translation };
}

/** Връща реда и заглавната снимка от ревизия: за съществуващите файлове – по ревизията; новите – в края в досегашния им ред. */
export function layoutFromRevision(ctx, slug, rev, { expectedMtime }, userId) {
  const snap = getRevision(ctx, slug, rev);
  if (!snap) return fail(404, 'Ревизията не е намерена.');
  const r = readRecipe(ctx, slug);
  if (!r || r.error) return fail(404, 'Рецептата не е намерена.');
  const files = listPhotoFiles(ctx, slug);
  const old = snap.snapshot.data.photos ?? {};
  const known = files.filter((f) => old[f]).sort(byOrder(old)); // снимка без номер в ревизията – както се е показвала тогава
  const rest = files.filter((f) => !known.includes(f)).sort(byOrder(r.data.photos ?? {}));
  const cover = snap.snapshot.data.cover && files.includes(snap.snapshot.data.cover) ? snap.snapshot.data.cover : undefined;
  const out = applyLayout(ctx, slug, { order: [...known, ...rest], cover, expectedMtime, action: 'photo-order-restore' }, userId);
  if (out.ok) out.restoredFrom = rev;
  return out;
}

/** Ревизии, в които е променен редът на снимките (за „Върни предишен ред“). */
export function layoutRevisions(ctx, slug) {
  const rows = ctx.db.all('SELECT r.rev, r.action, r.created_at, r.snapshot, u.display_name AS author FROM recipe_revisions r LEFT JOIN admin_users u ON u.id = r.author_id WHERE r.slug = ? ORDER BY r.rev DESC LIMIT 60', slug);
  const out = [];
  let prev = null;
  for (const row of rows.reverse()) { // от най-старата към най-новата, за да се открие къде се сменя редът
    let sig = '';
    try { const p = JSON.parse(row.snapshot).data; sig = JSON.stringify([Object.entries(p.photos ?? {}).map(([f, m]) => [f, m.order]).sort(), p.cover ?? null]); } catch { /* пропуска се */ }
    if (sig !== prev) out.push({ rev: row.rev, action: row.action, created_at: row.created_at, author: row.author });
    prev = sig;
  }
  return out.reverse();
}
