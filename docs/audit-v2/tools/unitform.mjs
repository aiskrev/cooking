// ED-006: Bulgarian count-form agreement for ingredient units (BG files only).
// Pairs below are all mapped to the same EN unit in src/i18n/taxonomy.json, so EN parity is unaffected.
// Integer amount 1 -> singular; integer amount >= 2 -> plural (count form). Fractions are only reported.
// usage: node unitform.mjs /r [apply] [/out/changes.json]
import fs from 'node:fs';
const [R, mode, outFile] = process.argv.slice(2);
const apply = mode === 'apply';
const PAIRS = [['скилидка','скилидки'],['глава','глави'],['стрък','стръка'],['лист','листа'],['филия','филии'],['връзка','връзки']];
const SING = Object.fromEntries(PAIRS.map(([s,p]) => [p, s]));
const PLUR = Object.fromEntries(PAIRS.map(([s,p]) => [s, p]));
const unq = v => v.trim().replace(/^"(.*)"$/, '$1');
const changes = [], review = [];
for (const slug of fs.readdirSync(R).sort()) {
  const f = `${R}/${slug}/index.md`;
  if (!fs.existsSync(f)) continue;
  const raw = fs.readFileSync(f, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.split(/\r?\n/);
  const end = lines.indexOf('---', 1);
  let name = null, amount = null, changed = false;
  for (let i = 1; i < end; i++) {
    const l = lines[i];
    let m;
    if ((m = l.match(/^\s*- name:\s*(.*)$/))) { name = unq(m[1]); amount = null; continue; }
    if ((m = l.match(/^\s+amount:\s*(.*)$/))) { amount = unq(m[1]); continue; }
    if ((m = l.match(/^(\s+unit:\s*)(.*)$/)) && name !== null) {
      const unit = unq(m[2]);
      if (!(unit in SING) && !(unit in PLUR)) continue;
      const n = Number(String(amount).replace(',', '.'));
      let want = null;
      if (Number.isInteger(n) && n === 1 && unit in SING) want = SING[unit];
      else if (Number.isInteger(n) && n >= 2 && unit in PLUR) want = PLUR[unit];
      else if (amount !== null && !Number.isInteger(n)) review.push({ slug, name, amount, unit });
      if (want) {
        changes.push({ batch: 'ED-006', slug, lang: 'bg', field: `ingredient "${name}" unit`, before: `${amount} ${unit}`, after: `${amount} ${want}`, reason: 'count-form agreement (1 → singular, ≥2 → count plural); EN unit unchanged via taxonomy' });
        lines[i] = `${m[1]}"${want}"`; changed = true;
      }
    }
  }
  if (apply && changed) fs.writeFileSync(f, lines.join(eol));
}
console.log(JSON.stringify({ apply, changes: changes.length, files: new Set(changes.map(c => c.slug)).size, review }, null, 1));
for (const c of changes) console.log(`${c.slug}\t${c.field}\t${c.before} -> ${c.after}`);
if (apply && outFile) fs.writeFileSync(outFile, JSON.stringify(changes, null, 1) + '\n');
