// Копира чистите правила на сайта (ротации, количества) в приложението. --check: пада, ако сайтът се е променил, а копието – не.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../../..');
const out = path.resolve(import.meta.dirname, '../src/shared');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const head = (f) => `// ГЕНЕРИРАН ФАЙЛ от ${f} – не се редактира тук. Обновяване: npm run shared\n`;
const cut = (src, start, end) => { const a = src.indexOf(start); const b = src.indexOf(end, a); if (a < 0 || b < 0) throw new Error(`Липсва „${start}“`); return src.slice(a, b + end.length); };
const i18n = read('src/i18n/index.ts');
const ing = read('src/i18n/ingredients.ts');
const files = {
  'hero-rotation.ts': head('src/lib/hero-rotation.ts') + read('src/lib/hero-rotation.ts'),
  'featured-rotation.ts': head('src/lib/featured-rotation.ts') + read('src/lib/featured-rotation.ts'),
  'quantities.ts': head('src/i18n/index.ts и src/i18n/ingredients.ts') + "export type Locale = 'bg' | 'en';\n\n"
    + cut(i18n, 'export function formatAmount', '\n}\n') + '\n' + cut(i18n, 'const PLURAL_UNITS', '};\n') + cut(i18n, 'export function unitLabel', '\n}\n')
    + '\n' + ing.slice(ing.indexOf('/** Съкратен запис на съставка')),
};
let bad = 0;
for (const [name, body] of Object.entries(files)) {
  const p = path.join(out, name);
  if (process.argv.includes('--check')) { if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n') !== body) { console.error(`Разминаване със сайта: src/shared/${name}`); bad++; } } else fs.writeFileSync(p, body);
}
if (bad) process.exit(1);
console.log(process.argv.includes('--check') ? 'Общите правила съвпадат със сайта.' : 'Обновени.');
