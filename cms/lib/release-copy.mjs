// Копиране на готовата версия в тома „releases“. Файл, който съвпада байт по байт с предишната версия, не се копира, а става
// твърда връзка към нея: двете версии са почти еднакви (~60 000 снимки), а дискът на сървъра е малък.
// Безопасно е, защото версиите никога не се променят „на място“, а изтриването на едната не засяга другата.
import fs from 'node:fs';
import path from 'node:path';

const CHUNK = 256 * 1024;
const YIELD_EVERY = 40; // файла; администрацията отговаря и докато трае копирането

function sameBytes(a, b, size, bufA, bufB) {
  const fa = fs.openSync(a, 'r');
  try {
    const fb = fs.openSync(b, 'r');
    try {
      for (let pos = 0; pos < size;) {
        const n = fs.readSync(fa, bufA, 0, CHUNK, pos);
        if (n === 0 || fs.readSync(fb, bufB, 0, n, pos) !== n || bufA.compare(bufB, 0, n, 0, n) !== 0) return false;
        pos += n;
      }
      return true;
    } finally { fs.closeSync(fb); }
  } finally { fs.closeSync(fa); }
}

/** Копира src в dest (нова папка). prev: папка на предишната версия или null. Връща { linked, copied, savedBytes }. */
export async function copyRelease(src, dest, prev = null) {
  const out = { linked: 0, copied: 0, savedBytes: 0 };
  const bufA = Buffer.allocUnsafe(CHUNK);
  const bufB = Buffer.allocUnsafe(CHUNK);
  let done = 0;

  const linkPrevious = (from, to, old) => {
    try {
      const a = fs.statSync(from);
      const b = fs.lstatSync(old);
      if (!b.isFile() || a.size !== b.size || (a.mode & 0o777) !== (b.mode & 0o777) || !sameBytes(from, old, a.size, bufA, bufB)) return false;
      fs.linkSync(old, to);
      out.savedBytes += a.size;
      return true;
    } catch { return false; } // няма такъв файл или файловата система не позволява връзка: обикновено копие
  };

  const walk = async (rel) => {
    fs.mkdirSync(path.join(dest, rel), { recursive: true });
    for (const e of fs.readdirSync(path.join(src, rel), { withFileTypes: true })) {
      const r = path.join(rel, e.name);
      const from = path.join(src, r);
      const to = path.join(dest, r);
      if (e.isDirectory()) { await walk(r); continue; }
      if (e.isSymbolicLink()) { fs.symlinkSync(fs.readlinkSync(from), to); continue; }
      if (prev && linkPrevious(from, to, path.join(prev, r))) out.linked++;
      else { fs.copyFileSync(from, to); out.copied++; }
      if (++done % YIELD_EVERY === 0) await new Promise((next) => setImmediate(next));
    }
  };
  await walk('');
  return out;
}
