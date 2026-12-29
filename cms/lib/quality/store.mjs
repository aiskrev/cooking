// Хранилище на „Контрол на качеството“: проверки, проблеми и сравнение. Отделна база (quality.sqlite), защото данните са производни.
import path from 'node:path';
import { openDb, migrate } from '../db.mjs';
import { MODULES, SEVERITIES, CERTAINTY, SEVERITY_ORDER } from '../../../scripts/quality/issue.mjs';

export const RUNS_KEPT = 30, STALE_MS = 90_000, RESOLVED_KEPT_MS = 180 * 86400e3;
export const dbFile = (dataDir) => path.join(dataDir, 'quality.sqlite');
export const cacheFile = (dataDir) => path.join(dataDir, 'quality-cache.json');
export function openQuality(dataDir) { const db = openDb(dbFile(dataDir)); migrate(db, path.join(import.meta.dirname, 'migrations')); return db; }

const J = (s, d = null) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };
const view = (r) => r && { ...r, modules: J(r.modules, []), summary: J(r.summary), coverage: J(r.coverage, []), metrics: J(r.metrics, {}), stats: J(r.stats, {}), input: J(r.input, {}) };
export const getRun = (q, id) => view(q.get('SELECT * FROM quality_runs WHERE id = ?', id));
export const listRuns = (q, n = RUNS_KEPT) => q.all('SELECT * FROM quality_runs ORDER BY id DESC LIMIT ?', n).map(view);
export const lastGood = (q, before = Number.MAX_SAFE_INTEGER) => view(q.get("SELECT * FROM quality_runs WHERE status = 'succeeded' AND id < ? ORDER BY id DESC LIMIT 1", before));
/** Работещата проверка; ако процесът ѝ е изчезнал без следа, се отбелязва като прекъсната */
export function activeRun(q, now = Date.now()) {
  const r = q.get("SELECT * FROM quality_runs WHERE status = 'running'"); if (!r) return null;
  if (now - r.heartbeat_at > STALE_MS) { finish(q, r.id, 'failed', { error: 'Прекъсната: процесът на проверката спря да отговаря.' }); return null; }
  return view(r);
}
export function createRun(q, { mode, deep, modules, by, input, now = Date.now() }) {
  if (activeRun(q, now)) return null;
  try { return q.run("INSERT INTO quality_runs (status, mode, deep, modules, started_at, started_by, heartbeat_at, input, stage) VALUES ('running', ?, ?, ?, ?, ?, ?, ?, 'старт')", mode, deep ? 1 : 0, JSON.stringify(modules), now, by, now, JSON.stringify(input ?? {})).id; }
  catch (e) { if (/UNIQUE/.test(e.message)) return null; throw e; } // друга заявка е успяла първа
}
/** Краят се записва веднъж: закъсняло „провали се“ не променя прекратена или успешна проверка */
export const finish = (q, id, status, { error = null, now = Date.now() } = {}) => q.run("UPDATE quality_runs SET status = ?, error = COALESCE(?, error), finished_at = ? WHERE id = ? AND status = 'running'", status, error, now, id).changes > 0;
export const requestCancel = (q, id) => q.run("UPDATE quality_runs SET cancel_requested = 1, stage = 'прекратяване' WHERE id = ? AND status = 'running'", id).changes > 0;

/** Резултатът влиза с една транзакция: или всичко, или нищо. Повторна находка обновява същия ред. */
export function saveResult(q, id, result, { releaseId = null, now = Date.now() } = {}) {
  return q.tx(() => {
    if (!q.get("SELECT 1 AS x FROM quality_runs WHERE id = ? AND status = 'running' AND cancel_requested = 0", id)) return false;
    for (const i of result.issues) {
      q.run(`INSERT INTO quality_issues (key, check_id, module, code, severity, certainty, lang, slug, url, cause, evidence, expected, actual, edit, first_seen, last_seen, first_run, last_run)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (key) DO UPDATE SET check_id = excluded.check_id, severity = excluded.severity, certainty = excluded.certainty, cause = excluded.cause, evidence = excluded.evidence, expected = excluded.expected, actual = excluded.actual, edit = excluded.edit,
          last_seen = excluded.last_seen, last_run = excluded.last_run, first_seen = CASE WHEN resolved_at IS NULL THEN first_seen ELSE excluded.first_seen END, first_run = CASE WHEN resolved_at IS NULL THEN first_run ELSE excluded.first_run END, resolved_at = NULL`,
      i.key, i.check, i.module, i.code, i.severity, i.certainty, i.lang, i.slug, i.url, i.cause, i.evidence, i.expected, i.actual, i.edit, now, now, id, id);
      q.run('INSERT INTO quality_run_issues (run_id, key) VALUES (?, ?)', id, i.key);
    }
    // решено е само това, чиято проверка наистина е минала сега; пропуснатите и незавършилите не затварят нищо
    for (const c of result.coverage) if (c.status === 'ran') q.run('UPDATE quality_issues SET resolved_at = ? WHERE check_id = ? AND last_run <> ? AND resolved_at IS NULL', now, c.id, id);
    q.run("UPDATE quality_runs SET status = 'succeeded', stage = 'готово', finished_at = ?, release_id = ?, summary = ?, coverage = ?, metrics = ?, stats = ?, mode = ? WHERE id = ?", now, releaseId, JSON.stringify(result.summary), JSON.stringify(result.coverage), JSON.stringify(result.metrics), JSON.stringify(result.stats), result.mode, id);
    const old = q.get('SELECT id FROM quality_runs ORDER BY id DESC LIMIT 1 OFFSET ?', RUNS_KEPT); if (old) q.run('DELETE FROM quality_runs WHERE id <= ?', old.id);
    q.run('DELETE FROM quality_issues WHERE resolved_at IS NOT NULL AND resolved_at < ?', now - RESOLVED_KEPT_MS);
    return true;
  });
}

const DAY = /^\d{4}-\d{2}-\d{2}$/, SLUG = /^[a-z0-9-]{1,120}$/;
/** Филтрите от адреса: непозната стойност се пренебрегва, нищо не влиза в SQL като текст */
export function readFilter(get) {
  const one = (k, set) => { const v = get(k) ?? ''; return Object.hasOwn(set, v) ? v : ''; }, day = (k) => { const v = get(k) ?? ''; return DAY.test(v) && !Number.isNaN(Date.parse(v)) ? v : ''; }, slug = (get('slug') ?? '').trim().toLowerCase();
  return { severity: one('severity', SEVERITIES), certainty: one('certainty', CERTAINTY), module: one('module', MODULES), lang: one('lang', { bg: 1, en: 1 }), state: one('state', STATES) || 'open', slug: SLUG.test(slug) ? slug : '', from: day('from'), to: day('to') };
}
export const STATES = { open: 'Отворени', new: 'Нови от последната проверка', resolved: 'Решени', all: 'Всички' };
// Денят е по българско време: началото му в UTC зависи от зимното и лятното часово време
const sofiaDay = (d, end) => { const t = Date.parse(`${d}T00:00:00Z`) + (end ? 86400e3 : 0), h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sofia', hour: '2-digit', hourCycle: 'h23' }).format(new Date(t))); return t - h * 3600e3; };
function where(q, f) {
  const w = [], p = [], add = (s, ...v) => { w.push(s); p.push(...v); };
  if (f.state === 'open' || f.state === 'new') add('resolved_at IS NULL'); if (f.state === 'resolved') add('resolved_at IS NOT NULL');
  if (f.state === 'new') add('first_run = ?', lastGood(q)?.id ?? -1);
  for (const k of ['severity', 'certainty', 'module', 'lang']) if (f[k]) add(`${k} = ?`, f[k]);
  if (f.slug) add('slug LIKE ?', `%${f.slug}%`);
  if (f.from) add('first_seen >= ?', sofiaDay(f.from)); if (f.to) add('first_seen < ?', sofiaDay(f.to, true));
  return { sql: w.length ? `WHERE ${w.join(' AND ')}` : '', p };
}
const RANK = `CASE severity ${SEVERITY_ORDER.map((s, i) => `WHEN '${s}' THEN ${i}`).join(' ')} ELSE 9 END`;
export function findIssues(q, f, { limit = 50, offset = 0 } = {}) {
  const { sql, p } = where(q, f);
  return { total: q.get(`SELECT count(*) AS n FROM quality_issues ${sql}`, ...p).n, rows: q.all(`SELECT * FROM quality_issues ${sql} ORDER BY ${RANK}, certainty, module, key LIMIT ? OFFSET ?`, ...p, limit, offset) };
}
export const counts = (q) => Object.fromEntries(['severity', 'certainty', 'module'].map((k) => [k, Object.fromEntries(q.all(`SELECT ${k} AS k, count(*) AS n FROM quality_issues WHERE resolved_at IS NULL GROUP BY ${k}`).map((r) => [r.k, r.n]))]));

/** Какво се е променило между две успешни проверки: само за проверките, минали и двата пъти */
export function compareRuns(q, a, b) {
  const A = getRun(q, a), B = getRun(q, b); if (!A || !B || A.status !== 'succeeded' || B.status !== 'succeeded') return null;
  const ran = (r) => new Set(r.coverage.filter((c) => c.status === 'ran').map((c) => c.id)), ra = ran(A), rb = ran(B), both = [...ra].filter((x) => rb.has(x)), only = (x, y) => q.all('SELECT i.* FROM quality_run_issues r JOIN quality_issues i ON i.key = r.key WHERE r.run_id = ? AND NOT EXISTS (SELECT 1 FROM quality_run_issues o WHERE o.run_id = ? AND o.key = r.key) ORDER BY i.module, i.key', x, y).filter((i) => both.includes(i.check_id));
  return { a: A, b: B, added: only(b, a), gone: only(a, b), notCompared: [...new Set([...ra, ...rb])].filter((x) => !both.includes(x)) };
}
