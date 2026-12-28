// Ядрото на проверката на качеството: чист набор, умишлено дефектно копие с известен брой грешки, повторение, прекратяване, износ, базов файл.
// Всички данни са измислени за теста и са във временна папка; истинските рецепти не се четат и не се променят.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { againstBaseline, listChecks, loadChecks, makeBaseline, registerCheck, runQuality } from '../scripts/quality/core.mjs';
import { collect, issueKey, makeIssue } from '../scripts/quality/issue.mjs';
import { csvCell, toCsv, toJson } from '../scripts/quality/export.mjs';
import { registerCoverage } from '../scripts/quality/checks/features.mjs';
import { cleanSet, edit, breakSet, DEFECTS } from './helpers/quality-set.mjs';

const appDir = path.resolve(import.meta.dirname, '..'), GROUPS = ['recipes', 'photos', 'translations', 'content'];
const tmp = (t) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-')); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const run = (dir, x = {}) => runQuality({ contentDir: dir, appDir, modules: GROUPS, ...x });
const brief = (r) => r.issues.map((i) => `${i.module}/${i.code}${i.lang ? `[${i.lang}]` : ''} ${i.slug}`).sort();
const failed = (r) => assert.deepEqual(r.coverage.filter((c) => c.status === 'failed').map((c) => `${c.id}: ${c.reason}`), []);

test('чистият контролен набор няма нито един проблем', async (t) => {
  const dir = tmp(t); await cleanSet(dir);
  const r = await run(dir, { deep: true }); failed(r);
  assert.deepEqual(r.issues.map((i) => `${i.key}: ${i.cause}`), []);
  assert.ok(r.coverage.filter((c) => c.status === 'ran').length >= 11);
});

test('дефектното копие дава точно известните проблеми – нито повече, нито по-малко', async (t) => {
  const dir = tmp(t); await cleanSet(dir); await breakSet(dir);
  const r = await run(dir, { deep: true }); failed(r);
  assert.deepEqual(brief(r), [...DEFECTS].sort());
  for (const i of r.issues) {
    for (const k of ['key', 'cause', 'evidence', 'expected', 'actual', 'edit']) assert.ok(i[k], `${i.key}: липсва ${k}`);
    assert.match(i.edit, /^\/admin\//); assert.ok(['proven', 'suspect'].includes(i.certainty));
  }
  assert.equal(new Set(r.issues.map((i) => i.key)).size, r.issues.length, 'ключовете са уникални');
  assert.equal(r.issues.find((i) => i.code === 'missing-ingredient').certainty, 'suspect');
  assert.equal(r.issues.find((i) => i.code === 'step-photo-missing').certainty, 'proven');
});

test('проверката само чете: файловете остават байт по байт същите', async (t) => {
  const dir = tmp(t); await cleanSet(dir); await breakSet(dir);
  const shot = () => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => { const f = path.join(e.parentPath, e.name); return [f, fs.statSync(f).mtimeMs, fs.readFileSync(f).toString('base64')]; });
  const before = shot(); await run(dir, { deep: true }); assert.deepEqual(shot(), before);
});

test('повторение: само променената рецепта се чете наново, а резултатът е като при пълна проверка', async (t) => {
  const dir = tmp(t); await cleanSet(dir); await breakSet(dir);
  const one = await run(dir); assert.equal(one.mode, 'full'); assert.equal(one.stats.recipesChecked, one.stats.recipes);
  const same = await run(dir, { mode: 'changed', cache: one.cache }); assert.equal(same.stats.recipesChecked, 0); assert.deepEqual(same.issues, one.issues);
  edit(dir, 'probna-supa', 'index.md', (s) => s.replace('servings: 4', 'servings: 40'));
  const next = await run(dir, { mode: 'changed', cache: same.cache }), full = await run(dir);
  assert.equal(next.stats.recipesChecked, 1); assert.deepEqual(next.issues, full.issues); assert.ok(next.issues.some((i) => i.code === 'servings-outlier'));
  // кеш от други правила не се ползва
  assert.equal((await run(dir, { mode: 'changed', cache: { ...one.cache, v: 'стара' } })).mode, 'full');
});

test('кешът на едната група не изтрива другата', async (t) => {
  const dir = tmp(t); await cleanSet(dir);
  const all = await run(dir), part = await run(dir, { mode: 'changed', cache: all.cache, modules: ['photos'] }), again = await run(dir, { mode: 'changed', cache: part.cache });
  assert.equal(again.stats.recipesChecked, 0);
});

test('прекратяване: спира веднага и не връща половин резултат', async (t) => {
  const dir = tmp(t); await cleanSet(dir); const ac = new AbortController();
  await assert.rejects(run(dir, { signal: ac.signal, onProgress: ({ step }) => { if (step === 2) ac.abort(); } }), { name: 'Cancelled' });
  const before = new AbortController(); before.abort(); await assert.rejects(run(dir, { signal: before.signal }), { name: 'Cancelled' });
});

test('счупена проверка не спира останалите и се вижда като незавършена', async (t) => {
  await loadChecks(); const dir = tmp(t); await cleanSet(dir);
  const off = registerCheck({ id: 'test-broken', module: 'content', title: 'Проба', scope: 'global', run() { throw new Error('умишлена грешка'); } }); t.after(off);
  const r = await run(dir, { modules: ['content'] }); assert.deepEqual(r.failed, ['test-broken']); assert.match(r.coverage.find((c) => c.id === 'test-broken').reason, /умишлена/);
  assert.equal(r.coverage.find((c) => c.id === 'content-status').status, 'ran');
});

test('разширения: нова проверка и покритие се закачат; корекция и непълно описание се отказват', async (t) => {
  await loadChecks(); const dir = tmp(t); await cleanSet(dir);
  const base = { id: 'test-ext', module: 'features', title: 'Проба', scope: 'recipe', run: ({ slug }, emit) => emit({ code: 'probe', severity: 'info', certainty: 'proven', slug, cause: 'а', evidence: 'б', expected: 'в', actual: 'г' }) };
  assert.throws(() => registerCheck({ ...base, fix() {} }), /преглед, разлика, потвърждение и възстановяване/);
  assert.throws(() => registerCheck({ ...base, module: 'nyama' }), /непознат модул/); assert.throws(() => registerCheck({ ...base, id: 'recipes-times' }), /вече е регистрирана/);
  t.after(registerCheck(base));
  const before = await run(dir, { modules: ['features'] }); assert.equal(before.issues.filter((i) => i.code === 'probe').length, 2);
  assert.throws(() => registerCoverage({ id: 'nutrition', items: () => [] }), /вече е регистрирано/); assert.throws(() => registerCoverage({ id: 'x' }), /нужни са/);
  assert.equal(before.coverage.find((c) => c.id === 'features-prices').status, 'skipped');
  // всяка непокрита рецепта е точно един ред; покрити + непокрити = публикувани
  for (const id of ['nutrition', 'sources', 'substitutions']) {
    const c = before.metrics.coverage[id], open = before.issues.filter((i) => i.code === `${id}-coverage`); console.log(id, JSON.stringify(c), open.map((i) => i.evidence).join(' | '));
    assert.equal(c.all, 2); assert.equal(open.length, c.all - c.ok, id); assert.equal(new Set(open.map((i) => i.key)).size, open.length);
  }
  assert.throws(() => makeIssue('x', { module: 'seo', code: 'x', severity: 'error', certainty: 'proven', cause: 'а', evidence: '', expected: 'в', actual: 'г' }), /липсва evidence/);
  assert.equal(listChecks().filter((c) => 'fix' in c).length, 0);
});

test('ключът зависи от мястото, не от текста; повторните находки се събират в една', () => {
  const x = { module: 'recipes', code: 'amount', severity: 'warning', certainty: 'proven', lang: 'bg', slug: 'a', locus: 'Сол', cause: 'стар текст', evidence: 'ред 1', expected: 'в', actual: 'г' };
  assert.equal(issueKey(x), issueKey({ ...x, cause: 'нов текст', severity: 'error' })); assert.notEqual(issueKey(x), issueKey({ ...x, locus: 'Захар' }));
  const [i, ...rest] = collect([makeIssue('c', x), makeIssue('c', { ...x, severity: 'error', evidence: 'ред 5' })]);
  assert.equal(rest.length, 0); assert.equal(i.severity, 'error'); assert.equal(i.evidence, 'ред 1; ред 5');
});

test('CSV: формула, кавички и нов ред остават текст; JSON няма „<“', () => {
  for (const s of ['=1+1', '+7', '-2', '@SUM(A1)', '\t=1', ' =HYPERLINK("http://x")', '＝1', '\r=1']) assert.match(csvCell(s), /^"'/, JSON.stringify(s));
  assert.equal(csvCell('мляко "3,6 %"\nред'), '"мляко ""3,6 %""\nред"'); assert.equal(csvCell(null), '""');
  assert.ok(toCsv([{ key: '=cmd' }], ['key']).startsWith('\ufeff"key"\r\n"\'=cmd"'));
  const j = toJson({ a: '</script><img onerror=x>\u2028' }); assert.ok(!j.includes('<') && !j.includes('\u2028')); assert.equal(JSON.parse(j).a, '</script><img onerror=x>\u2028');
});

test('базов файл: нови, познати и изчезнали; черновите не влизат в публичния файл', async (t) => {
  const dir = tmp(t); await cleanSet(dir); await breakSet(dir);
  const r = await run(dir), base = makeBaseline(r); assert.equal(againstBaseline(r, base).fresh.length, r.issues.filter((i) => r.hidden.includes(i.slug)).length);
  assert.ok(r.hidden.includes('probna-chernova')); assert.ok(!JSON.stringify(base).includes('probna-chernova'));
  const fixed = tmp(t); await cleanSet(fixed); const d = againstBaseline(await run(fixed), base); assert.equal(d.fresh.length, 0); assert.equal(d.gone.length, Object.keys(base.known).length);
  // пропусната група не се брои за поправена
  assert.equal(againstBaseline(await run(fixed, { modules: ['photos'] }), base).gone.length < d.gone.length, true);
});
