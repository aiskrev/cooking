// Резервно копие и проверка (спецификация §35). Копието е папка с: cms.sqlite (съгласуван снимков от SQLite), secret.key,
// по избор originals/ и content/ (рецепти, превод, таксономия, регистри на кухни/категории, снимки), и manifest.json със SHA-256 на всеки файл.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { decrypt, hmac, safeEq } from './crypto.mjs';

const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, base, out); else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

// Отпечатък на ключа в манифеста: показва дали secret.key е този на базата, без да издава нещо за него.
const keyCheck = (key) => hmac(key, 'backup-key-check');

export function createBackup(ctx, { withOriginals = false, withContent = false, stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) } = {}) {
  if (withContent) assertNotRestoring(ctx);
  const dir = path.join(ctx.paths.backups, stamp);
  fs.mkdirSync(dir, { recursive: true });
  ctx.db.snapshot(path.join(dir, 'cms.sqlite'));
  fs.copyFileSync(ctx.paths.secret, path.join(dir, 'secret.key'));
  fs.chmodSync(path.join(dir, 'secret.key'), 0o600);
  if (withOriginals && fs.existsSync(ctx.paths.originals)) fs.cpSync(ctx.paths.originals, path.join(dir, 'originals'), { recursive: true });
  if (withContent) fs.cpSync(ctx.config.contentDir, path.join(dir, 'content'), { recursive: true });
  // Личните снимки от дневника вървят с базата, която ги описва (иначе възстановяването губи снимките на хората).
  if (fs.existsSync(ctx.paths.diary) && fs.readdirSync(ctx.paths.diary).length) fs.cpSync(ctx.paths.diary, path.join(dir, 'diary'), { recursive: true });
  // Кошчето (изтрити рецепти и снимки) е част от възстановимото съдържание: без него възстановяването губи „изтритите, но възстановими“.
  if (withContent && fs.existsSync(ctx.paths.trash)) fs.cpSync(ctx.paths.trash, path.join(dir, 'trash'), { recursive: true });
  const files = walk(dir).filter((f) => f !== 'manifest.json' && f !== 'secret.key');
  const manifest = { version: 1, createdAt: new Date().toISOString(), withOriginals, withContent, secretCheck: keyCheck(ctx.secret), files: Object.fromEntries(files.map((f) => [f, { sha256: sha(path.join(dir, f)), bytes: fs.statSync(path.join(dir, f)).size }])) };
  if (withContent) manifest.recipes = fs.readdirSync(path.join(dir, 'content'), { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, 'content', e.name, 'index.md'))).length;
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 1));
  return { dir, manifest };
}

/**
 * Проверка на цялост: всеки файл от манифеста съществува и има същия SHA-256; SQLite минава integrity_check и foreign_key_check;
 * secret.key е ключът на тази база. needKey = false, когато ключът не трябва (връщат се само рецептите).
 */
export function verifyBackup(dir, { needKey = true } = {}) {
  const problems = [];
  const mf = path.join(dir, 'manifest.json');
  if (!fs.existsSync(mf)) return { ok: false, problems: ['липсва manifest.json (копие от по-стара версия – цялостта не може да се провери по файлове)'] };
  const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  for (const [f, info] of Object.entries(m.files)) {
    const p = path.join(dir, f);
    if (!fs.existsSync(p)) { problems.push(`липсва: ${f}`); continue; }
    if (sha(p) !== info.sha256) problems.push(`променен/повреден: ${f}`);
  }
  const db = checkDb(path.join(dir, 'cms.sqlite'));
  problems.push(...db);
  if (needKey) problems.push(...checkKey(dir, m, db.length === 0));
  return { ok: problems.length === 0, problems, manifest: m };
}

/** Без верния secret.key вторият фактор и кодовете за възстановяване в базата са неизползваеми. */
function checkKey(dir, manifest, dbOk) {
  const file = path.join(dir, 'secret.key');
  if (!fs.existsSync(file)) return ['липсва secret.key (без него вторият фактор на администраторите не работи)'];
  const key = fs.readFileSync(file);
  const wrong = ['secret.key не е ключът на тази база'];
  if (manifest.secretCheck) return safeEq(keyCheck(key), manifest.secretCheck) ? [] : wrong;
  // копия отпреди отпечатъка: пробва се с шифрования втори фактор, ако някой го е включил
  if (key.length !== 32) return wrong;
  if (!dbOk) return [];
  const db = new DatabaseSync(path.join(dir, 'cms.sqlite'), { readOnly: true });
  try {
    for (const u of db.prepare('SELECT totp_secret FROM admin_users WHERE totp_secret IS NOT NULL').all()) decrypt(key, u.totp_secret);
    return [];
  } catch { return wrong; } finally { db.close(); }
}

/** Проблемите в един файл с база; празен списък значи, че е цяла и е базата на администрацията. */
export function checkDb(file) {
  const problems = [];
  let db;
  try {
    db = new DatabaseSync(file, { readOnly: true });
    const ic = db.prepare('PRAGMA integrity_check').all();
    if (!(ic.length === 1 && Object.values(ic[0])[0] === 'ok')) problems.push('SQLite integrity_check не е „ok“');
    if (db.prepare('PRAGMA foreign_key_check').all().length) problems.push('SQLite foreign_key_check намери нарушения');
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'admin_users'").get()) problems.push('файлът не е база на администрацията');
  } catch (e) { problems.push('базата не може да се отвори: ' + String(e.message).slice(0, 80)); } finally { try { db?.close(); } catch { /* вече е затворена */ } }
  return problems;
}

/**
 * Връща базата и тайния ключ от копието (при спряна услуга). Нищо не се пипа, докато копието не е проверено и презаписано
 * до сегашната база; сегашните файлове се местят в backups/recovery-…, а при грешка се връщат на място.
 */
export function restoreDatabase({ paths }, dir, { recoveryStamp = 'recovery-' + Date.now(), allowNoManifest = false, allowNoKey = false } = {}) {
  const src = path.join(dir, 'cms.sqlite');
  // без манифест (стари копия и папките recovery-…) се проверява само базата, след като е копирана
  const problems = allowNoManifest && !fs.existsSync(path.join(dir, 'manifest.json')) ? [] : verifyBackup(dir, { needKey: !allowNoKey }).problems;
  if (problems.length) throw new Error('Копието не е цяло, нищо не е променено: ' + problems.join('; '));
  const staged = paths.db + '.restoring';
  const stagedKey = paths.secret + '.restoring';
  const hasKey = !allowNoKey && fs.existsSync(path.join(dir, 'secret.key')); // с allowNoKey остава сегашният ключ
  const rec = path.join(paths.backups, recoveryStamp);
  const moved = [];
  try {
    fs.copyFileSync(src, staged);
    if (fs.existsSync(src + '-wal')) fs.copyFileSync(src + '-wal', staged + '-wal'); // последните промени на база, която не е била затворена
    const db = new DatabaseSync(staged);
    db.exec('PRAGMA journal_mode = DELETE'); // слива WAL в основния файл
    // F19: след връщане номерата на промените тръгват отново; новата епоха кара всяко устройство да сравни всичко, вместо да пропусне промени
    if (db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'sync_state'").get()) db.exec('UPDATE sync_state SET epoch = lower(hex(randomblob(8)))');
    db.close();
    const bad = checkDb(staged);
    if (bad.length) throw new Error(bad.join('; '));
    if (hasKey) { fs.copyFileSync(path.join(dir, 'secret.key'), stagedKey); fs.chmodSync(stagedKey, 0o600); }
    fs.mkdirSync(rec, { recursive: true });
    const old = [paths.db, paths.db + '-wal', paths.db + '-shm', ...(hasKey ? [paths.secret] : [])];
    for (const f of old) if (fs.existsSync(f)) { const to = path.join(rec, path.basename(f)); fs.renameSync(f, to); moved.push([f, to]); }
    if (hasKey) fs.renameSync(stagedKey, paths.secret);
    fs.renameSync(staged, paths.db);
  } catch (e) {
    for (const [f, to] of moved) fs.renameSync(to, f);
    for (const f of [staged, stagedKey, staged + '-wal', staged + '-shm']) fs.rmSync(f, { force: true });
    throw new Error('Възстановяването спря, сегашната база е на мястото си: ' + e.message);
  }
  return { recovery: rec, hasKey };
}

const IMAGE_RE = /\.(webp|avif|jpe?g|png|gif|heic|tiff?)$/i;
const shaLines = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean) : []);

/**
 * Копие за изнасяне извън сървъра. Снимките почти не се менят, затова всеки файл се праща само веднъж (по SHA-256):
 *   offsite/stage/      базата, ключът, текстовете и manifest.json за ВСИЧКИ файлове – праща се всеки път;
 *   offsite/new-files   пътищата на снимките, които още не са изнасяни (за tar -T);
 *   offsite/new-sha     техните SHA-256 – влизат в offsite/known-sha чак след успешно изнасяне (offsiteDone).
 * Цялото копие се сглобява обратно с assembleOffsite().
 */
export function createOffsite(ctx) {
  assertNotRestoring(ctx);
  const root = path.join(ctx.config.dataDir, 'offsite');
  const stage = path.join(root, 'stage');
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true, mode: 0o700 });
  ctx.db.snapshot(path.join(stage, 'cms.sqlite'));
  fs.copyFileSync(ctx.paths.secret, path.join(stage, 'secret.key'));
  fs.chmodSync(path.join(stage, 'secret.key'), 0o600);
  const known = new Set(shaLines(path.join(root, 'known-sha')));
  const files = { 'cms.sqlite': { sha256: sha(path.join(stage, 'cms.sqlite')), bytes: fs.statSync(path.join(stage, 'cms.sqlite')).size } };
  const fresh = new Map();
  for (const [top, dir] of [['content', ctx.config.contentDir], ['trash', ctx.paths.trash], ['originals', ctx.paths.originals], ['diary', ctx.paths.diary]]) {
    if (!fs.existsSync(dir)) continue;
    for (const f of walk(dir)) {
      const src = path.join(dir, f);
      const to = path.join(stage, top, f);
      if (IMAGE_RE.test(f)) {
        const h = sha(src);
        files[`${top}/${f}`] = { sha256: h, bytes: fs.statSync(src).size };
        if (!known.has(h) && !fresh.has(h)) fresh.set(h, src);
      } else { // хешът е на копието, за да съвпада и ако файлът се промени междувременно
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(src, to);
        files[`${top}/${f}`] = { sha256: sha(to), bytes: fs.statSync(to).size };
      }
    }
  }
  const recipes = Object.keys(files).filter((f) => /^content\/[^/]+\/index\.md$/.test(f)).length;
  fs.writeFileSync(path.join(stage, 'manifest.json'), JSON.stringify({ version: 1, createdAt: new Date().toISOString(), withOriginals: fs.existsSync(ctx.paths.originals), withContent: true, recipes, secretCheck: keyCheck(ctx.secret), files }, null, 1));
  fs.writeFileSync(path.join(root, 'new-files'), [...fresh.values()].map((f) => f.replace(/^\//, '') + '\n').join(''));
  fs.writeFileSync(path.join(root, 'new-sha'), [...fresh.keys()].map((h) => h + '\n').join(''));
  return { root, recipes, files: Object.keys(files).length, fresh: fresh.size };
}

/** Изнасянето е успешно: новите снимки се водят изнесени, а работните файлове (с ключа) се изтриват. */
export function offsiteDone(ctx) {
  const root = path.join(ctx.config.dataDir, 'offsite');
  if (!fs.existsSync(path.join(root, 'new-sha'))) throw new Error('Няма започнато изнасяне.');
  fs.appendFileSync(path.join(root, 'known-sha'), fs.readFileSync(path.join(root, 'new-sha')));
  for (const f of ['new-sha', 'new-files', 'stage']) fs.rmSync(path.join(root, f), { recursive: true, force: true });
}

/**
 * Сглобява обикновено резервно копие от изнесените пакети: data – разпакованият дневен пакет, files – папка с разпакованите
 * пакети със снимки. Снимките се намират по SHA-256, а накрая минава пълната проверка.
 */
export function assembleOffsite(data, files, out) {
  if (fs.existsSync(out) && fs.readdirSync(out).length) throw new Error('Папката за копието трябва да е празна.');
  fs.cpSync(data, out, { recursive: true });
  const m = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
  const bySha = new Map(walk(files).map((f) => [sha(path.join(files, f)), path.join(files, f)]));
  for (const [f, info] of Object.entries(m.files)) {
    const to = path.join(out, f);
    if (path.relative(out, to).startsWith('..')) throw new Error('Недопустим път в манифеста: ' + f);
    if (fs.existsSync(to) || !bySha.has(info.sha256)) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(bySha.get(info.sha256), to);
  }
  return verifyBackup(out);
}

// Работната папка е вътре в папката с рецептите: само там преименуването е в същата файлова система (на сървъра папката е монтирана).
//   new/ – проверените файлове от копието; old/ – сегашните рецепти; in – бележка, че всички сегашни са вече в old/.
const WORK = '.restore';
const dirSize = (d) => walk(d).reduce((n, f) => n + fs.statSync(path.join(d, f)).size, 0);
const moveAll = (from, to) => { for (const e of fs.readdirSync(from)) if (e !== WORK) fs.renameSync(path.join(from, e), path.join(to, e)); };

function assertNotRestoring(ctx) {
  if (fs.existsSync(path.join(ctx.config.contentDir, WORK))) throw new Error('Възстановяването на рецептите не е приключило. Изчакайте го, а ако е прекъснато – рестартирайте услугата.');
}

/**
 * След прекъсване (спрян контейнер, токов удар) довежда размяната докрай или я връща – никога не остава смесица от двете.
 * Вика се при стартиране на услугата и преди ново възстановяване.
 */
export function recoverRestore({ config }) {
  const work = path.join(config.contentDir, WORK);
  if (!fs.existsSync(work)) return null;
  const forward = fs.existsSync(path.join(work, 'in'));
  const from = path.join(work, forward ? 'new' : 'old');
  if (fs.existsSync(from)) moveAll(from, config.contentDir);
  fs.rmSync(work, { recursive: true, force: true });
  return forward ? 'finished' : 'cancelled';
}

/** Стига ли мястото за копието на сегашните рецепти и за новите файлове, преди старите да се махнат. */
function checkSpace(needs) {
  const byDisk = new Map();
  for (const [dir, bytes] of needs) { const k = fs.statSync(dir).dev; const d = byDisk.get(k) ?? { dir, bytes: 64 * 1024 ** 2 }; d.bytes += bytes; byDisk.set(k, d); }
  const mb = (n) => Math.ceil(n / 1024 ** 2);
  for (const d of byDisk.values()) {
    const st = fs.statfsSync(d.dir);
    if (st.bavail * st.bsize < d.bytes) throw new Error(`няма достатъчно място (нужни са ${mb(d.bytes)} MB, свободни са ${mb(st.bavail * st.bsize)} MB)`);
  }
}

/**
 * Връща рецептите/превода/таксономията от копието. Първо прави „възстановително копие“ на сегашното съдържание, после подготвя
 * новите файлове отстрани и чак накрая ги разменя; при грешка рецептите остават каквито са били.
 */
export function restoreContent(ctx, dir, { recoveryStamp = 'recovery-' + Date.now() } = {}) {
  const v = verifyBackup(dir, { needKey: false });
  if (!v.ok) throw new Error('Копието не е цяло: ' + v.problems.join('; '));
  if (!v.manifest.withContent) throw new Error('Копието не съдържа рецептите (направете го с --with-content).');
  recoverRestore(ctx);
  const live = ctx.config.contentDir;
  const rec = path.join(ctx.paths.backups, recoveryStamp);
  const work = path.join(live, WORK), fresh = path.join(work, 'new'), old = path.join(work, 'old'), mark = path.join(work, 'in');
  let swapping = false;
  try {
    fs.mkdirSync(ctx.paths.backups, { recursive: true });
    checkSpace([[ctx.paths.backups, dirSize(live)], [live, dirSize(path.join(dir, 'content'))]]);
    fs.mkdirSync(rec, { recursive: true });
    fs.cpSync(live, path.join(rec, 'content'), { recursive: true });
    fs.mkdirSync(old, { recursive: true });
    fs.cpSync(path.join(dir, 'content'), fresh, { recursive: true });
    for (const [f, info] of Object.entries(v.manifest.files)) if (f.startsWith('content/') && fs.statSync(path.join(fresh, f.slice(8))).size !== info.bytes) throw new Error('непълно копиран файл: ' + f);
    // Кошчето се допълва (без да трие по-нови записи); по-старите копия нямат папка trash/.
    if (fs.existsSync(path.join(dir, 'trash'))) fs.cpSync(path.join(dir, 'trash'), ctx.paths.trash, { recursive: true });
    // Снимките от дневника също само се допълват: базата не се връща от тази команда.
    if (fs.existsSync(path.join(dir, 'diary'))) fs.cpSync(path.join(dir, 'diary'), ctx.paths.diary, { recursive: true, force: false });
    swapping = true;
    moveAll(live, old);
    fs.writeFileSync(mark, '');
    moveAll(fresh, live);
  } catch (e) {
    if (swapping) { if (fs.existsSync(mark)) { moveAll(live, fresh); fs.rmSync(mark); } moveAll(old, live); }
    fs.rmSync(work, { recursive: true, force: true });
    fs.rmSync(path.join(rec, 'content'), { recursive: true, force: true }); // нищо не е сменено; непълното копие само пълни диска
    if (fs.existsSync(rec) && !fs.readdirSync(rec).length) fs.rmdirSync(rec);
    throw new Error('Възстановяването спря, рецептите са каквито бяха: ' + e.message);
  }
  fs.rmSync(work, { recursive: true, force: true });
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
