// Какво показва началният екран в даден момент: node --experimental-strip-types scripts/home-now.mjs <експорт> [време в ms]
// За сверка със сайта при същата версия, език и час.
import fs from 'node:fs';
import path from 'node:path';
import { homeAt } from '../src/core/home.ts';
const dir = process.argv[2], now = Number(process.argv[3]) || Date.now();
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const out = { utc: new Date(now).toISOString() };
for (const l of ['bg', 'en']) { const x = JSON.parse(fs.readFileSync(path.join(dir, manifest.locales[l].index.url.replace('/mobile/v1/', '')), 'utf8')); out[l] = homeAt(x.home, x.recipes, now); }
console.log(JSON.stringify(out));
