// ТЕСТОВИ решения за tools/c20/f12-states.sh: измислени потвърждения и отхвърляне, записани само в копието на рецептите в контейнера.
// Не се ползва при истинско сглобяване. Черновата и липсващият адрес проверяват, че не се показват.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const YAML = createRequire('/app/package.json')('yaml'), dir = 'src/content/recipes';
const file = (s) => path.join(dir, s, 'index.md');
const front = (s) => YAML.parse(fs.readFileSync(file(s), 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)[1]);
const slugs = fs.readdirSync(dir).sort().filter((s) => fs.existsSync(file(s)) && (front(s).publication ?? 'published') === 'published' && front(s).cuisine === 'Българска' && !['rodopski-patatnik', 'banska-kapama'].includes(s));
const [multi, rejected, draft] = slugs;
fs.writeFileSync(file(draft), fs.readFileSync(file(draft), 'utf8').replace(/^publication:.*\r?\n/m, '').replace(/^---\r?\n/, '---\npublication: draft\n'));
const yes = (kind) => ({ state: 'confirmed', kind, on: '2026-01-01', basis: 'editor: ТЕСТ-ВЪТРЕШНО' });
fs.writeFileSync(path.join(dir, '_regions.json'), JSON.stringify({ version: 1, recipes: {
  'rodopski-patatnik': { rhodopes: yes('traditional') }, [multi]: { rhodopes: yes('variant'), thrace: yes('interpretation') },
  [rejected]: { rhodopes: { state: 'rejected', on: '2026-01-01', basis: 'ТЕСТ-ВЪТРЕШНО' } }, [draft]: { rhodopes: yes('traditional') }, 'nyama-takava-recepta': { rhodopes: yes('variant') },
} }));
fs.writeFileSync('public/f12-fixture.json', JSON.stringify({ traditional: 'rodopski-patatnik', multi, rejected, draft }));
console.log(`тестов _regions.json: ${multi} (две области), отхвърлена ${rejected}, чернова ${draft}`);
