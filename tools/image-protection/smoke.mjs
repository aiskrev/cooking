import sharp from 'sharp';
import fs from 'node:fs';
import { normalizeSettings } from '../../src/lib/watermark/config.mjs';
import { resolveParams, composeWatermark, toRaw } from '../../src/lib/watermark/render.mjs';
const [,, src, outDir, width = '1440'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const base = await toRaw(sharp(src).rotate().resize({ width: +width, withoutEnlargement: true }));
for (const variant of ['signature', 'monogram', 'dual']) {
  const { settings } = normalizeSettings({ variant });
  const p = resolveParams(settings, 'hero', null, base.info.width, base.info.height);
  const t = Date.now();
  const r = await composeWatermark(base.data, base.info, p);
  await sharp(r.data, { raw: { width: r.info.width, height: r.info.height, channels: r.info.channels } }).jpeg({ quality: 88 }).toFile(`${outDir}/${variant}.jpg`);
  console.log(variant, Date.now() - t, 'ms', JSON.stringify(r.report));
}
