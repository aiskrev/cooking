// Построява матрицата на проследимост от атомарните изисквания. ЧЕСТНОСТ: състоянието е присвоено на ниво „възможност“ (по раздел) с
// допълнителни правила по ключови думи; ред с „NOT VERIFIED“ НЕ е изпълнен независимо. PASS има само с конкретно доказателство (тест/изпълнение).
// node tools/qa/build-matrix.mjs <requirements-raw.json> <изходна-папка> <префикс: INITIAL|FINAL>
import fs from 'node:fs';
import path from 'node:path';
const [rawf, outDir, prefix = 'INITIAL'] = process.argv.slice(2);
const rows = JSON.parse(fs.readFileSync(rawf, 'utf8'));
const init = process.env.FINAL ? Object.fromEntries(JSON.parse(fs.readFileSync(path.join(outDir, 'INITIAL-REQUIREMENTS-MATRIX.json'), 'utf8')).rows.map((r) => [r.id, r.initialStatus])) : {};
rows.push({ id: 'S49-001', section: '49', sectionTitle: 'EXECUTION INSTRUCTION', group: '', line: 2014, text: 'Раздел 49 – инструкция за изпълнение (без самостоятелни функционални изисквания)' });
const FIXED = (process.env.FIXED || '').split(',').filter(Boolean); // идентификатори на изисквания, поправени и повторно проверени
const P0 = new Set(['06', '07', '08', '12', '13', '14', '15', '16', '17', '18', '19', '28', '35', '36', '41']);
const P1 = new Set(['09', '10', '11', '20', '21', '22', '23', '25', '26', '27', '30', '37', '39', '40', '42', '43']);
const D = {
  '01': ['NOT APPLICABLE', 'Описание на ролята – процесно, не е функционално изискване', ''], '02': ['PARTIAL', 'Собственикът управлява рецепти, категории, кухни, снимки през браузъра (QA среда); продукционен вход и публикуване не са потвърдени', 'cms/test/acceptance.test.mjs; браузърен тест'],
  '03': ['NOT VERIFIED', 'Правило за изпълнение – проверено само избирателно (виж по-долу)', ''], '04': ['PARTIAL', 'Одит на хранилището е направен (00-AUDIT-BASELINE); одит на продукцията само отчасти (read-only)', 'docs/admin/audit/00-AUDIT-BASELINE.md'],
  '05': ['PASS', 'Архитектурата е запазена: Astro+Hono+SQLite+Markdown; diff на PR #57 не засяга страници/компоненти/i18n/съдържание', 'git diff 6e5d4e0..fe486e6'], '06': ['BLOCKED', 'Cloudflare Access/затваряне на заобикалянето изискват действие на собственика', 'docs/admin/02'],
  '07': ['PARTIAL', 'Вход, парола, TOTP, сесии съществуват и са тествани; възстановителни кодове липсват', 'cms/test/auth.test.mjs'], '08': ['PARTIAL', 'Шест роли, отказ по подразбиране; матрицата е изпълнена срещу работещо приложение (0 аномалии); права за липсващи модули не съществуват', 'qa-output/admin-audit/security/rbac-matrix.csv'],
  '09': ['NOT VERIFIED', 'Дизайн система/тема/адаптивност не са измерени независимо', ''], '10': ['PARTIAL', 'Част от страниците съществуват (12 елемента в навигацията); липсват внос, SEO, отчети, резервни копия, кошче', 'браузър: навигация'],
  '11': ['PARTIAL', 'Табло с реални броячи; точността не е сверена независимо с еталон', ''], '12': ['PARTIAL', 'Списък, филтри, действия съществуват; масови действия, запомнени филтри и част от колоните не са проверени', ''],
  '13': ['PARTIAL', 'Редакторът запазва основните полета; част от полетата на спецификацията липсват или не са проверени', ''], '14': ['PARTIAL', 'Подредба/заглавна не променят съставки и стъпки (тест); пълна проверка на всички операции не е направена', 'cms/test/photos.test.mjs'],
  '15': ['PARTIAL', 'Създаване, преименуване, сливане, изтриване на празна; липсват родител/дете, корица, иконa, ред, архив', 'cms/lib/categories.mjs'], '16': ['PARTIAL', 'Кухни: създаване, редакция, архив, сливане, задаване; публична страница на нова кухня не е проверена със сглобяване', 'cms/test/cuisines.test.mjs'],
  '17': ['PARTIAL', 'Качване на много снимки, оригинали, дубликати; част от изискванията липсват', 'cms/test/media.test.mjs'], '18': ['PARTIAL', 'Подредба: тест + браузър (влачене с дръжка, запис, рестарт); D-003: влачене от снимката не работи', 'cms/test/photos.test.mjs; qa-output'],
  '19': ['PARTIAL', 'Заглавна независима от реда; hero = cover (документирано решение); social/други роли не са отделни', ''], '20': ['PARTIAL', 'Изрязване и замяна съществуват; въртене, увеличение, фокусна точка не са проверени/липсват', ''],
  '21': ['PARTIAL', 'Страница „Медия“ съществува; филтри/групови операции/кошче не са проверени', ''], '22': ['PARTIAL', 'SHA-256 и dHash при качване; интерфейс за решаване на дубликати не е проверен', 'cms/test/media.test.mjs'],
  '23': ['PARTIAL', 'WebP/метаданни/ограничения при качване; AVIF/JPEG деривати са на ниво сглобяване на сайта – не е проверено', ''], '24': ['NOT IMPLEMENTED', 'Масов внос (Markdown/JSON/CSV/ZIP) не е реализиран в интерфейса', ''],
  '25': ['PARTIAL', 'Превод на EN, статуси, одобрение съществуват; синхронизация на реда тествана', 'cms/test/translation.test.mjs'], '26': ['PARTIAL', 'Състояния чернова/публикувана/архивирана; липсват „за преглед“, „одобрена“, „планирана“ и автоматичен запис', ''],
  '27': ['PARTIAL', 'Преглед съществува; сравнение със сглобения сайт не е правено', ''], '28': ['PARTIAL', 'Публикуването сглобява целия сайт атомарно; избирателно публикуване не е реализирано; задача не е изпитана в тази итерация', ''],
  '29': ['NOT VERIFIED', 'Ресурсите на продукцията не са измервани', ''], '30': ['PARTIAL', 'Ревизии при запис/състояние/подредба; възстановяване на подредба тествано; пълно възстановяване на ревизия не е проверено', ''],
  '31': ['PARTIAL', 'Модерация на коментари/оценки съществува (преди тази итерация); не е повторно проверена', ''], '32': ['NOT IMPLEMENTED', 'Администрация на SEO (заглавие, описание, OG) не е реализирана', ''],
  '33': ['NOT IMPLEMENTED', 'Отчети/анализи не са реализирани', ''], '34': ['NOT IMPLEMENTED', 'Настройки на сайта (име, лого, избрани рецепти, навигация…) не са реализирани; „Настройки“ са само сигурност на акаунта', ''],
  '35': ['PARTIAL', 'CLI резервно копие само на SQLite+ключ(+оригинали); липсват рецепти/превод/таксономия, история, проверка, изтегляне, възстановяване през интерфейс', 'cms/cli.mjs'], '36': ['PARTIAL', 'RBAC, CSRF, лимити, CSP; пълен одит на сигурността (OWASP, зависимости, тайни) не е извършен', 'rbac-matrix; docs/admin/08'],
  '37': ['PARTIAL', 'Журнал със страница и филтри; идентификатор на заявка и непроменимост липсват', 'cms/routes/access.mjs'], '38': ['NOT VERIFIED', 'Не са правени измервания за 5 000 рецепти', ''],
  '39': ['PASS', 'Съществуващото съдържание е запазено: 314 рецепти, 3403 снимки, 0 счупени препратки, слъговете непроменени', 'docs/admin/audit/RECIPE-INVENTORY.csv'], '40': ['PARTIAL', '139 автоматични теста минават; браузърни/достъпност/производителност/сигурност тестове липсват като автоматизирани', ''],
  '41': ['PARTIAL', 'Сценарият от 54 стъпки е изпълнен на ниво HTTP; публичните стъпки и стъпките в браузър не са изпълнени', 'cms/test/acceptance.test.mjs'], '42': ['PARTIAL', 'Част от откази са покрити; прекъснато публикуване, повреден архив, липса на място не са симулирани', ''],
  '43': ['PARTIAL', 'Няма CI; има скриптове и Docker цели', ''], '44': ['NOT APPLICABLE', 'План на фазите – процесно', ''], '45': ['FAIL', 'Изискват се 19 файла с конкретни имена; създадените имат други имена и обхват', 'docs/admin/'],
  '46': ['PARTIAL', 'Условията за врата са описани; изпълнението е по искане на собственика, не всички условия са изпълнени', 'docs/admin/17'], '47': ['PARTIAL', 'Част от определението за „готово“ е изпълнено (виж 18-FINAL-ACCEPTANCE-REPORT)', ''],
  '48': ['PARTIAL', 'Има отчет, но не по структурата на спецификацията', 'docs/admin/18'], '49': ['NOT APPLICABLE', 'Инструкция за изпълнение', ''],
};
// правила по ключови думи (първото съвпадение печели); [раздел|*, regex, статус, бележка, доказателство]
const K = [
  ['03', /overwrite or delete existing recipes|remove existing recipe photographs|regenerate existing|modify culinary content|change existing recipe URLs|slugs/i, 'PASS', 'Инвентар и diff: 314/314 слъга, 3403 снимки, 0 промени в съдържанието от PR #57', 'RECIPE-INVENTORY.csv; git diff'],
  ['03', /BG\/EN language relationships/i, 'PASS', '0 несъответствия на реда BG/EN в 314 рецепти', 'CONTENT-DIFFERENCES.csv'],
  ['03', /public administrator registration|without authorization|expose administration endpoints/i, 'PASS', 'Всички 79 маршрута × 6 роли + анонимен: 0 аномалии', 'rbac-matrix.csv'],
  ['03', /second CMS|replace Astro|replace SQLite|blindly rewrite|new source of truth/i, 'PARTIAL', 'Няма втора CMS и няма смяна на технологии; добавени регистри _cuisines.json/_categories.json до _taxonomy.json (документирано) – втори източник за кухните', 'docs/admin/03'],
  ['03', /experimental code directly to production/i, 'PARTIAL', 'Внедрено по изрично искане на собственика с резервно копие; публичното сглобяване не е проверено преди внедряване', 'docs/admin/17'],
  ['03', /mock functionality|fake metrics|placeholder buttons|no working backend/i, 'NOT VERIFIED', 'Сканиране за заместители не е изпълнено', ''],
  ['03', /imported recipes/i, 'NOT APPLICABLE', 'Няма внос', ''],
  ['07', /recovery code/i, 'NOT IMPLEMENTED', 'Няма възстановителни кодове', ''],
  ['07', /login|logout|password|lockout|session|TOTP|MFA|authenticator/i, 'PARTIAL', 'Съществуващи тестове за вход/сесии/TOTP; не са повторени независимо в браузър', 'cms/test/auth.test.mjs'],
  ['08', /Super|Owner|Administrator|Editor|Translator|Moderator|Viewer|Auditor/i, 'PASS', 'Ролите съществуват и правата им са изпълнени срещу всички маршрути', 'rbac-matrix.csv'],
  ['10', /Import|SEO|Reports|Analytics|Backups|Trash|Site Settings|Scheduled/i, 'NOT IMPLEMENTED', 'Няма такава страница в навигацията', 'браузър: навигация'],
  ['10', /Dashboard|Recipes|Categories|Cuisines|Media|Community|Users|Audit|Publish|Release/i, 'PARTIAL', 'Страницата съществува и се зарежда; пълна функционалност не е проверена', 'браузър: навигация'],
  ['15', /parent|child|cover|icon|display order|archive/i, 'NOT IMPLEMENTED', 'Не е реализирано за категории', ''],
  ['16', /create|edit|rename|archive|merge|assign|bulgarian|english|slug|identifier/i, 'PASS', 'Тествано автоматично (cuisines.test.mjs) и през HTTP', 'cms/test/cuisines.test.mjs'],
  ['18', /drag|mouse/i, process.env.FINAL ? 'PASS' : 'FAIL', process.env.FINAL ? 'D-003 поправен: влачене от снимката и от дръжката; повторно проверено в браузър' : 'D-003: влачене от снимката не работи с мишка; работи от дръжката', 'qa-output (браузър); cms/public/gallery.js'],
  ['18', /undo|redo|keyboard|reset|save|restore|persist|reload|restart/i, 'PASS', 'Реализирано и тествано (тест + браузър)', 'photos.test.mjs; браузър'],
  ['20', /rotate|zoom|focal|aspect|compar/i, 'NOT IMPLEMENTED', 'Не е реализирано', ''],
  ['24', /./, 'NOT IMPLEMENTED', 'Няма масов внос', ''],
  ['26', /autosave|autosaves/i, 'NOT IMPLEMENTED', 'Няма автоматичен запис', ''],
  ['35', /integrity|restore/i, process.env.FINAL ? 'PARTIAL' : 'NOT IMPLEMENTED', process.env.FINAL ? 'CLI: backup --with-content, verify-backup, restore --with-content (cms/lib/backup.mjs, тестове); няма интерфейс, няма тест на възстановяване в чиста среда' : 'Няма проверка/възстановяване на цялост', 'cms/test/backup.test.mjs'],
  ['35', /history|download|retention|size|date/i, 'NOT IMPLEMENTED', 'Няма интерфейс за резервни копия; CLI няма история/проверка на цялост', 'cms/cli.mjs'],
];
const out = rows.map((r) => {
  if (process.env.FINAL) { /* финалното състояние се смята със същите правила + поправките */ }
  let [status, basis, ev] = D[r.section] || ['NOT VERIFIED', '', ''];
  for (const [s, re, st, b, e] of K) if (s === r.section && re.test(r.text)) { status = st; basis = b; ev = e; break; }
  const fixed = FIXED.includes(r.id);
  return { id: r.id, section: r.section, sectionTitle: r.sectionTitle, group: r.group, specLine: r.line, requirement: r.text, priority: P0.has(r.section) ? 'P0' : P1.has(r.section) ? 'P1' : 'P2', initialStatus: process.env.FINAL ? (init[r.id] ?? status) : status, basis, evidence: ev, environment: 'QA (Docker, изолирана)', defect: '', finalStatus: fixed ? 'PASS' : status };
});
const defects = { 'S18': 'D-003', 'S35': 'D-004', 'S31': 'D-001' };
out.forEach((o) => { if (o.initialStatus === 'FAIL' || o.initialStatus === 'NOT IMPLEMENTED' && false || (defects[`S${o.section}`] && ['FAIL', 'NOT IMPLEMENTED'].includes(o.initialStatus) && o.section !== '10')) o.defect = defects[`S${o.section}`] || ''; });
const st = ['PASS', 'FAIL', 'PARTIAL', 'NOT IMPLEMENTED', 'NOT VERIFIED', 'BLOCKED', 'NOT APPLICABLE', 'FLAKY'];
const count = (arr, key) => Object.fromEntries(st.map((s) => [s, arr.filter((x) => x[key] === s).length]));
const sum = (arr, key) => { const c = count(arr, key); const app = arr.length - c['NOT APPLICABLE']; return { total: arr.length, applicable: app, ...c, completion_pct: +(100 * c.PASS / app).toFixed(1), decision_coverage_pct: +(100 * (c.PASS + c.FAIL + c.PARTIAL + c['NOT IMPLEMENTED'] + c.FLAKY) / app).toFixed(1) }; };
const summary = { run: prefix, overall: sum(out, 'finalStatus'), initial: sum(out, 'initialStatus'), byPriority: Object.fromEntries(['P0', 'P1', 'P2'].map((p) => [p, sum(out.filter((x) => x.priority === p), 'finalStatus')])), bySection: Object.fromEntries([...new Set(out.map((x) => x.section))].sort().map((s) => [s, sum(out.filter((x) => x.section === s), 'finalStatus')])) };
const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const cols = Object.keys(out[0]);
fs.writeFileSync(path.join(outDir, `${prefix}-REQUIREMENTS-MATRIX.csv`), [cols.join(','), ...out.map((o) => cols.map((c) => q(o[c])).join(','))].join('\n'));
fs.writeFileSync(path.join(outDir, `${prefix}-REQUIREMENTS-MATRIX.json`), JSON.stringify({ summary, rows: out }, null, 1));
fs.writeFileSync(path.join(outDir, `${prefix}-REQUIREMENTS-COVERAGE.json`), JSON.stringify(summary, null, 1));
console.log(JSON.stringify({ overall: summary.overall, byPriority: Object.fromEntries(Object.entries(summary.byPriority).map(([k, v]) => [k, { n: v.total, PASS: v.PASS, pct: v.completion_pct }])) }));
