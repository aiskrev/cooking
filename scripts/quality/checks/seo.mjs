// SEO и връзки: обход на крайния HTML. Казва какво има в страниците, не какво ще направи Google с тях.
import fs from 'node:fs';
import path from 'node:path';
import { classify, CLASSES, loadRoutes } from '../seo/classify.mjs';
import { flatText } from '../seo/page.mjs';

const first = (a, n = 5) => (a.length > n ? `${a.slice(0, n).join(', ')} и още ${a.length - n}` : a.join(', '));
const minutesIn = (s) => { let n = 0, any = false; for (const m of String(s ?? '').matchAll(/(\d+)\s*(ч|h|мин|min)/g)) { any = true; n += Number(m[1]) * (/^[чh]/.test(m[2]) ? 60 : 1); } return any ? n : null; };
const pathOf = (u) => { try { return new URL(u).pathname; } catch { return ''; } };

/** Обходът, класификацията и помощник, който попълва адреса, езика и рецептата */
async function site(ctx) {
  if (!ctx.site) {
    const c = await ctx.crawl(), routes = loadRoutes(ctx.appDir), kind = new Map([...c.pages.keys()].map((u) => [u, classify(u, routes)]));
    ctx.site = { ...c, routes, kind, content: (u) => { const k = kind.get(u); return k?.cls === 'recipe' ? k.slug : ''; } };
  }
  return ctx.site;
}
const at = (s, emit) => (url, x) => { const k = s.kind.get(url); emit({ lang: k?.lang ?? '', slug: k?.cls === 'recipe' ? k.slug : '', url, ...x }); };
const dupes = (s, get) => { const m = new Map(); for (const [u, f] of s.pages) if (s.kind.get(u).index) { const v = get(f); if (v) { const k = `${s.kind.get(u).lang}|${v}`; m.set(k, [...(m.get(k) ?? []), u]); } } return [...m].filter(([, u]) => u.length > 1).map(([k, u]) => [k.slice(3), u]); };

export const checks = [
  {
    id: 'seo-index', module: 'seo', title: 'Индексиране, canonical и карта на сайта', scope: 'global', needs: ['dist'],
    async run(ctx, emit) {
      const s = await site(ctx), out = at(s, emit), inMap = new Set(s.sitemap.urls.map(pathOf)), classes = {};
      if (!s.sitemap.index || !s.sitemap.urls.length) emit({ code: 'sitemap-missing', severity: 'error', certainty: 'proven', url: '/sitemap-index.xml', cause: 'Няма карта на сайта', evidence: `sitemap-index.xml: ${s.sitemap.index ? 'има' : 'няма'}; адреси: ${s.sitemap.urls.length}`, expected: 'карта с всички публични страници', actual: 'празна или липсва' });
      for (const [url, f] of s.pages) {
        const k = s.kind.get(url); classes[k.cls] = (classes[k.cls] ?? 0) + 1;
        const noindex = /noindex/i.test(f.robots), want = s.origin + url;
        if (k.cls === 'unknown') out(url, { code: 'unknown-address', severity: 'warning', certainty: 'proven', cause: 'Адресът не е в никой известен вид', evidence: `${url} не отговаря на маршрут от src/i18n/index.ts`, expected: 'всяка страница е класифицирана', actual: 'непознат вид' });
        else if (!k.index) {
          if (!noindex) out(url, { code: 'private-indexable', severity: 'error', certainty: 'proven', cause: `${CLASSES[k.cls].label}: страницата може да се индексира`, evidence: `robots: „${f.robots || 'няма'}“`, expected: `noindex – ${k.why}`, actual: f.robots || 'няма robots' });
          if (inMap.has(url)) out(url, { code: 'private-in-sitemap', severity: 'error', certainty: 'proven', cause: `${CLASSES[k.cls].label}: адресът е в картата на сайта`, evidence: `sitemap съдържа ${url}`, expected: 'извън картата', actual: 'в картата' });
          continue;
        } else {
          if (noindex && !s.noindexBuild) out(url, { code: 'public-noindex', severity: 'error', certainty: 'proven', cause: 'Публична страница е с noindex', evidence: `robots: „${f.robots}“`, expected: 'index, follow', actual: f.robots });
          if (!inMap.has(url)) out(url, { code: 'not-in-sitemap', severity: 'error', certainty: 'proven', cause: 'Публична страница липсва в картата на сайта', evidence: `${url} го няма в sitemap`, expected: 'всяка публична страница е в картата', actual: 'липсва' });
        }
        if (f.canonicals.length !== 1) out(url, { code: 'canonical-missing', severity: 'error', certainty: 'proven', cause: f.canonicals.length ? 'Повече от един canonical' : 'Няма canonical', evidence: f.canonicals.join(', ') || 'в <head> няма link rel="canonical"', expected: want, actual: f.canonicals.length ? `${f.canonicals.length} адреса` : 'няма' });
        else if (f.canonicals[0] !== want) out(url, { code: 'canonical-wrong', severity: 'error', certainty: 'proven', cause: 'Canonical сочи към друг адрес', evidence: f.canonicals[0], expected: want, actual: f.canonicals[0] });
      }
      const listed = new Map(); for (const u of s.sitemap.urls) { const p = pathOf(u); listed.set(u, (listed.get(u) ?? 0) + 1); if (!s.pages.has(p) || new URL(u).search) emit({ code: 'sitemap-dead', severity: 'error', certainty: 'proven', url: p, lang: s.kind.get(p)?.lang ?? '', cause: 'Картата на сайта сочи към адрес, който го няма', evidence: u, expected: 'съществуваща страница без параметри', actual: s.pages.has(p) ? 'адрес с параметри' : 'няма такава страница' }); }
      for (const [u, n] of listed) if (n > 1) emit({ code: 'sitemap-duplicate', severity: 'warning', certainty: 'proven', url: pathOf(u), cause: 'Адресът е повече от веднъж в картата', evidence: u, expected: 'веднъж', actual: `${n} пъти` });
      ctx.metrics.addresses = classes; ctx.metrics.crawlMs = s.ms;
      return { checked: s.pages.size, note: s.noindexBuild ? 'сборката е пробна (robots.txt забранява всичко) – noindex на публичните страници не се брои за грешка' : '' };
    },
  },
  {
    id: 'seo-head', module: 'seo', title: 'Заглавия, описания и споделяне', scope: 'global', needs: ['dist'],
    async run(ctx, emit) {
      const s = await site(ctx), out = at(s, emit), short = new Map(); let n = 0;
      for (const [url, f] of s.pages) {
        const k = s.kind.get(url); if (k.cls === 'technical') continue; n++;
        const own = f.title.split(' | ')[0];
        if (!f.title) out(url, { code: 'title-missing', severity: 'error', certainty: 'proven', cause: 'Няма title', evidence: 'празен или липсващ <title>', expected: 'заглавие на езика на страницата', actual: 'няма' });
        if (f.h1.filter(Boolean).length !== 1) out(url, { code: 'h1', severity: k.index ? 'error' : 'warning', certainty: 'proven', cause: f.h1.length ? 'Повече от едно (или празно) H1' : 'Няма H1', evidence: f.h1.length ? f.h1.map((h) => `„${h.slice(0, 80)}“`).join(', ') : 'няма <h1>', expected: 'точно едно видимо H1', actual: `${f.h1.length}` });
        if (f.lang !== k.lang && k.lang) out(url, { code: 'lang', severity: 'error', certainty: 'proven', cause: 'Езикът на страницата не отговаря на адреса', evidence: `<html lang="${f.lang}">`, expected: k.lang, actual: f.lang || 'няма' });
        if (f.cyrillic) out(url, { code: 'bulgarian-in-english', severity: 'error', certainty: 'proven', cause: 'Български текст в английска страница', evidence: `„${f.cyrillic}“`, expected: 'английски текст', actual: 'непреведен откъс' });
        if (f.noAlt) out(url, { code: 'image-no-alt', severity: 'warning', certainty: 'proven', cause: 'Снимки без alt', evidence: `${f.noAlt} от ${f.images} елемента <img> нямат атрибут alt`, expected: 'описание или празен alt за украса', actual: `${f.noAlt} без alt` });
        if (!k.index) continue;
        if (own.length > 75) out(url, { code: 'title-long', severity: 'info', certainty: 'suspect', cause: 'Дълго заглавие – вероятно ще се съкрати в резултатите', evidence: `„${own}“`, expected: 'до около 75 знака без името на сайта', actual: `${own.length} знака` });
        if (!f.description) out(url, { code: 'description-missing', severity: 'error', certainty: 'proven', cause: 'Няма описание', evidence: 'meta description е празно', expected: 'кратко описание на страницата', actual: 'няма' });
        else if (f.description.length < 50 && k.cls === 'archive') short.set(`${k.lang}:${k.route}`, [...(short.get(`${k.lang}:${k.route}`) ?? []), url]); // общ шаблон: един проблем, не по един на етикет
        else if (f.description.length < 50) out(url, { code: 'description-short', severity: 'info', certainty: 'suspect', cause: 'Много кратко описание', evidence: `„${f.description}“`, expected: 'поне 50 знака', actual: `${f.description.length} знака` });
        if (f.words < 60 && k.cls !== 'search' && k.cls !== 'list') out(url, { code: 'thin-page', severity: 'warning', certainty: 'suspect', cause: 'Почти празна страница', evidence: `${f.words} думи в основното съдържание`, expected: 'собствено полезно съдържание или noindex', actual: `${f.words} думи` });
        const no = ['title', 'description', 'url', 'image', 'image:width', 'image:height', 'type', 'locale'].filter((x) => !f.og[x]);
        if (no.length) out(url, { code: 'og-missing', severity: 'warning', certainty: 'proven', cause: 'Непълни данни за споделяне', evidence: `липсват: ${no.map((x) => `og:${x}`).join(', ')}`, expected: 'пълен Open Graph', actual: `${no.length} липсват` });
        if (f.og.url && f.canonicals[0] && f.og.url !== f.canonicals[0]) out(url, { code: 'og-url', severity: 'warning', certainty: 'proven', cause: 'og:url е различен от canonical', evidence: `${f.og.url} ≠ ${f.canonicals[0]}`, expected: f.canonicals[0], actual: f.og.url });
        const img = pathOf(f.og.image); if (img && f.og.image.startsWith(s.origin) && !fs.existsSync(path.join(ctx.distDir, decodeURIComponent(img)))) out(url, { code: 'og-image-missing', severity: 'error', certainty: 'proven', cause: 'Снимката за споделяне липсва', evidence: f.og.image, expected: 'съществуващ файл', actual: 'няма такъв файл' });
      }
      for (const urls of short.values()) out(urls[0], { code: 'description-short-template', severity: 'info', certainty: 'suspect', url: urls[0].split('/').slice(0, 3).join('/') + '/', cause: 'Шаблонът на архива дава много кратко описание', evidence: `„${s.pages.get(urls[0]).description}“: ${first(urls)}`, expected: 'поне 50 знака', actual: `${urls.length} страници` });
      for (const [what, get, sev] of [['title', (f) => f.title, 'warning'], ['description', (f) => f.description, 'warning']]) for (const [v, urls] of dupes(s, get)) {
        out(urls[0], { code: `${what}-duplicate`, severity: sev, certainty: 'proven', cause: what === 'title' ? 'Едно и също заглавие на няколко страници' : 'Едно и също описание на няколко страници', evidence: `„${v.slice(0, 120)}“: ${first(urls)}`, expected: 'различно за всяка страница', actual: `${urls.length} страници` });
      }
      return { checked: n };
    },
  },
  {
    id: 'seo-links', module: 'seo', title: 'Връзки, файлове и страници без вътрешни връзки', scope: 'global', needs: ['dist'],
    async run(ctx, emit) {
      const s = await site(ctx), out = at(s, emit), incoming = new Map(), broken = new Map(); let links = 0, slugs;
      const miss = (key, from, x) => { const b = broken.get(key); if (b) b.from.push(from); else broken.set(key, { from: [from], x }); };
      const file = (p) => { try { return fs.statSync(path.join(ctx.distDir, decodeURIComponent(p))).isFile(); } catch { return false; } };
      for (const [url, f] of s.pages) {
        for (const l of f.links) {
          links++; const [p, hash] = l.split('#'), clean = p.split('?')[0], target = s.pages.get(clean), key = clean || '/';
          if (!target) {
            if (s.pages.has(`${clean}/`)) miss(`redirect ${key}`, url, { code: 'link-redirects', severity: 'warning', cause: 'Връзка към адрес, който се пренасочва', expected: `${clean}/`, actual: clean, locus: key });
            else if (!file(clean) && !/^\/(?:api|admin)\//.test(clean)) miss(`page ${key}`, url, { code: 'link-broken', severity: 'error', cause: 'Счупена връзка', expected: 'съществуваща страница или файл', actual: `${clean} липсва`, locus: key });
          } else {
            if (clean !== url) incoming.set(clean, (incoming.get(clean) ?? 0) + 1);
            // „#dish=<рецепта>“ отваря рецептата в плана за готвене; скриптът го чете, елемент с такова id няма
            const dish = /^dish=([a-z0-9-]+)$/.exec(hash ?? '')?.[1], opens = dish && (slugs ??= new Set([...s.pages.keys()].map((u) => u.split('/').at(-2)))).has(dish);
            if (hash && !opens && hash !== 'rezultati' && !target.ids.includes(decodeURIComponent(hash))) miss(`anchor ${key}#${hash}`, url, { code: 'anchor-missing', severity: 'warning', cause: 'Котвата на връзката я няма в страницата', expected: `елемент с id="${hash}" в ${clean}`, actual: 'няма такъв елемент', locus: `${key}#${hash}` });
          }
          const params = [...new URLSearchParams(p.split('?')[1] ?? '').keys()];
          if (params.length > 2) miss(`params ${key}`, url, { code: 'link-many-params', severity: 'info', certainty: 'suspect', cause: 'Връзка към съчетание от много филтри', expected: 'в HTML се води най-много към един-два филтъра', actual: `${params.length} параметъра: ${params.join(', ')}`, locus: key });
        }
        for (const a of f.missing) miss(`asset ${a}`, url, { code: 'asset-missing', severity: 'error', cause: 'Липсващ файл в страницата', expected: 'съществуващ файл', actual: `${a} липсва`, locus: a });
        await ctx.tick();
      }
      for (const { from, x } of broken.values()) out(from[0], { certainty: 'proven', ...x, slug: s.content(from[0]), evidence: `${from.length > 1 ? `на ${from.length} страници: ` : ''}${first(from)}` });
      for (const [url] of s.pages) { const k = s.kind.get(url); if (k.index && !incoming.get(url)) out(url, { code: 'orphan', severity: 'warning', certainty: 'proven', cause: 'Няма вътрешна връзка към страницата', evidence: `обходени ${s.pages.size} страници; нито една не води към ${url}`, expected: 'поне една връзка от друга страница', actual: '0 връзки' }); }
      ctx.metrics.links = links; ctx.metrics.orphans = [...s.pages.keys()].filter((u) => s.kind.get(u).index && !incoming.get(u)).length;
      return { checked: links };
    },
  },
  {
    id: 'seo-recipes', module: 'seo', title: 'Данни за рецепта и видимо съдържание', scope: 'global', needs: ['dist'],
    async run(ctx, emit) {
      const s = await site(ctx), out = at(s, emit), src = new Map(ctx.items().map((i) => [i.slug, i])); let n = 0;
      for (const [url, f] of s.pages) {
        const k = s.kind.get(url); if (f.ldBad.length) out(url, { code: 'schema-invalid', severity: 'error', certainty: 'proven', cause: 'Структурираните данни не са валиден JSON', evidence: f.ldBad.join('; '), expected: 'валиден JSON-LD', actual: 'не се чете' });
        if (k.cls !== 'recipe') continue; n++;
        const r = f.recipe, bad = (code, x) => out(url, { code, severity: 'error', certainty: 'proven', ...x });
        if (!r) { bad('schema-missing', { cause: 'Рецептата няма данни Recipe', evidence: `намерени видове: ${f.ld.join(', ') || 'няма'}`, expected: 'един Recipe в JSON-LD', actual: 'няма' }); continue; }
        const no = [['name', r.name], ['description', r.description], ['author', r.author], ['datePublished', r.datePublished], ['prepTime', r.prep !== null], ['cookTime', r.cook !== null], ['totalTime', r.total !== null], ['recipeYield', r.yield.length], ['recipeIngredient', r.ings], ['recipeInstructions', r.steps]].filter(([, v]) => !v).map(([x]) => x);
        if (no.length) bad('schema-fields', { cause: 'Липсват полета в Recipe', evidence: no.join(', '), expected: 'име, описание, автор, дата, времена, порции, съставки и стъпки', actual: `липсват ${no.length}` });
        if (!r.images.length) out(url, { code: 'schema-image', severity: 'warning', certainty: 'proven', cause: 'Recipe няма снимка', evidence: 'полето image липсва', expected: 'поне една снимка', actual: 'няма' });
        const gone = [...r.images, ...r.stepImages].filter((u) => u.startsWith(s.origin) && !fs.existsSync(path.join(ctx.distDir, decodeURIComponent(pathOf(u)))));
        if (gone.length) bad('schema-image-missing', { cause: 'Снимка от данните на рецептата липсва', evidence: first(gone, 3), expected: 'съществуващи файлове', actual: `${gone.length} липсват` });
        if (r.invented.length) bad('schema-invented', { cause: 'В данните има оценки, хранителни стойности или видео без източник', evidence: r.invented.join(', '), expected: 'само реални данни', actual: r.invented.join(', ') });
        if (r.badType.length) bad('schema-step', { cause: 'Стъпка без вид HowToStep или без текст', evidence: `стъпки ${first(r.badType)}`, expected: 'HowToStep с текст', actual: `${r.badType.length} непълни` });
        const lost = r.stepUrls.map((u, i) => (u && new URL(u, s.origin).pathname === url && f.ids.includes(new URL(u, s.origin).hash.slice(1)) ? 0 : i + 1)).filter(Boolean);
        if (lost.length) bad('schema-step-url', { cause: 'Адресът на стъпка не води до нея', evidence: `стъпки ${first(lost)}`, expected: `${url}#stapka-N`, actual: 'друг адрес или липсваща котва' });
        // видимото срещу данните
        const diff = [];
        if (flatText(r.name) !== flatText(f.h1[0])) diff.push(`име „${r.name}“ ≠ H1 „${f.h1[0] ?? ''}“`);
        if (r.shownSteps !== r.steps || r.stepDiff.length) diff.push(`стъпки: ${r.steps} в данните, ${r.shownSteps} видими${r.stepDiff.length ? `, различен текст при ${first(r.stepDiff)}` : ''}`);
        if (r.shownIngs !== r.ings || r.ingDiff.length) diff.push(`съставки: ${r.ings} в данните, ${r.shownIngs} видими${r.ingDiff.length ? `, различни редове ${first(r.ingDiff)}` : ''}`);
        const shown = Object.values(r.facts), times = shown.map(minutesIn).filter((x) => x !== null);
        for (const [l, v] of [['подготовка', r.prep], ['готвене', r.cook], ['общо', r.total]]) if (v !== null && !times.includes(v)) diff.push(`време за ${l} ${v} мин не е сред видимите`);
        if (!shown.some((v) => /^\d+$/.test(v) && r.yield.includes(v))) diff.push(`порции ${r.yield.join(' / ')} не са сред видимите`);
        if (diff.length) bad('schema-differs', { cause: 'Данните за търсачките не са същите като видимите', evidence: diff.join('; '), expected: 'еднакво съдържание', actual: `${diff.length} разлики` });
        if (r.url && r.url !== f.canonicals[0]) bad('schema-url', { cause: 'Адресът в Recipe е различен от canonical', evidence: `${r.url} ≠ ${f.canonicals[0] ?? 'няма'}`, expected: f.canonicals[0] ?? s.origin + url, actual: r.url });
        if (r.lang !== k.lang) bad('schema-lang', { cause: 'Езикът в Recipe не е езикът на страницата', evidence: `inLanguage: ${r.lang}`, expected: k.lang, actual: r.lang || 'няма' });
        const it = src.get(k.slug), d = it && (k.lang === 'en' ? it.en : it.bg); if (!d) continue;
        const day = (v) => (v ? String(v instanceof Date ? v.toISOString() : v).slice(0, 10) : '');
        if (r.dateModified !== day(d.updated)) bad('date-modified', { cause: 'dateModified не е датата на реална промяна', evidence: `в страницата „${r.dateModified || 'няма'}“, в рецептата updated: „${day(d.updated) || 'няма'}“`, expected: day(d.updated) || 'без dateModified', actual: r.dateModified || 'няма' });
        const old = []; if (flatText(d.title) !== flatText(r.name)) old.push(`заглавие „${d.title}“`); if ((d.steps ?? []).length !== r.steps) old.push(`${(d.steps ?? []).length} стъпки`); if (!r.yield.includes(String(d.servings))) old.push(`${d.servings} порции`);
        if (old.length) out(url, { code: 'page-behind-source', severity: 'warning', certainty: 'suspect', cause: 'Страницата е с по-стар текст от записаната рецепта', evidence: `в записа: ${old.join(', ')}`, expected: 'публикувана последна редакция', actual: 'вероятно чака публикуване' });
        await ctx.tick();
      }
      return { checked: n };
    },
  },
  {
    id: 'seo-languages', module: 'seo', title: 'Български и английски страници', scope: 'global', needs: ['dist'],
    async run(ctx, emit) {
      const s = await site(ctx), out = at(s, emit); let n = 0;
      for (const [url, f] of s.pages) {
        const k = s.kind.get(url); if (!k.lang) continue; n++;
        const alt = Object.fromEntries(f.hreflang.map(([l, u]) => [l, pathOf(u)])), other = k.lang === 'bg' ? 'en' : 'bg';
        if (!k.index) continue;
        const twin = k.cls === 'recipe' ? `/${other}/${s.routes.segments[other].recipes}/${k.slug}/` : k.route && !k.slug && s.routes.segments[other][k.route] ? `/${other}/${s.routes.segments[other][k.route]}/` : k.cls === 'home' ? `/${other}/` : alt[other];
        if (twin && s.pages.has(twin)) {
          const back = Object.fromEntries(s.pages.get(twin).hreflang.map(([l, u]) => [l, pathOf(u)]));
          const bad = [alt[k.lang] !== url && `свой език: ${alt[k.lang] ?? 'няма'}`, alt[other] !== twin && `другият език: ${alt[other] ?? 'няма'}`, alt['x-default'] !== (k.lang === 'bg' ? url : twin) && `x-default: ${alt['x-default'] ?? 'няма'}`, back[k.lang] !== url && `обратна връзка: ${back[k.lang] ?? 'няма'}`].filter(Boolean);
          if (bad.length) out(url, { code: 'hreflang', severity: 'error', certainty: 'proven', cause: 'hreflang не е взаимен', evidence: bad.join('; '), expected: `${url} ↔ ${twin}, x-default към българската`, actual: `${bad.length} отклонения` });
        } else if (f.hreflang.length) out(url, { code: 'hreflang-dead', severity: 'error', certainty: 'proven', cause: 'hreflang към страница, която я няма', evidence: f.hreflang.map(([l, u]) => `${l}: ${pathOf(u)}`).join(', '), expected: 'само съществуващи двойки', actual: alt[other] ?? 'няма' });
        else out(url, { code: 'no-translation-page', severity: k.cls === 'recipe' ? 'warning' : 'info', certainty: 'proven', cause: 'Страницата няма двойник на другия език', evidence: `очаквано ${twin ?? `/${other}/…`}`, expected: 'страница и на двата езика', actual: `само на ${k.lang}` });
        if (k.cls !== 'recipe' || k.lang !== 'bg' || !twin || !s.pages.has(twin)) continue;
        const a = f.recipe, b = s.pages.get(twin).recipe; if (!a || !b) continue;
        const diff = [['съставки', 'ings'], ['стъпки', 'steps'], ['подготовка', 'prep'], ['готвене', 'cook'], ['общо време', 'total'], ['снимки към стъпки', (r) => r.stepImages.length], ['порции', (r) => r.yield[0]], ['дата', 'datePublished']].map(([l, g]) => [l, typeof g === 'string' ? a[g] : g(a), typeof g === 'string' ? b[g] : g(b)]).filter(([, x, y]) => x !== y);
        if (diff.length) out(url, { code: 'languages-differ', severity: 'error', certainty: 'proven', cause: 'Българската и английската страница са различни', evidence: diff.map(([l, x, y]) => `${l}: ${x} ≠ ${y}`).join('; '), expected: 'еднакви числа и брой', actual: `${diff.length} разлики` });
      }
      for (const i of ctx.published()) for (const [l, d] of [['bg', i.bg], ['en', i.en?.translation?.status === 'published' ? i.en : null]]) {
        const u = `/${l}/${s.routes.segments[l].recipes}/${i.slug}/`;
        if (d && !s.pages.has(u)) emit({ code: 'page-missing', severity: 'warning', certainty: 'proven', lang: l, slug: i.slug, url: u, cause: 'Публикувана рецепта няма страница', evidence: `${u} липсва в проверената версия`, expected: 'страница след следващото публикуване', actual: 'няма' });
      }
      return { checked: n };
    },
  },
];
