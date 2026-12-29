// Записва доказателство след изпълнен тест (вика се от tools/c20/record.sh).
//   node record.mjs --cmd <id>            → изписва командата на теста
//   node record.mjs <id> <код> <лог спрямо reports/cooking-20> <SHA на базата> <начало UTC> <отпечатък преди теста>
//   node record.mjs --print <id>          → текущият отпечатък на входните файлове
import fs from 'node:fs'; import path from 'node:path'; import { EVIDENCE, fingerprint, inputsOf, load, testIndex } from './lib.mjs';
const root = process.env.ROADMAP_ROOT ?? path.resolve(import.meta.dirname, '../..'), { reg } = load(root), tests = testIndex(reg), a = process.argv.slice(2);
const get = (id) => tests.get(id) ?? (console.error(`няма тест ${id}`), process.exit(3));
if (a[0] === '--cmd') console.log(get(a[1]).cmd);
else if (a[0] === '--print') console.log(fingerprint(root, inputsOf(reg, get(a[1]))));
else if (a[0] === '--ids') console.log([...tests.values()].filter((t) => !t.result && (!a[1] || t.task === a[1])).map((t) => t.id).join(' '));
else {
  const [id, exit, log, base, utc, before] = a, t = get(id), now = fingerprint(root, inputsOf(reg, t)), text = fs.readFileSync(path.join(root, EVIDENCE, log), 'utf8');
  const tail = text.trim().split('\n').filter(Boolean).slice(-3).join(' / ').slice(0, 400), changed = before && before !== now;
  const rec = { id, title: t.title, utc, cmd: t.cmd, expected: t.expected, actual: changed ? 'файловете са променени по време на теста; резултатът не важи' : tail || '(празно)', exit: Number(exit), status: Number(exit) === 0 && !changed ? 'PASS' : 'FAIL', env: `${process.env.C20_ENV ?? ''} node ${process.version}`.trim(), base, fingerprint: now, log };
  const dir = path.join(root, EVIDENCE, 'results'), f = path.join(dir, `${id}.json`); fs.mkdirSync(dir, { recursive: true });
  // първият провал не се губи: историята на всички изпълнения е в history.jsonl
  fs.appendFileSync(path.join(dir, 'history.jsonl'), JSON.stringify(rec) + '\n'); fs.writeFileSync(f, JSON.stringify(rec, null, 1));
  console.log(`${rec.status} ${id} (код ${exit})`); process.exit(rec.status === 'PASS' ? 0 : 1);
}
