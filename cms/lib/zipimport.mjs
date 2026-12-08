// Внос на ZIP пакет с рецепти и снимки (спецификация §24). Собствен, малък разбирач на ZIP (без нови зависимости) със защита от:
// път извън папката (ZIP Slip), шифровани и ZIP64 архиви, „бомби“ (ограничения на брой, размер и степен на компресия), несъответствие на размера/CRC.
// Структура: <адрес>/recipe.json ({data, body, order?, cover?}) или <адрес>/index.md, снимки в <адрес>/photos/ или направо в папката;
// един рецепт в корена на архива също е допустим. Папка само със снимки (без рецепта) НЕ се създава – няма да се измислят данни за ястието.
import zlib from 'node:zlib';
import path from 'node:path';
import sharp from 'sharp';
import { parseMarkdown } from './recipes.mjs';

export const ZIP_LIMITS = { entries: 600, totalBytes: 400 * 1024 * 1024, ratio: 200 };
const IMG_RE = /\.(jpe?g|png|webp|avif)$/i;

export class ZipError extends Error {}

/** Чете централния указател и връща [{name, size, read()}]. Нищо не се разархивира, докато не се извика read(). */
export function readZip(buf, { maxEntryBytes = 25 * 1024 * 1024, limits = ZIP_LIMITS } = {}) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) throw new ZipError('Файлът не е ZIP архив.');
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new ZipError('Файлът не е ZIP архив (липсва краен запис).');
  const count = buf.readUInt16LE(eocd + 10), cdSize = buf.readUInt32LE(eocd + 12), cdOff = buf.readUInt32LE(eocd + 16);
  if (count === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) throw new ZipError('ZIP64 архиви не се поддържат.');
  if (count > limits.entries) throw new ZipError(`Архивът има твърде много файлове (най-много ${limits.entries}).`);
  if (cdOff + cdSize > buf.length) throw new ZipError('Повреден ZIP архив.');
  const entries = []; let p = cdOff, total = 0;
  for (let i = 0; i < count; i++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw new ZipError('Повреден ZIP архив (централен указател).');
    const flags = buf.readUInt16LE(p + 8), method = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16);
    const csize = buf.readUInt32LE(p + 20), usize = buf.readUInt32LE(p + 24), nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lho = buf.readUInt32LE(p + 42);
    if (p + 46 + nl > buf.length) throw new ZipError('Повреден ZIP архив.');
    const name = buf.subarray(p + 46, p + 46 + nl).toString((flags & 0x800) ? 'utf8' : 'utf8');
    p += 46 + nl + el + cl;
    if (name.endsWith('/')) continue; // папка
    if (flags & 1) throw new ZipError('Шифровани архиви не се поддържат.');
    if (csize === 0xffffffff || usize === 0xffffffff) throw new ZipError('ZIP64 архиви не се поддържат.');
    if (!safeName(name)) throw new ZipError(`Опасен път в архива: „${name.slice(0, 80)}“.`);
    if (![0, 8].includes(method)) throw new ZipError(`Неподдържан метод на компресия в „${name}“.`);
    if (usize > maxEntryBytes && IMG_RE.test(name)) throw new ZipError(`„${name}“ е по-голям от ${Math.round(maxEntryBytes / 1048576)} MB.`);
    if (usize > 4 * 1024 * 1024 && !IMG_RE.test(name)) throw new ZipError(`„${name}“ е твърде голям файл с данни.`);
    if (csize > 0 && usize / csize > limits.ratio && usize > 1024 * 1024) throw new ZipError(`Подозрителна степен на компресия в „${name}“.`);
    total += usize;
    if (total > limits.totalBytes) throw new ZipError('Архивът е твърде голям след разархивиране.');
    entries.push({
      name, size: usize,
      read() {
        if (lho + 30 > buf.length || buf.readUInt32LE(lho) !== 0x04034b50) throw new ZipError('Повреден ZIP архив (локален запис).');
        const start = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
        if (start + csize > buf.length) throw new ZipError('Повреден ZIP архив (данни).');
        const raw = buf.subarray(start, start + csize);
        let out;
        try { out = method === 0 ? Buffer.from(raw) : zlib.inflateRawSync(raw, { maxOutputLength: usize }); } catch { throw new ZipError(`„${name}“ не може да се разархивира.`); }
        if (out.length !== usize || zlib.crc32(out) !== crc) throw new ZipError(`„${name}“ е повреден (размер или контролна сума).`);
        return out;
      },
    });
  }
  return entries;
}

function safeName(n) {
  if (!n || n.includes('\0') || n.includes('\\') || n.startsWith('/') || /^[A-Za-z]:/.test(n)) return false;
  return !n.split('/').some((s) => s === '..' || s === '');
}

const natural = (a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });

/** Групира файловете по рецепта. Връща [{ key, recipe: {slug?, data, body, order?, cover?}|null, error?, images: [{name, entry}] }]. */
export function groupEntries(entries) {
  const groups = new Map();
  for (const e of entries) {
    if (e.name.startsWith('__MACOSX/') || path.posix.basename(e.name) === '.DS_Store') continue;
    const parts = e.name.split('/');
    const key = parts.length > 1 ? parts[0] : '';
    const rel = parts.length > 1 ? parts.slice(1).join('/') : parts[0];
    const g = groups.get(key) ?? { key, files: [] };
    g.files.push({ rel, entry: e }); groups.set(key, g);
  }
  const out = [];
  for (const g of groups.values()) {
    const res = { key: g.key, recipe: null, error: null, images: [] };
    const rf = g.files.find((f) => f.rel === 'recipe.json') ?? g.files.find((f) => f.rel === 'index.md');
    for (const f of g.files) if (IMG_RE.test(f.rel) && (f.rel.split('/').length === 1 || (f.rel.split('/').length === 2 && f.rel.startsWith('photos/')))) res.images.push({ name: path.posix.basename(f.rel), entry: f.entry });
    if (!rf && !res.images.length) continue; // нищо за внасяне (напр. само README)
    if (rf) {
      try {
        const text = rf.entry.read().toString('utf8');
        if (rf.rel === 'recipe.json') {
          const j = JSON.parse(text);
          res.recipe = { slug: j.slug, data: j.data && typeof j.data === 'object' ? j.data : j, body: j.body ?? '', order: Array.isArray(j.order) ? j.order.map(String) : null, cover: j.cover ? String(j.cover) : null };
        } else { const { data, body } = parseMarkdown(text); res.recipe = { slug: data.slug, data, body, order: null, cover: null }; }
      } catch (e) { res.error = e instanceof ZipError ? e.message : 'Неразбираем файл с рецептата (' + String(e.message).slice(0, 60) + ').'; }
    } else res.error = 'Папка само със снимки: няма recipe.json или index.md. Рецепта не се измисля от снимки – добавете файла с рецептата.';
    const byName = new Map(res.images.map((i) => [i.name, i]));
    if (res.recipe?.order) {
      const ordered = res.recipe.order.map((n) => byName.get(n)).filter(Boolean);
      res.images = [...ordered, ...res.images.filter((i) => !ordered.includes(i)).sort((a, b) => natural(a.name, b.name))];
    } else res.images.sort((a, b) => natural(a.name, b.name)); // начален ред по име на файла; коригира се визуално след внос
    out.push(res);
  }
  return out;
}

/** Бърза проверка на снимка: сигнатура и размери (без запис). */
export async function checkImage(buf, maxPixels) {
  try {
    const m = await sharp(buf, { limitInputPixels: maxPixels, failOn: 'error' }).metadata();
    if (!['jpeg', 'png', 'webp', 'heif', 'avif'].includes(m.format) || !m.width || !m.height) return 'неподдържан формат';
    return null;
  } catch { return 'повреден файл или твърде голяма резолюция'; }
}
