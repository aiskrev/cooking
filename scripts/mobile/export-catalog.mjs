// Само каталогът за приложението, без да се правят снимките на целия сайт (те са вече на живия сайт, със същите имена).
// Пуска истинския „astro build“ и го спира, щом страниците и JSON файловете са записани и започне правенето на снимки.
// Употреба: node scripts/mobile/export-catalog.mjs <изход>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve(process.argv[2] ?? '.mobile-export');
const tmp = path.resolve('.mobile-build');
fs.rmSync(tmp, { recursive: true, force: true });
const child = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { env: { ...process.env, ASTRO_OUT_DIR: tmp, ASTRO_TELEMETRY_DISABLED: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
let log = '', stopped = false;
const onData = (b) => { log += b; if (!stopped && /generating optimized images/i.test(log)) { stopped = true; child.kill('SIGKILL'); } };
child.stdout.on('data', onData); child.stderr.on('data', onData);
const code = await new Promise((r) => child.on('close', r));
const src = path.join(tmp, 'mobile/v1');
if ((!stopped && code !== 0) || !fs.existsSync(path.join(src, 'manifest.json'))) { console.error(log.slice(-4000)); console.error('Експортът не успя.'); process.exit(1); }
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
fs.rmSync(tmp, { recursive: true, force: true });
const m = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
console.log(`Каталог ${m.releaseId}: ${Object.entries(m.locales).map(([l, x]) => `${l} ${x.count}`).join(', ')} → ${out}`);
