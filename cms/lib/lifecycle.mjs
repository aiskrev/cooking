// Жизнен цикъл на рецептата (V6): кошче, възстановяване, окончателно изтриване, масови действия, преместване в категория/кухня
// и списък на чакащите промени за сайта. Рецептите остават в Markdown; кошчето е папка извън съдържанието на сайта
// (<data>/trash/recipes/<адрес>-<време>), затова изтрита рецепта не попада в нито едно следващо сглобяване.
//
// Четири отделни неща (не се смесват): редакционно състояние (publication в рецептата), желано публично състояние (publication),
// действително публикувано (манифестът на текущата версия) и кошче (папка извън съдържанието).
import fs from 'node:fs';
import path from 'node:path';
import {
  slugs, readRecipe, parseMarkdown, serialize, SLUG_RE, listPhotoFiles, recordRevision, contentHash, vocabulary, validate, normalize,
} from './recipes.mjs';
import { readRegistry, writeRegistry } from './cuisine-store.mjs';
import { setRecipeCuisines } from './cuisines.mjs';
import { clearWorkflow, rowOf } from './workflow.mjs';
import { moveOrigin, dropOrigin } from './origin.mjs';
import { moveSync } from './util.mjs';
import { currentRelease, currentManifest, metaOf, siteState } from './publish.mjs';
import { readTranslation } from './translations.mjs';

export const NOTE = '_deleted.json';
export const BULK_MAX = 200;
export const trashRoot = (ctx) => path.join(ctx.paths.trash, 'recipes');
const ENTRY_RE = /^(.+)-(\d{10,})$/;
const fail = (error, extra = {}) => ({ ok: false, error, ...extra });
const today = () => new Date().toISOString().slice(0, 10);

// ---------- Видими състояния ----------
/** Единно потребителско състояние: от редакционното състояние, работния процес и действителното публикуване. */
export function lifecycleOf(row, workflowStage = null) {
  const { publication, site } = row;
  if (publication === 'archived') return site === 'removing' ? { key: 'archived-removing', label: 'Архивирана · ще бъде свалена от сайта', level: 'warn' } : { key: 'archived', label: 'Архивирана', level: '' };
  if (publication === 'draft') {
    if (site === 'removing') return { key: 'unpublished', label: 'Премахната от сайта · чака публикуване', level: 'warn' };
    const w = { pending_review: ['За преглед', 'warn'], approved: ['Готова за публикуване', 'ok'], scheduled: ['Насрочена', 'ok'] }[workflowStage];
    return w ? { key: workflowStage, label: w[0], level: w[1] } : { key: 'draft', label: 'Чернова', level: '' };
  }
  if (site === 'pending') return { key: 'published-pending', label: 'Публикувана · има непубликувани промени', level: 'warn' };
  if (site === 'live') return { key: 'published', label: 'Публикувана на сайта', level: 'ok' };
  return { key: 'published-new', label: 'Готова за сайта · още не е публикувана', level: 'warn' };
}

// ---------- Кошче ----------
function readNote(dir) { try { return JSON.parse(fs.readFileSync(path.join(dir, NOTE), 'utf8')); } catch { return null; } }

/** Премества рецептата в кошчето (възстановимо). Публикувана рецепта остава на сайта до следващото публикуване. */
export function trashRecipe(ctx, slug, { userId = null, email = 'admin' } = {}) {
  if (!SLUG_RE.test(slug)) return fail('Невалиден адрес.');
  const r = readRecipe(ctx, slug);
  if (!r) return fail('Рецептата не е намерена.');
  const rel = currentRelease(ctx);
  const wasLive = Object.prototype.hasOwnProperty.call(rel?.manifest ?? {}, slug);
  const reg = readRegistry(ctx);
  const cuisines = reg?.assignments?.[slug] ?? [];
  const media = ctx.db.all('SELECT * FROM media_assets WHERE recipe_slug = ?', slug);
  const wf = rowOf(ctx, slug) ?? null;
  const tr = readTranslation(ctx, slug);
  const id = `${slug}-${Date.now()}`;
  const dest = path.join(trashRoot(ctx), id);
  fs.mkdirSync(trashRoot(ctx), { recursive: true });
  moveSync(path.join(ctx.config.contentDir, slug), dest);
  try {
    fs.writeFileSync(path.join(dest, NOTE), JSON.stringify({
      version: 1, slug, title: r.data.title ?? slug, deletedAt: Date.now(), deletedBy: email, deletedById: userId,
      prevPublication: r.data.publication ?? 'published', wasLive, category: r.data.category ?? '', cuisines,
      photos: listPhotoFiles(ctx, slug).length, hasTranslation: !!(tr && !tr.error), media, workflow: wf,
    }, null, 2), 'utf8');
    ctx.db.tx(() => {
      ctx.db.run('DELETE FROM media_assets WHERE recipe_slug = ?', slug); // редовете са в бележката; оригиналите остават на диска
      clearWorkflow(ctx, slug);
      ctx.db.run('DELETE FROM recipe_autosaves WHERE slug = ?', slug);
    });
    moveOrigin(ctx, slug, id); // записите за проба чакат в кошчето заедно с рецептата
    if (reg?.assignments?.[slug]) { delete reg.assignments[slug]; writeRegistry(ctx, reg); }
  } catch (e) {
    moveSync(dest, path.join(ctx.config.contentDir, slug)); // нищо не се губи: връща се на мястото си
    return fail('Рецептата не можа да бъде преместена в кошчето: ' + e.message);
  }
  ctx.audit(email, 'recipe.trash', slug, { id, wasLive, photos: media.length }, null);
  return { ok: true, id, wasLive, needsSitePublish: wasLive };
}

/** Рецептите в кошчето (и тези, изтрити от по-старата версия на администрацията – без бележка). */
export function listTrashedRecipes(ctx) {
  const root = trashRoot(ctx);
  if (!fs.existsSync(root)) return [];
  const out = [];
  for (const e of fs.readdirSync(root, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const m = ENTRY_RE.exec(e.name); if (!m) continue;
    const dir = path.join(root, e.name);
    const note = readNote(dir);
    let data = {};
    try { data = parseMarkdown(fs.readFileSync(path.join(dir, 'index.md'), 'utf8')).data; } catch { /* повреден файл – показва се с адреса */ }
    const pdir = path.join(dir, 'photos');
    const photos = fs.existsSync(pdir) ? fs.readdirSync(pdir).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) : [];
    out.push({
      id: e.name, slug: note?.slug ?? m[1], title: note?.title ?? data.title ?? m[1], category: note?.category ?? data.category ?? '',
      deletedAt: note?.deletedAt ?? Number(m[2]), deletedBy: note?.deletedBy ?? null, prevPublication: note?.prevPublication ?? data.publication ?? 'published',
      wasLive: note?.wasLive ?? null, cuisines: note?.cuisines ?? [], photos: photos.length, cover: data.cover && photos.includes(data.cover) ? data.cover : (photos[0] ?? null),
      hasTranslation: note?.hasTranslation ?? fs.existsSync(path.join(dir, 'index.en.md')), legacy: !note, slugTaken: slugs(ctx).includes(note?.slug ?? m[1]),
    });
  }
  return out.sort((a, b) => b.deletedAt - a.deletedAt);
}
export const trashEntry = (ctx, id) => (ENTRY_RE.test(String(id)) ? listTrashedRecipes(ctx).find((x) => x.id === id) ?? null : null);

/** Връща рецептата от кошчето като ЧЕРНОВА (не се публикува сама). При зает адрес – safe избор на друг адрес. */
export function restoreRecipe(ctx, id, { userId = null, email = 'admin', newSlug = null } = {}) {
  const ent = trashEntry(ctx, id);
  if (!ent) return fail('Рецептата не е намерена в кошчето.');
  const slug = newSlug ? String(newSlug) : ent.slug;
  if (!SLUG_RE.test(slug)) return fail('Невалиден адрес.');
  if (slugs(ctx).includes(slug) || fs.existsSync(path.join(ctx.config.contentDir, slug))) {
    return fail(`Адресът „${slug}“ вече се използва от друга рецепта. Изберете друг адрес за възстановяването.`, { code: 'slug_taken', slug });
  }
  const src = path.join(trashRoot(ctx), id);
  const note = readNote(src);
  moveSync(src, path.join(ctx.config.contentDir, slug));
  const dir = path.join(ctx.config.contentDir, slug);
  fs.rmSync(path.join(dir, NOTE), { force: true });
  try {
    const { data, body } = parseMarkdown(fs.readFileSync(path.join(dir, 'index.md'), 'utf8'));
    const d = { ...data, publication: 'draft' };
    const tmp = path.join(dir, 'index.md.tmp-' + process.pid);
    fs.writeFileSync(tmp, serialize(d, body), 'utf8'); fs.renameSync(tmp, path.join(dir, 'index.md'));
    ctx.db.tx(() => {
      for (const m of note?.media ?? []) {
        const { id: _drop, ...row } = m; row.recipe_slug = slug;
        const cols = Object.keys(row);
        ctx.db.run(`INSERT OR IGNORE INTO media_assets (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, ...cols.map((k) => row[k]));
      }
    });
    const reg = readRegistry(ctx);
    if (reg && note?.cuisines?.length) {
      const ok = note.cuisines.filter((cid) => reg.cuisines.some((c) => c.id === cid && c.status === 'active'));
      if (ok.length) { reg.assignments[slug] = ok; writeRegistry(ctx, reg); }
    }
    moveOrigin(ctx, id, slug);
    recordRevision(ctx, slug, 'trash-restore', d, body, userId);
  } catch (e) {
    return fail('Рецептата е върната, но не всичко е възстановено: ' + e.message, { slug });
  }
  ctx.audit(email, 'recipe.restore_trash', slug, { id, as: 'draft' }, null);
  return { ok: true, slug, publication: 'draft' };
}

/** Окончателно изтриване на рецепта от кошчето. Оригиналите, ползвани от друга рецепта, се пазят. */
export function purgeRecipe(ctx, id, { confirm, email = 'admin' } = {}) {
  const ent = trashEntry(ctx, id);
  if (!ent) return fail('Рецептата не е намерена в кошчето.');
  if (confirm !== ent.slug) return fail('Потвърдете, като въведете адреса на рецептата.');
  const dir = path.join(trashRoot(ctx), id);
  const note = readNote(dir);
  const removed = [], kept = [];
  for (const m of note?.media ?? []) {
    const p = m.original_path;
    if (!p || !fs.existsSync(p)) continue;
    const shared = ctx.db.get('SELECT 1 AS x FROM media_assets WHERE original_path = ? LIMIT 1', p)
      || listTrashedRecipes(ctx).some((o) => o.id !== id && (readNote(path.join(trashRoot(ctx), o.id))?.media ?? []).some((x) => x.original_path === p));
    if (shared) { kept.push(m.file); continue; }
    fs.rmSync(p, { force: true }); removed.push(m.file);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  dropOrigin(ctx, id);
  if (!slugs(ctx).includes(ent.slug) && !listTrashedRecipes(ctx).some((o) => o.slug === ent.slug)) ctx.db.run('DELETE FROM recipe_revisions WHERE slug = ?', ent.slug);
  ctx.audit(email, 'recipe.purge', ent.slug, { id, originalsRemoved: removed.length, originalsKept: kept.length }, null);
  return { ok: true, originalsRemoved: removed.length, originalsKept: kept.length, note: 'Резервните копия, направени преди изтриването, още съдържат рецептата според политиката им за пазене.' };
}

// ---------- Минимални редакции (не пипат продукти, стъпки, снимки) ----------
function editData(ctx, slug, patch, action, userId) {
  const r = readRecipe(ctx, slug);
  if (!r) return fail('Рецептата не е намерена.');
  if (r.error) return fail('Файлът на рецептата не може да се прочете.');
  const d = { ...r.data, ...patch, updated: today() };
  const dir = path.join(ctx.config.contentDir, slug), tmp = path.join(dir, 'index.md.tmp-' + process.pid);
  fs.writeFileSync(tmp, serialize(d, r.body), 'utf8'); fs.renameSync(tmp, path.join(dir, 'index.md'));
  recordRevision(ctx, slug, action, d, r.body, userId);
  return { ok: true, data: d };
}

export function setCategory(ctx, slug, category, { userId = null, email = 'admin', allowNew = false } = {}) {
  const name = String(category ?? '').trim();
  if (!name) return fail('Изберете категория.');
  if (!allowNew && !vocabulary(ctx).categories.some((c) => c.name === name)) return fail(`Категорията „${name}“ не съществува.`);
  const r = readRecipe(ctx, slug);
  if (!r) return fail('Рецептата не е намерена.');
  if (r.data.category === name) return { ok: true, unchanged: true, category: name };
  const out = editData(ctx, slug, { category: name }, 'category', userId);
  if (out.ok) ctx.audit(email, 'recipe.category', slug, { from: r.data.category ?? '', to: name }, null);
  return out.ok ? { ok: true, category: name, from: r.data.category ?? '' } : out;
}

export function setPublicationState(ctx, slug, to, { userId = null, email = 'admin' } = {}) {
  if (!['draft', 'archived', 'published'].includes(to)) return fail('Непознато състояние.');
  const r = readRecipe(ctx, slug);
  if (!r) return fail('Рецептата не е намерена.');
  if ((r.data.publication ?? 'published') === to) return { ok: true, unchanged: true };
  if (to === 'published') {
    const d = normalize({ ...r.data, publication: 'published' }, r.data); d.date = String(r.data.date).slice(0, 10);
    const v = validate(ctx, slug, d, { checkTitleAgainstOthers: false });
    if (v.errors.length) return fail('Рецептата има грешки и не може да бъде публикувана: ' + v.errors[0].msg, { errors: v.errors });
    if (v.publishBlockers.length) return fail('Рецептата още не е готова за публикуване: ' + v.publishBlockers[0], { blockers: v.publishBlockers });
  }
  const out = editData(ctx, slug, { publication: to }, 'state', userId);
  if (!out.ok) return out;
  clearWorkflow(ctx, slug);
  ctx.audit(email, 'recipe.state', slug, { to }, null);
  return { ok: true, publication: to, needsSitePublish: true };
}

/** Замества кухните на рецептата с една (преместване) или добавя (add=true). */
export function moveToCuisine(ctx, slug, cuisineId, { add = false, email = 'admin' } = {}) {
  const reg = readRegistry(ctx);
  const cur = reg?.assignments?.[slug] ?? [];
  const ids = add ? [...new Set([...cur, cuisineId])] : [cuisineId];
  const out = setRecipeCuisines(ctx, slug, ids);
  if (out.ok) ctx.audit(email, 'recipe.cuisines', slug, { cuisines: out.assigned, from: cur }, null);
  return out.ok ? { ok: true, assigned: out.assigned, from: cur } : fail(out.error ?? 'Кухнята не можа да бъде сменена.');
}

// ---------- Масови действия: поотделен резултат за всяка рецепта, никога общ „успех“ при частичен провал ----------
export const BULK_ACTIONS = ['trash', 'archive', 'unpublish', 'publish', 'category', 'cuisine', 'cuisine-add'];
export function bulkApply(ctx, action, list, opts = {}) {
  if (!BULK_ACTIONS.includes(action)) return fail('Непознато действие.');
  if (!Array.isArray(list) || !list.length) return fail('Не са избрани рецепти.');
  const uniq = [...new Set(list.map(String))];
  if (uniq.length > BULK_MAX) return fail(`Най-много ${BULK_MAX} рецепти наведнъж.`);
  // Речникът на категориите се извлича от ВСИЧКИ рецепти – веднъж за цялото действие, не за всяка рецепта (иначе 50 рецепти при 500 отнемат над 20 s).
  const catName = action === 'category' ? String(opts.category ?? '').trim() : '';
  const catKnown = !!catName && (opts.allowNew || vocabulary(ctx).categories.some((c) => c.name === catName));
  const results = uniq.map((slug) => {
    let r;
    try {
      if (!SLUG_RE.test(slug) || !readRecipe(ctx, slug)) r = fail('Рецептата не е намерена (може да е променена междувременно).');
      else if (action === 'trash') r = trashRecipe(ctx, slug, opts);
      else if (action === 'archive') r = setPublicationState(ctx, slug, 'archived', opts);
      else if (action === 'unpublish') r = setPublicationState(ctx, slug, 'draft', opts);
      else if (action === 'publish') r = setPublicationState(ctx, slug, 'published', opts);
      else if (action === 'category') r = catName && !catKnown ? fail(`Категорията „${catName}“ не съществува.`) : setCategory(ctx, slug, catName, { ...opts, allowNew: catKnown });
      else r = moveToCuisine(ctx, slug, String(opts.cuisine ?? ''), { ...opts, add: action === 'cuisine-add' });
    } catch (e) { r = fail('Неочаквана грешка: ' + e.message); }
    return { slug, ok: !!r.ok, error: r.ok ? undefined : r.error };
  });
  const okN = results.filter((x) => x.ok).length;
  return { ok: okN === results.length, partial: okN > 0 && okN < results.length, done: okN, failed: results.length - okN, total: results.length, results };
}

/** Какво ще се случи при изтриване: за диалога преди потвърждение. */
export function impactOfTrash(ctx, slug) {
  const r = readRecipe(ctx, slug); if (!r) return null;
  const rel = currentRelease(ctx);
  const live = Object.prototype.hasOwnProperty.call(rel?.manifest ?? {}, slug);
  const tr = readTranslation(ctx, slug);
  const count = (t) => ctx.db.get(`SELECT COUNT(*) AS n FROM ${t} WHERE recipe_slug = ?`, slug)?.n ?? 0;
  return {
    slug, title: r.data.title ?? slug, publication: r.data.publication ?? 'published', live, photos: listPhotoFiles(ctx, slug).length,
    cover: r.data.cover ?? null, hasTranslation: !!(tr && !tr.error), comments: count('comments'), ratings: count('ratings'), favorites: count('favorites'),
  };
}

// ---------- Чакащи промени за сайта ----------
/** Групирани промени: нови, обновени (с вид), свалени, възстановени. Основава се на манифеста на действително включената версия. */
export function pendingChanges(ctx) {
  const rel = currentRelease(ctx);
  const man = rel?.manifest ?? {};
  const target = currentManifest(ctx);
  const groups = { added: [], restored: [], updated: [], removed: [] };
  for (const slug of slugs(ctx)) {
    const r = readRecipe(ctx, slug); if (!r || r.error) continue;
    const pub = (r.data.publication ?? 'published') === 'published';
    const was = man[slug];
    if (pub && !was) {
      const back = ctx.db.get("SELECT 1 AS x FROM recipe_revisions WHERE slug = ? AND action = 'trash-restore' LIMIT 1", slug);
      (back ? groups.restored : groups.added).push({ slug, title: r.data.title ?? slug });
    } else if (pub && was && was.hash !== null && was.hash !== target[slug].hash) {
      const kinds = [];
      const m = was.meta, now = metaOf(ctx, slug, r.data);
      if (m) {
        if (m.category !== now.category) kinds.push(`категория: ${m.category || '—'} → ${now.category || '—'}`);
        if (JSON.stringify(m.cuisines) !== JSON.stringify(now.cuisines)) kinds.push('национална кухня');
        if (m.photos !== now.photos) kinds.push('снимки');
      }
      if ((was.locales ?? ['bg']).join() !== target[slug].locales.join()) kinds.push('превод');
      groups.updated.push({ slug, title: r.data.title ?? slug, kinds });
    } else if (!pub && was) {
      groups.removed.push({ slug, title: r.data.title ?? was.meta?.title ?? slug, reason: r.data.publication === 'archived' ? 'archived' : 'unpublished' });
    }
  }
  const current = new Set(slugs(ctx));
  for (const slug of Object.keys(man)) {
    if (current.has(slug)) continue;
    const ent = listTrashedRecipes(ctx).find((e) => e.slug === slug);
    groups.removed.push({ slug, title: ent?.title ?? man[slug].meta?.title ?? slug, reason: ent ? 'trashed' : 'gone', trashId: ent?.id });
  }
  const total = groups.added.length + groups.restored.length + groups.updated.length + groups.removed.length;
  return { releaseId: rel?.id ?? null, total, ...groups };
}

export const removalsOf = (ctx) => pendingChanges(ctx).removed.map((x) => x.slug);

// ---------- Списък на рецептите: търсене, филтри, подредба (V6) ----------
export const SORTS = {
  updated: ['Последно променени', (a, b) => b.updatedMs - a.updatedMs],
  created: ['Най-нови (дата на създаване)', (a, b) => String(b.date).localeCompare(String(a.date)) || b.updatedMs - a.updatedMs],
  title: ['По азбучен ред', (a, b) => a.title.localeCompare(b.title, 'bg')],
  photos: ['Най-много снимки', (a, b) => b.photos - a.photos || a.title.localeCompare(b.title, 'bg')],
};
export const FILTERS = {
  published: 'Публикувани', draft: 'Чернови', archived: 'Архивирани', pending: 'С непубликувани промени', nocover: 'Без заглавна снимка', nophotos: 'Без снимки', notrans: 'Без английски превод',
};
const cache = new Map(); // slug → {key, row}: YAML не се чете наново, докато файловете не са променени
const norm = (s) => String(s ?? '').toLowerCase();

function indexRow(ctx, slug) {
  const dir = path.join(ctx.config.contentDir, slug);
  const f = path.join(dir, 'index.md'), fe = path.join(dir, 'index.en.md');
  if (!fs.existsSync(f)) return null;
  const st = fs.statSync(f), se = fs.existsSync(fe) ? fs.statSync(fe) : null;
  const key = `${ctx.config.contentDir}|${st.mtimeMs}|${st.size}|${se?.mtimeMs ?? 0}`;
  const hit = cache.get(slug);
  if (hit?.key === key) return hit.row;
  const r = readRecipe(ctx, slug);
  const d = r.data;
  const tr = se ? readTranslation(ctx, slug) : null;
  const row = {
    slug, title: d.title ?? slug, titleEn: tr && !tr.error ? (tr.data.title ?? '') : '', category: d.category ?? '', collection: d.collection ?? 'traditional',
    publication: d.publication ?? 'published', date: d.date ?? '', updatedMs: r.mtime, error: r.error, tags: d.tags ?? [], hasTr: !!(tr && !tr.error), trStatus: tr && !tr.error ? (tr.data.translation?.status ?? '') : '',
    ingredientText: norm((d.ingredients ?? []).flatMap((g) => (g.items ?? []).map((i) => (typeof i === 'string' ? i : i.name))).join(' ')),
    coverRaw: d.cover ?? null,
  };
  cache.set(slug, { key, row });
  return row;
}

/** Всички рецепти с отчет за действителното публикуване (siteState) и кухни; кеширано по файловете. */
export function recipeIndex(ctx) {
  const rel = currentRelease(ctx);
  const reg = readRegistry(ctx);
  const cuisineName = Object.fromEntries((reg?.cuisines ?? []).map((c) => [c.id, c]));
  return slugs(ctx).map((s) => indexRow(ctx, s)).filter(Boolean).map((b) => {
    const files = listPhotoFiles(ctx, b.slug);
    const cu = (reg?.assignments?.[b.slug] ?? []);
    const base = { ...b, photos: files.length, cover: b.coverRaw && files.includes(b.coverRaw) ? b.coverRaw : (files[0] ?? null), hasCover: !!b.coverRaw && files.includes(b.coverRaw), cuisines: cu, cuisineNames: cu.map((id) => cuisineName[id]?.bg ?? id) };
    const site = siteState(rel, { slug: b.slug, publication: b.publication }, contentHash(ctx, b.slug));
    const wf = rowOf(ctx, b.slug);
    return { ...base, site, lifecycle: lifecycleOf({ publication: b.publication, site }, wf?.stage ?? null) };
  });
}

/** Търсене, филтриране и подредба; „page“ и „per“ дават страница. */
export function queryRecipes(ctx, p = {}) {
  let rows = recipeIndex(ctx);
  const q = norm(p.q).trim();
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length) {
    rows = rows.filter((r) => {
      const hay = norm([r.title, r.titleEn, r.slug, r.category, r.cuisineNames.join(' '), r.tags.join(' ')].join(' ')) + ' ' + r.ingredientText;
      return words.every((w) => hay.includes(w));
    });
  }
  if (p.status === 'published') rows = rows.filter((r) => r.publication === 'published');
  else if (p.status === 'draft') rows = rows.filter((r) => r.publication === 'draft');
  else if (p.status === 'archived') rows = rows.filter((r) => r.publication === 'archived');
  else if (p.status === 'pending') rows = rows.filter((r) => r.site === 'pending' || r.site === 'removing' || (r.publication === 'published' && r.site === 'pending'));
  if (p.missing === 'cover') rows = rows.filter((r) => r.photos > 0 && !r.hasCover);
  else if (p.missing === 'photos') rows = rows.filter((r) => r.photos === 0);
  else if (p.missing === 'translation') rows = rows.filter((r) => !r.hasTr || r.trStatus !== 'published');
  if (p.category) rows = rows.filter((r) => r.category === p.category);
  if (p.cuisine) rows = rows.filter((r) => r.cuisines.includes(p.cuisine));
  const sort = SORTS[p.sort] ?? SORTS.updated;
  rows.sort(sort[1]);
  const per = Math.min(100, Math.max(5, Number(p.per) || 25));
  const total = rows.length, pages = Math.max(1, Math.ceil(total / per));
  const page = Math.min(pages, Math.max(1, Number(p.page) || 1));
  return { total, pages, page, per, rows: rows.slice((page - 1) * per, page * per), all: rows };
}
