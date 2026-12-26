// Ядрото на проверката на качеството: едно и също за командния ред (scripts/quality/cli.mjs), CI и администрацията (cms/lib/quality/worker.mjs).
// Само чете: нито една проверка не променя рецепта, снимка или страница. Нова проверка = обект, подаден на registerCheck() или
// изнесен от файл в scripts/quality/extensions/ (виж docs/QUALITY-CENTER.md).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { collect, makeIssue, MODULES, summary } from './issue.mjs';
import { loadPolicy, loadTaxonomy, readAll } from '../lib/translation.mjs';

const here = import.meta.dirname;
export const CACHE_VERSION = 1;
const NEEDS = { content: 'рецептите', dist: 'сглобената версия на сайта' };

const registry = new Map();
/**
 * check: { id, module, also?: [други модули, за които дава находки], title, scope: 'recipe' | 'global', needs: ['content' | 'dist'], deep?, run }
 *   recipe: run(item, emit, ctx) – за всяка рецепта; резултатът се пази по отпечатък на файловете ѝ
 *   global: run(ctx, emit) – връща { checked } или { skipped: 'причина' }
 */
export function registerCheck(check) {
  const bad = !check || !/^[a-z0-9-]+$/.test(check.id ?? '') ? 'невалиден id' : !MODULES[check.module] ? `непознат модул „${check.module}“` : !check.title ? 'няма title'
    : !['recipe', 'global'].includes(check.scope) ? 'scope е recipe или global' : typeof check.run !== 'function' ? 'няма run' : (check.needs ?? []).some((n) => !NEEDS[n]) ? 'непознато needs' : '';
  if (bad) throw new Error(`Проверка „${check?.id}“: ${bad}`);
  // Засега само четене. Корекция ще се приеме чак когато има преглед, разлика, потвърждение и връщане (F20.19).
  if ('fix' in check) throw new Error(`Проверка „${check.id}“: корекции не се приемат – изискват преглед, разлика, потвърждение и възстановяване`);
  if (registry.has(check.id)) throw new Error(`Проверка „${check.id}“ вече е регистрирана`);
  registry.set(check.id, { needs: ['content'], ...check });
  return () => registry.delete(check.id);
}
export const listChecks = () => [...registry.values()];

let loaded;
/** Вградените групи + всички файлове в extensions/ (всеки изнася checks: [...]). */
export function loadChecks() {
  return (loaded ??= (async () => {
    for (const m of ['recipes', 'photos', 'translations', 'content', 'seo', 'mobile', 'performance', 'features']) for (const c of (await import(`./checks/${m}.mjs`)).checks) registerCheck(c);
    const dir = path.join(here, 'extensions');
    for (const f of (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((x) => x.endsWith('.mjs')).sort()) for (const c of (await import(pathToFileURL(path.join(dir, f)).href)).checks ?? []) registerCheck(c);
  })());
}

/** Отпечатък на правилата: при промяна в тях старите резултати по рецепти не се ползват повторно. */
export function rulesVersion(appDir) {
  const h = createHash('sha256').update(String(CACHE_VERSION)), files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(mjs|json)$/.test(e.name) && !/baseline/.test(e.name)) files.push(p); } };
  walk(here);
  for (const f of ['scripts/lib/translation.mjs', 'scripts/validate-recipes.mjs', 'scripts/check-language-style.mjs', 'src/lib/allergens.mjs', 'src/lib/food-safety.mjs', 'src/lib/shopping/needs.ts', 'src/lib/kitchen/units.ts', 'src/i18n/taxonomy.json']) files.push(path.join(appDir, f));
  for (const f of files) if (fs.existsSync(f)) h.update(fs.readFileSync(f));
  return h.digest('hex').slice(0, 16);
}

const PHOTO = /\.(jpe?g|png|webp|avif)$/i;
const natural = (a, b) => a.localeCompare(b, 'en', { numeric: true });
export class Cancelled extends Error { constructor() { super('Прекратено.'); this.name = 'Cancelled'; } }

function createCtx(o) {
  const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
  let last = Date.now();
  const ctx = {
    contentDir: o.contentDir, distDir: o.distDir, appDir: o.appDir, deep: !!o.deep, threads: o.threads, env: o.env ?? {}, now: o.now ?? Date.now(), previousMetrics: o.previousMetrics ?? null,
    cache: o.cache, metrics: {}, stats: { recipes: 0, recipesChecked: 0, pages: 0, pagesRead: 0, photos: 0, photosRead: 0 },
    items: () => once('items', () => (o.contentDir ? readAll(o.contentDir) : [])),
    published: () => once('published', () => ctx.items().filter((i) => i.bg && (i.bg.publication ?? 'published') === 'published')),
    taxonomy: () => once('tax', () => loadTaxonomy(o.appDir, o.contentDir ?? undefined)),
    policy: () => once('policy', () => loadPolicy(o.appDir)),
    /** Файловете със снимки на рецептата по име: [{ file, size, mtimeMs }] */
    photos: (slug) => once(`ph:${slug}`, () => { const d = path.join(o.contentDir, slug, 'photos'); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => PHOTO.test(f)).sort(natural).map((file) => { const s = fs.statSync(path.join(d, file)); return { file, size: s.size, mtimeMs: Math.round(s.mtimeMs) }; }) : []; }),
    json: (name) => once(`j:${name}`, () => { try { return JSON.parse(fs.readFileSync(path.join(o.contentDir, name), 'utf8')); } catch { return null; } }),
    crawl: () => once('crawl', async () => { const { crawl } = await import('./seo/crawl.mjs'); return crawl(ctx, (done, total) => ctx.progress(done, total)); }),
    progress: () => {},
    check() { if (o.signal?.aborted) throw new Cancelled(); },
    /** Дава ход на прекъсването и на напредъка; не по-често от 40 ms, за да не бави */
    async tick(force) { if (force || Date.now() - last > 40) { last = Date.now(); await new Promise((r) => setImmediate(r)); } ctx.check(); },
    signal: o.signal,
  };
  return ctx;
}

const hashFile = (h, f) => { try { h.update(fs.readFileSync(f)); } catch { h.update('липсва'); } };
/** Отпечатък на една рецепта: двата текста, регистърът на снимките и списъкът с файловете (име, размер, време) */
export function recipeSignature(ctx, item) {
  const h = createHash('sha256');
  for (const f of ['index.md', 'index.en.md', 'manifest.json']) hashFile(h, path.join(item.dir, f));
  for (const p of ctx.photos(item.slug)) h.update(`${p.file}|${p.size}|${p.mtimeMs}\n`);
  return h.digest('hex').slice(0, 24);
}

export function openCache(file) { try { const c = JSON.parse(fs.readFileSync(file, 'utf8')); return c && typeof c === 'object' ? c : null; } catch { return null; } }
export function saveCache(file, cache) { fs.mkdirSync(path.dirname(file), { recursive: true }); const t = `${file}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify(cache)); fs.renameSync(t, file); }

/**
 * Пуска проверките. mode: 'full' – всичко наново; 'changed' – рецепти, страници и снимки със същия отпечатък ползват предишния резултат.
 * Общите проверки (повторения, връзки между страници) винаги минават през всички данни, затова двата вида дават еднакъв резултат.
 */
export async function runQuality({ contentDir = null, distDir = null, appDir = process.cwd(), modules = Object.keys(MODULES), checks: only = null, deep = false, mode = 'full', cache: prev = null, signal, onProgress = () => {}, threads, env, now, previousMetrics } = {}) {
  await loadChecks();
  const bad = modules.filter((m) => !MODULES[m]); if (bad.length) throw new Error(`Непознат модул: ${bad.join(', ')}`);
  const started = Date.now(), version = rulesVersion(appDir);
  const old = mode === 'changed' && prev?.v === version ? prev : null;
  const cache = { v: version, recipes: {}, pages: {}, photos: {} };
  const ctx = createCtx({ contentDir, distDir, appDir, deep, signal, threads, env, now, previousMetrics, cache: { old, next: cache } });
  const have = { content: !!contentDir && fs.existsSync(contentDir), dist: !!distDir && fs.existsSync(path.join(distDir, 'index.html')) };
  const list = listChecks().filter((c) => [c.module, ...(c.also ?? [])].some((m) => modules.includes(m)) && (!only || only.includes(c.id))), found = [], coverage = [];
  const steps = list.length;
  let step = 0;
  for (const c of list) {
    step++;
    const cov = { id: c.id, module: c.module, title: c.title, status: 'ran', reason: '', checked: 0, issues: 0, ms: 0 }, t0 = Date.now();
    coverage.push(cov);
    ctx.progress = (done, total) => onProgress({ stage: c.title, step, steps, done, total });
    ctx.progress(0, 1); await ctx.tick(true);
    const missing = c.needs.find((n) => !have[n]);
    if (missing) { cov.status = 'skipped'; cov.reason = `липсва ${NEEDS[missing]}`; continue; }
    if (c.deep && !deep) { cov.status = 'skipped'; cov.reason = 'само в задълбочената проверка'; continue; }
    const mine = [], emit = (x) => mine.push(makeIssue(c.id, { module: c.module, ...x }));
    try {
      if (c.scope === 'recipe') {
        const items = ctx.items(); let n = 0;
        ctx.stats.recipes = items.length;
        for (const item of items) {
          const sig = (item.sig ??= recipeSignature(ctx, item)), was = old?.recipes[item.slug], reuse = was?.sig === sig && was.by[c.id];
          const start = mine.length;
          if (reuse) mine.push(...reuse); else { c.run(item, emit, ctx); (ctx.changed ??= new Set()).add(item.slug); }
          const rec = (cache.recipes[item.slug] ??= { sig, by: {} }); rec.by[c.id] = mine.slice(start);
          n++; if (n % 20 === 0) ctx.progress(n, items.length); await ctx.tick();
        }
        cov.checked = n;
      } else {
        const r = (await c.run(ctx, emit)) ?? {};
        if (r.skipped) { cov.status = 'skipped'; cov.reason = r.skipped; }
        cov.checked = r.checked ?? 0; if (r.note) cov.reason = r.note;
      }
      ctx.check();
    } catch (e) {
      if (e instanceof Cancelled || signal?.aborted) throw e instanceof Cancelled ? e : new Cancelled();
      cov.status = 'failed'; cov.reason = String(e?.message ?? e).slice(0, 300);
    }
    if (cov.status === 'ran') { cov.issues = mine.length; found.push(...mine); }
    cov.ms = Date.now() - t0;
  }
  // непроверените сега групи остават в кеша, за да може следващата проверка да ги ползва
  if (old) for (const [slug, r] of Object.entries(old.recipes)) { const n = cache.recipes[slug]; if (n && n.sig === r.sig) n.by = { ...r.by, ...n.by }; }
  if (old && !Object.keys(cache.pages).length) cache.pages = old.pages; if (old) cache.photos = { ...old.photos, ...cache.photos };
  ctx.stats.recipesChecked = ctx.changed?.size ?? 0;
  const issues = collect(found);
  return { v: 1, mode: old ? 'changed' : 'full', startedAt: started, finishedAt: Date.now(), modules, deep, issues, coverage, metrics: ctx.metrics, stats: ctx.stats, summary: summary(issues), hidden: ctx.items().filter((i) => !ctx.published().includes(i)).map((i) => i.slug), failed: coverage.filter((x) => x.status === 'failed').map((x) => x.id), cache };
}

/** Срещу файла с познатите: нови, стари и изчезнали. Изчезнало е само това, чиято проверка наистина е минала. */
export function againstBaseline(result, baseline) {
  const known = new Map(Object.entries(baseline?.known ?? {})), ran = new Set(result.coverage.filter((c) => c.status === 'ran').map((c) => c.id)), now = new Set(result.issues.map((i) => i.key));
  return { fresh: result.issues.filter((i) => !known.has(i.key)), known: result.issues.filter((i) => known.has(i.key)), gone: [...known].filter(([k, c]) => !now.has(k) && ran.has(c)).map(([k]) => k) };
}
/** Файлът е в публичното хранилище: непубликуваните рецепти не влизат в него. Подреден и дребен: ключ → проверка. Добавя се към предишния само за минали проверки, за да може да се прави на части (съдържание, dist). */
export function makeBaseline(result, prev = null, { utc = new Date().toISOString() } = {}) {
  const ran = new Set(result.coverage.filter((c) => c.status === 'ran').map((c) => c.id));
  const known = Object.fromEntries([...Object.entries(prev?.known ?? {}).filter(([, c]) => !ran.has(c)), ...result.issues.filter((i) => !i.slug || !result.hidden.includes(i.slug)).map((i) => [i.key, i.check])].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
  return { _: 'Познатите отклонения. Обновява се с node scripts/quality/cli.mjs … --write-baseline; ново отклонение извън списъка се отчита като ново.', utc, known };
}
