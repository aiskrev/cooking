// ED-007 scan: BG ingredient names that carry the quantity inside the name ("500 мл олио за пържене")
// while the EN name at the same position has no quantity ("frying oil").
// usage: node namedamount.mjs /r
import fs from 'node:fs'; import YAML from 'yaml';
const R = process.argv[2];
const fm = f => YAML.parse(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)[1]);
const items = r => (r.ingredients || []).flatMap(g => g.items || []);
const out = [];
for (const slug of fs.readdirSync(R).sort()) {
  const bgF = `${R}/${slug}/index.md`, enF = `${R}/${slug}/index.en.md`;
  if (!fs.existsSync(bgF) || !fs.existsSync(enF)) continue;
  const bg = items(fm(bgF)), en = items(fm(enF));
  bg.forEach((b, i) => {
    const e = en[i];
    if (b.amount !== undefined || !/^\d/.test(String(b.name))) return;
    if (!e || /^\d/.test(String(e.name))) return;
    out.push({ slug, i, bg: b.name, en: e?.name });
  });
}
console.log(JSON.stringify({ count: out.length, recipes: new Set(out.map(o => o.slug)).size }));
for (const o of out) console.log(`${o.slug}\t${o.i}\t${o.bg}\t=>\t${o.en}`);
