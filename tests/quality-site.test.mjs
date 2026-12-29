// Мобилен каталог, тежест на страниците, време за сглобяване и колекции: измислен набор – чист и с точно известни дефекти.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import YAML from 'yaml';
import { runQuality } from '../scripts/quality/core.mjs';
import { cleanSet } from './helpers/quality-set.mjs';

const appDir = path.resolve(import.meta.dirname, '..'), tmp = (t, n) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), n)); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const put = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); }, sha = (s) => createHash('sha256').update(s).digest('hex');
const front = (f) => YAML.parse(/^---\n([\s\S]*?)\n---/.exec(fs.readFileSync(f, 'utf8'))[1]);
/** Каталогът за приложението от измисления набор; edit(l, id, подробности) го чупи преди отпечатъците */
function mobile(content, dist, edit = () => {}, editManifest = () => {}) {
  const manifest = { schemaVersion: 1, minSchemaVersion: 1, releaseId: 'proba', locales: {} };
  for (const l of ['bg', 'en']) {
    const ref = (name, x) => { const s = JSON.stringify(x), url = `/mobile/v1/${l}/${name}.json`; put(path.join(dist, url), s); return { url, sha256: sha(s), bytes: Buffer.byteLength(s) }; };
    const recipes = fs.readdirSync(content).filter((s) => fs.existsSync(path.join(content, s, 'index.md'))).map((id) => {
      const bg = front(path.join(content, id, 'index.md')), s = l === 'bg' ? bg : front(path.join(content, id, 'index.en.md')), files = fs.readdirSync(path.join(content, id, 'photos')).filter((f) => f.endsWith('.webp')).sort((a, b) => bg.photos[a].order - bg.photos[b].order);
      const d = { id, title: s.title, servings: s.servings, time: { prep: s.prepTime, cook: s.cookTime, rest: s.restTime ?? 0 }, cover: files.indexOf(bg.cover), photos: files.map((f) => { put(path.join(dist, '_astro', `${id}-${f}`), 'x'); const u = `/_astro/${f}`; put(path.join(dist, u), 'x'); return { src: [[400, u]] }; }),
        steps: s.steps.map((x, i) => ({ n: i + 1, ...(x.title ? { title: x.title } : {}), text: x.text, ...(x.time ? { minutes: x.time } : {}), ...(x.photo ? { photo: files.indexOf(x.photo) } : {}) })), ingredients: s.ingredients.map((g) => ({ items: g.items.map((x, i) => ({ k: `k${i}`, n: x.name, ...(x.amount ? { a: x.amount } : {}), ...(x.unit ? { u: x.unit } : {}) })) })) };
      edit(l, id, d); return { id, steps: s.steps.length, detail: ref(id, d) };
    });
    manifest.locales[l] = { count: recipes.length, index: ref('index', { recipes }) };
  }
  editManifest(manifest); put(path.join(dist, 'mobile/v1/manifest.json'), JSON.stringify(manifest));
}
const page = (js = '', imgs = '') => `<!doctype html><html lang="bg"><head><title>x</title>${js ? '<script type="module" src="/_astro/a.js"></script>' : ''}</head><body>${imgs}<h1>x</h1></body></html>`;
/** Папката минава за сглобен сайт само с index.html */
const site = (t) => { const d = tmp(t, 'd-'); put(path.join(d, 'index.html'), 'x'); return d; };
const codes = (r) => r.issues.map((i) => `${i.code} ${i.lang} ${i.slug}`).sort();

test('мобилен каталог: чистият е без отклонения, дефектният дава точно известните', async (t) => {
  const contentDir = tmp(t, 'c-'), distDir = site(t); await cleanSet(contentDir); const run = () => runQuality({ contentDir, distDir, appDir, modules: ['mobile'] });
  mobile(contentDir, distDir); let r = await run(); assert.deepEqual(r.failed, []); assert.deepEqual(r.issues.map((i) => `${i.key}: ${i.evidence}`), []);
  assert.equal(r.coverage.find((c) => c.id === 'mobile-content').checked, 4);
  mobile(contentDir, distDir, (l, id, d) => { if (l === 'en' && id === 'proben-keks') d.steps.pop(); if (l === 'bg' && id === 'probna-supa') d.servings += 1; }, (m) => { m.locales.bg.count = 5; m.minSchemaVersion = 99; m.schemaVersion = 99; });
  fs.appendFileSync(path.join(distDir, 'mobile/v1/bg/proben-keks.json'), ' ');
  r = await run(); assert.deepEqual(r.failed, []); const c = codes(r);
  for (const x of ['schema-unsupported  ', 'count bg ', 'offline-package bg proben-keks', 'steps en proben-keks']) assert.ok(c.includes(x), `${x}\n${c.join('\n')}`);
  assert.ok(r.issues.some((i) => i.slug === 'probna-supa' && i.lang === 'bg' && /основни данни/.test(i.evidence + i.cause + i.actual))); assert.ok(!c.some((x) => x.endsWith('en probna-supa')));
  fs.rmSync(path.join(distDir, 'mobile/v1/manifest.json')); r = await run(); assert.deepEqual(codes(r), ['manifest  ']);
});

test('производителност: без предишни размери няма регресия; пораснал шаблон и бавно сглобяване се отчитат', async (t) => {
  const distDir = site(t); put(path.join(distDir, 'bg/index.html'), page('js')); put(path.join(distDir, 'en/index.html'), page()); put(path.join(distDir, '_astro/a.js'), 'import"./b.js";'); put(path.join(distDir, '_astro/b.js'), 'b'.repeat(10));
  const run = (x = {}) => runQuality({ distDir, appDir, modules: ['performance'], ...x }), first = await run(); assert.deepEqual(first.failed, []); assert.deepEqual(first.issues, []); assert.equal(first.coverage.find((c) => c.id === 'performance-build').status, 'skipped');
  const same = await run({ previousMetrics: first.metrics }); assert.deepEqual(same.issues, []);
  put(path.join(distDir, '_astro/b.js'), randomBytes(20_000).toString('base64')); const grown = await run({ previousMetrics: first.metrics }); assert.deepEqual(codes(grown), ['js-regression bg ']); assert.equal(grown.issues[0].certainty, 'proven');
  put(path.join(distDir, 'bg/index.html'), page('', '<img src="/x.webp" alt="x">'.repeat(50))); assert.deepEqual(codes(await run()), ['eager-images bg ', 'requests bg ']);
  put(path.join(distDir, 'bg/index.html'), page('', '<img src="data:image/webp;base64,AA" alt="">'.repeat(50))); assert.deepEqual(codes(await run()), [], 'вградените заместители не са заявки');
  assert.deepEqual(codes(await run({ modules: ['performance'], env: { builds: [500, 200, 210, 190].map((seconds) => ({ seconds })) } })).filter((x) => x.startsWith('build')), ['build-slow  ']);
});

test('нови функции: празна и счупена колекция; липсващите данни стоят „пропуснато“ с причина, а не „чисто“', async (t) => {
  const contentDir = tmp(t, 'c-'), distDir = site(t); await cleanSet(contentDir); put(path.join(distDir, 'bg/a.json'), '{"items":[1]}'); put(path.join(distDir, 'en/a.json'), '{"items":[1]}');
  const run = async () => { const r = await runQuality({ contentDir, distDir, appDir, modules: ['features'] }); return [r, r.issues.filter((i) => i.code.startsWith('collection'))]; };
  let [r, bad] = await run(); assert.deepEqual(r.failed, []); assert.deepEqual(bad, []); const skipped = r.coverage.filter((c) => c.status === 'skipped'); assert.ok(skipped.every((c) => c.note || c.reason));
  // цените са само в браузъра на посетителя: „пропуснато“ с причина, а не „наред“; останалите пет групи се проверяват
  assert.match(skipped.find((c) => c.id === 'features-prices').reason, /браузър/);
  for (const id of ['nutrition', 'sources', 'substitutions', 'regions']) { const c = r.coverage.find((x) => x.id === `features-${id}`); assert.equal(c.status, 'ran', id); assert.ok(c.checked > 0, id); }
  put(path.join(distDir, 'bg/a.json'), '{"items":[]}'); put(path.join(distDir, 'en/a.json'), '{'); [r, bad] = await run(); assert.deepEqual(bad.map((i) => `${i.code} ${i.lang}`).sort(), ['collection-broken en', 'collection-empty bg']);
});
