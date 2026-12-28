// Команден ред за администрацията. Пуска се в контейнера:
//   docker compose exec -it cms node --disable-warning=ExperimentalWarning cms/cli.mjs <команда>
// Команди: create-owner, reset-password, disable-mfa, backup, restore, build, status
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { createContext } from './lib/ctx.mjs';
import { config, paths } from './lib/config.mjs';
import { createOwner, hashPassword, validatePassword } from './lib/auth.mjs';
import { runDue } from './lib/workflow.mjs';
import { startBuild, registerExistingReleases, runningJob, currentReleaseId } from './lib/publish.mjs';

const [, , cmd, ...rest] = process.argv;
const opts = Object.fromEntries(rest.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const pos = rest.filter((a) => !a.startsWith('--'));

/** Парола: от променливата CMS_ADMIN_PASSWORD (за автоматизация) или скрито въвеждане. Никога не се отпечатва. */
async function askPassword(label) {
  if (process.env.CMS_ADMIN_PASSWORD) return process.env.CMS_ADMIN_PASSWORD;
  if (!process.stdin.isTTY) {
    const rl = readline.createInterface({ input: process.stdin });
    for await (const line of rl) { rl.close(); return line; }
    return '';
  }
  return new Promise((resolve) => {
    process.stdout.write(label);
    const stdin = process.stdin; let buf = '';
    stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8');
    stdin.on('data', function onData(ch) {
      for (const c of ch) {
        if (c === '\r' || c === '\n' || c === '\u0004') { stdin.setRawMode(false); stdin.pause(); stdin.off('data', onData); process.stdout.write('\n'); return resolve(buf); }
        if (c === '\u0003') process.exit(130);
        if (c === '\u007f' || c === '\b') buf = buf.slice(0, -1); else buf += c;
      }
    });
  });
}

// Тези команди не отварят сегашната база: възстановяването трябва да работи и когато тя е повредена.
const ctx = ['restore', 'verify-backup', 'offsite-assemble'].includes(cmd) ? { config, paths } : createContext();
const out = (s) => process.stdout.write(s + '\n');

try {
  switch (cmd) {
    case 'create-owner': {
      const email = opts.email;
      if (!email || email === true) throw new Error('Използване: create-owner --email=вие@пример.bg [--name="Име"]');
      const pw = await askPassword('Парола (поне 12 знака, не се показва): ');
      if (!process.env.CMS_ADMIN_PASSWORD && process.stdin.isTTY) {
        const again = await askPassword('Повторете паролата: ');
        if (again !== pw) throw new Error('Паролите не съвпадат.');
      }
      await createOwner(ctx, { email, name: opts.name === true ? '' : opts.name, password: pw });
      out(`Създаден е администратор ${String(email).toLowerCase()}. Вход: /admin/login`);
      break;
    }
    case 'reset-password': {
      const email = String(opts.email || '').toLowerCase();
      const u = ctx.db.get('SELECT * FROM admin_users WHERE email = ?', email);
      if (!u) throw new Error('Няма такъв администратор.');
      const pw = await askPassword('Нова парола: ');
      const bad = validatePassword(pw, email); if (bad) throw new Error(bad);
      ctx.db.run('UPDATE admin_users SET password_hash = ? WHERE id = ?', await hashPassword(pw), u.id);
      ctx.db.run('DELETE FROM admin_sessions WHERE user_id = ?', u.id);
      ctx.db.run('DELETE FROM login_attempts');
      ctx.audit('system', 'password.reset-cli', email);
      out('Паролата е сменена, всички сесии са прекратени, заключванията са изчистени.');
      break;
    }
    case 'disable-mfa': {
      const email = String(opts.email || '').toLowerCase();
      const u = ctx.db.get('SELECT * FROM admin_users WHERE email = ?', email);
      if (!u) throw new Error('Няма такъв администратор.');
      ctx.db.run('UPDATE admin_users SET totp_secret = NULL, totp_enabled = 0 WHERE id = ?', u.id);
      ctx.db.run('DELETE FROM recovery_codes WHERE user_id = ?', u.id);
      ctx.db.run('DELETE FROM admin_sessions WHERE user_id = ?', u.id);
      ctx.audit('system', 'mfa.disabled-cli', email);
      out('Двустепенната защита е изключена (възстановяване при загубено устройство).');
      break;
    }
    case 'backup': {
      const { createBackup, verifyBackup } = await import('./lib/backup.mjs');
      const { dir, manifest } = createBackup(ctx, { withOriginals: !!opts['with-originals'], withContent: !!opts['with-content'] });
      const chk = verifyBackup(dir);
      if (!chk.ok) throw new Error('Копието не мина проверката: ' + chk.problems.join('; '));
      out(opts['with-content'] ? `Съдържание: ${manifest.recipes} рецепти, ${Object.keys(manifest.files).length} файла (SHA-256 в manifest.json).` : 'Забележка: без --with-content копието НЕ съдържа рецептите, превода и таксономията.');
      ctx.audit('system', 'backup.cli', dir);
      out(`Резервно копие: ${dir}${opts['with-originals'] ? ' (с оригиналите на снимките)' : ''}. Съдържа тайния ключ – пазете го като парола.`);
      break;
    }
    case 'verify-backup': {
      const { verifyBackup } = await import('./lib/backup.mjs');
      const r = verifyBackup(pos[0] ?? '');
      out(r.ok ? 'Копието е цяло (манифест, SHA-256, integrity_check, foreign_key_check, secret.key).' : 'ПРОБЛЕМИ:\n- ' + r.problems.join('\n- '));
      process.exit(r.ok ? 0 : 1);
    }
    case 'restore': {
      const dir = pos[0];
      if (!dir || !fs.existsSync(path.join(dir, 'cms.sqlite'))) throw new Error('Използване: restore <папка-с-копие> (трябва да съдържа cms.sqlite).');
      if (!opts.force) throw new Error('Възстановяването заменя текущите оценки, коментари и потребители. Спрете услугата (docker compose stop cms) и добавете --force.');
      const { restoreContent, restoreDatabase } = await import('./lib/backup.mjs');
      for (const d of [ctx.config.dataDir, ctx.paths.backups]) fs.mkdirSync(d, { recursive: true });
      const recoveryStamp = 'recovery-' + Date.now();
      // първо рецептите: ако те се откажат (повредено или непълно копие), базата остава недокосната
      if (opts['with-content']) { const rr = restoreContent(ctx, dir, { recoveryStamp }); out('Рецептите са върнати; предишното им състояние е в ' + rr.recovery); }
      const r = restoreDatabase(ctx, dir, { recoveryStamp, allowNoManifest: !!opts['no-manifest'], allowNoKey: !!opts['no-key'] });
      if (!r.hasKey) out('ВНИМАНИЕ: ключът не е върнат от копието. Ако вторият фактор не работи, изключете го с disable-mfa и го настройте наново.');
      if (fs.existsSync(path.join(dir, 'originals'))) fs.cpSync(path.join(dir, 'originals'), ctx.paths.originals, { recursive: true });
      // личните снимки от дневника вървят с базата, която ги описва
      if (fs.existsSync(path.join(dir, 'diary'))) fs.cpSync(path.join(dir, 'diary'), ctx.paths.diary, { recursive: true });
      out('Възстановено. Предишната база е в ' + r.recovery + '. Стартирайте услугата: docker compose start cms');
      process.exit(0);
    }
    case 'offsite': {
      // Извиква се от infra/backup/recipes-backup на сървъра: подготовка, после изнасяне с tar и gpg, накрая --done
      const { createOffsite, offsiteDone } = await import('./lib/backup.mjs');
      if (opts.done) { offsiteDone(ctx); ctx.audit('system', 'backup.offsite'); out('Изнасянето е отбелязано.'); break; }
      const r = createOffsite(ctx);
      out(`Готово за изнасяне: ${r.recipes} рецепти, ${r.files} файла, от тях нови снимки: ${r.fresh}.`);
      break;
    }
    case 'offsite-assemble': {
      const { assembleOffsite } = await import('./lib/backup.mjs');
      if (pos.length !== 3) throw new Error('Използване: offsite-assemble <разпакован-дневен-пакет> <папка-с-пакетите-снимки> <празна-папка-за-копието>');
      const v = assembleOffsite(...pos);
      out(v.ok ? `Копието е сглобено и цяло: ${v.manifest.recipes} рецепти, ${Object.keys(v.manifest.files).length} файла.` : 'ПРОБЛЕМИ:\n- ' + v.problems.slice(0, 50).join('\n- '));
      process.exit(v.ok ? 0 : 1);
    }
    case 'build': {
      registerExistingReleases(ctx);
      const r = startBuild(ctx, null, { note: 'от командния ред' });
      if (r.error) throw new Error(r.error);
      out(`Сглобяване ${r.releaseId}… (журнал: ${ctx.paths.logs})`);
      while (runningJob(ctx)) await new Promise((res) => setTimeout(res, 3000));
      const job = ctx.db.get('SELECT * FROM build_jobs WHERE id = ?', r.jobId);
      out(job.status === 'succeeded' ? `Готово. Текуща версия: ${currentReleaseId(ctx)}` : `НЕУСПЕШНО: ${job.error}`);
      process.exit(job.status === 'succeeded' ? 0 : 1);
    }
    case 'unlock': {
      ctx.db.run('DELETE FROM login_attempts'); ctx.db.run('DELETE FROM rate_events');
      out('Заключванията при вход и ограниченията на честотата са изчистени.');
      break;
    }
    case 'purge-community': {
      // Изтрива оценки, коментари и отметки за една рецепта (напр. след тестове). Необратимо – само с --force.
      const slug = String(opts.slug || '');
      if (!slug || !opts.force) throw new Error('Използване: purge-community --slug=<адрес> --force (необратимо)');
      const n = { ratings: 0, comments: 0 };
      ctx.db.tx(() => {
        n.comments = ctx.db.run('DELETE FROM comments WHERE recipe_slug = ?', slug).changes;
        n.ratings = ctx.db.run('DELETE FROM ratings WHERE recipe_slug = ?', slug).changes;
        ctx.db.run('DELETE FROM cooked_marks WHERE recipe_slug = ?', slug);
        ctx.db.run('DELETE FROM cook_events WHERE recipe_slug = ?', slug);
        ctx.db.run("DELETE FROM blocked_actors WHERE reason = 'блокиран от модератор'");
      });
      ctx.audit('system', 'purge-community', slug, n);
      out(`Изтрити: ${n.ratings} оценки, ${n.comments} коментара за „${slug}“.`);
      break;
    }
    case 'set-role': {
      // Роля на профил на посетител: user | moderator | admin (първият администратор на общността се задава оттук)
      const email = String(opts.email || '').trim().toLowerCase();
      const role = String(opts.role || '');
      if (!email || !['user', 'moderator', 'admin'].includes(role)) throw new Error('Използване: set-role --email=… --role=user|moderator|admin');
      const u = ctx.db.get('SELECT id, role FROM users WHERE email = ?', email);
      if (!u) throw new Error('Няма профил с този имейл.');
      ctx.db.tx(() => {
        ctx.db.run('UPDATE users SET role = ?, updated_at = ? WHERE id = ?', role, Date.now(), u.id);
        ctx.db.run('DELETE FROM user_sessions WHERE user_id = ?', u.id); // новата роля важи от следващия вход
        ctx.db.run('DELETE FROM sync_devices WHERE user_id = ?', u.id);
      });
      ctx.audit('system', 'user.role', String(u.id), { from: u.role, to: role, via: 'cli' });
      out(`Ролята е „${role}“. Потребителят трябва да влезе отново.`);
      break;
    }
    case 'run-scheduled': {
      const r = runDue(ctx);
      out(`Публикувани: ${r.published.join(', ') || 'няма'}; върнати за преглед: ${r.returned.map((x) => x.slug + ' (' + x.why + ')').join('; ') || 'няма'}.`);
      break;
    }
    case 'status': {
      out(`Администратори: ${ctx.db.get('SELECT COUNT(*) n FROM admin_users').n}; профили: ${ctx.db.get('SELECT COUNT(*) n FROM users').n}; оценки: ${ctx.db.get('SELECT COUNT(*) n FROM ratings').n}; коментари: ${ctx.db.get('SELECT COUNT(*) n FROM comments').n}`);
      out(`Текуща версия на сайта: ${currentReleaseId(ctx) ?? 'няма'}`);
      // --check: изход 1, ако последното публикуване е неуспешно или виси (за самопроверката на сървъра, infra/monitor)
      const job = ctx.db.get('SELECT * FROM build_jobs ORDER BY id DESC LIMIT 1');
      const stuck = job?.status === 'running' && Date.now() - job.started_at > 3600e3;
      out(`Последно публикуване: ${!job ? 'няма' : stuck ? 'НЕ ПРИКЛЮЧВА повече от час' : { succeeded: 'успешно', failed: 'НЕУСПЕШНО', running: 'тече' }[job.status] ?? job.status}`);
      if (opts.check) { const bad = stuck || job?.status === 'failed' || !currentReleaseId(ctx); ctx.db.close(); process.exit(bad ? 1 : 0); }
      break;
    }
    default:
      out('Команди: create-owner --email=… [--name=…] | reset-password --email=… | disable-mfa --email=… | backup [--with-originals] | verify-backup <папка> | restore <папка> --force [--with-content] [--no-manifest] [--no-key] | offsite [--done] | offsite-assemble <данни> <снимки> <изход> | build | status [--check] | set-role --email=… --role=user|moderator|admin');
      process.exit(cmd ? 1 : 0);
  }
  ctx.db.close();
} catch (e) {
  console.error('ГРЕШКА: ' + e.message);
  process.exit(1);
}
