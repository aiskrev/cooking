// Настройки на сайта (спецификация §34): само обикновен текст с ограничена дължина, в един файл _site.json до рецептите.
// Сглобяването (src/site.config.ts) го чете; празна стойност = стойността по подразбиране от кода. Няма HTML, няма изпълним код, няма тайни.
import fs from 'node:fs';
import path from 'node:path';

export const FIELDS = [
  { key: 'bg.name', label: 'Име на сайта (български)', max: 80 },
  { key: 'bg.tagline', label: 'Подзаглавие (български)', max: 120 },
  { key: 'bg.description', label: 'Описание на сайта (български)', max: 300, long: true },
  { key: 'en.name', label: 'Site name (English)', max: 80 },
  { key: 'en.tagline', label: 'Tagline (English)', max: 120 },
  { key: 'en.description', label: 'Site description (English)', max: 300, long: true },
  { key: 'author', label: 'Автор в структурираните данни', max: 80 },
  { key: 'copyrightHolder.bg', label: 'Носител на авторските права (български)', max: 80 },
  { key: 'copyrightHolder.en', label: 'Copyright holder (English)', max: 80 },
];
const fileOf = (ctx) => path.join(ctx.config.contentDir, '_site.json');

export function readSettings(ctx) {
  try { const j = JSON.parse(fs.readFileSync(fileOf(ctx), 'utf8')); return j && typeof j === 'object' ? j : {}; } catch { return {}; }
}
const get = (o, key) => key.split('.').reduce((x, k) => (x && typeof x === 'object' ? x[k] : undefined), o);
const set = (o, key, v) => { const ks = key.split('.'); let x = o; ks.slice(0, -1).forEach((k) => { x = x[k] ??= {}; }); x[ks.at(-1)] = v; };

export function flatten(ctx) { const s = readSettings(ctx); return Object.fromEntries(FIELDS.map((f) => [f.key, typeof get(s, f.key) === 'string' ? get(s, f.key) : ''])); }

/** input: { 'bg.name': '…', … } (празен низ = по подразбиране). Връща {ok, changed} или {error}. */
export function saveSettings(ctx, input) {
  const before = flatten(ctx), out = {}, changed = [];
  for (const f of FIELDS) {
    if (!(f.key in input)) { if (before[f.key]) set(out, f.key, before[f.key]); continue; }
    const v = String(input[f.key] ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
    if (v.length > f.max) return { status: 422, error: `„${f.label}“: най-много ${f.max} знака.` };
    if (/[<>]/.test(v)) return { status: 422, error: `„${f.label}“: не са позволени „<“ и „>“ (само обикновен текст).` };
    if (v) set(out, f.key, v);
    if (v !== before[f.key]) changed.push(f.key);
  }
  const f = fileOf(ctx), tmp = f + '.tmp-' + process.pid;
  if (Object.keys(out).length) { fs.writeFileSync(tmp, JSON.stringify({ version: 1, ...out }, null, 2) + '\n', 'utf8'); fs.renameSync(tmp, f); }
  else fs.rmSync(f, { force: true });
  return { ok: true, changed };
}
