// Водещата рецепта по правилата на сайта за подадени моменти (ms): сравнява се с екрана в device-check.sh rotation.
import fs from 'node:fs';
import { homeAt } from '../src/core/home.ts';
const dir = '/tmp/export/bg/'; const m = JSON.parse(fs.readFileSync('/tmp/export/manifest.json', 'utf8'));
const index = JSON.parse(fs.readFileSync(dir + m.locales.bg.index.url.split('/').pop(), 'utf8'));
const title = (id) => index.recipes.find((r) => r.id === id)?.title ?? id;
for (const at of process.argv.slice(2).map(Number)) console.log('  по правилата на сайта в', new Date(at).toISOString().slice(11, 19), '→', title(homeAt(index.home, index.recipes, at).hero));
