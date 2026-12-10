// Re-insert the EN `unit:` lines removed by ingfix.mjs (EN unit is derived from the BG unit via taxonomy; parity check requires it).
import fs from 'node:fs'; import YAML from 'yaml';
const R = '/r';
const changes = JSON.parse(fs.readFileSync('/out/changes-ingredient-names-en.json', 'utf8'));
const removed = changes.filter((c) => c.field.endsWith('.unit'));
const bySlug = {};
for (const c of removed) (bySlug[c.slug] ||= []).push({ k: Number(c.field.match(/\[(\d+)\]/)[1]), unit: c.before });
let restored = 0;
for (const [s, list] of Object.entries(bySlug)) {
  const f = `${R}/${s}/index.en.md`; const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n');
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let k = -1, inIng = false; const insertAfter = new Map();
  for (let li = 0; li < lines.length; li++) {
    const L = lines[li];
    if (/^ingredients:/.test(L)) { inIng = true; continue; }
    if (inIng && /^\S/.test(L)) inIng = false;
    if (!inIng) continue;
    const nm = L.match(/^(\s+)- name: /); if (nm) { k++; continue; }
    const am = L.match(/^(\s+)amount: /);
    if (am && list.some((x) => x.k === k)) insertAfter.set(li, `${am[1]}unit: ${list.find((x) => x.k === k).unit}`);
  }
  if (insertAfter.size !== list.length) throw new Error(`${s}: found ${insertAfter.size} of ${list.length}`);
  const out = []; lines.forEach((L, i) => { out.push(L); if (insertAfter.has(i)) { out.push(insertAfter.get(i)); restored++; } });
  fs.writeFileSync(f, out.join('\n').replace(/\n/g, crlf ? '\r\n' : '\n'));
  YAML.parse(out.join('\n').match(/^---\n([\s\S]*?)\n---/)[1]);
}
const kept = changes.filter((c) => !c.field.endsWith('.unit'));
for (const c of kept) if (removed.some((r) => r.slug === c.slug && r.field.replace('.unit', '.name') === c.field)) c.reason = c.reason.replace(/; unit ".*" removed \(name states the real item\)/, '');
fs.writeFileSync('/out/changes-ingredient-names-en.json', JSON.stringify(kept, null, 1));
console.log(JSON.stringify({ restored, files: Object.keys(bySlug).length, changesNow: kept.length }));
