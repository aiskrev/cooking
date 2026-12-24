// Обхожда ВСИЧКИ сглобени страници (без браузър) и проверява вида „Готварски албум“ спрямо базовата версия:
//  • всяка снимка на ястие е в точно една рамка [data-frame];
//  • всеки файл от src/srcset/og:image и всяка вътрешна връзка съществуват;
//  • данните са същите: заглавия, описания, продукти, количества, стъпки, JSON-LD, адреси, hreflang, корица, снимки и редът им;
//  • кадърът до всяка стъпка е същият като в HowToStep на базовата версия.
// Снимките се сравняват по изходния файл (име + хеш на съдържанието), а не по обработените размери.
// Употреба: node tools/qa/album-crawl.mjs <нова dist> [базова dist] [изход.json]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [NEW, BASE, OUT] = process.argv.slice(2);
if (!NEW) { console.error('Употреба: node tools/qa/album-crawl.mjs <нова dist> [базова dist] [изход.json]'); process.exit(2); }
const walk = (d, r = '') => fs.readdirSync(path.join(d, r), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d, `${r}${e.name}/`) : [`${r}${e.name}`]));
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const attrsOf = (s) => Object.fromEntries([...s.matchAll(/([^\s=/>"']+)(?:="([^"]*)"|='([^']*)'|=([^\s>]+))?/g)].map((m) => [m[1], m[2] ?? m[3] ?? m[4] ?? '']));
// /_astro/<файл>.<хеш на съдържанието>_<хеш на обработката>.<формат> → <файл>.<хеш на съдържанието>
const source = (u) => /\/_astro\/(.+\.[\w-]{8})(?:_[\w-]+)?\.\w+$/.exec((u ?? '').trim().split(' ')[0])?.[1] ?? null;
const sources = (s) => s.replace(/(\/_astro\/[^"'\s,]+?\.[\w-]{8})_[\w-]+/g, '$1');
const hash = (x) => crypto.createHash('sha1').update(typeof x === 'string' ? x : JSON.stringify(x) ?? '').digest('hex').slice(0, 16);
const text = (h) => h.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const pick = (h, re) => [...h.matchAll(re)].map((m) => m[1]);

/** Снимките на страницата, рамките над всяка от тях и вътрешните адреси (стек от отворени елементи) */
function parse(html) {
  const photos = [], links = [], files = [], ids = new Set(), stack = [];
  const re = /<!--[\s\S]*?-->|<(script|style|noscript)\b([^>]*)>[\s\S]*?<\/\1>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  let step = 0;
  for (let m; (m = re.exec(html));) {
    if (m[1]) { const a = attrsOf(m[2]); if (a.src) files.push(a.src); continue; }
    if (!m[4]) continue;
    const tag = m[4].toLowerCase();
    if (m[3]) { const i = stack.map((x) => x.tag).lastIndexOf(tag); if (i >= 0) stack.length = i; continue; }
    const a = attrsOf(m[5]), c = ` ${a.class ?? ''} `;
    if (a.id) ids.add(a.id);
    if (tag === 'li' && 'data-step' in a) step++;
    if (tag === 'a' && a.href) links.push(a.href);
    if ((tag === 'img' || tag === 'source') && (a.src || a.srcset)) files.push(...[a.src, ...(a.srcset ?? '').split(',').map((x) => x.trim().split(' ')[0])].filter(Boolean));
    if (tag === 'link' && /icon|stylesheet|preload/.test(a.rel ?? '') && a.href) files.push(a.href);
    if (tag === 'img') {
      const src = source(a.src), up = (f) => stack.some(f);
      if (src) photos.push({
        src, alt: a.alt, frames: stack.filter((x) => x.frame !== undefined).map((x) => x.frame),
        place: up((x) => x.c.includes(' hero-fig ')) ? 'cover' : up((x) => x.c.includes(' story-track ')) ? 'gallery' : up((x) => x.c.includes(' step-photo ')) ? 'step' : up((x) => x.c.includes(' story-thumbs ')) ? 'thumb' : 'other', step,
        path: [...stack.slice(-6).map((x) => x.tag + (x.c.trim() ? '.' + x.c.trim().split(/\s+/)[0] : '')), 'img'].join(' > '),
      });
    }
    if (!VOID.has(tag) && !m[5].endsWith('/')) stack.push({ tag, frame: a['data-frame'], c });
  }
  return { photos, links, files, ids };
}

function facts(html, photos) {
  const ld = pick(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map(sources);
  const art = /<article class="wrap recipe"[\s\S]*?<\/article>/.exec(html)?.[0] ?? '';
  const f = {
    'заглавие': pick(html, /<title>([\s\S]*?)<\/title>/g), 'описание': pick(html, /<meta name="description" content="([^"]*)"/g), robots: pick(html, /<meta name="robots" content="([^"]*)"/g),
    canonical: pick(html, /<link rel="canonical" href="([^"]*)"/g), hreflang: [...html.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)"/g)].map((m) => m[1] + m[2]),
    'Open Graph': [...html.matchAll(/<meta (?:property|name)="((?:og|article|twitter):[^"]*)" content="([^"]*)"/g)].map((m) => m[1] + '=' + sources(m[2])),
    'JSON-LD': ld, h1: pick(html, /<h1[^>]*>([\s\S]*?)<\/h1>/g).map(text),
  };
  if (art) {
    const howto = []; // кадърът на всяка стъпка според структурираните данни
    for (const j of ld) { try { const r = [JSON.parse(j)].flat().flatMap((x) => x['@graph'] ?? x).find((x) => x['@type'] === 'Recipe'); for (const s of (r?.recipeInstructions ?? []).flatMap((x) => x.itemListElement ?? x)) howto.push(source([s.image].flat()[0]?.url ?? [s.image].flat()[0])); } catch { /* проверява го check-schema */ } }
    Object.assign(f, {
      'увод': pick(art, /<p class="(?:lead|intro)">([\s\S]*?)<\/p>/g).map(text), 'времена и порции': [...art.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((m) => text(m[1]) + ':' + text(m[2])),
      'продукти': pick(art, /<span class="ing-text">([\s\S]*?)<\/span>/g).map(text), 'групи продукти': pick(/<section[^>]*class="ingredients[\s\S]*?<\/section>/.exec(art)?.[0] ?? '', /<h3>([\s\S]*?)<\/h3>/g).map(text),
      'стъпки': pick(art, /<div class="step-body">([\s\S]*?)<\/div>/g).map(text), 'бележки за статус и снимки': pick(art, /<div class="notice[^"]*"[^>]*>([\s\S]*?)<\/div>/g).map(text), 'обозначение на снимката': pick(art, /<span class="badge[^"]*">([\s\S]*?)<\/span>/g).map(text),
      'съвети и етикети': [...art.matchAll(/<section class="(?:chef|advice|serve|notes-md|tags)"[\s\S]*?<\/section>/g)].map((m) => text(m[0])), 'котви': pick(art, /<(?:section|li|div|h2)\b[^>]*\sid="([^"]+)"/g).sort(),
      'данни за инструментите': pick(html, /<script type="application\/json" id="(?:cook|ing)-data">([\s\S]*?)<\/script>/g).map(sources), 'търсене (Pagefind)': [...art.matchAll(/data-pagefind-(?:filter|sort|meta)="([^"]*)"(?: data-(?:v|src)="([^"]*)")?/g)].map((m) => m[1] + '=' + sources(m[2] ?? '')),
      'корица': photos.filter((p) => p.place === 'cover').map((p) => p.src + '|' + p.alt), 'галерия: снимки и ред': photos.filter((p) => p.place === 'gallery').map((p) => p.src),
      'галерия: надписи': pick(art, /<figcaption>([\s\S]*?)<\/figcaption>/g).map(text).slice(0, photos.filter((p) => p.place === 'gallery').length), 'кадър на стъпка (HowToStep)': howto,
    });
  }
  return f;
}

const isPage = (f) => f.endsWith('index.html') || f === '404.html';
const files = walk(NEW), have = new Set(files), pages = files.filter(isPage);
const r = { pages: 0, pagesByLang: {}, recipePages: {}, recipes: 0, photoShown: 0, inOneFrame: 0, byFrame: {}, uniquePhotos: 0, baseUniquePhotos: 0, stepPhotos: 0, frameErrors: [], stepErrors: [], missingFiles: [], brokenLinks: [], styleAttr: [], diffs: {}, missingPages: [], extraPages: [], dataFiles: {}, recipesList: {} };
const all = new Set(), baseAll = new Set(), bases = BASE ? walk(BASE) : [], basePages = bases.filter(isPage), baseHave = new Set(bases);
const target = (u) => { const p = decodeURIComponent(u.split(/[?#]/)[0]).replace(/^\//, ''); return p === '' || p.endsWith('/') ? `${p}index.html` : p; };
const isLocal = (u) => /^\/(?!\/)/.test(u);
for (const f of pages) {
  const html = fs.readFileSync(path.join(NEW, f), 'utf8'), p = parse(html), lang = f.split('/')[0] === 'en' ? 'en' : f.split('/')[0] === 'bg' ? 'bg' : 'общи';
  r.pages++; r.pagesByLang[lang] = (r.pagesByLang[lang] ?? 0) + 1;
  for (const x of p.photos) {
    all.add(x.src); r.photoShown++; if (x.place === 'step') r.stepPhotos++;
    if (x.frames.length === 1) { r.inOneFrame++; r.byFrame[x.frames[0]] = (r.byFrame[x.frames[0]] ?? 0) + 1; } else r.frameErrors.push({ url: '/' + f.replace('index.html', ''), selector: x.path, reason: x.frames.length ? `рамки една в друга: ${x.frames.join(' + ')}` : 'без рамка', photo: x.src });
  }
  if (/<[^>]+ style="/.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) r.styleAttr.push(f);
  for (const u of new Set([...p.files, ...pick(html, /<meta (?:property="og:image"|name="twitter:image") content="https?:\/\/[^/"]+([^"]*)"/g)])) if (isLocal(u) && !have.has(target(u))) r.missingFiles.push(`${f}: ${u}`);
  for (const u of new Set(p.links)) {
    if (u.startsWith('#') ? u.length > 1 && !p.ids.has(decodeURIComponent(u.slice(1))) : isLocal(u) && !/^\/api\//.test(u) && !have.has(target(u))) { const was = BASE && baseHave.has(f) && fs.readFileSync(path.join(BASE, f), 'utf8').includes(`href="${u}"`); r.brokenLinks.push(`${f}: ${u}${was ? ' (същата и преди)' : ''}`); }
  }
  const isRecipe = html.includes('<article class="wrap recipe"');
  const now = facts(html, p.photos);
  if (isRecipe) {
    r.recipePages[lang] = (r.recipePages[lang] ?? 0) + 1;
    const steps = {}; for (const x of p.photos) if (x.place === 'step') steps[x.step] = x.src;
    now['кадър на стъпка (HowToStep)'].forEach((want, i) => { const shown = steps[i + 1]; if (shown && want && shown !== want) r.stepErrors.push(`${f}: стъпка ${i + 1} показва ${shown}, а данните сочат ${want}`); if (want && !shown) r.stepErrors.push(`${f}: стъпка ${i + 1} е без своя кадър ${want}`); if (shown && !want) r.stepErrors.push(`${f}: стъпка ${i + 1} показва кадър, който го няма в данните`); });
    r.recipesList['/' + f.replace('index.html', '')] = { lang, title: now.h1[0], cover: now['корица'][0]?.split('|')[0], gallery: now['галерия: снимки и ред'], steps, pair: now.hreflang };
  }
  if (!BASE) continue;
  if (!baseHave.has(f)) { r.extraPages.push(f); continue; }
  const oldHtml = fs.readFileSync(path.join(BASE, f), 'utf8'), old = parse(oldHtml).photos, was = facts(oldHtml, old);
  old.forEach((x) => baseAll.add(x.src));
  for (const k of Object.keys(was)) if (hash(was[k]) !== hash(now[k] ?? null)) (r.diffs[k] ??= []).push(f);
  const lost = [...new Set(old.map((x) => x.src))].filter((s) => !p.photos.some((x) => x.src === s));
  if (lost.length) (r.diffs['изчезнали снимки'] ??= []).push(`${f}: ${lost.join(', ')}`);
}
r.uniquePhotos = all.size; r.recipes = Math.max(0, ...Object.values(r.recipePages));
if (BASE) {
  r.missingPages = basePages.filter((f) => !have.has(f)); r.basePages = basePages.length; r.baseUniquePhotos = baseAll.size;
  // времето на сглобяване и описанието на ширините не са данни на рецептите
  const norm = (d, f) => hash(sources(fs.readFileSync(path.join(d, f), 'utf8')).replace(/"(generatedAt|sizes)":"[^"]*"/g, ''));
  for (const f of bases.filter((x) => /\.(xml|json|txt)$/.test(x) && !x.startsWith('pagefind/') && !x.startsWith('_astro/'))) r.dataFiles[f] = !have.has(f) ? 'липсва' : norm(BASE, f) === norm(NEW, f) ? 'същият' : 'различен';
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify(r, null, 1));
const n = (x) => `${x.length}${x.length ? ` (напр. ${x.slice(0, 3).map((y) => (typeof y === 'string' ? y : `${y.url} · ${y.selector} · ${y.reason}`)).join('; ')})` : ''}`;
const fresh = r.brokenLinks.filter((x) => !x.endsWith('(същата и преди)'));
console.log(`Страници: ${r.pages} ${JSON.stringify(r.pagesByLang)}${BASE ? `, преди: ${r.basePages}` : ''}; рецепти: ${r.recipes}, страници на рецепти: ${JSON.stringify(r.recipePages)}`);
console.log(`Различни снимки: ${r.uniquePhotos}${BASE ? ` (преди: ${r.baseUniquePhotos})` : ''}; показвания: ${r.photoShown}, от тях в точно една рамка: ${r.inOneFrame} ${JSON.stringify(r.byFrame)}`);
console.log(`Без рамка или с двойна рамка: ${n(r.frameErrors)}`);
console.log(`Кадри до стъпките: ${r.stepPhotos}; разминавания със структурираните данни: ${n(r.stepErrors)}`);
console.log(`Липсващи файлове: ${n(r.missingFiles)}; счупени връзки: нови ${n(fresh)}, стари ${r.brokenLinks.length - fresh.length}; атрибут style: ${n(r.styleAttr)}`);
if (BASE) {
  console.log(`Липсващи страници: ${n(r.missingPages)}; нови страници: ${n(r.extraPages)}`);
  console.log(`Разлики в данните: ${Object.keys(r.diffs).length ? '' : 'няма'}`); for (const [k, v] of Object.entries(r.diffs)) console.log(`  ${k}: ${n(v)}`);
  const df = Object.entries(r.dataFiles); console.log(`Файлове с данни (RSS, карта на сайта, robots, JSON): ${df.length}, същите: ${df.filter((x) => x[1] === 'същият').length}${df.filter((x) => x[1] !== 'същият').map((x) => `; ${x[0]} – ${x[1]}`).join('')}`);
}
process.exitCode = r.frameErrors.length || r.stepErrors.length || r.missingFiles.length || fresh.length || r.styleAttr.length || r.missingPages.length || Object.keys(r.diffs).length || Object.values(r.dataFiles).some((x) => x !== 'същият') ? 1 : 0;
