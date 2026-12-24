import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { copyRelease } from '../lib/release-copy.mjs';

const tree = (root, files) => { for (const [f, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), body); } };
const read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
const ino = (d, f) => fs.statSync(path.join(d, f)).ino;
const setup = (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rel-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return ['build', 'old', 'new'].map((n) => path.join(root, n));
};

test('еднаквите файлове са връзки, променените и новите са копия', async (t) => {
  const [build, old, next] = setup(t);
  const big = 'x'.repeat(300 * 1024); // повече от едно четене
  tree(old, { 'index.html': 'стар', '_astro/a.webp': big, '_astro/b.webp': `${big}1`, 'gone.html': 'махната', 'empty.txt': '' });
  tree(build, { 'index.html': 'нов!', '_astro/a.webp': big, '_astro/b.webp': `${big}2`, '_astro/c.webp': 'c', 'empty.txt': '' });

  const r = await copyRelease(build, next, old);

  assert.deepEqual(r, { linked: 2, copied: 3, savedBytes: big.length });
  assert.equal(ino(next, '_astro/a.webp'), ino(old, '_astro/a.webp'));
  assert.notEqual(ino(next, '_astro/b.webp'), ino(old, '_astro/b.webp'), 'същият размер, но друго съдържание');
  for (const f of ['index.html', '_astro/a.webp', '_astro/b.webp', '_astro/c.webp', 'empty.txt']) assert.equal(read(next, f), read(build, f));
  assert.equal(fs.existsSync(path.join(next, 'gone.html')), false);
  assert.equal(read(old, 'index.html'), 'стар');
});

test('изтриването на старата версия не засяга новата', async (t) => {
  const [build, old, next] = setup(t);
  tree(old, { 'a.webp': 'снимка' });
  tree(build, { 'a.webp': 'снимка' });
  await copyRelease(build, next, old);
  fs.rmSync(old, { recursive: true });
  fs.rmSync(build, { recursive: true });
  assert.equal(read(next, 'a.webp'), 'снимка');
});

test('без предишна версия или когато връзка не може: пълно копие', async (t) => {
  const [build, old, next] = setup(t);
  tree(build, { 'a.webp': 'снимка', 'bg/index.html': 'б' });
  assert.deepEqual(await copyRelease(build, next, null), { linked: 0, copied: 2, savedBytes: 0 });
  fs.rmSync(next, { recursive: true });
  tree(old, { 'a.webp': 'снимка' });
  t.mock.method(fs, 'linkSync', () => { throw Object.assign(new Error('EXDEV'), { code: 'EXDEV' }); });
  assert.deepEqual(await copyRelease(build, next, old), { linked: 0, copied: 2, savedBytes: 0 });
  assert.equal(read(next, 'a.webp'), 'снимка');
});
