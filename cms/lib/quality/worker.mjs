// Отделен процес за една проверка: чете рецептите и включената версия на сайта и записва резултата в quality.sqlite.
// Няма достъп до основната база, пароли и ключове; върви с най-нисък приоритет, за да не бави администрацията.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openCache, runQuality, saveCache } from '../../../scripts/quality/core.mjs';
import { cacheFile, finish, getRun, lastGood, openQuality, saveResult } from './store.mjs';

const { DATA_DIR, CONTENT_DIR, RELEASES_DIR, APP_DIR } = process.env, id = Number(process.argv[2]);
try { os.setPriority(os.constants.priority.PRIORITY_LOW); } catch { /* без право – върви с обичайния */ }
const q = openQuality(DATA_DIR), run = getRun(q, id), ac = new AbortController(), stop = () => ac.abort();
if (!run || run.status !== 'running') process.exit(2);
process.on('SIGTERM', stop); process.on('SIGINT', stop); process.on('disconnect', stop); // администрацията е спряла – проверката не остава сама
const beat = setInterval(() => { try { q.run('UPDATE quality_runs SET heartbeat_at = ? WHERE id = ?', Date.now(), id); if (q.get('SELECT cancel_requested AS c FROM quality_runs WHERE id = ?', id)?.c) stop(); } catch { /* базата е заета – следващият път */ } }, 2000); beat.unref();

let distDir = null, releaseId = null;
// истинската папка, а не връзката „current“: ако междувременно се включи друга версия, проверката остава върху една
try { distDir = fs.realpathSync(path.join(RELEASES_DIR, 'current')); releaseId = path.basename(distDir); } catch { /* още няма публикувана версия */ }
let last = 0;
const onProgress = (p) => { if (Date.now() - last < 400 && p.done) return; last = Date.now(); q.run("UPDATE quality_runs SET stage = ?, step = ?, steps = ?, done = ?, total = ?, heartbeat_at = ? WHERE id = ? AND cancel_requested = 0", p.stage, p.step, p.steps, p.done, p.total, last, id); };
let code = 0;
try {
  const cache = cacheFile(DATA_DIR), result = await runQuality({ contentDir: CONTENT_DIR, distDir, appDir: APP_DIR, modules: run.modules, deep: !!run.deep, mode: run.mode, cache: run.mode === 'changed' ? openCache(cache) : null, signal: ac.signal, onProgress, threads: 2, env: run.input, previousMetrics: lastGood(q, id)?.metrics });
  if (saveResult(q, id, result, { releaseId })) saveCache(cache, result.cache); else finish(q, id, 'cancelled');
} catch (e) {
  if (ac.signal.aborted) finish(q, id, 'cancelled'); else { code = 1; console.error(`[quality] ${e?.stack ?? e}`); finish(q, id, 'failed', { error: String(e?.message ?? e).slice(0, 300) }); }
}
clearInterval(beat); q.close(); process.exit(code);
