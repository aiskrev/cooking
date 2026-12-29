// Постоянен проверим набор рецепти за бързо сглобяване: по три от всяка категория + посочените по име (петте мексикански от PR 155,
// рецепти с таймери, много снимки, стъпки без снимка). Употреба: node content-set.mjs <пълни рецепти> <изход>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const YAML = createRequire('/app/package.json')('yaml');
const [from, to] = process.argv.slice(2);
const NAMED = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'content-set.json'), 'utf8')).recipes;
const front = (f) => YAML.parse(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)[1]);
fs.mkdirSync(to, { recursive: true });
const pick = new Set(NAMED), by = {};
for (const s of fs.readdirSync(from).sort()) {
  const f = path.join(from, s, 'index.md'); if (!fs.existsSync(f)) { if (/\.json$/.test(s)) fs.copyFileSync(path.join(from, s), path.join(to, s)); continue; }
  const d = front(f); if ((d.publication ?? 'published') !== 'published' || !d.cover) continue;
  (by[d.category] ??= []).push(s); if (by[d.category].length <= 3) pick.add(s);
}
for (const s of pick) if (fs.existsSync(path.join(from, s))) fs.cpSync(path.join(from, s), path.join(to, s), { recursive: true });
console.log(`набор: ${fs.readdirSync(to).filter((s) => !/\./.test(s)).length} рецепти`);
