// Производителност: размери на крайните страници по шаблон, JS, снимки, заявки при отваряне и време за сглобяване.
// Числата са от файловете (без мрежа и без браузър); измерването в браузър е tools/c20/perf.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { classify, loadRoutes } from '../seo/classify.mjs';
import { attrs } from '../seo/page.mjs';

/** Праг за тежест на страница (gzip, байтове). Над него човек решава; не е доказана грешка. */
export const BUDGET = { html: 150_000, js: 200_000, css: 60_000, eager: 8, requests: 45 };
export const REGRESSION = 0.1, REGRESSION_MIN = 5_000;
const kb = (n) => `${(n / 1024).toFixed(1).replace('.', ',')} KB`;

export function pageWeight(dist, url, cache = new Map()) {
  const html = fs.readFileSync(path.join(dist, url, 'index.html'), 'utf8');
  const file = (u) => { const p = u.split(/[?#]/)[0]; if (!cache.has(p)) { try { const b = fs.readFileSync(path.join(dist, decodeURIComponent(p))); cache.set(p, { raw: b.length, gzip: /\.(?:m?js|css|json|svg)$/.test(p) ? gzipSync(b).length : b.length, text: /\.m?js$/.test(p) ? b.toString('utf8') : '' }); } catch { cache.set(p, null); } } return cache.get(p); };
  // модулите внасят други модули: броим и тях, както ще ги изтегли браузърът
  const js = new Set(), walk = (u) => { if (js.has(u)) return; const f = file(u); if (!f) return; js.add(u); for (const m of f.text.matchAll(/(?:from|import)\s*"(\.{1,2}\/[^"]+\.js)"/g)) walk(new URL(m[1], `http://x${u}`).pathname); };
  for (const m of html.matchAll(/<script\b[^>]*\ssrc="(\/[^"]+)"/g)) walk(m[1]);
  const inline = [...html.matchAll(/<script\b(?![^>]*\ssrc=)(?![^>]*type="application\/)[^>]*>([\s\S]*?)<\/script>/g)].reduce((n, m) => n + Buffer.byteLength(m[1]), 0);
  for (const m of html.matchAll(/<script\b(?![^>]*\ssrc=)(?![^>]*type="application\/)[^>]*>([\s\S]*?)<\/script>/g)) for (const x of m[1].matchAll(/(?:from|import)\s*"(\/[^"]+\.js)"/g)) walk(x[1]);
  const css = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)].map((m) => attrs(m[0]).href).filter((h) => h?.startsWith('/')), imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => attrs(m[0])).filter((i) => !i.src?.startsWith('data:')) /* вграденото не се тегли отделно */, eager = imgs.filter((i) => i.loading !== 'lazy');
  const sum = (list) => list.reduce((n, u) => n + (file(u)?.gzip ?? 0), 0);
  return { html: gzipSync(html).length, htmlRaw: Buffer.byteLength(html), js: sum([...js]), jsFiles: js.size, inline, css: sum(css), images: imgs.length, eager: eager.length, requests: 1 + js.size + css.length + eager.length };
}

/** По една страница от шаблон: най-тежката рецепта, а не средната */
export function templates(dist, routes, urls) {
  const pick = {}, size = (u) => fs.statSync(path.join(dist, u, 'index.html')).size;
  for (const u of urls) {
    const k = classify(u, routes); if (!k.lang || k.cls === 'unknown') continue;
    const name = k.cls === 'archive' || k.cls === 'guide' ? `${k.route}${k.slug ? '/*' : ''}` : k.cls === 'recipe' ? 'recipe-longest' : k.cls === 'home' ? 'home' : k.route, id = `${k.lang}:${name}`, n = size(u);
    if (!pick[id] || n > pick[id].n) pick[id] = { url: u, n };
  }
  return Object.fromEntries(Object.entries(pick).map(([k, v]) => [k, v.url]));
}

export const checks = [
  {
    id: 'performance-weight', module: 'performance', title: 'Тежест на страниците по шаблон', scope: 'global', needs: ['dist'],
    async run(ctx, emit) {
      const urls = []; (function walk(rel) { for (const e of fs.readdirSync(path.join(ctx.distDir, rel), { withFileTypes: true })) if (e.isDirectory()) walk(`${rel}${e.name}/`); else if (e.name === 'index.html') urls.push(`/${rel}`); })('bg/');
      (function walk(rel) { if (!fs.existsSync(path.join(ctx.distDir, rel))) return; for (const e of fs.readdirSync(path.join(ctx.distDir, rel), { withFileTypes: true })) if (e.isDirectory()) walk(`${rel}${e.name}/`); else if (e.name === 'index.html') urls.push(`/${rel}`); })('en/');
      const cache = new Map(), out = {}, prev = ctx.previousMetrics?.templates ?? {};
      for (const [id, url] of Object.entries(templates(ctx.distDir, loadRoutes(ctx.appDir), urls))) {
        const w = (out[id] = { url, ...pageWeight(ctx.distDir, url, cache) }), lang = id.slice(0, 2), name = id.slice(3); await ctx.tick();
        for (const [k, label] of [['html', 'HTML'], ['js', 'JavaScript'], ['css', 'CSS']]) {
          if (w[k] > BUDGET[k]) emit({ code: `${k}-heavy`, severity: 'warning', certainty: 'suspect', lang, url, locus: name, cause: `${label} на шаблон „${name}“ е над прага`, evidence: `${url}: ${kb(w[k])} компресирани${k === 'js' ? ` в ${w.jsFiles} файла` : ''}`, expected: `до ${kb(BUDGET[k])}`, actual: kb(w[k]) });
          const was = prev[id]?.[k]; if (was && w[k] - was > Math.max(REGRESSION_MIN, was * REGRESSION)) emit({ code: `${k}-regression`, severity: 'warning', certainty: 'proven', lang, url, locus: name, cause: `${label} на шаблон „${name}“ е пораснал спрямо предишната проверка`, evidence: `${prev[id].url}: ${kb(was)} → ${url}: ${kb(w[k])}`, expected: `растеж до ${REGRESSION * 100} %`, actual: `+${Math.round((w[k] / was - 1) * 100)} %` });
        }
        if (w.eager > BUDGET.eager) emit({ code: 'eager-images', severity: 'warning', certainty: 'suspect', lang, url, locus: name, cause: `Много снимки се теглят веднага при „${name}“`, evidence: `${url}: ${w.eager} от ${w.images} без loading="lazy"`, expected: `до ${BUDGET.eager}`, actual: String(w.eager) });
        if (w.requests > BUDGET.requests) emit({ code: 'requests', severity: 'warning', certainty: 'suspect', lang, url, locus: name, cause: `Много заявки при отваряне на „${name}“`, evidence: `${url}: HTML, ${w.jsFiles} JS файла, стилове и ${w.eager} снимки`, expected: `до ${BUDGET.requests}`, actual: String(w.requests) });
      }
      ctx.metrics.templates = out;
      return { checked: Object.keys(out).length, note: Object.keys(prev).length ? '' : 'няма предишни размери за сравнение' };
    },
  },
  {
    id: 'performance-build', module: 'performance', title: 'Време за сглобяване', scope: 'global', needs: [],
    run(ctx, emit) {
      const list = ctx.env.builds ?? []; if (!list.length) return { skipped: 'няма записани сглобявания (в администрацията идват от историята на публикуването)' };
      const [last, ...rest] = list, sorted = rest.map((x) => x.seconds).sort((a, b) => a - b), median = sorted.length >= 3 ? sorted[sorted.length >> 1] : null;
      ctx.metrics.build = { seconds: last.seconds, median };
      if (median && last.seconds > median * 1.5 && last.seconds - median > 60) emit({ code: 'build-slow', severity: 'warning', certainty: 'suspect', locus: 'build', edit: '/admin/publish', cause: 'Последното сглобяване е много по-бавно от обичайното', evidence: `${last.seconds} s; средно от последните ${rest.length}: ${median} s`, expected: `до ${Math.round(median * 1.5)} s`, actual: `${last.seconds} s` });
      return { checked: list.length };
    },
  },
];
