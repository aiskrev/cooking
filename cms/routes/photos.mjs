// API на визуалната галерия (v5): изтриване на група, отмяна, роли, местене/копиране между рецепти, избор на рецепта,
// групово връщане от кошчето. Правата се проверяват в server.mjs по cms/lib/rbac.mjs (media.write / media.read); всяка промяна е в журнала.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { bodyLimit } from 'hono/body-limit';
import { runningJob } from '../lib/publish.mjs';
import { trashPhotos, untrashPhotos, setRoles, transferPhotos, recipeChoices, impactOf } from '../lib/photoops.mjs';
import { restoreTrashed, listTrash } from '../lib/library.mjs';
import { readTrashNote } from '../lib/photostore.mjs';
import { SLUG_RE } from '../lib/recipes.mjs';
import { storyModel, saveStory } from '../lib/story.mjs';

export function registerPhotoOps(app, ctx) {
  const A = '/admin/api';
  const err = (c, status, error, extra = {}) => c.json({ error, ...extra }, status);
  const busy = (c) => (runningJob(ctx) ? err(c, 409, 'Тече публикуване на сайта – промените са временно заключени. Изчакайте го да приключи.') : null);
  // само обект: низ, число или списък в тялото дават 400, а не грешка на сървъра
  const json = async (c) => { try { const b = await c.req.json(); return b && typeof b === 'object' && !Array.isArray(b) ? b : null; } catch { return null; } };
  const who = (c) => c.get('user');
  const small = bodyLimit({ maxSize: 64 * 1024, onError: (c) => err(c, 413, 'Заявката е твърде голяма.') });
  const reply = (c, out, audit) => {
    if (!out.ok) return err(c, out.status ?? 400, out.error, { conflict: out.conflict, mtime: out.mtime, missing: out.missing });
    if (audit) ctx.audit(who(c).email, audit.action, audit.target, audit.detail ?? null, c.get('ip'));
    return c.json(out);
  };
  const slugOf = (c) => { const s = c.req.param('slug'); return SLUG_RE.test(s) ? s : null; };

  // какво ще засегне премахването (за ясно потвърждение)
  app.post(`${A}/recipes/:slug/photos/impact`, small, async (c) => {
    const slug = slugOf(c); const b = await json(c);
    if (!slug || !Array.isArray(b?.files)) return err(c, 400, 'Невалидна заявка.');
    const out = impactOf(ctx, slug, b.files.map(String));
    return out ? c.json(out) : err(c, 404, 'Рецептата не е намерена.');
  });

  app.post(`${A}/recipes/:slug/photos/trash`, small, async (c) => {
    const bz = busy(c); if (bz) return bz;
    const slug = slugOf(c); const b = await json(c);
    if (!slug || !b) return err(c, 400, 'Невалидна заявка.');
    const out = trashPhotos(ctx, slug, b.files, { expectedMtime: b.expectedMtime, userId: who(c).id });
    return reply(c, out, out.ok && { action: 'media.trash', target: slug, detail: { files: out.trashed.map((t) => t.file), coverChanged: out.coverChanged ?? null } });
  });

  app.post(`${A}/recipes/:slug/photos/untrash`, small, async (c) => {
    const bz = busy(c); if (bz) return bz;
    const slug = slugOf(c); const b = await json(c);
    if (!slug || !b) return err(c, 400, 'Невалидна заявка.');
    const out = untrashPhotos(ctx, slug, b.names, { userId: who(c).id });
    return reply(c, out, out.ok && { action: 'media.untrash', target: slug, detail: { files: out.restored } });
  });

  app.post(`${A}/recipes/:slug/photos/roles`, small, async (c) => {
    const bz = busy(c); if (bz) return bz;
    const slug = slugOf(c); const b = await json(c);
    if (!slug || !b) return err(c, 400, 'Невалидна заявка.');
    const roles = {}; for (const k of ['cover', 'hero', 'social']) if (k in b) roles[k] = b[k];
    const out = setRoles(ctx, slug, roles, { expectedMtime: b.expectedMtime, userId: who(c).id });
    return reply(c, out, out.ok && { action: 'media.roles', target: slug, detail: roles });
  });

  app.post(`${A}/recipes/:slug/photos/transfer`, small, async (c) => {
    const bz = busy(c); if (bz) return bz;
    const slug = slugOf(c); const b = await json(c);
    if (!slug || !b) return err(c, 400, 'Невалидна заявка.');
    const out = transferPhotos(ctx, { from: slug, to: String(b.to ?? ''), files: b.files, mode: b.mode, position: b.position ?? null, expectedMtime: b.expectedMtime, userId: who(c).id });
    return reply(c, out, out.ok && { action: out.mode === 'move' ? 'media.move' : 'media.copy', target: `${slug} → ${out.to}`, detail: { map: out.map } });
  });

  // избор на рецепта-цел (търсене по заглавие BG/EN, адрес, категория, кухня)
  app.get(`${A}/media/recipes`, (c) => {
    const q = String(c.req.query('q') ?? '').slice(0, 80);
    const exclude = String(c.req.query('exclude') ?? '');
    return c.json({ items: recipeChoices(ctx, q, { exclude }) });
  });

  // кошче: умалена снимка за преглед (право media.read по /admin/media/**)
  app.get('/admin/media/trash-thumb/:slug/:name', async (c) => {
    const slug = slugOf(c), name = c.req.param('name');
    if (!slug || !/^\d{10,}-[A-Za-z0-9._-]+$/.test(name) || name.includes('..')) return c.text('Не е намерено.', 404);
    const p = path.join(ctx.paths.trash, slug, name);
    if (!fs.existsSync(p)) return c.text('Не е намерено.', 404);
    try {
      const buf = await sharp(p, { limitInputPixels: ctx.config.upload.maxPixels }).rotate().resize({ width: 360, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
      return c.body(buf, 200, { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=300' });
    } catch { return c.text('Снимката не може да се покаже.', 415); }
  });

  // кошче: групово връщане (всяка снимка – в своята рецепта)
  // §23 режим „разказ“
  app.get(`${A}/recipes/:slug/photos/story`, (c) => {
    const slug = slugOf(c); if (!slug) return err(c, 400, 'Невалиден адрес.');
    try { return c.json(storyModel(ctx, slug)); } catch { return err(c, 404, 'Рецептата не е намерена.'); }
  });
  app.put(`${A}/recipes/:slug/photos/story`, bodyLimit({ maxSize: 256 * 1024, onError: (c) => err(c, 413, 'Заявката е твърде голяма.') }), async (c) => {
    const bz = busy(c); if (bz) return bz;
    const slug = slugOf(c); if (!slug) return err(c, 400, 'Невалиден адрес.');
    const b = await json(c); if (!b) return err(c, 400, 'Невалидна заявка.');
    const out = saveStory(ctx, slug, { items: b.items, expectedMtime: b.expectedMtime }, who(c).id);
    return reply(c, out, { action: 'media.story', target: slug, detail: { n: Array.isArray(b.items) ? b.items.length : 0, en: out.enSaved ?? 0 } });
  });
  app.post(`${A}/media/trash/restore-bulk`, small, async (c) => {
    const bz = busy(c); if (bz) return bz;
    const b = await json(c);
    const items = (Array.isArray(b?.items) ? b.items.slice(0, 200) : []).map((i) => ({ slug: String(i?.slug ?? ''), name: String(i?.name ?? '') }));
    const target = typeof b?.target === 'string' ? b.target.trim() : '';
    if (!items.length) return err(c, 400, 'Не са избрани снимки.');
    // в рамките на една рецепта – по старото място, отпред назад: иначе по-късна позиция би се вмъкнала преди да е върната по-ранната
    const pos = (i) => (SLUG_RE.test(i.slug) ? Number(readTrashNote(ctx, i.slug, i.name)?.bg?.order) || 1e9 : 1e9);
    items.sort((a, z) => a.slug.localeCompare(z.slug) || pos(a) - pos(z));
    const results = items.map((i) => { const r = restoreTrashed(ctx, String(i.slug ?? ''), String(i.name ?? ''), who(c).id, { target }); return { slug: i.slug, name: i.name, ok: !!r.ok, error: r.error ?? null, file: r.file ?? null }; });
    const ok = results.filter((r) => r.ok);
    if (ok.length) ctx.audit(who(c).email, 'media.restore', null, { files: ok.map((r) => `${r.slug}/${r.file}`), ...(target ? { into: target } : {}) }, c.get('ip'));
    return c.json({ ok: true, restored: ok.length, results, left: listTrash(ctx).length });
  });
}
