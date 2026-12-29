// Регистърът на „20 функции“: четене, отпечатъци, проверки и STATUS_BG.md. Без зависимости; използва се от check.mjs, record.mjs и тестовете.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
export const DIR = 'docs/roadmap/cooking-20', EVIDENCE = 'reports/cooking-20';
export const STATUS = ['TODO', 'IN_PROGRESS', 'PARTIAL', 'BLOCKED', 'VERIFIED_LOCAL'], PUBLISH = ['NOT_DEPLOYED', 'DEPLOYED_UNVERIFIED', 'VERIFIED_LIVE'], RESULT = ['PASS', 'FAIL', 'NOT_RUN', 'BLOCKED', 'N/A'];
export const SURFACES = ['web-bg', 'web-en', 'cms', 'android', 'ios', 'production'], KINDS = ['unit', 'e2e', 'cms', 'mobile', 'content', 'manual', 'live'];

const split = (txt) => txt.split('\n').map((p) => p.trim().replace(/^- /, '')).filter(Boolean).flatMap((p) => p.split(/(?<=[.?!])\s+(?=[А-ЯA-Z„])/));
/** Критериите от MASTER_BG.md: всяко изречение на F01–F20 и текстът на T01–T10 */
export function masterCriteria(md) {
  const out = { tasks: {}, scenarios: {} }, text = md.replace(/\r\n/g, '\n');
  for (const m of text.matchAll(/^### (F\d\d) ([^\n]+)\n([\s\S]*?)(?=^###? )/gm)) out.tasks[m[1]] = { title: m[2].trim(), criteria: split(m[3]) };
  for (const m of text.matchAll(/^(T\d\d)\. (.+)$/gm)) out.scenarios[m[1]] = m[2].trim();
  return out;
}
const SKIP = /(^|\/)(node_modules|dist|\.astro|\.git|reports|\.expo)(\/|$)/;
/** Файловете зад списък от пътища; „папка/“ е цялата папка. Липсващите се връщат отделно. */
export function expand(root, list) {
  const files = new Set(), missing = [];
  const walk = (rel) => { for (const e of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) { const p = `${rel}/${e.name}`; if (SKIP.test(p)) continue; if (e.isDirectory()) walk(p); else files.add(p); } };
  for (const p of list) {
    const clean = p.replace(/\/$/, ''), st = fs.existsSync(path.join(root, clean)) ? fs.statSync(path.join(root, clean)) : null;
    if (!st) missing.push(p); else if (st.isDirectory()) walk(clean); else files.add(clean);
  }
  return { files: [...files].sort(), missing };
}
/** Отпечатък на входния код: пътищата и съдържанието (CRLF = LF), без генерираните отчети */
export function fingerprint(root, list) {
  const h = createHash('sha256'), { files, missing } = expand(root, list);
  for (const f of files) { h.update(f + '\0'); h.update(fs.readFileSync(path.join(root, f)).toString('latin1').replace(/\r\n/g, '\n'), 'latin1'); h.update('\0'); }
  for (const m of missing) h.update('липсва:' + m + '\0');
  return h.digest('hex').slice(0, 24);
}
export const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
export const load = (root) => ({ reg: readJson(path.join(root, DIR, 'TASKS.json')), master: masterCriteria(fs.readFileSync(path.join(root, DIR, 'MASTER_BG.md'), 'utf8')) });
export const testIndex = (reg) => new Map(reg.tasks.flatMap((t) => (t.tests ?? []).map((x) => [x.id, { ...x, task: t.id }])));
/** Входовете на теста: файловете на функцията, на преките ѝ зависимости и допълнителните към самия тест */
export function inputsOf(reg, test) {
  const by = Object.fromEntries(reg.tasks.map((t) => [t.id, t])), task = by[test.task];
  return [...new Set([...(test.only ?? [...(task?.files ?? []), ...(task?.deps ?? []).flatMap((d) => by[d]?.files ?? [])]), ...(test.inputs ?? [])])].sort();
}
const evidenceFile = (root, id) => path.join(root, EVIDENCE, 'results', `${id}.json`);
/** Състоянието на теста по доказателството: липсва → NOT_RUN, променен вход → остарял */
export function outcome(root, reg, test) {
  if (test.result === 'N/A' || test.result === 'BLOCKED') return { status: test.result, note: test.reason ?? '' };
  const f = evidenceFile(root, test.id);
  if (!fs.existsSync(f)) return { status: 'NOT_RUN', note: 'няма доказателство в тази работна папка' };
  let e; try { e = readJson(f); } catch { return { status: 'NOT_RUN', note: 'доказателството е повредено', bad: true }; }
  const need = ['utc', 'cmd', 'expected', 'actual', 'env', 'base', 'fingerprint', 'log'].filter((k) => e[k] === undefined || e[k] === '');
  if (need.length || !Number.isInteger(e.exit) || !RESULT.includes(e.status)) return { status: 'NOT_RUN', note: `непълно доказателство (${need.join(', ') || 'exit/status'})`, bad: true };
  const log = path.join(root, EVIDENCE, e.log);
  if (!fs.existsSync(log)) return { status: 'NOT_RUN', note: `липсва логът ${e.log}`, bad: true };
  if (!fs.readFileSync(log, 'utf8').trim()) return { status: 'NOT_RUN', note: `празен лог ${e.log}`, bad: true };
  if (e.status === 'PASS' && e.exit !== 0) return { status: 'FAIL', note: `PASS при код ${e.exit}`, bad: true };
  if (e.cmd !== test.cmd) return { status: 'NOT_RUN', note: 'командата е друга', stale: true, e };
  if (e.fingerprint !== fingerprint(root, inputsOf(reg, test))) return { status: 'NOT_RUN', note: 'остарял: входните файлове са променени след теста', stale: true, e };
  return { status: e.status, note: e.actual, e };
}
/** Грешки в структурата (винаги) и пречки за „готово“ (само в строгия режим) */
export function check(root) {
  const errors = [], open = [];
  let reg, master;
  try { ({ reg, master } = load(root)); } catch (e) { return { errors: [`регистърът не се чете: ${e.message}`], open, reg: null }; }
  // повреден запис се съобщава, а проверката продължава (иначе обобщението остава старо)
  for (const t of reg.tasks) for (const c of t.criteria ?? []) if (!Array.isArray(c.tests)) { errors.push(`${c.id}: липсва списък tests (празен, ако има само обяснение)`); c.tests = []; }
  const ids = reg.tasks.map((t) => t.id), want = Object.keys(master.tasks);
  for (let n = 1; n <= 20; n++) { const id = `F${String(n).padStart(2, '0')}`; if (!ids.includes(id)) errors.push(`${id}: липсва в TASKS.json`); if (!want.includes(id)) errors.push(`${id}: липсва в MASTER_BG.md`); }
  for (const id of new Set(ids)) if (ids.filter((x) => x === id).length > 1) errors.push(`${id}: повторен ID`);
  for (const id of ids) if (!want.includes(id)) errors.push(`${id}: няма такава задача в MASTER_BG.md`);
  if ([...reg.order].sort().join() !== [...new Set(ids)].sort().join()) errors.push('order не съдържа точно всички задачи');
  const allTests = reg.tasks.flatMap((t) => (t.tests ?? []).map((x) => x.id)), tests = testIndex(reg), results = new Map();
  for (const id of new Set(allTests)) if (allTests.filter((x) => x === id).length > 1) errors.push(`${id}: повторен ID на тест`);
  const outcomeOf = (id) => { if (!results.has(id)) results.set(id, outcome(root, reg, tests.get(id))); return results.get(id); };
  for (const t of reg.tasks) {
    const m = master.tasks[t.id], e = (s) => errors.push(`${t.id}: ${s}`);
    if (m && t.title !== m.title) e(`заглавието е „${t.title}“, а в заданието е „${m.title}“`);
    if (!STATUS.includes(t.status)) e(`невалиден статус „${t.status}“`);
    if (!PUBLISH.includes(t.publish)) e(`невалидно публикуване „${t.publish}“`);
    for (const s of SURFACES) if (!RESULT.includes(t.surfaces?.[s])) e(`повърхност ${s}: невалидно „${t.surfaces?.[s]}“`);
    for (const d of t.deps) if (!ids.includes(d)) e(`непозната зависимост ${d}`);
    const have = t.criteria.map((c) => c.text), cids = t.criteria.map((c) => c.id);
    for (const c of m?.criteria ?? []) if (!have.includes(c)) e(`пропуснат критерий „${c.slice(0, 90)}“`);
    for (const c of have) if (m && !m.criteria.includes(c)) e(`критерий извън заданието „${c.slice(0, 90)}“`);
    if (new Set(cids).size !== cids.length) e('повторен ID на критерий');
    for (const c of t.criteria) for (const x of c.tests) if (!tests.has(x)) e(`${c.id} сочи към несъществуващ тест ${x}`);
    for (const x of t.tests ?? []) {
      if (!x.cmd || !x.title || !KINDS.includes(x.kind) || !x.expected) e(`тест ${x.id}: липсва title, kind, cmd или expected`);
      if (x.result !== undefined && !['N/A', 'BLOCKED'].includes(x.result)) e(`тест ${x.id}: result може да е само N/A или BLOCKED; останалото идва от доказателството`);
      if (x.result && !x.reason) e(`тест ${x.id}: ${x.result} без мотив`);
      const o = outcomeOf(x.id); if (o.bad) e(`тест ${x.id}: ${o.note}`); else if (o.stale) open.push(`${x.id}: ${o.note}`);
      const { missing } = expand(root, [...(x.inputs ?? []), ...(x.only ?? [])]); if (missing.length) e(`тест ${x.id}: липсват файлове ${missing.join(', ')}`);
    }
    if (t.status !== 'TODO') {
      const { missing } = expand(root, t.files); if (missing.length) e(`липсват файлове ${missing.join(', ')}`);
      if (!t.before || !t.promise || !t.files.length) e('започната задача без before, promise или files');
    }
    if (['PARTIAL', 'BLOCKED'].includes(t.status) && !t.blocker) e(`${t.status} без посочена причина`);
    if (t.status !== 'VERIFIED_LOCAL') { open.push(`${t.id}: ${t.status}${t.blocker ? ` – ${t.blocker}` : ''}`); if (!t.next) e('незавършена задача без следващо действие'); }
    else {
      for (const c of t.criteria) {
        if (!c.tests.length && !c.why) e(`VERIFIED_LOCAL, но ${c.id} няма нито тест, нито обяснение`);
        for (const x of c.tests) { const o = tests.has(x) ? outcomeOf(x) : null; if (o && !['PASS', 'N/A'].includes(o.status)) e(`VERIFIED_LOCAL, но ${c.id} → ${x} е ${o.status} (${o.note})`); }
      }
      for (const x of t.tests ?? []) if (x.required !== false && !['PASS', 'N/A'].includes(outcomeOf(x.id).status)) e(`VERIFIED_LOCAL с пропуснат задължителен тест ${x.id}`);
    }
  }
  const sids = reg.scenarios.map((s) => s.id);
  for (const [id, text] of Object.entries(master.scenarios)) { const s = reg.scenarios.find((x) => x.id === id); if (!s) errors.push(`${id}: липсва сценарий`); else if (s.text !== text) errors.push(`${id}: текстът е различен от заданието`); }
  if (new Set(sids).size !== sids.length) errors.push('повторен сценарий');
  for (const s of reg.scenarios) {
    if (!RESULT.includes(s.status)) errors.push(`${s.id}: невалиден резултат`);
    for (const x of s.tests) if (!tests.has(x)) errors.push(`${s.id}: несъществуващ тест ${x}`);
    if (s.status === 'PASS') { if (!s.tests.length) errors.push(`${s.id}: PASS без тест`); for (const x of s.tests) if (tests.has(x) && outcomeOf(x).status !== 'PASS') errors.push(`${s.id}: PASS, но ${x} е ${outcomeOf(x).status}`); }
    else { open.push(`${s.id}: ${s.status}`); if (!s.reason) errors.push(`${s.id}: ${s.status} без мотив`); }
  }
  return { errors: [...new Set(errors)], open: [...new Set(open)], reg, results };
}
export function statusMd(root) {
  const { errors, open, reg, results } = check(root), by = (s) => reg.tasks.filter((t) => t.status === s).length;
  const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const counts = (t) => { const c = {}; for (const x of t.tests ?? []) { const s = results.get(x.id).status; c[s] = (c[s] ?? 0) + 1; } return Object.entries(c).map(([k, v]) => `${v} ${k}`).join(', ') || '–'; };
  return [
    '# Състояние на 20-те функции', '', 'Генериран от `node scripts/roadmap/check.mjs --status`. Не се редактира на ръка. Резултатите идват от доказателствата в `reports/cooking-20/` (извън Git); в чисто копие без тях тестовете са NOT_RUN.', '',
    `Общо 20: ${STATUS.map((s) => `${s} ${by(s)}`).join(', ')}. На живо и проверени: ${reg.tasks.filter((t) => t.publish === 'VERIFIED_LIVE').length}.`, '',
    '| Функция | Етап | Реализация | Публикуване | Тестове | Критерии с тест | Причина или следващо действие |', '|---|---|---|---|---|---|---|',
    ...reg.tasks.map((t) => `| ${t.id} ${cell(t.title)} | ${t.stage} | ${t.status} | ${t.publish} | ${counts(t)} | ${t.criteria.filter((c) => c.tests.length).length}/${t.criteria.length} | ${cell(t.blocker || t.next)} |`), '',
    '| Сценарий | Резултат | Тестове | Мотив |', '|---|---|---|---|', ...reg.scenarios.map((s) => `| ${s.id} | ${s.status} | ${s.tests.join(', ') || '–'} | ${cell(s.reason)} |`), '',
    '## Проверка', '', errors.length ? errors.map((x) => `- Грешка: ${x}`).join('\n') : 'Структурата е наред.', '', `Незавършено за строгия режим: ${open.length}.`, '',
  ].join('\n');
}
