// Проверка на целостта след одита – вътре в изолирания контейнер на CMS (само четене).
//   node tools/qa/audit-integrity.mjs <изходен json>
// Сверява: оригиналите (SHA-256 спрямо audit-seed.json), BG/EN ключове и ред, валидни препратки (заглавна/герой/социална/стъпки),
// поредни номера 1..n, файлове без описание и описания без файл, записи в журнала.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parse } from 'yaml';
import { createContext } from '../../cms/lib/ctx.mjs';

const out = process.argv[2];
const ctx = createContext();
const seed = JSON.parse(fs.readFileSync(path.join(ctx.config.dataDir, 'audit-seed.json'), 'utf8'));
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const fm = (f) => { const t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); const m = /^---\n([\s\S]*?)\n---/.exec(t); return m ? parse(m[1]) : null; };
const R = { originals: { checked: 0, same: 0, changed: [], missing: [] }, recipes: {}, problems: [] };

for (const [k, h] of Object.entries(seed.hashes)) {
  if (!k.startsWith('originals/')) continue;
  const f = path.join(ctx.paths.originals, k.slice('originals/'.length));
  R.originals.checked++;
  if (!fs.existsSync(f)) R.originals.missing.push(k);
  else if (sha(f) === h) R.originals.same++;
  else R.originals.changed.push(k);
}
for (const slug of fs.readdirSync(ctx.config.contentDir).filter((s) => s.startsWith('audit-')).sort()) {
  const dir = path.join(ctx.config.contentDir, slug);
  const d = fm(path.join(dir, 'index.md')) ?? {};
  const e = fs.existsSync(path.join(dir, 'index.en.md')) ? fm(path.join(dir, 'index.en.md')) : null;
  const files = fs.existsSync(path.join(dir, 'photos')) ? fs.readdirSync(path.join(dir, 'photos')).filter((f) => /\.(webp|jpe?g|png|avif)$/i.test(f)) : [];
  const meta = d.photos ?? {}; const keys = Object.keys(meta);
  const ord = keys.map((k) => meta[k]?.order).sort((a, b) => a - b);
  const x = {
    photos: files.length,
    contiguous: ord.every((v, i) => v === i + 1),
    metaWithoutFile: keys.filter((k) => !files.includes(k)),
    fileWithoutMeta: files.filter((f) => !(f in meta)),
    brokenRoles: ['cover', 'hero', 'social'].filter((k) => d[k] && !files.includes(d[k])),
    brokenSteps: (d.steps ?? []).map((s, i) => [i + 1, s?.photo]).filter(([, p]) => p && !files.includes(p)).map(([i]) => i),
    coverMissing: files.length > 0 && !d.cover,
    // EN: снимки само в EN (остарели) са грешка; нови снимки само в BG чакат превод (предупреждение); редът се сверява за общите
    en: e ? (() => {
      const ep = e.photos ?? {}; const shared = keys.filter((k) => k in ep);
      return { extraInEn: Object.keys(ep).filter((k) => !(k in meta)), pendingTranslation: keys.filter((k) => !(k in ep)), orderMatch: shared.every((k) => ep[k]?.order === meta[k]?.order), status: e.translation?.status ?? null };
    })() : null,
  };
  R.recipes[slug] = x;
  const bad = [];
  if (!x.contiguous) bad.push('номерата не са 1..n');
  if (x.metaWithoutFile.length) bad.push('описание без файл: ' + x.metaWithoutFile.join(','));
  if (x.fileWithoutMeta.length) bad.push('файл без описание: ' + x.fileWithoutMeta.join(','));
  if (x.brokenRoles.length) bad.push('невалидна роля: ' + x.brokenRoles.join(','));
  if (x.brokenSteps.length) bad.push('невалидна снимка на стъпка: ' + x.brokenSteps.join(','));
  if (x.coverMissing) bad.push('няма заглавна');
  if (x.en && x.en.extraInEn.length) bad.push('в EN има снимки, които ги няма в BG: ' + x.en.extraInEn.join(','));
  if (x.en && !x.en.orderMatch) bad.push('EN редът на общите снимки се различава');
  if (x.en && x.en.pendingTranslation.length) (R.warnings ??= []).push(`${slug}: ${x.en.pendingTranslation.length} нови снимки чакат превод (EN статус: ${x.en.status})`);
  if (bad.length) R.problems.push(`${slug}: ${bad.join('; ')}`);
}
R.audit = Object.fromEntries(ctx.db.all("SELECT action, COUNT(*) AS n FROM audit_events WHERE action LIKE 'media.%' GROUP BY action").map((r) => [r.action, r.n]));
R.ok = R.problems.length === 0 && R.originals.changed.length === 0;
fs.writeFileSync(out, JSON.stringify(R, null, 1));
console.log(JSON.stringify({ ok: R.ok, originals: { checked: R.originals.checked, same: R.originals.same, changed: R.originals.changed.length, missing: R.originals.missing.length }, problems: R.problems, warnings: R.warnings ?? [], audit: R.audit }));
ctx.db.close();
process.exit(R.ok ? 0 : 1);
