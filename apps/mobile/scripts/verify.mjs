// „mobile verify“: всички проверки, които не искат телефон, емулатор или Mac. Пада при първия провал в края и изрежда какво НЕ е проверявано.
// Употреба (от apps/mobile): node scripts/verify.mjs [--out <папка за дневници>] [--quick] [--install]
//   --quick: без Metro пакетите; --install: започва с npm ci. От Windows: ./scripts/mobile/verify.ps1
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const app = path.resolve(import.meta.dirname, '..');
const has = (n) => process.argv.includes(`--${n}`), opt = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const out = path.resolve(opt('out') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-verify-'))), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-'));
fs.mkdirSync(out, { recursive: true });
const VARIANTS = ['development', 'preview', 'production'], HOST = 'recipes.ai-commercestudio.com', ID = { development: '.dev', preview: '.preview', production: '' };
// Дневниците остават без цветове и без името на човека в пътищата.
const clean = (s) => s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/([A-Za-z]:\\Users\\|\/(?:Users|home)\/)[^\\/\s]+/g, '$1…');
const rows = [];
function run(name, cmd, { variant, check, expectFail } = {}) {
  return new Promise((resolve) => {
    const at = Date.now(), log = path.join(out, `${name.replace(/[^a-z0-9]+/gi, '-')}.log`); let text = '';
    const p = spawn(cmd, { cwd: app, shell: true, env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1', ...(variant ? { APP_VARIANT: variant } : {}), ...(expectFail?.env ?? {}) } });
    p.stdout.on('data', (d) => { text += d; }); p.stderr.on('data', (d) => { text += d; });
    p.on('close', (code) => {
      let note = '', ok = expectFail ? code !== 0 && expectFail.text.test(text) : code === 0;
      if (ok && check) try { note = check(text) ?? ''; } catch (e) { ok = false; note = e.message; }
      if (expectFail) note = ok ? 'отказва, както трябва' : 'НЕ отказва';
      fs.writeFileSync(log, `$ ${cmd}\nвариант: ${variant ?? '–'}\n\n${clean(text)}\nкод: ${code}\n${note}\n`);
      const row = { name, variant: variant ?? '', code, seconds: ((Date.now() - at) / 1000).toFixed(1), result: ok ? 'PASS' : 'FAIL', note, log: path.basename(log) };
      rows.push(row); console.log(`${row.result}  ${name}${variant ? ` [${variant}]` : ''}  код ${code}, ${row.seconds} s${note ? ` – ${note}` : ''}`);
      if (!ok) console.log(clean(text).trim().split('\n').slice(-12).map((l) => `      ${l}`).join('\n'));
      resolve(ok);
    });
  });
}
const must = (cond, msg) => { if (!cond) throw new Error(msg); };
/** Което реално влиза в пакета: код, целият каталог, вградените снимки и нищо от тестовия сървър. */
const bundle = (dir) => () => {
  const files = fs.readdirSync(dir, { recursive: true }).map((f) => path.join(dir, f)).filter((f) => fs.statSync(f).isFile());
  const js = files.filter((f) => /\.(hbc|js)$/.test(f)); must(js.length, 'няма JS пакет');
  for (const f of js) { const b = fs.readFileSync(f); for (const s of ['10.0.2.2', 'localhost:8099']) must(!b.includes(s), `в пакета има „${s}“`); }
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'metadata.json'), 'utf8')), assets = Object.values(meta.fileMetadata).flatMap((x) => x.assets);
  const packs = assets.filter((a) => a.ext === 'pack'), webp = assets.filter((a) => a.ext === 'webp').length;
  const want = fs.readdirSync(path.join(app, 'assets/offline')).length;
  must(packs.length === 1 && fs.readFileSync(path.join(dir, packs[0].path)).equals(fs.readFileSync(path.join(app, 'assets/catalog/catalog.pack'))), 'каталогът липсва или е друг');
  must(webp >= want, `вградени снимки ${webp} от ${want}`);
  return `код ${(js.reduce((n, f) => n + fs.statSync(f).size, 0) / 1e6).toFixed(1)} MB, каталогът е цял, ${webp} снимки`;
};
const json = (t) => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
const publicConfig = (v) => (t) => {
  const c = json(t); fs.writeFileSync(path.join(out, `config-public-${v}.json`), JSON.stringify(c, null, 2));
  const id = `com.aicommercestudio.recipes${ID[v]}`;
  must(c.ios.bundleIdentifier === id && c.android.package === id, `идентификатор ${c.ios.bundleIdentifier}`);
  must(c.extra.contentBase === `https://${HOST}` && c.extra.variant === v && c.extra.measure === false, 'адрес на каталога или вариант');
  must(c.android.intentFilters[0].autoVerify === (v === 'production'), 'autoVerify');
  must(c.scheme === `modernkitchen${ID[v].replace('.', '')}`, `схема ${c.scheme}`);
  return `${id}, ${c.version} (${c.ios.buildNumber}/${c.android.versionCode}), схема ${c.scheme}`;
};
const nativeConfig = (v) => (t) => {
  const c = json(t); fs.writeFileSync(path.join(out, `config-introspect-${v}.json`), JSON.stringify(c, null, 2));
  const plist = c.ios.infoPlist ?? {}, ent = c.ios.entitlements ?? {}, perms = c.android.permissions ?? [];
  must(ent['aps-environment'] === undefined, 'иска се право за отдалечени известия');
  must(JSON.stringify(ent['com.apple.developer.associated-domains']) === JSON.stringify([`applinks:${HOST}`]), 'associated domains');
  must(plist.NSAppTransportSecurity?.NSAllowsArbitraryLoads === false && !!plist.NSAppTransportSecurity.NSAllowsLocalNetworking === (v === 'development'), 'ATS');
  must(!plist.UIBackgroundModes?.length, 'фонови режими'); must(!plist.NSCameraUsageDescription && !plist.NSLocationWhenInUseUsageDescription, 'излишно право');
  must(c.ios.privacyManifests?.NSPrivacyTracking === false && c.ios.privacyManifests.NSPrivacyAccessedAPITypes.length === 4, 'privacy manifest');
  must(!perms.some((p) => /CAMERA|LOCATION|RECORD_AUDIO|READ_MEDIA|AD_ID|BIOMETRIC|FINGERPRINT/.test(p)), 'излишно право в Android');
  return 'без отдалечени известия, ATS без изключения, applinks само за сайта';
};
/** Наследяването в eas.json: preview-simulator трябва да е вариант preview, а не подразбиращият се development. */
function eas() {
  const b = JSON.parse(fs.readFileSync(path.join(app, 'eas.json'), 'utf8')).build;
  const env = (n) => ({ ...(b[n].extends ? env(b[n].extends) : {}), ...(b[n].env ?? {}) });
  const want = { development: 'development', preview: 'preview', 'preview-simulator': 'preview', production: 'production' };
  const bad = Object.entries(want).filter(([n, v]) => env(n).APP_VARIANT !== v).map(([n]) => n);
  rows.push({ name: 'eas.json: вариант по профили', variant: '', code: bad.length, seconds: '0.0', result: bad.length ? 'FAIL' : 'PASS', note: bad.join(', ') || 'preview-simulator → preview', log: '' });
  console.log(`${bad.length ? 'FAIL' : 'PASS'}  eas.json: вариант по профили ${bad.join(', ')}`);
}
/** Малко едновременно: Metro и TypeScript са тежки, а претоварена машина дава фалшиви провали. */
async function pool(tasks, n) { const q = tasks.slice(); await Promise.all(Array.from({ length: n }, async () => { for (let t = q.shift(); t; t = q.shift()) await t(); })); }

const t0 = Date.now();
if (has('install') && !(await run('npm ci', 'npm ci --no-audit --no-fund'))) process.exit(1);
eas();
await pool([
  () => run('shared:check', 'npm run -s shared:check'),
  () => run('typecheck', 'npm run -s typecheck'),
  () => run('npm test', 'npm test --silent', { check: (t) => t.match(/# pass \d+|ℹ pass \d+/)?.[0].replace(/^[#ℹ] /, '') }),
  () => run('doctor', 'npm run doctor', { check: (t) => t.match(/\d+\/\d+ checks passed/)?.[0] }),
  () => run('expo install --check', 'npx expo install --check'),
  ...VARIANTS.flatMap((v) => [
    () => run(`config public ${v}`, 'npx expo config --type public --json', { variant: v, check: publicConfig(v) }),
    () => run(`config introspect ${v}`, 'npx expo config --type introspect --json', { variant: v, check: nativeConfig(v) }),
  ]),
  () => run('production отказва тестов адрес', 'npx expo config --type public --json', { variant: 'production', expectFail: { env: { CONTENT_BASE: 'http://10.0.2.2:8099' }, text: /само/i } }),
  () => run('production отказва тестово съдържание', 'npx expo config --type public --json', { variant: 'production', expectFail: { env: { ALLOW_TEST_CONTENT: '1' }, text: /production/ } }),
  () => run('личен екип само в development', 'npx expo config --type public --json', { variant: 'production', expectFail: { env: { IOS_PERSONAL_TEAM: '1' }, text: /IOS_PERSONAL_TEAM/ } }),
], Math.max(2, Math.min(4, Math.floor(os.availableParallelism() / 2))));
if (!has('quick')) await pool(VARIANTS.flatMap((v) => ['android', 'ios'].map((p) => () => { const d = path.join(tmp, `${v}-${p}`); return run(`bundle ${p} ${v}`, `npm run -s bundle:${p} -- --output-dir "${d}"`, { variant: v, check: bundle(d) }); })), 2);

const native = ['iOS: native компилация, симулатор, VoiceOver, истински iPhone (scripts/mobile/ios-simulator.sh, нужен е Mac)', 'Android: APK, емулатор, TalkBack (build-android.ps1, emulator.ps1, e2e.ps1)', 'Android: истински телефон', 'Живият /mobile/v1 и файловете за връзките (scripts/mobile/check-live.mjs)', 'Подписани пакети за магазините'];
if (has('quick')) native.unshift('JS пакетите за двете платформи (пуснато е с --quick)');
const cell = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
fs.writeFileSync(path.join(out, 'verify.csv'), '\ufeffпроверка,вариант,код,секунди,резултат,бележка,дневник\n' + rows.map((r) => [r.name, r.variant, r.code, r.seconds, r.result, r.note, r.log].map(cell).join(',')).join('\n') + '\n' + native.map((n) => [n, '', '', '', 'NOT RUN', '', ''].map(cell).join(',')).join('\n') + '\n');
const bad = rows.filter((r) => r.result === 'FAIL');
const sha = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: app, encoding: 'utf8' }).stdout?.trim();
console.log(`\n${rows.length - bad.length} от ${rows.length} проверки минават за ${((Date.now() - t0) / 1000).toFixed(0)} s${sha ? `, код ${sha}` : ''}. Дневници: ${out}`);
console.log(`НЕ са проверявани тук:\n${native.map((n) => `  – ${n}`).join('\n')}`);
process.exit(bad.length ? 1 : 0);
