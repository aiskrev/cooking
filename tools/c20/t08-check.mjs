// T08: сверка на издания A и B на диска. node t08-check.mjs <releases/A> <releases/B> <рецептите на B> <промените.json>
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawnSync } from 'node:child_process';
import { parseDetail, parseIndex, parseManifest } from '../../apps/mobile/src/core/contract.ts';
const [A, B, content, file] = process.argv.slice(2), x = JSON.parse(fs.readFileSync(file, 'utf8')); let bad = 0;
const ok = (v, m) => { console.log(`${v ? 'PASS' : 'FAIL'}  ${m}`); if (!v) bad++; };
const text = (r, f) => fs.readFileSync(path.join(r, f), 'utf8'), has = (r, f) => fs.existsSync(path.join(r, f));
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, o); else if (/\.(html|json|xml|txt)$/.test(e.name)) o.push(p); } return o; };
const mentions = (r, id) => walk(r).filter((f) => new RegExp(`(?<![a-z0-9-])${id}(?![a-z0-9-])`).test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(r, f));
const pages = (id) => [`bg/recepti/${id}/index.html`, `en/recipes/${id}/index.html`];
const cuisine = (r) => { const own = text(r, 'bg/karta-na-sveta/index.html'); const at = own.indexOf('data-wm-item="french"'), end = own.indexOf('data-wm-item="', at + 10), part = own.slice(at, end < 0 ? undefined : end); return { n: Number(part.match(/data-wm-count[^>]*>[^0-9<]*(\d+)/)?.[1]), links: [...new Set([...part.matchAll(/href="\/bg\/recepti\/([a-z0-9-]+)\/"/g)].map((m) => m[1]))] }; };
const mobile = (r) => { const m = parseManifest(JSON.parse(text(r, 'mobile/v1/manifest.json'))); return { m, ...Object.fromEntries(['bg', 'en'].map((l) => [l, parseIndex(JSON.parse(text(r, m.locales[l].index.url)), l, m.locales[l].count).recipes])) }; };

for (const p of pages(x.added)) ok(!has(A, p) && has(B, p), `новата рецепта: няма я в A, има я в B – ${p}`);
ok(text(B, pages(x.added)[0]).includes(x.title.bg) && text(B, pages(x.added)[1]).includes(x.title.en), 'новата рецепта е със заглавието си на двата езика');
for (const p of pages(x.removed)) ok(has(A, p) && !has(B, p), `спряната рецепта: има я в A, няма я в B – ${p}`);
const left = mentions(B, x.removed); ok(mentions(A, x.removed).length > 4 && !left.length, `спряната рецепта не се споменава никъде в B: страници, индекси, карти, сезони, мобилен каталог ${left.slice(0, 5)}`);
const e = pages(x.edited)[0]; ok(!text(A, e).includes(x.step.bg.trim()) && text(B, e).includes(x.step.bg.trim()) && text(B, pages(x.edited)[1]).includes(x.step.en.trim()), 'редакцията на стъпката е само в B, на двата езика');
const map = text(B, 'sitemap-0.xml'); ok(map.includes(`/${x.added}/`) && !map.includes(`/${x.removed}/`) && map.includes(`/${x.edited}/`), 'картата на сайта следва промените');
const ca = cuisine(A), cb = cuisine(B); ok(ca.n === ca.links.length && cb.n === cb.links.length && cb.n === ca.n && ca.links.includes(x.removed) && !cb.links.includes(x.removed) && cb.links.includes(x.added), `карта на света, „Френска“: ${ca.n} → ${cb.n}, една излиза и една влиза`);
const winter = (r, id) => text(r, 'bg/sezonen-kalendar/index.html').includes(`/bg/recepti/${id}/`); ok(winter(A, x.removed) && !winter(A, x.added) && !winter(B, x.removed) && winter(B, x.added), 'сезонният календар: спряната излиза, новата влиза');
const ma = mobile(A), mb = mobile(B);
ok(ma.m.releaseId !== mb.m.releaseId, `мобилният каталог е ново издание: ${ma.m.releaseId} → ${mb.m.releaseId}`);
for (const l of ['bg', 'en']) {
  const a = new Map(ma[l].map((r) => [r.id, r])), b = new Map(mb[l].map((r) => [r.id, r]));
  ok(!a.has(x.added) && b.has(x.added) && a.has(x.removed) && !b.has(x.removed) && a.size === b.size, `мобилен индекс ${l}: ${a.size} → ${b.size}`);
  const changed = [...b.keys()].filter((id) => a.has(id) && a.get(id).detail.sha256 !== b.get(id).detail.sha256);
  ok(changed.includes(x.edited), `променен отпечатък за редактираната (${l}); всички променени: ${changed.length}`);
  const d = parseDetail(JSON.parse(text(B, b.get(x.edited).detail.url)), x.edited, l); ok(d.servings === x.after && d.steps[0].text.startsWith(x.step[l].trim()), `мобилният текст на редактираната е новият (${l}), порции ${x.before} → ${d.servings}`);
}
const run = (cmd) => spawnSync('node', ['--disable-warning=ExperimentalWarning', ...cmd], { encoding: 'utf8' });
const exp = run(['scripts/mobile/check-export.mjs', path.join(B, 'mobile/v1'), content, '--dist', B]); ok(exp.status === 0, `мобилен пакет B спрямо рецептите ${exp.status ? (exp.stdout + exp.stderr).slice(-300) : ''}`);
// F20 върху B: по рецептите, сайта и мобилния каталог – без доказани грешки за трите рецепти
const q = path.join(path.dirname(file), 'q.json'), f20 = run(['scripts/quality/cli.mjs', 'run', '--content', content, '--dist', B, '--quiet', '--json', q]);
const issues = fs.existsSync(q) ? JSON.parse(fs.readFileSync(q, 'utf8')) : null; const ours = issues?.issues.filter((i) => [x.added, x.removed, x.edited].some((id) => `${i.slug} ${i.url} ${i.evidence}`.includes(id)) && i.severity === 'error') ?? [];
ok(!!issues && !issues.failed?.length && !ours.length, `F20 върху B: ${issues?.issues.length} находки, грешки за трите рецепти ${ours.length} ${ours.slice(0, 3).map((i) => `${i.code} ${i.slug ?? i.url} ${i.actual}`).join('; ')} ${issues ? '' : f20.stderr.slice(-300)}`);

// Повредено КОПИЕ на манифеста: проверките го отказват; изданието на диска не е пипано
const copy = path.join(path.dirname(file), 'bad'); fs.cpSync(path.join(B, 'mobile/v1'), copy, { recursive: true }); const good = text(B, 'mobile/v1/manifest.json'), sha = crypto.createHash('sha256').update(good).digest('hex');
const refuses = (fn) => { try { fn(); return false; } catch { return true; } };
for (const [name, s] of [['прекъснат по средата', good.slice(0, 300)], ['без английски', JSON.stringify({ ...JSON.parse(good), locales: { bg: JSON.parse(good).locales.bg } })], ['по-нова схема', JSON.stringify({ ...JSON.parse(good), minSchemaVersion: 99, schemaVersion: 99 })]]) ok(refuses(() => parseManifest(JSON.parse(s))), `приложението отказва манифест „${name}“`);
const m = JSON.parse(good); m.locales.bg.index.sha256 = '0'.repeat(64); fs.writeFileSync(path.join(copy, 'manifest.json'), JSON.stringify(m)); ok(run(['scripts/mobile/check-export.mjs', copy, content, '--dist', B]).status !== 0, 'проверката на пакета отказва грешен отпечатък');
ok(crypto.createHash('sha256').update(text(B, 'mobile/v1/manifest.json')).digest('hex') === sha, 'изданието B е непроменено');
console.log(bad ? `T08: ${bad} провала` : 'T08: сверката мина'); process.exit(bad ? 1 : 0);
