// Матрица на проследимост: изискване (раздел от оригиналния промпт) → проверки → състояние, изчислено от резултатите.
//   node tools/qa/audit-matrix.mjs <папка с audit-*-run*.json> <изход: префикс, напр. docs/admin/v5/audit/INITIAL-REQUIREMENTS-MATRIX>
// Състояние: всички проверки PASS → PASS; някоя FAIL и някоя PASS → PARTIAL; само FAIL → FAIL; нищо изпълнено → NOT VERIFIED.
// Ръчно състояние (manual) се ползва само където няма автоматична проверка, с обяснение.
import fs from 'node:fs';
import path from 'node:path';

const [dir, outPrefix] = process.argv.slice(2);
const R = [
  ['REQ-12-01', '§12', 'Снимките са видими като галерия от миниатюри, без технически форми', ['GAL-001', 'GAL-002']],
  ['REQ-13-01', '§13', 'Карта: номер, отметка, дръжка, роли, видими действия', ['GAL-002']],
  ['REQ-14-01', '§14.1', 'Снимка 10 → позиция 1 чрез влачене на самата снимка', ['MOVE-001']],
  ['REQ-14-02', '§14.2', 'Снимка 1 → последна позиция', ['MOVE-002']],
  ['REQ-14-03', '§14.3-5', 'Местене между редове и колони, на всяка позиция', ['MOVE-003', 'MOVE-004', 'MOVE-005']],
  ['REQ-14-04', '§14 от картата', 'Влачене от самата снимка, от картата и от дръжката', ['MOVE-001', 'MOVE-008', 'MOVE-007']],
  ['REQ-14-05', '§14.6-7', 'Групово местене, запазен относителен ред', ['SEL-002', 'SEL-003', 'SEL-004', 'SEL-005']],
  ['REQ-14-06', '§14.8', 'Автоматично превъртане при дълго влачене', ['MOVE-013']],
  ['REQ-14-07', '§14.11-12', 'Без случайно отваряне на прегледа / влачене от „Изтрий“', ['MOVE-015', 'MOVE-016']],
  ['REQ-14-08', '§14.13', 'Отказ с Escape; пускане извън галерията не мести', ['MOVE-011', 'MOVE-012']],
  ['REQ-14-09', '§14.16 §24', 'Автоматично преномериране и запис без презареждане', ['MOVE-001', 'AUTO-001', 'AUTO-005']],
  ['REQ-14-10', '§14 докосване', 'Влачене и избор с докосване (телефон)', ['TOUCH-001', 'TOUCH-002']],
  ['REQ-15-01', '§15', 'Меню: началото, края, позиция, наляво/надясно/нагоре/надолу', ['MOVE-006', 'MOVE-010', 'MENU-001']],
  ['REQ-15-02', '§15 клавиатура', 'Местене с клавиатура (Alt+стрелки, Home/End)', ['MOVE-009']],
  ['REQ-16-01', '§16', 'Изтриване на отделна снимка: без модален прозорец, известие „Отмени“, кошче', ['DEL-001', 'DEL-002', 'DEL-003']],
  ['REQ-17-01', '§17', 'Избор: отделен, Shift поредица, Ctrl/Cmd, всички, премахване, брояч', ['SEL-001', 'SEL-007', 'SEL-008', 'SEL-009', 'SEL-010']],
  ['REQ-17-02', '§17 групово изтриване', 'Групово изтриване с ясен брой, роли и възстановимост', ['BULK-001', 'BULK-002', 'BULK-003', 'BULK-004']],
  ['REQ-18-01', '§18', 'Зависимости: заглавна, герой, социална, стъпка – ясни последствия и без невалидни препратки', ['DEP-001', 'DEP-002', 'DEP-003', 'DEP-004', 'DEP-005']],
  ['REQ-18-02', '§18 BG/EN', 'BG и EN версиите следват снимките и реда', ['ROLE-005', 'INTEGRITY-EN']],
  ['REQ-19-01', '§19', 'Кошче: миниатюра, рецепта, дата, кой, предишно място и роли', ['DEL-003', 'TRASH-PAGE']],
  ['REQ-19-02', '§19', 'Кошче: оригинално име, възстановимост, оставащ срок', ['TRASH-PAGE']],
  ['REQ-19-03', '§19', 'Групово връщане; окончателно изтриване с права, потвърждение, журнал', ['BULK-001', 'TRASH-001', 'RBAC-editor', 'AUDIT-001']],
  ['REQ-19-04', '§19', '„Възстанови в друга рецепта“', [], 'NOT IMPLEMENTED', 'Заобиколно: „Върни“ и после „Премести в друга рецепта“.'],
  ['REQ-20-01', '§20', 'Отмяна/връщане (Ctrl+Z / Ctrl+Shift+Z) със сървъра', ['UNDO-001', 'SEL-006', 'ROLE-002']],
  ['REQ-21-01', '§21', 'Преглед на цял екран: позиция, стрелки, Esc, фокус, увеличение, действия', ['VIEW-001', 'VIEW-002']],
  ['REQ-22-01', '§22', 'Местене между рецепти (позиция, роли, BG/EN, конфликт на имена, грешки)', ['XMOVE-001', 'XMOVE-002', 'XMOVE-003', 'XMOVE-004', 'XMOVE-005', 'XMOVE-006']],
  ['REQ-22-02', '§22', 'Копиране между рецепти – независими копия', ['XCOPY-001', 'XCOPY-002']],
  ['REQ-23-01', '§23', 'Режим „разказ“ (етапи с заглавия)', [], 'NOT IMPLEMENTED', 'Не е реализиран в v5; предложен за следващ етап.'],
  ['REQ-24-01', '§24', 'Състояния на записа и повторен опит (бавно, 500, без връзка, бързи промени)', ['AUTO-001', 'AUTO-002', 'AUTO-003', 'AUTO-004']],
  ['REQ-24-02', '§24 §42', 'Изтекла сесия без тиха загуба на промени', ['AUTO-007']],
  ['REQ-24-03', '§24', 'Трайност: навигация, изход/вход, нов контекст, рестарт на сървъра', ['AUTO-005', 'AUTO-006', 'PERSIST-RESTART-audit-a', 'PERSIST-RESTART-ROLES']],
  ['REQ-25-01', '§25', 'Конкурентна редакция: конфликт с избор, без загуба/дубликат', ['CONC-001', 'CONC-002', 'BULK-004']],
  ['REQ-26-01', '§26', 'Качване на много файлове, естествен ред, невалидни/празни, имена на кирилица, пускане', ['UPL-001', 'UPL-002', 'UPL-003']],
  ['REQ-26-02', '§26', 'Визуализации и подреждане преди окончателното добавяне', ['UPL-004']],
  ['REQ-27-01', '§27', 'Замяна: позиция и роли се пазят, старата версия в кошчето', ['REPL-001']],
  ['REQ-28-01', '§28', 'Завъртане в двете посоки; изрязване с предварителни съотношения', ['EDIT-001', 'EDIT-002', 'EDIT-003']],
  ['REQ-28-02', '§28', 'Оригиналите остават непроменени', ['INTEGRITY-ORIGINALS']],
  ['REQ-29-01', '§29', 'Библиотека с медия – преработка', ['A11Y-library'], 'PARTIAL', 'Библиотеката работи, но не е преработена в стила на v5.'],
  ['REQ-30-01', '§30', 'Бързо търсене (Ctrl+K) по рецепти и страници; без неразрешена информация', ['NAV-001', 'RBAC-palette']],
  ['REQ-33-01', '§33', 'Отзивчивост 360–2560 px без хоризонтално превъртане, цели ≥ 24 px', ['RESP-360', 'RESP-390', 'RESP-768', 'RESP-1024', 'RESP-1280', 'RESP-1440', 'RESP-1920', 'RESP-2560']],
  ['REQ-34-01', '§34', 'Достъпност (axe-core, WCAG 2.2 AA – без критични/сериозни)', ['A11Y-editor', 'A11Y-trash', 'A11Y-recipes', 'A11Y-dashboard', 'A11Y-library']],
  ['REQ-36-01', '§36', 'Права по роли (собственик, админ, редактор, преводач, модератор, наблюдател, без вход)', ['RBAC-admin', 'RBAC-editor', 'RBAC-translator', 'RBAC-moderator', 'RBAC-viewer', 'RBAC-anon']],
  ['REQ-37-01', '§37', 'Сигурност: CSRF, обход на пътя, XSS', ['SEC-001', 'SEC-002', 'SEC-003']],
  ['REQ-38-01', '§38', 'Журнал на действията със снимки', ['AUDIT-001']],
  ['REQ-39-01', '§39', 'Производителност (50 снимки, автоматичен запис, търсене)', ['PERF-001', 'PERF-002', 'PERF-003']],
  ['REQ-40-01', '§40', 'Предварителен преглед BG/EN в реда на галерията', ['PREV-001']],
  ['REQ-42-01', '§42', 'Резервно копие и възстановяване: ред, роли и снимки като преди', ['BACKUP-MUTATE', 'BACKUP-ORDER', 'BACKUP-ROLES', 'BACKUP-IMAGES']],
  ['REQ-43-01', '§43', 'Сценарий на собственика (44 стъпки) през видимия интерфейс', ['OWNER-UI', 'OWNER-INTEGRITY']],
  ['REQ-43-02', '§43', '60-стъпковият сценарий от v5 (автоматичните проверки на галерията, 3 повторения)', ['E2E-GALLERY']],
  ['REQ-47-01', '§47', 'Стейджинг: публикуване и публичните страници BG/EN с очаквания ред, заглавна и герой', ['OWNER-STAGING']],
  ['REQ-41-01', '§41', 'Целостта на данните след всички действия (валидатор, препратки, номера)', ['INTEGRITY-RECIPES', 'VALIDATE']],
];

const results = new Map();
for (const f of fs.readdirSync(dir).filter((x) => /^audit-(main|post)-run\d+\.json$/.test(x)).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const r of j.results) { const a = results.get(r.id) ?? []; a.push(r.status); results.set(r.id, a); }
}
// проверките на целостта (контейнерът на CMS) и валидаторът
for (const f of fs.readdirSync(dir).filter((x) => /^integrity-run\d+\.json$/.test(x))) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const push = (id, ok) => { const a = results.get(id) ?? []; a.push(ok ? 'PASS' : 'FAIL'); results.set(id, a); };
  push('INTEGRITY-ORIGINALS', j.originals.changed.length === 0);
  push('INTEGRITY-RECIPES', j.problems.length === 0);
  push('INTEGRITY-EN', !Object.values(j.recipes).some((x) => x.en && ('keysMatch' in x.en ? !x.en.keysMatch || !x.en.orderMatch : x.en.extraInEn.length || !x.en.orderMatch)));
}
for (const f of fs.readdirSync(dir).filter((x) => /^validate-run\d+\.txt$/.test(x))) {
  const t = fs.readFileSync(path.join(dir, f), 'utf8'); const a = results.get('VALIDATE') ?? []; a.push(/грешки: 0/.test(t) ? 'PASS' : 'FAIL'); results.set('VALIDATE', a);
}
// по избор: папка от run-v5-staging.sh (сценарий на собственика §43, стейджинг §47, резервно копие §42)
const stage = process.argv[4];
if (stage && fs.existsSync(stage)) {
  const push = (id, st) => { const a = results.get(id) ?? []; a.push(st); results.set(id, a); };
  for (const ph of ['owner1', 'owner2']) {
    const f = path.join(stage, `owner-${ph}.json`); if (!fs.existsSync(f)) continue;
    for (const s of JSON.parse(fs.readFileSync(f, 'utf8'))) push(s.step >= 36 && s.step <= 40 ? 'OWNER-STAGING' : 'OWNER-UI', s.status);
  }
  for (const ph of ['mutate', 'verify']) {
    const f = path.join(stage, `staging-${ph}.json`); if (!fs.existsSync(f)) continue;
    for (const s of JSON.parse(fs.readFileSync(f, 'utf8'))) push(s.id, s.status);
  }
  const oi = path.join(stage, 'owner-integrity.json');
  if (fs.existsSync(oi)) { const j = JSON.parse(fs.readFileSync(oi, 'utf8')); push('OWNER-INTEGRITY', j.originals.changed.length === 0 && j.problems.length === 0 ? 'PASS' : 'FAIL'); }
}
// автоматичните браузърни проверки на галерията (e2e-v5-gallery.mjs, 3 повторения)
for (let k = 1; k <= 3; k++) {
  const f = `docs/admin/v5/evidence/v5-gallery-run${k}.json`; if (!fs.existsSync(f)) continue;
  const j = JSON.parse(fs.readFileSync(f, 'utf8')); const list = j.results ?? j; const a = results.get('E2E-GALLERY') ?? [];
  a.push(Array.isArray(list) && list.length && list.every((x) => x.ok ?? x.status === 'PASS') ? 'PASS' : 'FAIL'); results.set('E2E-GALLERY', a);
}
const statusOf = (tests) => {
  const all = tests.flatMap((t) => results.get(t) ?? []);
  if (!all.length) return 'NOT VERIFIED';
  const pass = all.filter((s) => s === 'PASS').length, fail = all.filter((s) => s === 'FAIL').length;
  if (fail === 0 && pass === all.length) return 'PASS';
  if (fail && pass) { const flaky = tests.some((t) => { const s = results.get(t) ?? []; return s.includes('PASS') && s.includes('FAIL'); }); return flaky ? 'FLAKY' : 'PARTIAL'; }
  if (fail) return 'FAIL';
  return all.includes('NOT IMPLEMENTED') ? 'NOT IMPLEMENTED' : all.includes('PARTIAL') ? 'PARTIAL' : 'NOT VERIFIED';
};
const rows = R.map(([id, sec, text, tests, manual, note]) => {
  const auto = tests.length ? statusOf(tests) : null;
  const status = manual && (!auto || auto === 'NOT VERIFIED' || manual === 'PARTIAL') ? manual : auto ?? 'NOT VERIFIED';
  return { id, section: sec, requirement: text, tests, results: Object.fromEntries(tests.map((t) => [t, results.get(t) ?? []])), status, note: note ?? '' };
});
const tally = rows.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {});
const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
fs.writeFileSync(outPrefix + '.json', JSON.stringify({ generatedAt: new Date().toISOString(), source: dir, tally, rows }, null, 1));
fs.writeFileSync(outPrefix + '.csv', ['id,section,requirement,tests,status,note', ...rows.map((r) => [r.id, r.section, r.requirement, r.tests.join(' '), r.status, r.note].map(q).join(','))].join('\n') + '\n');
fs.writeFileSync(outPrefix + '.md', `# Матрица на проследимост\n\nИзточник: \`${dir}\` · ${new Date().toISOString()}\n\nОбобщение: ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(' · ')}\n\n| ID | Раздел | Изискване | Проверки | Състояние | Бележка |\n|---|---|---|---|---|---|\n${rows.map((r) => `| ${r.id} | ${r.section} | ${r.requirement} | ${r.tests.map((t) => `${t} (${(r.results[t] ?? []).join('/') || '—'})`).join(', ')} | **${r.status}** | ${r.note} |`).join('\n')}\n`);
console.log(JSON.stringify(tally));
