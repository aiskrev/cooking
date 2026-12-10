// Deterministic fix: EN ingredient names that repeat the quantity/unit already stored in amount/unit.
// Only the EN `name` (and, for count-like units that contradict the named item, the EN `unit`) is touched; amount is never changed.
import fs from 'node:fs'; import YAML from 'yaml';
const R = '/r', APPLY = process.argv[2] === 'apply';
const slugs = fs.readdirSync(R).filter((s) => fs.statSync(`${R}/${s}`).isDirectory()).sort();
const FR = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 };
const num = (t) => {
  t = t.trim(); if (FR[t] !== undefined) return FR[t];
  let m = t.match(/^(\d+)\s+(\d+)\/(\d+)$/); if (m) return +m[1] + +m[2] / +m[3];
  m = t.match(/^(\d+)\/(\d+)$/); if (m) return +m[1] / +m[2];
  m = t.match(/^(\d+)\s*([½¼¾])$/); if (m) return +m[1] + FR[m[2]];
  if (/^\d+([.,]\d+)?$/.test(t)) return parseFloat(t.replace(',', '.'));
  return NaN;
};
const LEAD = /^(\d+\s+\d+\/\d+|\d+\s*[½¼¾]|\d+\/\d+|[½¼¾⅓⅔]|\d+(?:[.,]\d+)?)\s+(.*)$/s;
const esc = (u) => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const UNITRE = (u) => new RegExp('^' + esc(u) + '(?:s|es)?(?=\\s|$|,)\\s*(?:of\\s+)?', 'i');
const COUNT_UNITS = ['head', 'sprig', 'leaf', 'stalk', 'clove', 'slice', 'piece'];
function fix(item) {
  const n = String(item.name); let name = n, dropUnit = false; const why = [];
  if (item.amount === undefined || item.amount === null) return null;
  const m = n.match(LEAD);
  if (m) {
    const v = num(m[1]);
    if (Math.abs(v - Number(item.amount)) >= 1e-9) return null; // leading number is part of the name (e.g. "00 flour")
    let rest = m[2];
    if (item.unit) {
      const um = rest.match(UNITRE(String(item.unit)));
      if (um) rest = rest.slice(um[0].length);
      else if (String(item.unit) === 'clove' && /^garlic cloves?\b/i.test(rest)) rest = rest.replace(/^garlic cloves?\b/i, 'garlic');
      else if (COUNT_UNITS.includes(String(item.unit))) dropUnit = true;
      else return { manual: `measure unit "${item.unit}" not at start of "${n}"` };
    }
    name = rest; why.push('quantity repeated in name');
  }
  if (String(item.unit || '') === 'clove' && /^garlic cloves?\b/i.test(name)) { name = name.replace(/^garlic cloves?\b/i, 'garlic'); why.push('"garlic cloves" repeats unit clove'); }
  if (name === n) return null;
  return { name, dropUnit, unit: item.unit, why: why.join('; ') + (dropUnit ? `; unit "${item.unit}" removed (name states the real item)` : '') };
}
const changes = [], manual = []; let files = 0;
for (const s of slugs) {
  const f = `${R}/${s}/index.en.md`; const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); const t = raw.replace(/\r\n/g, '\n');
  const r = YAML.parse(t.match(/^---\n([\s\S]*?)\n---/)[1]); const items = (r.ingredients || []).flatMap((g) => g.items || []);
  const plan = items.map((i) => { const x = fix(i); if (x && x.manual) { manual.push(`${s}: ${x.manual}`); return null; } return x ? { old: String(i.name), ...x } : null; });
  if (!plan.some(Boolean)) continue;
  const lines = t.split('\n'); let k = 0, inIng = false, changed = false; const del = new Set();
  for (let li = 0; li < lines.length; li++) {
    const L = lines[li];
    if (/^ingredients:/.test(L)) { inIng = true; continue; }
    if (inIng && /^\S/.test(L)) inIng = false;
    const m = inIng && L.match(/^(\s+(?:- )?name: )(.*)$/); if (!m) continue;
    const cur = YAML.parse(m[2]);
    if (String(cur) !== String(items[k].name)) throw new Error(`${s}: desync at ${k}: ${cur} vs ${items[k].name}`);
    const p = plan[k];
    if (p) {
      lines[li] = m[1] + YAML.stringify(p.name).trimEnd();
      changes.push({ slug: s, lang: 'en', field: `ingredients[${k}].name`, before: p.old, after: p.name, reason: p.why }); changed = true;
      if (p.dropUnit) {
        let lj = li + 1, done = false;
        while (lj < lines.length && /^\s+\S/.test(lines[lj]) && !/^\s+- name:/.test(lines[lj])) {
          if (/^\s+unit: /.test(lines[lj])) { del.add(lj); changes.push({ slug: s, lang: 'en', field: `ingredients[${k}].unit`, before: String(p.unit), after: '(removed)', reason: p.why }); done = true; break; }
          lj++;
        }
        if (!done) throw new Error(`${s}: unit line not found for ${p.old}`);
      }
    }
    k++;
  }
  if (k !== items.length) throw new Error(`${s}: walked ${k} of ${items.length}`);
  if (changed) { files++; if (APPLY) fs.writeFileSync(f, lines.filter((_, ix) => !del.has(ix)).join('\n').replace(/\n/g, crlf ? '\r\n' : '\n')); }
}
console.log(JSON.stringify({ apply: APPLY, files, changes: changes.length, manual: manual.length }));
console.log(manual.slice(0, 40).join('\n'));
console.log(changes.filter((_, i) => i % 45 === 0).map((c) => `${c.slug} ${c.field}: "${c.before}" -> "${c.after}"`).join('\n'));
if (APPLY) fs.writeFileSync('/out/changes-ingredient-names-en.json', JSON.stringify(changes, null, 1));
