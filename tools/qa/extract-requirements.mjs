// Извлича атомарните изисквания от замразената оригинална спецификация (docs/admin/audit/ORIGINAL_REQUIREMENTS.md).
// Всеки ред-точка (* , - , 1.) вътре в раздел 01–49 е едно изискване; заглавният текст на раздела се пази като контекст.
import fs from 'node:fs';
const src = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n').split('\n');
const rows = []; let sec = null, title = '', sub = '', n = 0;
for (let i = 0; i < src.length; i++) {
  const l = src[i];
  const h = /^(\d{2})\. ([A-Z][A-Z0-9 ,&/'’—–:-]{5,})$/.exec(l);
  if (h) { sec = h[1]; title = h[2]; sub = ''; n = 0; continue; }
  if (!sec) continue;
  if (/^[A-Z][A-Za-z ,&/'’-]{3,60}:$/.test(l)) { sub = l.replace(/:$/, ''); continue; }
  const b = /^\s*(?:[*-]|\d{1,2}\.)\s+(.{4,})$/.exec(l);
  if (b) { n++; rows.push({ id: `S${sec}-${String(n).padStart(3, '0')}`, section: sec, sectionTitle: title, group: sub, line: i + 1, text: b[1].trim() }); }
}
fs.writeFileSync(process.argv[3], JSON.stringify(rows, null, 1));
const bySec = {}; rows.forEach((r) => { bySec[r.section] = (bySec[r.section] || 0) + 1; });
console.log(rows.length, JSON.stringify(bySec));
