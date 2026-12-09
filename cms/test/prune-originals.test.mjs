// V6-D-10: етапът „махане на копията на оригиналите“ трие от сглобената версия суровите копия на оригинали (чернови без
// трансформации), не пипа производните и пада, ако към копие има препратка.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.join(root, 'scripts/prune-raw-originals.mjs');
const run = (...a) => spawnSync(process.execPath, [script, ...a], { encoding: 'utf8' });

function fixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'prune-'));
  const content = path.join(tmp, 'content'), dist = path.join(tmp, 'dist');
  const orig = Buffer.from('RIFF-original-photo-bytes');
  fs.mkdirSync(path.join(content, 'chernova', 'photos'), { recursive: true });
  fs.writeFileSync(path.join(content, 'chernova', 'photos', '01-a.webp'), orig);
  fs.writeFileSync(path.join(content, 'chernova', 'index.md'), '---\npublication: draft\n---\n');
  fs.mkdirSync(path.join(dist, '_astro'), { recursive: true });
  fs.writeFileSync(path.join(dist, '_astro', '01-a.Hash1.webp'), orig); // сурово копие
  fs.writeFileSync(path.join(dist, '_astro', '01-a.Hash1_Z1x.webp'), Buffer.from('RIFF-original-photo-byteX')); // същият размер, друго съдържание
  fs.writeFileSync(path.join(dist, '_astro', 'other.webp'), Buffer.from('watermarked-derivative'));
  fs.writeFileSync(path.join(dist, 'index.html'), '<img src="/_astro/01-a.Hash1_Z1x.webp">');
  return { tmp, content, dist };
}

test('трие копие на оригинал без препратка, оставя производните', (t) => {
  const { tmp, content, dist } = fixture();
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const r = run(dist, '--content', content);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Махнати копия на оригинали: 1/);
  assert.equal(fs.existsSync(path.join(dist, '_astro', '01-a.Hash1.webp')), false);
  assert.ok(fs.existsSync(path.join(dist, '_astro', '01-a.Hash1_Z1x.webp')));
  assert.ok(fs.existsSync(path.join(dist, '_astro', 'other.webp')));
  // втори път няма какво да маха
  const r2 = run(dist, '--content', content);
  assert.equal(r2.status, 0);
  assert.match(r2.stdout, /Няма копия на оригинали/);
});

test('пада и не трие, ако страница сочи към копие на оригинал', (t) => {
  const { tmp, content, dist } = fixture();
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dist, 'page.html'), '<img src="/_astro/01-a.Hash1.webp">');
  const r = run(dist, '--content', content);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /има препратка/);
  assert.ok(fs.existsSync(path.join(dist, '_astro', '01-a.Hash1.webp')));
});

test('без dist или без оригинали – код 2', () => {
  assert.equal(run(path.join(os.tmpdir(), 'няма-такава-папка')).status, 2);
});

test('етапът е в конвейера веднага след сглобяването и преди проверката на защитата', () => {
  const src = fs.readFileSync(path.join(root, 'cms/lib/publish.mjs'), 'utf8');
  const build = src.indexOf("['сглобяване на сайта'"), prune = src.indexOf('scripts/prune-raw-originals.mjs'), check = src.indexOf('scripts/check-image-protection.mjs');
  assert.ok(build > 0 && prune > build && check > prune);
});
