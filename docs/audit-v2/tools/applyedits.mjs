// Applies reviewed editorial edits: exact substring replacement in index.md / index.en.md.
// Each edit must match exactly once; after writing, the YAML is re-parsed and the new text must be present.
// Usage (inside the CMS image, recipes mounted at /r): node applyedits.mjs <edits.json> [apply]
// Appends applied edits to /out/RECIPE_EDITORIAL_CHANGES.json (array of {batch, slug, lang, field, before, after, reason}).
import fs from 'node:fs'; import YAML from 'yaml';
const [file, mode] = process.argv.slice(2); const APPLY = mode === 'apply';
const edits = JSON.parse(fs.readFileSync(file, 'utf8'));
const log = fs.existsSync('/out/RECIPE_EDITORIAL_CHANGES.json') ? JSON.parse(fs.readFileSync('/out/RECIPE_EDITORIAL_CHANGES.json', 'utf8')) : [];
const errors = []; const touched = new Map();
for (const e of edits) {
  const f = `/r/${e.slug}/${e.lang === 'en' ? 'index.en.md' : 'index.md'}`;
  const t = touched.get(f) ?? fs.readFileSync(f, 'utf8');
  const n = t.split(e.before).length - 1;
  if (n !== 1) { errors.push(`${e.slug} ${e.lang} ${e.field}: "${e.before.slice(0, 60)}" found ${n}×`); continue; }
  touched.set(f, t.replace(e.before, () => e.after));
}
for (const [f, t] of touched) {
  const fm = YAML.parse(t.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)[1]);
  const flat = JSON.stringify(fm);
  for (const e of edits.filter((x) => f.endsWith(`/${x.slug}/${x.lang === 'en' ? 'index.en.md' : 'index.md'}`)))
    if (!flat.includes(JSON.stringify(e.check ?? e.after).slice(1, -1))) errors.push(`${e.slug} ${e.lang}: after-text not found in parsed YAML`);
}
if (errors.length) { console.log('ERRORS\n' + errors.join('\n')); process.exit(1); }
if (APPLY) {
  for (const [f, t] of touched) fs.writeFileSync(f, t);
  fs.writeFileSync('/out/RECIPE_EDITORIAL_CHANGES.json', JSON.stringify(log.concat(edits), null, 1));
}
console.log(JSON.stringify({ apply: APPLY, edits: edits.length, files: touched.size }));
