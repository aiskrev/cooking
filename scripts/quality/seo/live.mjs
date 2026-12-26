// Ограничена извадка от работещия сайт: само GET, до 30 адреса, до 4 едновременно, с разпознаваем User-Agent. Нищо не се изпраща и не се променя.
import { classify, CLASSES } from './classify.mjs';
import { pageFacts } from './page.mjs';
import { collect, makeIssue } from '../issue.mjs';

export const LIVE = { max: 30, parallel: 4, agent: 'moderna-kuhnya-check', timeout: 15_000 };
const spread = (list, n) => (list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]));

/** Адресите: постоянните + равномерно избрани рецепти и архиви от картата на сайта. Винаги до max. */
export function sample(sitemap, routes, max = LIVE.max) {
  const s = routes.segments, paths = sitemap.map((u) => new URL(u).pathname), of = (cls, lang) => paths.filter((p) => { const k = classify(p, routes); return k.cls === cls && k.lang === lang; });
  const fixed = ['/', '/robots.txt', '/bg/', '/en/', `/bg/${s.bg.recipes}/`, `/en/${s.en.categories}/`, `/bg/${s.bg.search}/`, `/bg/${s.bg.categories}/?dish=soups`, `/bg/${s.bg.favorites}/`, `/en/${s.en.shopping}/`, `/bg/${s.bg.account}/`, `/en/${s.en.recipes}`, '/bg/nyama-takava-stranitsa/'];
  const left = Math.max(0, max - 1 - fixed.length), r = Math.floor(left / 3), bg = spread(of('recipe', 'bg'), r), en = bg.map((p) => `/en/${s.en.recipes}/${p.split('/')[3]}/`).filter((p) => paths.includes(p));
  return [...new Set([...fixed, ...bg, ...en, ...spread([...of('guide', 'bg'), ...of('guide', 'en'), ...of('archive', 'bg'), ...of('archive', 'en')], left - bg.length - en.length)])].slice(0, max - 1);
}

export async function checkLive({ base, routes, max = LIVE.max, fetcher = fetch, onProgress = () => {} }) {
  const origin = new URL(base).origin, issues = [], rows = []; let requests = 0;
  max = Math.min(max, LIVE.max);
  const get = async (p) => { if (requests >= max) throw new Error(`Над ${max} адреса не се отварят`); requests++; return fetcher(origin + p, { method: 'GET', redirect: 'manual', headers: { 'User-Agent': LIVE.agent, Accept: 'text/html,*/*;q=0.5' }, signal: AbortSignal.timeout(LIVE.timeout) }); };
  const emit = (url, x) => { const k = classify(url, routes); issues.push(makeIssue('seo-live', { module: 'seo', severity: 'error', certainty: 'proven', url, lang: k.lang, slug: k.cls === 'recipe' ? k.slug : '', ...x })); };
  // картата: индексът е един адрес, първата част – втори; оттам идват рецептите
  let urls = [];
  { const r = await get('/sitemap-0.xml'), t = r.status === 200 ? await r.text() : ''; urls = [...t.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]); rows.push({ url: '/sitemap-0.xml', status: r.status, note: `${urls.length} адреса` }); if (!urls.length) emit('/sitemap-0.xml', { code: 'live-sitemap', cause: 'Картата на сайта не се отваря', evidence: `HTTP ${r.status}`, expected: '200 и адреси', actual: `${r.status}` }); }
  const list = sample(urls, routes, max), inMap = new Set(urls.map((u) => new URL(u).pathname)), facts = new Map(), pages = []; let at = 0, closed = false;
  await Promise.all(Array.from({ length: LIVE.parallel }, async () => {
    while (at < list.length) {
      const p = list[at++], k = classify(p, routes), t0 = Date.now(); let r, body = '';
      try { r = await get(p); body = await r.text(); } catch (e) { emit(p, { code: 'live-unreachable', cause: 'Адресът не отговаря', evidence: String(e.message).slice(0, 160), expected: 'отговор до 15 s', actual: 'грешка' }); rows.push({ url: p, status: 0, note: 'грешка' }); continue; }
      const loc = r.headers.get('location') ?? '', clean = p.split('?')[0]; rows.push({ url: p, status: r.status, ms: Date.now() - t0, note: loc || `${body.length} знака` }); onProgress(rows.length, max);
      if (p === '/') { if (![301, 308].includes(r.status) || new URL(loc, origin).pathname !== '/bg/') emit(p, { code: 'live-redirect', cause: 'Коренът не пренасочва към българското начало', evidence: `HTTP ${r.status} → ${loc || 'няма'}`, expected: '301 към /bg/', actual: `${r.status} ${loc}` }); continue; }
      if (p.includes('nyama-takava')) { if (r.status !== 404) emit(p, { code: 'live-404', cause: 'Несъществуващ адрес не връща 404', evidence: `HTTP ${r.status}`, expected: '404', actual: String(r.status) }); continue; }
      if (p === '/robots.txt') { closed = r.status === 200 && /^Disallow: \/\s*$/m.test(body); if (closed) emit(p, { code: 'live-closed', cause: 'Сайтът е затворен за търсачки (сглобен е с noindex)', evidence: body.slice(0, 200), expected: 'Allow: /, ако сайтът трябва да се намира в търсачки', actual: 'Disallow: / – noindex на отделните страници не се отчита отделно' }); else if (r.status !== 200 || !/^Sitemap: /m.test(body)) emit(p, { code: 'live-robots', cause: 'robots.txt пречи на сайта или няма карта', evidence: body.slice(0, 200) || `HTTP ${r.status}`, expected: 'Allow: / и Sitemap', actual: 'различно' }); continue; }
      if (!clean.endsWith('/')) { if (![301, 308].includes(r.status) || new URL(loc, origin).pathname !== `${clean}/`) emit(p, { code: 'live-slash', severity: 'warning', cause: 'Адрес без наклонена черта не се пренасочва', evidence: `HTTP ${r.status} → ${loc || 'няма'}`, expected: `301 към ${clean}/`, actual: `${r.status} ${loc}` }); continue; }
      if (r.status !== 200 || !/text\/html/.test(r.headers.get('content-type') ?? '')) { emit(p, { code: 'live-status', cause: 'Страницата не се отваря', evidence: `HTTP ${r.status}, ${r.headers.get('content-type')}`, expected: '200 text/html', actual: String(r.status) }); continue; }
      const f = pageFacts(clean, body, [origin]); facts.set(p, f);
      const noindex = /noindex/i.test(`${f.robots} ${r.headers.get('x-robots-tag') ?? ''}`), isPrivate = k.cls === 'private', bad = [];
      if (isPrivate) { if (!noindex) emit(p, { code: 'live-private-indexable', cause: `${CLASSES.private.label}: страницата може да се индексира`, evidence: `robots: „${f.robots}“`, expected: 'noindex', actual: f.robots || 'няма' }); if (inMap.has(clean)) emit(p, { code: 'live-private-in-sitemap', cause: 'Лична страница е в картата', evidence: clean, expected: 'извън картата', actual: 'в картата' }); continue; }
      if (f.canonicals.length !== 1 || f.canonicals[0] !== origin + clean) bad.push(`canonical ${f.canonicals.join(', ') || 'няма'}`);
      if (!f.title) bad.push('няма title'); if (!f.description) bad.push('няма description'); if (f.h1.length !== 1) bad.push(`H1: ${f.h1.length}`); if (f.lang !== k.lang) bad.push(`lang ${f.lang}`); if (!f.og.image) bad.push('няма og:image');
      if (k.cls === 'recipe' && !f.recipe) bad.push('няма Recipe'); if (f.recipe && (f.recipe.stepDiff.length || f.recipe.ingDiff.length || f.recipe.invented.length)) bad.push('данните за рецептата не са като видимите');
      if (!inMap.has(clean)) bad.push('липсва в картата на сайта');
      pages.push({ p, bad, noindex, robots: f.robots });
    }
  }));
  for (const { p, bad, noindex, robots } of pages) { if (noindex && !closed) bad.unshift(`robots „${robots}“`); if (bad.length) emit(p, { code: 'live-head', cause: 'Отклонение в страницата на работещия сайт', evidence: bad.join('; '), expected: 'index, един canonical към себе си, title, description, H1, език и данни', actual: `${bad.length} отклонения` }); }
  return { base: origin, utc: new Date().toISOString(), requests, rows: rows.sort((a, b) => (a.url < b.url ? -1 : 1)), issues: collect(issues), note: 'Извадка. Не показва позиции в търсачка и не доказва, че страниците са индексирани.' };
}
