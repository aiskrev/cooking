// Отчетите по области за одита на v5 – само от реалните резултати (без ръчно попълнени състояния).
//   node tools/qa/audit-reports.mjs <папка с финалните прогони> <начален audit-main-run1.json> <папка от стейджинга> <изходна папка>
// Пише по един .md за всяка област, FINAL-TEST-RESULTS.json и копира доказателствата (JSON/логове/снимки, без trace).
import fs from 'node:fs';
import path from 'node:path';

const [finalDir, initialFile, stageDir, outDir] = process.argv.slice(2);
const runs = fs.readdirSync(finalDir).filter((f) => /^audit-main-run\d+\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join(finalDir, f), 'utf8')).results);
const posts = fs.readdirSync(finalDir).filter((f) => /^audit-post-run\d+\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join(finalDir, f), 'utf8')).results);
const initial = new Map(JSON.parse(fs.readFileSync(initialFile, 'utf8')).results.map((r) => [r.id, r]));
const byId = new Map();
for (const [k, rs] of [...runs, ...posts.map((p) => p)].entries()) for (const r of rs) { const a = byId.get(r.id) ?? { desc: r.desc, s: [], d: [] }; a.s.push(r.status); a.d.push(r.detail); byId.set(r.id, a); }
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const table = (re) => {
  const ids = [...byId.keys()].filter((id) => re.test(id));
  const rows = ids.map((id) => { const x = byId.get(id); return `| ${id} | ${esc(x.desc)} | ${initial.get(id)?.status ?? '—'} | ${x.s.join(' / ')} | ${esc(x.d[0]).slice(0, 220)} |`; });
  const tally = ids.reduce((t, id) => { for (const s of byId.get(id).s) t[s] = (t[s] ?? 0) + 1; return t; }, {});
  return { ids, md: `| Проверка | Какво | Начално (08becd8) | Финално: повторения 1 / 2 / 3 | Подробности (повторение 1) |\n|---|---|---|---|---|\n${rows.join('\n')}\n\nОбщо изпълнения: ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(' · ')}`, tally };
};
const J = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const header = (title, how) => `# ${title}\n\nИзточник: финалният прогон (\`qa-output/admin-v5-audit/final\`, копие в \`evidence/final/\`) – 3 независими повторения, всяко от чисти тестови данни в изолиран Docker; истински Chromium (Playwright). „Начално“ е одитът преди поправките (\`evidence/initial/\`).\n\n${how}\n\n`;
const reports = [
  ['DRAG-AND-DROP-TEST-REPORT.md', 'Влачене и пускане – отчет', 'Мишка (за снимката, картата и дръжката), клавиатура (Alt+стрелки/Home/End), меню „Още“, групи, отмяна/връщане, автоматично превъртане в галерия с 50 снимки, докосване на телефон (CDP). Всяка проверка сравнява реда на екрана, на сървъра и номерацията.', /^(MOVE|MENU|UNDO|SEL|TOUCH)-/],
  ['DELETION-AND-RESTORATION-TEST-REPORT.md', 'Изтриване и възстановяване – отчет', 'Единично и групово изтриване, „Отмени“, кошче (връщане по местата, окончателно изтриване с потвърждение), зависимости (заглавна, герой, социална, стъпка), остарял раздел.', /^(DEL|DEP|BULK|TRASH)-|^TRASH-PAGE$/],
  ['CROSS-RECIPE-MOVEMENT-TEST-REPORT.md', 'Местене и копиране между рецепти – отчет', 'Позиция в целта, роли в източника и целта, BG/EN описания, конфликт на имена, грешна цел, прекъсната връзка, независимост на копията.', /^(XMOVE|XCOPY)-/],
  ['AUTOSAVE-AND-CONCURRENCY-REPORT.md', 'Автоматичен запис и едновременна редакция – отчет', 'Бавна мрежа, HTTP 500, без връзка, бързи поредни промени, навигация, изход/вход, изтекла сесия, два раздела, рестарт на CMS.', /^(AUTO|CONC|PERSIST|TRASH-RESTART)/],
  ['MEDIA-MANAGEMENT-TEST-REPORT.md', 'Управление на медията – отчет', 'Галерия, роли (заглавна, герой, социална), преглед на цял екран, качване (10 файла, невалидни, кирилица, пускане на файл), замяна, завъртане, изрязване, предварителен преглед BG/EN, журнал.', /^(NAV|GAL|ROLE|VIEW|UPL|REPL|EDIT|PREV|AUDIT)-/],
  ['RESPONSIVE-TEST-REPORT.md', 'Отзивчивост – отчет', '8 ширини (360–2560 px): без хоризонтално превъртане в редактора и кошчето, бутоните в картите ≥ 24 px, без изрязани карти; на телефон – докосване. Снимки: `evidence/final/audit-run1-resp-*.png`.', /^(RESP|TOUCH)-/],
  ['ACCESSIBILITY-AUDIT.md', 'Достъпност – отчет (axe-core, WCAG 2.2 AA)', 'axe-core (правилата wcag2a, wcag2aa, wcag21aa, wcag22aa) върху редактора, кошчето, списъка с рецепти, таблото и библиотеката. Критерий: без критични и сериозни нарушения. Подробностите (селектори, обяснение) са в `evidence/final/axe-run*-*.json`. Ръчно: всички действия в картата имат име (aria-label), клавиатурно местене, фокусът се връща след прегледа (VIEW-001), съобщения в aria-live.', /^A11Y-/],
  ['PERFORMANCE-AUDIT.md', 'Производителност – отчет', 'Малък синтетичен обем (8 рецепти, 50 снимки в една). Не е натоварващ тест; стойностите са от контейнер на работна машина, не от сървъра.', /^PERF-/],
];
fs.mkdirSync(outDir, { recursive: true });
const summary = {};
for (const [file, title, how, re] of reports) {
  const t = table(re); summary[file] = t.tally;
  let extra = '';
  if (file.startsWith('PERFORMANCE')) {
    const p = [1, 2, 3].map((k) => J(path.join(finalDir, `perf-run${k}.json`))).filter(Boolean); const a = [1, 2, 3].map((k) => J(path.join(finalDir, `perf-autosave-run${k}.json`))).filter(Boolean);
    extra = `\n\n## Измерено\n| Повторение | Галерия 50 снимки готова (ms) | Заявки за изображения | Пълни резолюции | DOM възли | Автоматичен запис p50 / p95 (ms) |\n|---|---|---|---|---|---|\n${p.map((x, i) => { const s = a[i]?.samplesMs ?? []; return `| ${i + 1} | ${x.galleryReadyMs} | ${x.imageRequests} | ${x.fullSize} | ${x.domNodes} | ${s[7] ?? '—'} / ${s[14] ?? '—'} |`; }).join('\n')}\n\nАвтоматичният запис включва умишленото изчакване от 450 ms (събира поредни промени в един запис).`;
  }
  if (file.startsWith('ACCESSIBILITY')) {
    const rows = []; for (const f of fs.readdirSync(finalDir).filter((x) => /^axe-run\d+-/.test(x)).sort()) { const v = J(path.join(finalDir, f)) ?? []; rows.push(`| ${f.replace('.json', '')} | ${v.length ? v.map((x) => `${x.id} (${x.impact}, ${x.n})`).join(', ') : 'няма нарушения'} |`); }
    extra = `\n\n## Нарушения по страници (всички нива)\n| Прогон и страница | Нарушения |\n|---|---|\n${rows.join('\n')}\n\nПоправено в одита: D-17 (непозволен aria-selected на картите и структурата на списъка) и контрастът на натиснатия бутон „Заглавна“ (4.01 → ≈ 6:1).`;
  }
  fs.writeFileSync(path.join(outDir, file), header(title, how) + t.md + extra + '\n');
}
// стейджинг, сценарий на собственика, резервно копие
const stage = {}; for (const f of ['owner-owner1.json', 'owner-owner2.json', 'staging-mutate.json', 'staging-verify.json', 'owner-integrity.json', 'staging-built.json', 'staging-expected.json']) stage[f] = J(path.join(stageDir, f));
const all = runs.flat().concat(posts.flat());
const count = (xs) => xs.reduce((t, r) => ((t[r.status] = (t[r.status] ?? 0) + 1), t), {});
const integ = [1, 2, 3].map((k) => J(path.join(finalDir, `integrity-run${k}.json`))).filter(Boolean);
const flaky = [...byId.entries()].filter(([, x]) => x.s.includes('PASS') && x.s.includes('FAIL')).map(([id]) => id);
const out = {
  generatedAt: new Date().toISOString(),
  audit: { runs: runs.length, perRun: runs.map(count), post: posts.map(count), executed: all.length, totals: count(all), flaky, failing: [...byId.entries()].filter(([, x]) => x.s.every((s) => s === 'FAIL')).map(([id]) => id) },
  integrity: integ.map((j) => ({ ok: j.ok, originals: j.originals, problems: j.problems, warnings: j.warnings })),
  owner: { owner1: stage['owner-owner1.json'] && count(stage['owner-owner1.json']), owner2: stage['owner-owner2.json'] && count(stage['owner-owner2.json']), failed: [...(stage['owner-owner1.json'] ?? []), ...(stage['owner-owner2.json'] ?? [])].filter((s) => s.status !== 'PASS').map((s) => ({ step: s.step, status: s.status, detail: s.detail })) },
  backup: [...(stage['staging-mutate.json'] ?? []), ...(stage['staging-verify.json'] ?? [])],
  stagingIntegrity: stage['owner-integrity.json'] ? { ok: stage['owner-integrity.json'].ok, originals: stage['owner-integrity.json'].originals, problems: stage['owner-integrity.json'].problems } : null,
  areaReports: summary,
};
fs.writeFileSync(path.join(outDir, 'FINAL-TEST-RESULTS.json'), JSON.stringify(out, null, 1));
// доказателства (без trace – съдържа бисквитката на тестовата сесия)
const ev = path.join(outDir, 'evidence', 'final'); fs.mkdirSync(ev, { recursive: true });
for (const f of fs.readdirSync(finalDir)) if (/\.(json|log|txt)$/.test(f) || /-(fail-[\w-]+|resp-(360|1440|2560)|0\d-[\w-]+)\.png$/.test(f)) fs.copyFileSync(path.join(finalDir, f), path.join(ev, f));
const evs = path.join(outDir, 'evidence', 'staging'); fs.mkdirSync(evs, { recursive: true });
for (const f of fs.readdirSync(stageDir)) if (/\.(json|log|txt)$/.test(f) || /\.png$/.test(f)) fs.copyFileSync(path.join(stageDir, f), path.join(evs, f));
if (fs.existsSync(path.join(stageDir, 'logs'))) for (const f of fs.readdirSync(path.join(stageDir, 'logs'))) fs.copyFileSync(path.join(stageDir, 'logs', f), path.join(evs, 'publish-' + f));
console.log(JSON.stringify(out.audit.totals), 'flaky', flaky.join(',') || '—');
