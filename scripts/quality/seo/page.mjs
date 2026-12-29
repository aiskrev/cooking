// Какво има в една готова страница: чете крайния HTML (не изходния код), както го вижда търсачка без JavaScript.
import { gzipSync } from 'node:zlib';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', shy: '', ndash: '–', mdash: '—', laquo: '«', raquo: '»', hellip: '…' };
export const decode = (s) => String(s ?? '').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => { if (e[0] !== '#') return ENT[e.toLowerCase()] ?? m; const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)); return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m; });
export const plain = (html) => decode(html.replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
export const attrs = (tag) => Object.fromEntries([...tag.replace(/^<[\w-]+/, '').matchAll(/([^\s=>/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)].map((m) => [m[1].toLowerCase(), decode(m[2] ?? m[3] ?? m[4] ?? '')]));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, 'gi'))].map((m) => attrs(m[0]));
const minutes = (d) => { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?$/.exec(d ?? ''); return m && (m[1] || m[2]) ? (Number(m[1]) || 0) * 60 + (Number(m[2]) || 0) : null; };
export const flatText = (s) => String(s ?? '').normalize('NFC').replace(/[\u00a0\u202f\s]+/g, ' ').trim();

function ldFacts(html) {
  const nodes = [], bad = [];
  for (const m of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) { try { nodes.push(...[JSON.parse(m[1])].flat().flatMap((n) => n?.['@graph'] ?? n)); } catch (e) { bad.push(String(e.message).slice(0, 120)); } }
  return { nodes: nodes.filter((n) => n && typeof n === 'object'), bad };
}
/** Адреси за проверка: страници (links) и файлове (assets) – собствени за сайта, без външните */
export function pageRefs(url, html, origins = []) {
  const links = new Set(), assets = new Set(), own = new Set(origins);
  const local = (r) => { if (!r || /^(?:data|mailto|tel|javascript|blob):/i.test(r)) return null; let u; try { u = new URL(r, `http://local${url}`); } catch { return null; } return u.hostname === 'local' || own.has(u.origin) ? u.pathname + u.search + u.hash : null; };
  const add = (set, r) => { const x = local(r); if (x) set.add(x); };
  for (const m of html.matchAll(/<a\b(?:[^>"']|"[^"]*"|'[^']*')*?\shref="([^"]*)"/gi)) add(links, decode(m[1]));
  for (const m of html.matchAll(/\s(?:src|data-href)="([^"]*)"/g)) add(assets, decode(m[1]));
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) { const a = attrs(m[0]); if (a.href && !/\b(?:canonical|alternate|expect)\b/.test(a.rel ?? '')) add(assets, a.href); }
  for (const m of html.matchAll(/\s(?:srcset|data-avif|data-webp|data-jpeg)="([^"]*)"/g)) for (const p of decode(m[1]).split(',')) add(assets, p.trim().split(/\s+/)[0]);
  return { links: [...links], assets: [...assets] };
}

export function pageFacts(url, html, origins = []) {
  const head = /<head\b[\s\S]*?<\/head>/i.exec(html)?.[0] ?? html.slice(0, 60000), metas = tags(head, 'meta'), rel = tags(head, 'link');
  const meta = (n) => metas.find((m) => m.name === n || m.property === n)?.content ?? '';
  const main = /<main\b[\s\S]*<\/main>/i.exec(html)?.[0] ?? html, text = plain(main);
  const imgs = tags(html, 'img'), { nodes, bad } = ldFacts(html), r = nodes.find((n) => n['@type'] === 'Recipe');
  const f = {
    url, lang: /<html\b[^>]*\slang="([^"]*)"/i.exec(html)?.[1] ?? '', title: plain(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? ''), description: flatText(meta('description')), robots: metas.filter((m) => m.name === 'robots').map((m) => m.content).join(', '), canonicals: rel.filter((l) => l.rel === 'canonical').map((l) => l.href),
    hreflang: rel.filter((l) => l.rel === 'alternate' && l.hreflang).map((l) => [l.hreflang, l.href]), h1: [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => plain(m[1])),
    og: Object.fromEntries(['title', 'description', 'url', 'image', 'image:width', 'image:height', 'image:alt', 'type', 'locale'].map((k) => [k, meta(`og:${k}`)])), refresh: metas.some((m) => /refresh/i.test(m['http-equiv'] ?? '')),
    words: (text.match(/[\p{L}\p{N}]+/gu) ?? []).length, cyrillic: url.startsWith('/en/') ? /(?:[Ѐ-ӿ]{2,}[\s,.;:()«»„“"–—-]+){2,}[Ѐ-ӿ]{2,}/.exec(text)?.[0].slice(0, 80) ?? '' : '',
    images: imgs.length, noAlt: imgs.filter((i) => !('alt' in i)).length, noSize: imgs.filter((i) => !(i.width && i.height)).length, eager: imgs.filter((i) => i.loading !== 'lazy').length,
    bytes: Buffer.byteLength(html), gzip: gzipSync(html, { level: 6 }).length, ld: nodes.map((n) => String(n['@type'])), ldBad: bad, ids: [...new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1])))],
    links: pageRefs(url, html, origins).links,
  };
  const crumb = nodes.find((n) => n['@type'] === 'BreadcrumbList'); if (crumb) f.crumbs = (crumb.itemListElement ?? []).map((x) => [x.position, x.name, x.item ?? '']);
  const list = nodes.find((n) => n['@type'] === 'ItemList' || n.mainEntity?.['@type'] === 'ItemList'); if (list) f.itemList = ((list.itemListElement ? list : list.mainEntity).itemListElement ?? []).map((x) => x.url ?? x.item?.url ?? x.item ?? '');
  if (r) {
    const steps = r.recipeInstructions ?? [], shown = [...main.matchAll(/<p class="step-text"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1])), dds = Object.fromEntries([...(/<dl class="facts">([\s\S]*?)<\/dl>/.exec(main)?.[1] ?? '').matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((m) => [plain(m[1]), plain(m[2])]));
    const ings = r.recipeIngredient ?? [], ingShown = [...main.matchAll(/<span class="ing-text"[^>]*>([\s\S]*?)<\/span>/g)].map((m) => plain(m[1]));
    f.recipe = {
      name: r.name ?? '', description: flatText(r.description), lang: r.inLanguage ?? '', url: r.url ?? '', author: r.author?.name ?? '', datePublished: r.datePublished ?? '', dateModified: r.dateModified ?? '', prep: minutes(r.prepTime), cook: minutes(r.cookTime), total: minutes(r.totalTime), yield: [r.recipeYield].flat().map(String), images: [r.image ?? []].flat().map((i) => i?.url ?? i),
      ings: ings.length, steps: steps.length, stepImages: steps.map((s) => s?.image).filter(Boolean), badType: steps.map((s, i) => (s?.['@type'] === 'HowToStep' && s.text ? 0 : i + 1)).filter(Boolean), stepUrls: steps.map((s) => s?.url ?? ''),
      shownSteps: shown.length, stepDiff: steps.map((s, i) => (flatText(s?.text) === flatText(shown[i]) ? 0 : i + 1)).filter(Boolean), shownIngs: ingShown.length, ingDiff: ings.map((s, i) => (flatText(s) === flatText(ingShown[i]) ? 0 : i + 1)).filter(Boolean),
      facts: dds, invented: ['aggregateRating', 'review', 'nutrition', 'video'].filter((k) => r[k] !== undefined),
    };
  }
  return f;
}
