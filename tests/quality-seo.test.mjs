// Обход, класификация и извадка от сайта: измислен малък сайт във временна папка – чист и с умишлени дефекти. Няма мрежа.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runQuality } from '../scripts/quality/core.mjs';
import { classify, loadRoutes } from '../scripts/quality/seo/classify.mjs';
import { checkLive, LIVE, sample } from '../scripts/quality/seo/live.mjs';
import { pageFacts } from '../scripts/quality/seo/page.mjs';

const appDir = path.resolve(import.meta.dirname, '..'), O = 'https://proba.example', routes = loadRoutes(appDir);
const R = { bg: '/bg/recepti/probna-supa/', en: '/en/recipes/probna-supa/' };
const T = { bg: { title: 'Пробна супа', step: 'Сварете водата.', ing: '1 л вода', y: '4', txt: 'Измислен текст за проверката на сайта, който описва подробно и достатъчно дълго съдържание. ' }, en: { title: 'Test soup', step: 'Boil the water.', ing: '1 L water', y: '4', txt: 'Made-up text for the site check that describes the content in detail and at sufficient length. ' } };
function html({ url, lang, title, alt, noindex, body = '', ld = [], canonical = O + url, desc = `${title}: ${T[lang].txt}` }) {
  const pair = alt && !noindex;
  return `<!doctype html><html lang="${lang}"><head><title>${title} | Проба</title><meta name="description" content="${desc}"><meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow'}">${noindex ? '' : `<link rel="canonical" href="${canonical}">`}${pair ? ['bg', 'en'].map((l) => `<link rel="alternate" hreflang="${l}" href="${O}${alt[l]}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${O}${alt.bg}">` : ''}`
    + `<meta property="og:title" content="${title}"><meta property="og:description" content="x"><meta property="og:url" content="${O}${url}"><meta property="og:image" content="${O}/og.jpg"><meta property="og:image:width" content="1"><meta property="og:image:height" content="1"><meta property="og:type" content="website"><meta property="og:locale" content="x">${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join('')}</head>`
    + `<body><nav>${['/bg/', '/en/', R.bg, R.en, '/bg/lyubimi/', '/en/favorites/'].map((h) => `<a href="${h}">x</a>`).join('')}</nav><main><h1>${title}</h1><p>${T[lang].txt.repeat(6)}</p>${body}</main></body></html>`;
}
const recipe = (l, x = {}) => { const t = T[l], url = R[l]; return { url, lang: l, title: t.title, alt: R,
  body: `<dl class="facts"><div><dt>a</dt><dd>10 ${l === 'bg' ? 'мин' : 'min'}</dd></div><div><dt>b</dt><dd>1 ${l === 'bg' ? 'ч' : 'h'}</dd></div><div><dt>c</dt><dd>1 ${l === 'bg' ? 'ч 10 мин' : 'h 10 min'}</dd></div><div><dt>d</dt><dd>${t.y}</dd></div></dl><li><span class="ing-text">${t.ing}</span></li><li id="stapka-1"><p class="step-text">${x.shown ?? t.step}</p></li>`,
  ld: [{ '@context': 'https://schema.org', '@type': 'Recipe', name: t.title, description: 'x', inLanguage: l, url: O + url, author: { '@type': 'Organization', name: 'Проба' }, datePublished: '2026-01-01', image: [`${O}/og.jpg`], prepTime: 'PT10M', cookTime: 'PT1H', totalTime: 'PT1H10M', recipeYield: ['4'], recipeIngredient: [t.ing], recipeInstructions: [{ '@type': 'HowToStep', name: 'x', text: t.step, url: `${O}${url}#stapka-1` }], ...x.ld }], ...x.page }; };
function write(t, pages, { map, extra = {} } = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-')); t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s); };
  put('index.html', '<!doctype html><html lang="bg"><head><title>x</title><meta name="robots" content="noindex"></head><body><a href="/bg/">x</a></body></html>'); put('og.jpg', 'x'); put('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${O}/sitemap-index.xml\n`); put('sitemap-index.xml', 'x');
  for (const p of pages) put(`${p.url}index.html`, p.raw ?? html(p));
  put('sitemap-0.xml', (map ?? pages.filter((p) => !p.noindex).map((p) => p.url)).map((u) => `<loc>${O}${u}</loc>`).join('')); for (const [f, s] of Object.entries(extra)) put(f, s);
  return d;
}
const HOME = { bg: '/bg/', en: '/en/' }, FAV = { bg: '/bg/lyubimi/', en: '/en/favorites/' };
const clean = () => [{ url: '/bg/', lang: 'bg', title: 'Начало', alt: HOME }, { url: '/en/', lang: 'en', title: 'Home', alt: HOME }, recipe('bg'), recipe('en'), { url: FAV.bg, lang: 'bg', title: 'Любими', alt: FAV, noindex: true }, { url: FAV.en, lang: 'en', title: 'Favourites', alt: FAV, noindex: true }];
const run = (distDir, x = {}) => runQuality({ distDir, appDir, modules: ['seo'], ...x }), codes = (r) => r.issues.map((i) => `${i.code} ${i.url}`).sort();

test('чист сайт: нито едно отклонение; повторение без повторно четене', async (t) => {
  const d = write(t, clean()), r = await run(d); assert.deepEqual(r.failed, []); assert.deepEqual(r.issues.map((i) => `${i.key}: ${i.evidence}`), []); assert.equal(r.stats.pages, 7);
  const again = await run(d, { mode: 'changed', cache: r.cache }); assert.equal(again.stats.pagesRead, 0); assert.deepEqual(again.issues, []);
});

test('дефектен сайт: точно известните отклонения, по адрес', async (t) => {
  const pages = clean(); pages[0].canonical = `${O}/en/`; pages[4].noindex = false; // началото сочи другаде; „Любими“ се индексира и влиза в картата
  pages[2] = recipe('bg', { shown: 'Друг текст.', ld: { aggregateRating: { ratingValue: 5 }, recipeYield: ['6'], dateModified: '2026-09-09' } });
  pages[3] = recipe('en', { page: { alt: null } }); // без hreflang, порциите са различни от българските
  pages.push({ url: '/bg/recepti/', lang: 'bg', title: 'Рецепти', body: '<h1>Второ</h1><a href="/bg/nyama/">x</a><a href="/bg/recepti">x</a><a href="/bg/#nyama">x</a><img src="/nyama.webp">' });
  const r = await run(write(t, pages, { map: ['/bg/', '/en/', R.bg, R.en, '/bg/lyubimi/', '/bg/izchezna/'] })); assert.deepEqual(r.failed, []);
  assert.deepEqual(codes(r), ['anchor-missing /bg/recepti/', 'asset-missing /bg/recepti/', 'canonical-wrong /bg/', 'h1 /bg/recepti/', 'hreflang /bg/recepti/probna-supa/', 'hreflang /en/recipes/probna-supa/', 'image-no-alt /bg/recepti/', 'languages-differ /bg/recepti/probna-supa/', 'link-broken /bg/recepti/', 'link-redirects /bg/recepti/', 'no-translation-page /bg/recepti/', 'not-in-sitemap /bg/recepti/',
    'og-url /bg/', 'orphan /bg/recepti/', 'private-in-sitemap /bg/lyubimi/', 'private-indexable /bg/lyubimi/', 'schema-differs /bg/recepti/probna-supa/', 'schema-invented /bg/recepti/probna-supa/', 'sitemap-dead /bg/izchezna/'].sort());
  assert.match(r.issues.find((i) => i.code === 'schema-differs').evidence, /стъпки.*порции/); assert.equal(r.issues.find((i) => i.code === 'schema-invented').slug, 'probna-supa');
});

test('„#dish=<рецепта>“ за страницата с плана не е котва: проверява се рецептата, а друг параметър остава грешка', async (t) => {
  const at = async (body) => { const pages = clean(); pages[2].body += body; return codes(await run(write(t, pages))); };
  assert.deepEqual(await at('<a href="/bg/#dish=probna-supa">x</a>'), []);
  assert.deepEqual(await at('<a href="/bg/#dish=nyama-takava">x</a>'), [`anchor-missing ${R.bg}`]);
  assert.deepEqual(await at('<a href="/bg/#drugo=probna-supa">x</a>'), [`anchor-missing ${R.bg}`]);
});

test('dateModified се сверява със записаната дата на промяна', async (t) => {
  const src = fs.mkdtempSync(path.join(os.tmpdir(), 'src-')); t.after(() => fs.rmSync(src, { recursive: true, force: true })); fs.mkdirSync(path.join(src, 'probna-supa'));
  fs.writeFileSync(path.join(src, 'probna-supa/index.md'), `---\ntitle: Пробна супа\nservings: 4\nupdated: 2026-03-04\nsteps: [{ text: Сварете водата. }]\n---\n`);
  const pages = clean(), bad = await run(write(t, pages), { contentDir: src }); assert.ok(codes(bad).includes(`date-modified ${R.bg}`));
  pages[2] = recipe('bg', { ld: { dateModified: '2026-03-04' } }); assert.ok(!codes(await run(write(t, pages), { contentDir: src })).includes(`date-modified ${R.bg}`));
});

test('пробна сборка с robots.txt „Disallow: /“: noindex на публичните страници не е грешка', async (t) => {
  const pages = clean().map((p) => ({ ...p, raw: html(p).replace('content="index, follow"', 'content="noindex, nofollow"') }));
  assert.ok(codes(await run(write(t, pages))).includes('public-noindex /bg/')); assert.deepEqual(codes(await run(write(t, pages, { extra: { 'robots.txt': 'User-agent: *\nDisallow: /\n' } }))), []);
});

test('класификация: публични, лични, архиви, параметри, данни, непознати', () => {
  const c = (u) => { const k = classify(u, routes); return `${k.cls}${k.index ? '+' : '-'}`; };
  for (const [u, want] of Object.entries({ '/bg/': 'home+', '/en/recipes/x/': 'recipe+', '/bg/recepti/': 'list+', '/bg/etiketi/supa/': 'archive+', '/en/categories/': 'list+', '/bg/tursene/': 'search+', '/bg/tursene/?q=боб': 'params-', '/bg/kategorii/?dish=soups&cuisine=greek': 'params-', '/bg/produkti/kartofi/': 'guide+', '/en/techniques/': 'list+', '/en/techniques/boiling/': 'guide+', '/bg/poveritelnost/': 'page+', '/': 'technical-', '/404.html': 'technical-', '/app/android/': 'technical-', '/bg/discovery.json': 'data-', '/bg/rss.xml': 'data-', '/bg/nyama/': 'unknown-', '/de/': 'unknown-' })) assert.equal(c(u), want, u);
  // всяка лична страница и на двата езика; списъкът на картата на сайта е същият
  const config = fs.readFileSync(path.join(appDir, 'astro.config.mjs'), 'utf8'), re = new RegExp(/const PRIVATE = \/(.*)\/;/.exec(config)[1]); assert.ok(['favorites', 'shopping', 'menu', 'plan', 'diary', 'account'].every((r) => routes.privateRoutes.includes(r)));
  for (const [l, seg] of Object.entries(routes.segments)) for (const [r, s] of Object.entries(seg)) { const u = `/${l}/${s}/`, p = routes.privateRoutes.includes(r); assert.equal(classify(u, routes).cls === 'private', p, u); assert.equal(re.test(u), p, `astro.config.mjs: ${u}`); }
});

test('страница: числови знаци, скрипт и стил не са видимо съдържание', () => {
  const f = pageFacts('/en/', '<html lang="en"><head><title>A &amp; B</title></head><body><main><h1>A&nbsp;&#8211; <span>B</span></h1><script>var x = "тайна дума тук"</script><p>Това е български текст тук</p></main></body></html>');
  assert.equal(f.title, 'A & B'); assert.deepEqual(f.h1, ['A – B']); assert.match(f.cyrillic, /български/); assert.ok(f.words < 12);
});

test('извадка от сайта: само GET, до 30 адреса, до 4 едновременно; открива дефекти', async () => {
  const map = [...Array(200)].flatMap((_, i) => [`${O}/bg/recepti/r-${i}/`, `${O}/en/recipes/r-${i}/`]); assert.ok(sample(map, routes, 30).length <= 29); assert.ok(sample(map, routes, 30).some((p) => p.startsWith('/en/recipes/r-')));
  const calls = []; let now = 0, peak = 0;
  const fetcher = async (u, o) => {
    calls.push([o.method, u, o.headers['User-Agent']]); peak = Math.max(peak, ++now); await new Promise((r) => setTimeout(r, 3)); now--;
    const p = new URL(u).pathname, res = (s, b = '', h = {}) => new Response(s === 301 ? null : b, { status: s, headers: { 'content-type': 'text/html; charset=utf-8', ...h } });
    if (p === '/sitemap-0.xml') return res(200, map.map((x) => `<loc>${x}</loc>`).join('')); if (p === '/robots.txt') return res(200, `User-agent: *\nAllow: /\n\nSitemap: ${O}/x\n`); if (p === '/') return res(301, '', { location: '/bg/' }); if (p.includes('nyama')) return res(200, 'x'); if (!p.endsWith('/')) return res(301, '', { location: `${p}/` });
    return res(200, html({ url: p, lang: p.slice(1, 3), title: 'Проба', noindex: false }));
  };
  const r = await checkLive({ base: O, routes, max: 500, fetcher }); assert.ok(calls.length <= LIVE.max); assert.ok(peak <= LIVE.parallel); assert.ok(calls.every(([m, u, a]) => m === 'GET' && u.startsWith(`${O}/`) && a === LIVE.agent));
  const c = r.issues.map((i) => `${i.code} ${i.url}`); assert.ok(c.includes('live-404 /bg/nyama-takava-stranitsa/')); assert.ok(c.includes('live-private-indexable /bg/lyubimi/')); assert.match(r.note, /не доказва/);
  // сайт, сглобен с noindex: едно отклонение вместо по едно на страница
  const shut = async (u, o) => { const p = new URL(u).pathname, r = await fetcher(u, o); if (p === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { status: 200 }); return /^\/..\//.test(p) && r.status === 200 && !p.includes('nyama') ? new Response((await r.text()).replace('index, follow', 'noindex, nofollow'), { status: 200, headers: { 'content-type': 'text/html' } }) : r; };
  const s = await checkLive({ base: O, routes, fetcher: shut }), sc = s.issues.map((i) => i.code); assert.equal(sc.filter((x) => x === 'live-closed').length, 1); assert.ok(!s.issues.some((i) => /noindex/.test(i.evidence))); assert.ok(!sc.includes('live-private-indexable'));
});
