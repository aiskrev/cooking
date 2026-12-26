// Пускане и спиране на проверката в отделен процес. Една наведнъж; отстъпва на публикуването, защото и двете четат целия сайт.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { buildEnv, runningJob } from '../publish.mjs';
import { activeRun, createRun, finish, requestCancel } from './store.mjs';

const KILL_MS = 10_000;
/** Последните сглобявания за проверките „време за сглобяване“ и „последно публикуване“ – само числа и състояние */
const buildHistory = (ctx) => {
  const rows = ctx.db.all("SELECT status, started_at, finished_at, error, release_id FROM build_jobs WHERE status <> 'running' ORDER BY id DESC LIMIT 12");
  return { builds: rows.filter((r) => r.status === 'succeeded' && r.finished_at).map((r) => ({ seconds: Math.round((r.finished_at - r.started_at) / 1000) })), publish: rows[0] ? { ok: rows[0].status === 'succeeded', at: rows[0].finished_at ?? rows[0].started_at, error: (rows[0].error ?? '').slice(0, 200) } : null };
};

export function createRunner(ctx, q) {
  let child = null, childId = null, stopped = false;
  const cancel = (id, why) => {
    if (!requestCancel(q, id)) return false;
    if (child && childId === id) { const c = child; c.kill('SIGTERM'); setTimeout(() => { if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL'); }, KILL_MS).unref(); }
    if (why) q.run('UPDATE quality_runs SET error = ? WHERE id = ?', why, id);
    return true;
  };
  return {
    cancel,
    start({ mode, deep, modules, by }) {
      if (runningJob(ctx)) return { error: 'Тече публикуване на сайта. Пуснете проверката, когато приключи.' };
      const id = createRun(q, { mode, deep, modules, by, input: buildHistory(ctx) }); if (!id) return { error: 'Вече тече проверка.' };
      const env = buildEnv({ DATA_DIR: ctx.config.dataDir, CONTENT_DIR: ctx.config.contentDir, RELEASES_DIR: ctx.config.releasesDir, APP_DIR: ctx.config.appDir });
      const c = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', '--max-old-space-size=900', path.join(import.meta.dirname, 'worker.mjs'), String(id)], { cwd: ctx.config.appDir, env, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
      child = c; childId = id;
      const done = (error) => {
        if (stopped) return; // базата вече е затворена; при следващото пускане записът се отбелязва като прекъснат
        clearInterval(timer); if (child === c) { child = null; childId = null; } // следваща проверка може вече да е започнала
        const row = q.get('SELECT status, cancel_requested AS c FROM quality_runs WHERE id = ?', id); if (row?.status !== 'running') return;
        row.c ? finish(q, id, 'cancelled') : finish(q, id, 'failed', { error });
      };
      c.on('error', (e) => done(`Проверката не стартира: ${e.message}`)); c.on('exit', (code, sig) => done(`Процесът на проверката спря (${code ?? sig}).`));
      const timer = setInterval(() => { if (stopped) clearInterval(timer); else if (runningJob(ctx)) cancel(id, 'Спряна: започна публикуване на сайта.'); }, ctx.qualityWatchMs ?? 2000); timer.unref();
      return { id };
    },
    active: () => activeRun(q),
    /** За тестовете и при спиране на услугата */
    stop: () => { stopped = true; if (child) child.kill('SIGKILL'); },
  };
}
