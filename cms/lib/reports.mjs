// Справки и проверки върху реални данни (спецификация §22, §32, §33): без измислени числа.
// Всичко се смята от рецептите, снимките и базата; посещаемост на сайта не се измерва тук и затова не се показва.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { slugs, readRecipe, summary, listPhotoFiles, photoDir, PLACEHOLDER_ALT } from './recipes.mjs';
import { readTranslation, translationState } from './translations.mjs';
import { recipeCuisines, listCuisines } from './cuisines.mjs';
import { listReleases } from './publish.mjs';
import { quotaUsed } from './media.mjs';

const dirSize = (d) => {
  let n = 0;
  if (!fs.existsSync(d)) return 0;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    n += e.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return n;
};
const countBy = (arr, key) => { const m = new Map(); for (const x of arr) for (const k of [].concat(key(x))) m.set(k, (m.get(k) ?? 0) + 1); return [...m].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'bg')); };

/** Зарежда всички рецепти веднъж с превод и снимки – общ вход за справките. */
export function loadAll(ctx) {
  const cuisinesById = new Map(listCuisines(ctx).cuisines.map((c) => [c.id, c]));
  return slugs(ctx).map((slug) => {
    const r = readRecipe(ctx, slug);
    if (!r || r.error) return { slug, broken: true, data: {}, s: { slug, title: slug, category: '', photos: 0 } };
    const tr = readTranslation(ctx, slug);
    const trState = tr && !tr.error ? translationState(r.data, r.body, tr.data) : 'missing';
    const files = listPhotoFiles(ctx, slug);
    const cuisines = recipeCuisines(ctx, slug).assigned.map((id) => cuisinesById.get(id)?.bg ?? id);
    return { slug, data: r.data, body: r.body, s: summary(ctx, r), trState, files, cuisines };
  });
}

/** Пълнота на рецептата: само проверими условия; резултатът е процент от изпълнените. */
export function completeness(rec) {
  const d = rec.data;
  const checks = [
    ['Описание (поне 20 знака)', (d.description ?? '').length >= 20],
    ['Поне една снимка', rec.files.length > 0],
    ['Заглавна снимка', !!d.cover && rec.files.includes(d.cover)],
    ['Описание (alt) на всички снимки', rec.files.length > 0 && rec.files.every((f) => (d.photos?.[f]?.alt ?? '').length >= 5 && !(d.photos[f].alt).includes(PLACEHOLDER_ALT))],
    ['Поне 3 стъпки', (d.steps ?? []).length >= 3],
    ['Категория', !!d.category],
    ['Време за приготвяне', (d.prepTime ?? 0) + (d.cookTime ?? 0) > 0],
    ['Публикуван превод (EN)', rec.trState === 'published'],
  ];
  return { score: Math.round(100 * checks.filter((c) => c[1]).length / checks.length), missing: checks.filter((c) => !c[1]).map((c) => c[0]) };
}

export function reports(ctx) {
  const all = loadAll(ctx).filter((r) => !r.broken);
  const published = all.filter((r) => r.s.publication === 'published');
  const bucket = (n) => (n === 0 ? '0' : n <= 3 ? '1–3' : n <= 9 ? '4–9' : '10 и повече');
  const imageBuckets = ['0', '1–3', '4–9', '10 и повече'].map((b) => ({ name: b, count: all.filter((r) => bucket(r.files.length) === b).length }));
  const comp = all.map((r) => ({ slug: r.slug, title: r.s.title, ...completeness(r) }));
  const releases = listReleases(ctx);
  const byMonth = countBy(releases.filter((r) => r.created_at), (r) => new Date(r.created_at).toISOString().slice(0, 7)).sort((a, b) => b.name.localeCompare(a.name));
  const q = (sql) => ctx.db.get(sql);
  return {
    totals: { recipes: all.length, published: published.length, drafts: all.filter((r) => r.s.publication === 'draft').length, archived: all.filter((r) => r.s.publication === 'archived').length, photos: all.reduce((n, r) => n + r.files.length, 0) },
    byCategory: countBy(all, (r) => r.s.category || '(без категория)'),
    byCuisine: countBy(all, (r) => (r.cuisines.length ? r.cuisines : ['(без кухня)'])),
    imageBuckets,
    topImages: [...all].sort((a, b) => b.files.length - a.files.length).slice(0, 10).map((r) => ({ slug: r.slug, title: r.s.title, count: r.files.length })),
    noPhotos: all.filter((r) => r.files.length === 0).map((r) => ({ slug: r.slug, title: r.s.title })),
    missingTranslations: all.filter((r) => r.trState === 'missing').map((r) => ({ slug: r.slug, title: r.s.title })),
    outdatedTranslations: all.filter((r) => r.trState === 'outdated').map((r) => ({ slug: r.slug, title: r.s.title })),
    recent: [...all].sort((a, b) => b.s.updatedMs - a.s.updatedMs).slice(0, 10).map((r) => ({ slug: r.slug, title: r.s.title, at: r.s.updatedMs })),
    completeness: { average: comp.length ? Math.round(comp.reduce((n, c) => n + c.score, 0) / comp.length) : 0, lowest: comp.sort((a, b) => a.score - b.score).slice(0, 10) },
    publicationsByMonth: byMonth,
    community: {
      comments: q("SELECT COUNT(*) n FROM comments").n, pending: q("SELECT COUNT(*) n FROM comments WHERE status = 'pending'").n,
      ratings: q("SELECT COUNT(*) n FROM ratings WHERE status = 'accepted'").n,
    },
    storage: { originalsBytesDb: quotaUsed(ctx), originalsDirBytes: dirSize(ctx.paths.originals), contentBytes: dirSize(ctx.config.contentDir), dbBytes: fs.existsSync(ctx.paths.db) ? fs.statSync(ctx.paths.db).size : 0, quotaBytes: ctx.config.upload.quotaBytes ?? null },
  };
}

// ---------------- SEO ----------------
export function seoAudit(ctx) {
  const all = loadAll(ctx);
  const titles = new Map();
  for (const r of all) if (!r.broken) { const t = (r.data.title ?? '').trim().toLowerCase(); titles.set(t, [...(titles.get(t) ?? []), r.slug]); }
  const rows = all.filter((r) => !r.broken).map((r) => {
    const d = r.data, issues = [];
    const add = (level, msg) => issues.push({ level, msg });
    const t = (d.title ?? '').trim();
    if (titles.get(t.toLowerCase()).length > 1) add('error', 'Повтарящо се заглавие');
    if (t.length > 70) add('warn', `Заглавие над 70 знака (${t.length}) – може да се отреже в търсачките`);
    const desc = (d.description ?? '').trim();
    if (!desc) add('error', 'Липсва описание (meta description)');
    else if (desc.length < 50) add('warn', `Кратко описание (${desc.length} знака; препоръчително 50–160)`);
    else if (desc.length > 160) add('warn', `Дълго описание (${desc.length} знака; препоръчително до 160)`);
    if (!r.files.length) add('error', 'Няма снимки');
    else if (!d.cover || !r.files.includes(d.cover)) add('warn', 'Няма изрично избрана заглавна снимка');
    const noAlt = r.files.filter((f) => { const a = d.photos?.[f]?.alt ?? ''; return a.length < 5 || a.includes(PLACEHOLDER_ALT); });
    if (noAlt.length) add('error', `${noAlt.length} снимки без собствено описание (alt)`);
    if (r.trState === 'missing') add('warn', 'Няма английски превод – няма hreflang връзка');
    else if (r.trState === 'outdated') add('warn', 'Английският превод е остарял спрямо българския');
    if (r.s.publication !== 'published') add('info', 'Не е публикувана – не влиза в sitemap и търсенето');
    return { slug: r.slug, title: t, publication: r.s.publication, issues };
  });
  const sum = (lvl) => rows.reduce((n, r) => n + r.issues.filter((i) => i.level === lvl).length, 0);
  return { indexable: !!ctx.config.indexable, siteUrl: ctx.config.siteUrl, rows, errors: sum('error'), warnings: sum('warn'), clean: rows.filter((r) => !r.issues.some((i) => i.level !== 'info')).length };
}

// ---------------- Дубликати на снимки (само справка, нищо не се трие) ----------------
const hashFile = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

/** Изчислява SHA-256 на до `limit` още несмятани/променени файлове. Връща колко остават. */
export function scanHashes(ctx, { limit = 300 } = {}) {
  const known = new Map(ctx.db.all('SELECT path, size, mtime FROM media_hashes').map((r) => [r.path, r]));
  const present = new Set();
  let todo = 0, done = 0;
  for (const slug of slugs(ctx)) {
    for (const f of listPhotoFiles(ctx, slug)) {
      const key = `${slug}/${f}`; present.add(key);
      const full = path.join(photoDir(ctx, slug), f);
      const st = fs.statSync(full);
      const k = known.get(key);
      if (k && k.size === st.size && k.mtime === Math.round(st.mtimeMs)) continue;
      if (done >= limit) { todo++; continue; }
      ctx.db.run('INSERT INTO media_hashes (path, size, mtime, sha256) VALUES (?, ?, ?, ?) ON CONFLICT(path) DO UPDATE SET size = excluded.size, mtime = excluded.mtime, sha256 = excluded.sha256',
        key, st.size, Math.round(st.mtimeMs), hashFile(full));
      done++;
    }
  }
  for (const p of known.keys()) if (!present.has(p)) ctx.db.run('DELETE FROM media_hashes WHERE path = ?', p);
  return { hashed: done, remaining: todo, total: present.size };
}

export function duplicateGroups(ctx) {
  const ack = new Map(ctx.db.all('SELECT * FROM media_dupe_ack').map((a) => [a.sha256, a]));
  const rows = ctx.db.all(`SELECT sha256, GROUP_CONCAT(path, '|') AS paths, COUNT(*) n, MAX(size) size FROM media_hashes GROUP BY sha256 HAVING n > 1 ORDER BY n DESC, size DESC`);
  return rows.map((r) => {
    const files = r.paths.split('|').sort();
    const slugsIn = new Set(files.map((f) => f.split('/')[0]));
    return { sha256: r.sha256, size: r.size, files, sameRecipe: slugsIn.size === 1, acknowledged: ack.get(r.sha256) ?? null };
  });
}

export function acknowledgeDuplicate(ctx, sha256, note, actor) {
  if (!/^[0-9a-f]{64}$/.test(sha256)) return { error: 'Невалиден хеш.' };
  if (!ctx.db.get('SELECT 1 FROM media_hashes WHERE sha256 = ?', sha256)) return { error: 'Няма такава група.' };
  ctx.db.run('INSERT INTO media_dupe_ack (sha256, note, actor, at) VALUES (?, ?, ?, ?) ON CONFLICT(sha256) DO UPDATE SET note = excluded.note, actor = excluded.actor, at = excluded.at', sha256, String(note ?? '').slice(0, 200), actor, Date.now());
  return { ok: true };
}
export const unacknowledgeDuplicate = (ctx, sha256) => { ctx.db.run('DELETE FROM media_dupe_ack WHERE sha256 = ?', sha256); return { ok: true }; };

// ---------------- Предупреждения за таблото (само реални проблеми) ----------------
import { listBackups } from './backup.mjs';
import { lastJobs } from './publish.mjs';

export function healthWarnings(ctx, all = loadAll(ctx)) {
  const w = [];
  const rows = all.filter((r) => !r.broken);
  const broken = all.filter((r) => r.broken);
  if (broken.length) w.push({ level: 'bad', msg: `${broken.length} рецепти не могат да се прочетат (повреден файл).`, href: '/admin/recipes' });
  const noAlt = rows.reduce((n, r) => n + r.files.filter((f) => (r.data.photos?.[f]?.alt ?? '').length < 5 || (r.data.photos[f].alt).includes(PLACEHOLDER_ALT)).length, 0);
  if (noAlt) w.push({ level: 'warn', msg: `${noAlt} снимки още нямат собствено описание (alt).`, href: '/admin/media/library?flag=placeholder' });
  const outdated = rows.filter((r) => r.trState === 'outdated').length;
  if (outdated) w.push({ level: 'warn', msg: `${outdated} английски превода са остарели спрямо българския текст.`, href: '/admin/translations?state=outdated' });
  const noCover = rows.filter((r) => r.files.length && (!r.data.cover || !r.files.includes(r.data.cover))).length;
  if (noCover) w.push({ level: 'warn', msg: `${noCover} рецепти със снимки нямат избрана заглавна снимка.`, href: '/admin/seo' });
  const bk = listBackups(ctx).filter((b) => b.kind !== 'recovery');
  if (!bk.length) w.push({ level: 'bad', msg: 'Все още няма резервно копие.', href: '/admin/backups' });
  else if (Date.now() - bk[0].at > 7 * 86400000) w.push({ level: 'warn', msg: `Последното резервно копие е отпреди над 7 дни (${new Date(bk[0].at).toISOString().slice(0, 10)}).`, href: '/admin/backups' });
  const wf = Object.fromEntries(ctx.db.all('SELECT stage, COUNT(*) AS n FROM recipe_workflow GROUP BY stage').map((x) => [x.stage, x.n]));
  if (wf.pending_review) w.push({ level: 'warn', msg: `${wf.pending_review} рецепти чакат преглед.`, href: '/admin/workflow?state=pending_review' });
  const overdue = ctx.db.get("SELECT COUNT(*) AS n FROM recipe_workflow WHERE stage = 'scheduled' AND scheduled_at < ?", Date.now() - 5 * 60e3)?.n ?? 0;
  if (overdue) w.push({ level: 'bad', msg: `${overdue} насрочени публикувания не са изпълнени навреме.`, href: '/admin/workflow?state=scheduled' });
  const j = lastJobs(ctx, 1)[0];
  if (j && j.status === 'failed') w.push({ level: 'bad', msg: 'Последното публикуване на сайта е неуспешно.', href: '/admin/publish' });
  return w;
}
