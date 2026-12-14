// Резервно копие и проверка (спецификация §35). Копието е папка с: cms.sqlite (съгласуван снимков от SQLite), secret.key,
// по избор originals/ и content/ (рецепти, превод, таксономия, регистри на кухни/категории, снимки), и manifest.json със SHA-256 на всеки файл.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, base, out); else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

export function createBackup(ctx, { withOriginals = false, withContent = false, stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) } = {}) {
  const dir = path.join(ctx.paths.backups, stamp);
  fs.mkdirSync(dir, { recursive: true });
  ctx.db.snapshot(path.join(dir, 'cms.sqlite'));
  fs.copyFileSync(ctx.paths.secret, path.join(dir, 'secret.key'));
  fs.chmodSync(path.join(dir, 'secret.key'), 0o600);
  if (withOriginals && fs.existsSync(ctx.paths.originals)) fs.cpSync(ctx.paths.originals, path.join(dir, 'originals'), { recursive: true });
  if (withContent) fs.cpSync(ctx.config.contentDir, path.join(dir, 'content'), { recursive: true });
  // Кошчето (изтрити рецепти и снимки) е част от възстановимото съдържание: без него възстановяването губи „изтритите, но възстановими“.
  if (withContent && fs.existsSync(ctx.paths.trash)) fs.cpSync(ctx.paths.trash, path.join(dir, 'trash'), { recursive: true });
  const files = walk(dir).filter((f) => f !== 'manifest.json' && f !== 'secret.key');
  const manifest = { version: 1, createdAt: new Date().toISOString(), withOriginals, withContent, files: Object.fromEntries(files.map((f) => [f, { sha256: sha(path.join(dir, f)), bytes: fs.statSync(path.join(dir, f)).size }])) };
  if (withContent) manifest.recipes = fs.readdirSync(path.join(dir, 'content'), { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, 'content', e.name, 'index.md'))).length;
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 1));
  return { dir, manifest };
}

/** Проверка на цялост: всеки файл от манифеста съществува и има същия SHA-256; SQLite минава integrity_check и foreign_key_check. */
export function verifyBackup(dir) {
  const problems = [];
  const mf = path.join(dir, 'manifest.json');
  if (!fs.existsSync(mf)) return { ok: false, problems: ['липсва manifest.json (копие от по-стара версия – цялостта не може да се провери по файлове)'] };
  const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  for (const [f, info] of Object.entries(m.files)) {
    const p = path.join(dir, f);
    if (!fs.existsSync(p)) { problems.push(`липсва: ${f}`); continue; }
    if (sha(p) !== info.sha256) problems.push(`променен/повреден: ${f}`);
  }
  try {
    const db = new DatabaseSync(path.join(dir, 'cms.sqlite'), { readOnly: true });
    const ic = db.prepare('PRAGMA integrity_check').all();
    if (!(ic.length === 1 && Object.values(ic[0])[0] === 'ok')) problems.push('SQLite integrity_check не е „ok“');
    if (db.prepare('PRAGMA foreign_key_check').all().length) problems.push('SQLite foreign_key_check намери нарушения');
    db.close();
  } catch (e) { problems.push('базата не може да се отвори: ' + String(e.message).slice(0, 80)); }
  return { ok: problems.length === 0, problems, manifest: m };
}

/** Връща рецептите/превода/таксономията от копието. Първо прави препоръчителното „възстановително копие“ на сегашното съдържание. */
export function restoreContent(ctx, dir, { recoveryStamp = 'recovery-' + Date.now() } = {}) {
  const v = verifyBackup(dir);
  if (!v.ok) throw new Error('Копието не е цяло: ' + v.problems.join('; '));
  if (!v.manifest.withContent) throw new Error('Копието не съдържа рецептите (направете го с --with-content).');
  const rec = path.join(ctx.paths.backups, recoveryStamp);
  fs.mkdirSync(rec, { recursive: true });
  fs.cpSync(ctx.config.contentDir, path.join(rec, 'content'), { recursive: true });
  for (const e of fs.readdirSync(ctx.config.contentDir)) fs.rmSync(path.join(ctx.config.contentDir, e), { recursive: true, force: true });
  fs.cpSync(path.join(dir, 'content'), ctx.config.contentDir, { recursive: true });
  // Кошчето се допълва (без да трие по-нови записи); по-старите копия нямат папка trash/.
  if (fs.existsSync(path.join(dir, 'trash'))) fs.cpSync(path.join(dir, 'trash'), ctx.paths.trash, { recursive: true });
  return { recovery: rec };
}

export const BACKUP_NAME_RE = /^(\d{14}|recovery-\d+)$/;
const sizeOf = (d) => { let n = 0; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); n += e.isDirectory() ? sizeOf(p) : fs.statSync(p).size; } return n; };

/** Копията в папката за копия: пълни (папка с манифест), възстановителни и по-стари файлове .sqlite. Най-новите първи. */
export function listBackups(ctx) {
  if (!fs.existsSync(ctx.paths.backups)) return [];
  const out = [];
  for (const e of fs.readdirSync(ctx.paths.backups, { withFileTypes: true })) {
    const p = path.join(ctx.paths.backups, e.name);
    const st = fs.statSync(p);
    if (e.isDirectory() && BACKUP_NAME_RE.test(e.name)) {
      let m = null;
      try { m = JSON.parse(fs.readFileSync(path.join(p, 'manifest.json'), 'utf8')); } catch { /* по-старо копие без манифест */ }
      out.push({ name: e.name, kind: e.name.startsWith('recovery-') ? 'recovery' : 'full', at: m?.createdAt ? Date.parse(m.createdAt) : st.mtimeMs, bytes: sizeOf(p), withContent: !!m?.withContent, withOriginals: !!m?.withOriginals, recipes: m?.recipes ?? null, manifest: !!m });
    } else if (e.isFile() && e.name.endsWith('.sqlite')) out.push({ name: e.name, kind: 'db-only', at: st.mtimeMs, bytes: st.size, withContent: false, withOriginals: false, recipes: null, manifest: false });
  }
  return out.sort((a, b) => b.at - a.at);
}
