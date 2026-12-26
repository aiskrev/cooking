// Проверка на качеството от командния ред и в CI. Същото ядро като „Контрол на качеството“ в администрацията; само чете.
//   node scripts/quality/cli.mjs [run] [--content src/content/recipes] [--dist dist] [--modules recipes,seo] [--deep] [--changed --cache .quality-cache.json]
//        [--baseline scripts/quality/baseline.json] [--write-baseline] [--json f] [--csv f] [--fail-on new-error|new|error|never] [--limit 20] [--threads 4]
//   node scripts/quality/cli.mjs live --base https://… [--max 30] [--json f] [--fail-on never]      извадка от работещ сайт, само GET
//   node scripts/quality/cli.mjs list                                             какво се проверява
import fs from 'node:fs';
import path from 'node:path';
import { againstBaseline, listChecks, loadChecks, makeBaseline, openCache, runQuality, saveCache } from './core.mjs';
import { CERTAINTY, MODULES, SEVERITIES } from './issue.mjs';
import { toCsv, toJson } from './export.mjs';

const args = process.argv.slice(2), cmd = args[0] && !args[0].startsWith('--') ? args.shift() : 'run';
const VALUED = ['content', 'dist', 'modules', 'cache', 'baseline', 'json', 'csv', 'fail-on', 'limit', 'threads', 'base', 'max'], FLAGS = ['deep', 'changed', 'write-baseline', 'quiet'], o = {};
const usage = (m) => { console.error(m); process.exit(2); };
for (let i = 0; i < args.length; i++) { const k = args[i].replace(/^--/, ''); if (FLAGS.includes(k)) o[k] = true; else if (VALUED.includes(k) && args[i + 1] !== undefined) o[k] = args[++i]; else usage(`Непознат аргумент: ${args[i]}`); }
const appDir = path.resolve(import.meta.dirname, '../..'), write = (f, s) => { fs.mkdirSync(path.dirname(path.resolve(f)), { recursive: true }); fs.writeFileSync(f, s); };
const line = (i) => `${SEVERITIES[i.severity]} · ${CERTAINTY[i.certainty]} · ${MODULES[i.module]} · ${i.slug || i.url || '–'}${i.lang ? ` [${i.lang}]` : ''}\n    ${i.cause}\n    доказателство: ${i.evidence}\n    ключ: ${i.key}`;

if (cmd === 'list') { await loadChecks(); for (const c of listChecks()) console.log(`${c.id.padEnd(24)} ${MODULES[c.module].padEnd(16)} ${c.title}${c.deep ? ' (само с --deep)' : ''}`); process.exit(0); }
if (cmd === 'live') {
  if (!/^https?:\/\//.test(o.base ?? '')) usage('Нужен е --base https://…');
  const [{ checkLive }, { loadRoutes }] = await Promise.all([import('./seo/live.mjs'), import('./seo/classify.mjs')]);
  const r = await checkLive({ base: o.base, routes: loadRoutes(appDir), max: Number(o.max) || undefined });
  for (const x of r.rows) console.log(`${String(x.status).padStart(3)}  ${x.url}  ${x.note}`);
  if (o.json) write(o.json, toJson(r));
  for (const i of r.issues) console.log(line(i));
  console.log(`\nИзвадка: ${r.requests} адреса, отклонения: ${r.issues.length}. ${r.note}`);
  process.exit(o['fail-on'] !== 'never' && r.issues.some((i) => i.severity === 'error') ? 1 : 0);
}
if (cmd !== 'run') usage(`Непозната команда: ${cmd}`);

const failOn = o['fail-on'] ?? 'new-error'; if (!['new-error', 'new', 'error', 'never'].includes(failOn)) usage(`--fail-on: ${failOn}`);
const contentDir = o.content === '-' ? null : path.resolve(o.content ?? path.join(appDir, 'src/content/recipes')), distDir = path.resolve(o.dist ?? path.join(appDir, 'dist')), baseFile = o.baseline ?? path.join(import.meta.dirname, 'baseline.json');
const ac = new AbortController(); process.once('SIGINT', () => ac.abort()); process.once('SIGTERM', () => ac.abort());
let stage = '';
const result = await runQuality({
  contentDir, distDir, appDir, deep: !!o.deep, mode: o.changed ? 'changed' : 'full', cache: o.cache ? openCache(o.cache) : null, signal: ac.signal, threads: Number(o.threads) || undefined,
  modules: o.modules ? o.modules.split(',').filter(Boolean) : undefined,
  onProgress: ({ stage: s, step, steps }) => { if (!o.quiet && s !== stage) { stage = s; console.error(`[${step}/${steps}] ${s}`); } },
}).catch((e) => { if (ac.signal.aborted) { console.error('Прекратено.'); process.exit(130); } usage(e.message); });
if (o.cache) saveCache(o.cache, result.cache);
const known = openCache(baseFile), diff = againstBaseline(result, known);
const state = new Map(diff.fresh.map((i) => [i.key, 'ново']));
const rows = result.issues.map((i) => ({ ...i, state: state.get(i.key) ?? 'познато' }));
if (o.json) { const { cache, ...r } = result; write(o.json, toJson({ ...r, issues: rows, gone: diff.gone })); }
if (o.csv) write(o.csv, toCsv(rows));

for (const c of result.coverage) console.log(`${c.status === 'ran' ? '✓' : c.status === 'failed' ? '✗' : '–'} ${MODULES[c.module]}: ${c.title} – ${c.status === 'ran' ? `проверени ${c.checked}, намерени ${c.issues}` : c.status === 'failed' ? `не завърши: ${c.reason}` : `пропуснато: ${c.reason}`}${c.status === 'ran' && c.reason ? ` (${c.reason})` : ''} (${c.ms} ms)`);
const limit = o.limit === undefined ? 20 : Number(o.limit), shown = diff.fresh.slice(0, limit);
if (shown.length) console.log(`\nНови отклонения:\n${shown.map(line).join('\n')}${diff.fresh.length > shown.length ? `\n… и още ${diff.fresh.length - shown.length} (--json или --csv за всички)` : ''}`);
const s = result.summary;
console.log(`\nОбщо ${s.total}: грешки ${s.severity.error ?? 0}, предупреждения ${s.severity.warning ?? 0}, за сведение ${s.severity.info ?? 0}; доказани ${s.certainty.proven ?? 0}, съмнения ${s.certainty.suspect ?? 0}.`);
console.log(`Нови ${diff.fresh.length}, познати ${diff.known.length}, изчезнали ${diff.gone.length}${known ? ` (спрямо ${known.utc.slice(0, 10)})` : ' (няма базов файл – всичко е ново)'}. ${((result.finishedAt - result.startedAt) / 1000).toFixed(1)} s; прочетени наново: рецепти ${result.stats.recipesChecked}/${result.stats.recipes}, страници ${result.stats.pagesRead}/${result.stats.pages}.`);
if (o['write-baseline']) { write(baseFile, JSON.stringify(makeBaseline(result, known), null, 1) + '\n'); console.log(`Базовият файл е обновен: ${baseFile}`); }
const proven = (i) => i.severity === 'error' && i.certainty === 'proven';
const hit = o['write-baseline'] || failOn === 'never' ? [] : failOn === 'error' ? result.issues.filter(proven) : failOn === 'new' ? diff.fresh : diff.fresh.filter(proven);
if (result.failed.length) console.error(`Незавършени проверки: ${result.failed.join(', ')}`);
if (hit.length) console.error(`Спира (--fail-on ${failOn}): ${hit.length}`);
process.exit(hit.length || result.failed.length ? 1 : 0);
