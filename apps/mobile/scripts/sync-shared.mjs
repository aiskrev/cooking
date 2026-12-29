// Копира чистите правила на сайта (ротации, количества) в приложението. --check: пада, ако сайтът се е променил, а копието – не.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../../..');
const out = path.resolve(import.meta.dirname, '../src/shared');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const head = (f) => `// ГЕНЕРИРАН ФАЙЛ от ${f} – не се редактира тук. Обновяване: npm run shared\n`;
const cut = (src, start, end) => { const a = src.indexOf(start); const b = src.indexOf(end, a); if (a < 0 || b < 0) throw new Error(`Липсва „${start}“`); return src.slice(a, b + end.length); };
const i18n = read('src/i18n/amounts.ts');
const ing = read('src/i18n/ingredients.ts');
/** От начало до мястото преди края, без самия край */
const upTo = (src, start, end) => { const x = cut(src, start, end); return x.slice(0, -end.length); };
const core = read('src/lib/sync/core.ts'), merge = read('src/lib/shopping/merge.ts'), cook = read('src/lib/cook/session.ts');
const files = {
  'hero-rotation.ts': head('src/lib/hero-rotation.ts') + read('src/lib/hero-rotation.ts'),
  'featured-rotation.ts': head('src/lib/featured-rotation.ts') + read('src/lib/featured-rotation.ts'),
  'quantities.ts': head('src/i18n/amounts.ts и src/i18n/ingredients.ts') + "export type Locale = 'bg' | 'en';\n\n"
    + cut(i18n, 'export function formatAmount', '\n}\n') + '\n' + cut(i18n, 'const PLURAL_UNITS', '};\n') + cut(i18n, 'export function unitLabel', '\n}\n')
    + '\n' + ing.slice(ing.indexOf('/** Съкратен запис на съставка')),
  // Синхронизацията (F19): същите правила за чакащи промени, конфликти и сливане на списъка като в сайта; без менюто, което приложението няма.
  'sync-core.ts': head('src/lib/sync/core.ts') + upTo(core, 'export type Kind', '// ---------- меню ----------') + core.slice(core.indexOf('// ---------- преглед преди')),
  'list-merge.ts': head('src/lib/shopping/merge.ts и src/lib/shopping/needs.ts') + cut(read('src/lib/shopping/needs.ts'), 'export interface RawItem', '}\n') + merge.replace("import type { RawItem } from './needs.ts';\n", ''),
  'step-mark.ts': head('src/lib/cook/session.ts') + cut(cook, '/** Кратък отпечатък', '\n}\n'),
};
let bad = 0;
for (const [name, body] of Object.entries(files)) {
  const p = path.join(out, name);
  if (process.argv.includes('--check')) { if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n') !== body) { console.error(`Разминаване със сайта: src/shared/${name}`); bad++; } } else fs.writeFileSync(p, body);
}
if (bad) process.exit(1);
console.log(process.argv.includes('--check') ? 'Общите правила съвпадат със сайта.' : 'Обновени.');
