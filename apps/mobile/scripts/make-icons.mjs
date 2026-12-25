// Икони от одобреното лого на сайта (само знакът: шапка, прибори, лента – без думи и без звезда).
// Употреба: node make-icons.mjs <хоризонталното лого> <изход> <папка за магазините>
import sharp from 'sharp';
import fs from 'node:fs';
const [logo, out, store] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(`${store}/apple`, { recursive: true }); fs.mkdirSync(`${store}/google`, { recursive: true });
const BG = { r: 21, g: 8, b: 9 };
const box = { left: 72, top: 128, width: 460, height: 430 };
const crop = await sharp(logo).extract(box).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = crop.info;
// Прозрачност по яркост над тъмния фон: ореолът около знака отпада, ръбовете остават гладки.
const rgba = Buffer.alloc(w * h * 4);
for (let i = 0; i < w * h; i++) {
  const [r, g, b] = [crop.data[i * 3], crop.data[i * 3 + 1], crop.data[i * 3 + 2]];
  const m = Math.max(r - BG.r, g - BG.g, b - BG.b);
  const a = Math.min(1, Math.max(0, (m - 34) / 46));
  rgba.set([r, g, b, Math.round(a * 255)], i * 4);
}
const mark = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
const place = async (size, markW, bg) => sharp({ create: { width: size, height: size, channels: 4, background: bg } }).composite([{ input: await sharp(mark).resize({ width: markW, kernel: 'lanczos3' }).toBuffer(), gravity: 'centre' }]);
const solid = { ...BG, alpha: 1 }, clear = { r: 0, g: 0, b: 0, alpha: 0 };
await (await place(1024, 760, solid)).flatten({ background: BG }).removeAlpha().png().toFile(`${out}/icon.png`);
await (await place(1024, 560, clear)).png().toFile(`${out}/icon-foreground.png`);
const white = async (size, markW, file) => {
  const { data, info } = await (await place(size, markW, clear)).raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < info.width * info.height; i++) data.fill(255, i * 4, i * 4 + 3);
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toFile(file);
};
await white(1024, 560, `${out}/icon-monochrome.png`);
await white(96, 84, `${out}/icon-notification.png`);
await (await place(512, 330, solid)).png().toFile(`${out}/splash-square.png`);
// Начален екран: знакът в тъмен кръг (Android 12+ изрязва картинката в кръг), четим и на светъл, и на тъмен фон.
await sharp(`${out}/splash-square.png`).composite([{ input: Buffer.from('<svg width="512" height="512"><circle cx="256" cy="256" r="254"/></svg>'), blend: 'dest-in' }]).png().toFile(`${out}/splash.png`);
fs.rmSync(`${out}/splash-square.png`);
await sharp(`${out}/icon.png`).toFile(`${store}/apple/icon-1024.png`);
await sharp(`${out}/icon.png`).resize(512).png().toFile(`${store}/google/icon-512.png`);
