// T08: промените между версия A и B в отделно копие на съдържанието. node t08-content.mjs <папка с рецепти> <изход.json> | --prepare <папка>  (преди A: „зима“ на рецептата, която после се спира)
//   нова: копие на „tart-taten-s-yabalki“ с друг адрес и заглавие; редакция: порции и текст на стъпка; спряна: „buyabes-s-ruy-i-krutoni“
import fs from 'node:fs'; import path from 'node:path';
const prepare = process.argv[2] === '--prepare', [dir, out] = process.argv.slice(prepare ? 3 : 2), rx = { added: 'proba-t08-nova-tarta', edited: 'kartofeno-pyure-po-frenski', removed: 'buyabes-s-ruy-i-krutoni', source: 'tart-taten-s-yabalki' };
const f = (id, l = 'bg') => path.join(dir, id, l === 'bg' ? 'index.md' : 'index.en.md');
const swap = (file, re, to) => { const s = fs.readFileSync(file, 'utf8'); if (!re.test(s)) throw new Error(`${file}: няма ${re}`); fs.writeFileSync(file, s.replace(re, to)); };
const winter = (id) => { for (const [l, tag] of [['bg', 'зима'], ['en', 'winter']]) swap(f(id, l), /^tags: *\n/m, `tags:\n  - ${tag}\n`); };
if (prepare) { winter(rx.removed); process.exit(0); }
const TITLE = { bg: 'Пробна тарта Т08', en: 'T08 trial tart' }, STEP = { bg: 'Пробна редакция Т08 на тази стъпка. ', en: 'T08 trial edit of this step. ' };
fs.cpSync(path.join(dir, rx.source), path.join(dir, rx.added), { recursive: true });
for (const l of ['bg', 'en']) swap(f(rx.added, l), /^title:.*(?:\n {2,}\S.*)*$/m, `title: "${TITLE[l]}"`);
winter(rx.added);
// кухнята се задава в регистъра, както от администрацията
{ const c = path.join(dir, '_cuisines.json'), j = JSON.parse(fs.readFileSync(c, 'utf8')); j.assignments[rx.added] = ['french']; fs.writeFileSync(c, JSON.stringify(j)); }
// първата стъпка: текстът получава проверимо начало
for (const l of ['bg', 'en']) swap(f(rx.edited, l), /^( +(?:- )?text: *)(["'>|]?[-+]?)(\n +)?/m, (m, a, q, nl) => (nl ? `${a}${q}${nl}${STEP[l]}` : `${a}${q}${STEP[l]}`));
const before = Number(fs.readFileSync(f(rx.edited), 'utf8').match(/^servings: *(\d+)/m)[1]), after = before + 2;
for (const l of ['bg', 'en']) if (/^servings:/m.test(fs.readFileSync(f(rx.edited, l), 'utf8'))) swap(f(rx.edited, l), /^servings: *\d+/m, `servings: ${after}`);
{ const s = fs.readFileSync(f(rx.removed), 'utf8'); fs.writeFileSync(f(rx.removed), /^publication:/m.test(s) ? s.replace(/^publication:.*$/m, 'publication: draft') : s.replace(/^---\n/, '---\npublication: draft\n')); }
fs.writeFileSync(out, JSON.stringify({ ...rx, title: TITLE, step: STEP, before, after }));
