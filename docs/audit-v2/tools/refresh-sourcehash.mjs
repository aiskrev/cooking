import fs from 'node:fs'; import path from 'node:path';
import { readAll, sourceHash, translationState } from '/app/scripts/lib/translation.mjs';
const dir = process.argv[2]; const items = readAll(dir); let n = 0, ok = 0, bad = [];
for (const it of items) { if (!it.bg || !it.en) continue; const st = translationState(it); if (st !== 'outdated') { ok++; continue; }
  const now = sourceHash(it.bg, it.bgBody); const file = path.join(it.dir, 'index.en.md'); const t = fs.readFileSync(file, 'utf8'); const re = /^(  sourceHash: )("?)([0-9a-f]{16})("?)$/m;
  if (!re.test(t)) { bad.push(it.slug); continue; } fs.writeFileSync(file, t.replace(re, `$1$2${now}$4`)); n++; }
console.log('refreshed', n, 'already-current', ok, 'no-line', bad);
