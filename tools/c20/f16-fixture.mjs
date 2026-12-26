// ТЕСТОВИ данни за tools/c20/f16-states.sh: измислени проби и бележка за снимка, записани в копието на рецептите вътре в контейнера.
// Не се ползва при истинско сглобяване. Повреденият запис проверява, че той не спира сайта.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { trialMarks } from '../../src/lib/origin/index.ts';
const YAML = createRequire('/app/package.json')('yaml'), dir = 'src/content/recipes';
const read = (s) => YAML.parse(fs.readFileSync(path.join(dir, s, 'index.md'), 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)[1]);
const rev = (s, patch = {}) => trialMarks({ ...read(s), ...patch }).rev, cover = read('mekitsi').cover;
const data = { version: 1, trials: {
  mekitsi: { on: '2026-02-03', servings: 4, rev: rev('mekitsi'), basis: 'ТЕСТ-ВЪТРЕШНО', by: 'test@example.invalid' },
  'mish-mash': { on: '2026-02-04', servings: 1, rev: rev('mish-mash'), edited: true },
  kozunak: { on: '2026-02-05', servings: 8, rev: rev('kozunak', { servings: 99, temperature: 'друга' }) },
  tikvenik: { on: 'не е дата', servings: 4, rev: 'x' },
}, photos: { mekitsi: [{ file: cover, bg: 'На кадъра има сладко, което не е в продуктите.', en: 'The photo shows jam, which is not among the ingredients.' }, { file: 'няма.webp', bg: 'Не се показва.', en: 'Not shown.' }] } };
fs.writeFileSync(path.join(dir, '_origin.json'), JSON.stringify(data)); console.log('тестов _origin.json: 3 валидни проби, 1 повредена, 1 бележка за снимка');
