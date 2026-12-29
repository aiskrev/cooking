// Проверка на регистъра F01–F20.  node scripts/roadmap/check.mjs [--status] [--strict] [--root <папка>]
//   без ключове – структурата (код 1 при грешка); --status – записва STATUS_BG.md; --strict – финален режим: код 2 при всяка незавършена задача, сценарий или остарял тест
import fs from 'node:fs'; import path from 'node:path'; import { check, DIR, statusMd } from './lib.mjs';
const a = process.argv.slice(2), root = a.includes('--root') ? path.resolve(a[a.indexOf('--root') + 1]) : path.resolve(import.meta.dirname, '../..');
const { errors, open, reg } = check(root);
for (const e of errors) console.error('ГРЕШКА', e);
if (a.includes('--status') && reg) { const out = a.includes('--stdout') ? null : path.join(root, DIR, 'STATUS_BG.md'); if (out) fs.writeFileSync(out, statusMd(root)); else process.stdout.write(statusMd(root)); }
if (a.includes('--strict')) for (const o of open) console.error('НЕЗАВЪРШЕНО', o);
if (!a.includes('--stdout')) console.log(errors.length ? `регистър: ${errors.length} грешки` : `регистър: структурата е наред; незавършени: ${open.length}`);
process.exit(errors.length ? 1 : a.includes('--strict') && open.length ? 2 : 0);
