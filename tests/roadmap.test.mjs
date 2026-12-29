// Самият скрипт за регистъра: повредени временни копия трябва да се хващат. node --test tests/roadmap.test.mjs
import test from 'node:test'; import { spawnSync } from 'node:child_process'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { check, DIR, EVIDENCE, fingerprint, inputsOf, testIndex } from '../scripts/roadmap/lib.mjs';
const repo = path.resolve(import.meta.dirname, '..');
// временно копие: регистърът е истинският, а F04 е единствената „готова“ задача с малки входни файлове и пълно доказателство
function copy(change = () => {}, evidence = () => {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reg-')); fs.mkdirSync(path.join(root, DIR), { recursive: true });
  fs.copyFileSync(path.join(repo, DIR, 'MASTER_BG.md'), path.join(root, DIR, 'MASTER_BG.md'));
  const reg = JSON.parse(fs.readFileSync(path.join(repo, DIR, 'TASKS.json'), 'utf8'));
  for (const s of reg.scenarios) Object.assign(s, { status: 'NOT_RUN', reason: 'проба', tests: [] });
  for (const t of reg.tasks) { Object.assign(t, { status: 'TODO', next: 'x', blocker: '', files: [], tests: [], surfaces: { ...t.surfaces } }); t.criteria.forEach((c) => { c.tests = []; delete c.why; }); }
  const t = reg.tasks.find((x) => x.id === 'F04'); Object.assign(t, { status: 'VERIFIED_LOCAL', before: 'a', promise: 'b', files: ['src/'], tests: [{ id: 'X1', title: 'x', kind: 'unit', cmd: 'true', expected: 'ok', inputs: ['tests/x.mjs'] }] }); t.criteria.forEach((c) => { c.tests = ['X1']; });
  fs.mkdirSync(path.join(root, 'src')); fs.writeFileSync(path.join(root, 'src/a.ts'), 'a'); fs.mkdirSync(path.join(root, 'tests')); fs.writeFileSync(path.join(root, 'tests/x.mjs'), 'x');
  change(reg, t); fs.writeFileSync(path.join(root, DIR, 'TASKS.json'), JSON.stringify(reg));
  fs.mkdirSync(path.join(root, EVIDENCE, 'results'), { recursive: true }); fs.writeFileSync(path.join(root, EVIDENCE, 'x.log'), 'ok 1');
  const x = testIndex(reg).get('X1'); if (x) fs.writeFileSync(path.join(root, EVIDENCE, 'results/X1.json'), JSON.stringify({ utc: 'u', cmd: 'true', expected: 'ok', actual: 'ok', exit: 0, status: 'PASS', env: 'e', base: 'b', log: 'x.log', fingerprint: fingerprint(root, inputsOf(reg, x)) }));
  evidence(root); const r = check(root); fs.rmSync(root, { recursive: true, force: true }); return r;
}
const has = (r, re, list = 'errors') => assert.ok(r[list].some((e) => re.test(e)), `очаквано ${re}, получено:\n${r[list].slice(0, 6).join('\n')}`);
const results = (root) => path.join(root, EVIDENCE, 'results/X1.json');

test('истинският регистър е наред като структура (без доказателствата)', () => {
  const r = check(repo); const structural = r.errors.filter((e) => !/→ \S+ е |пропуснат задължителен тест|PASS, но/.test(e)); assert.deepEqual(structural, []);
});
test('чистото копие минава, строгият режим вижда незавършените', () => { const r = copy(); assert.deepEqual(r.errors, []); has(r, /^F01: TODO/, 'open'); has(r, /^T01: NOT_RUN/, 'open'); assert.ok(!r.open.some((x) => x.startsWith('F04'))); });
test('липсващ и повторен ID', () => { has(copy((g) => { g.tasks.splice(1, 1); }), /F02: липсва/); has(copy((g) => { g.tasks.push({ ...g.tasks[2] }); }), /F03: повторен ID/); has(copy((g) => { g.scenarios.pop(); }), /T10: липсва/); });
test('пропуснат и преформулиран критерий', () => { has(copy((g) => { g.tasks[6].criteria.pop(); }), /F07: пропуснат критерий/); has(copy((g) => { g.tasks[6].criteria[0].text = 'по-лесно'; }), /F07: критерий извън заданието/); });
test('невалиден статус, публикуване, повърхност и резултат', () => { has(copy((g) => { g.tasks[0].status = 'DONE'; }), /невалиден статус/); has(copy((g) => { g.tasks[0].publish = 'LIVE'; }), /невалидно публикуване/); has(copy((g) => { g.tasks[0].surfaces.ios = 'OK'; }), /повърхност ios/); has(copy((g, t) => { t.tests[0].result = 'PASS'; }), /result може да е само/); has(copy((g, t) => { t.tests[0].result = 'N/A'; }), /N\/A без мотив/); });
test('липсващ файл', () => { has(copy((g, t) => { t.files.push('src/няма.ts'); }), /липсват файлове src\/няма\.ts/); has(copy((g, t) => { t.tests[0].inputs.push('tests/y.mjs'); }), /липсват файлове tests\/y\.mjs/); });
test('липсващо доказателство, празен и липсващ лог', () => { has(copy(undefined, (r) => fs.rmSync(results(r))), /X1 е NOT_RUN/); has(copy(undefined, (r) => fs.writeFileSync(path.join(r, EVIDENCE, 'x.log'), ' \n')), /празен лог/); has(copy(undefined, (r) => fs.rmSync(path.join(r, EVIDENCE, 'x.log'))), /липсва логът/); });
test('остарял резултат при промяна на вход, на нов файл и на зависимост', () => {
  const stale = /остарял/; has(copy(undefined, (r) => fs.writeFileSync(path.join(r, 'src/a.ts'), 'b')), stale, 'open'); has(copy(undefined, (r) => fs.writeFileSync(path.join(r, 'src/нов.ts'), '')), stale, 'open');
  has(copy((g, t) => { t.deps = ['F03']; g.tasks[2].files = ['dep/']; }, (r) => { fs.mkdirSync(path.join(r, 'dep')); fs.writeFileSync(path.join(r, 'dep/z'), '1'); }), stale, 'open');
  assert.deepEqual(copy(undefined, (r) => fs.writeFileSync(path.join(r, 'src/a.ts'), 'a')).errors, [], 'еднакво съдържание не е промяна');
});
test('пропуснат задължителен тест, критерий без тест, PASS при ненулев код', () => {
  has(copy((g, t) => { t.criteria[0].tests = []; }), /няма нито тест/); has(copy((g, t) => { t.tests.push({ id: 'X2', title: 'y', kind: 'e2e', cmd: 'x', expected: 'y' }); }), /пропуснат задължителен тест X2/);
  has(copy(undefined, (r) => { const f = results(r), e = JSON.parse(fs.readFileSync(f)); fs.writeFileSync(f, JSON.stringify({ ...e, exit: 1 })); }), /PASS при код 1/);
});
test('сценарий с PASS без доказан тест; PARTIAL без причина', () => { has(copy((g) => { g.scenarios[0].status = 'PASS'; }), /T01: PASS без тест/); has(copy((g) => { Object.assign(g.tasks[0], { status: 'PARTIAL', before: 'a', promise: 'b', files: ['src/'] }); }), /PARTIAL без посочена причина/); });
test('критерий без списък tests се съобщава, а проверката не спира', () => { const r = copy((g) => { delete g.tasks[8].criteria[0].tests; }); has(r, /F09\.01: липсва списък tests/); has(r, /^F01: TODO/, 'open'); });

// Сценарий T10: същата команда, с която се отчита „готово“, пусната върху отделна тестова папка с две задачи
test('T10: премахнато доказателство и променен вход се хващат от самата команда; след връщане пак е чисто', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reg-')), put = (f, s) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), s); };
  const reg = JSON.parse(fs.readFileSync(path.join(repo, DIR, 'TASKS.json'), 'utf8')); put(`${DIR}/MASTER_BG.md`, fs.readFileSync(path.join(repo, DIR, 'MASTER_BG.md'), 'utf8'));
  // всичко е „готово“: всяка задача има един тест, а сценариите сочат към тестовете на F01 и F02
  for (const t of reg.tasks) {
    const id = `${t.id}-x`; put(`src/${t.id}/a.ts`, 'a'); put(`src/${t.id}/b.ts`, 'b');
    Object.assign(t, { status: 'VERIFIED_LOCAL', blocker: '', next: 'x', before: 'a', promise: 'b', deps: [], files: [`src/${t.id}/`], tests: [{ id, title: 'x', kind: 'unit', cmd: 'true', expected: 'ok', inputs: [`src/${t.id}/a.ts`, `src/${t.id}/b.ts`], required: true }] });
    t.criteria.forEach((c) => { c.tests = [id]; delete c.why; });
  }
  for (const s of reg.scenarios) Object.assign(s, { status: 'PASS', reason: 'проба', tests: ['F01-x', 'F02-x'] });
  put(`${DIR}/TASKS.json`, JSON.stringify(reg)); put(`${EVIDENCE}/x.log`, 'ok 1');
  const index = testIndex(reg), proof = (id) => `${EVIDENCE}/results/${id}.json`;
  for (const [id, x] of index) put(proof(id), JSON.stringify({ utc: 'u', cmd: 'true', expected: 'ok', actual: 'ok', exit: 0, status: 'PASS', env: 'e', base: 'b', log: 'x.log', fingerprint: fingerprint(root, inputsOf(reg, x)) }));
  const run = () => { const r = spawnSync(process.execPath, [path.join(repo, 'scripts/roadmap/check.mjs'), '--strict', '--status', '--stdout', '--root', root], { encoding: 'utf8' }); return { code: r.status, all: r.stdout + r.stderr }; };
  const clean = run(); assert.equal(clean.code, 0, clean.all.slice(-1500));
  const kept = fs.readFileSync(path.join(root, proof('F01-x'))); fs.rmSync(path.join(root, proof('F01-x'))); // 1) доказателството на F01 липсва
  const one = run(); assert.notEqual(one.code, 0); assert.match(one.all, /F01[^\n]*F01-x/); assert.doesNotMatch(one.all, /ГРЕШКА F02/);
  fs.writeFileSync(path.join(root, proof('F01-x')), kept); put('src/F02/b.ts', 'b – променен след теста'); // 2) вторият входен файл на F02 е друг
  const two = run(); assert.notEqual(two.code, 0); assert.match(two.all, /F02[^\n]*(остарял|F02-x)/); assert.doesNotMatch(two.all, /(ГРЕШКА|НЕЗАВЪРШЕНО) F01/);
  put('src/F02/b.ts', 'b'); const back = run(); assert.equal(back.code, 0, back.all.slice(-1500)); fs.rmSync(root, { recursive: true, force: true });
});
