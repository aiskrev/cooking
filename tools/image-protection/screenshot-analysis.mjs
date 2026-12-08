// Анализ: дали знакът присъства в пикселите на екранна снимка на директно отворена снимка (1:1).
// Употреба: node screenshot-analysis.mjs <screenshot.png> <derivative> <original-source> <out.json>
import sharp from 'sharp';
import fs from 'node:fs';
const [, , shot, deriv, orig, out] = process.argv;
const d = await sharp(deriv).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = d.info;
const s = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const o = await sharp(orig).resize(W, H, { fit: 'fill' }).removeAlpha().raw().toBuffer();
// екранната снимка е на страница с фон; намираме отместване (0,0) ако размерът съвпада, иначе центрираме
const sw = s.info.width, sh = s.info.height;
const ox = Math.max(0, Math.floor((sw - W) / 2)), oy = Math.max(0, Math.floor((sh - H) / 2));
const px = (buf, w, x, y, c) => buf[(y * w + x) * 3 + c];
function mad(a, wa, ax, ay, b, wb, bx, by, region) {
  let sum = 0, n = 0;
  for (let y = region.y0; y < region.y1; y++) for (let x = region.x0; x < region.x1; x++) for (let c = 0; c < 3; c++) { sum += Math.abs(px(a, wa, ax + x, ay + y, c) - px(b, wb, bx + x, by + y, c)); n++; }
  return sum / n;
}
const reg = (fx0, fy0, fx1, fy1) => ({ x0: Math.floor(W * fx0), y0: Math.floor(H * fy0), x1: Math.floor(W * fx1), y1: Math.floor(H * fy1) });
const SE = reg(0.62, 0.84, 0.98, 0.98), NW = reg(0.02, 0.02, 0.38, 0.16), MID = reg(0.35, 0.35, 0.65, 0.65);
const res = { derivative: [W, H], screenshot: [sw, sh], offset: [ox, oy] };
for (const [name, r] of [['SE_основен', SE], ['NW_вторичен', NW], ['център', MID]]) {
  res[name] = {
    екранна_снимка_спрямо_производната: +mad(s.data, sw, ox, oy, d.data, W, 0, 0, r).toFixed(2),
    производната_спрямо_немаркиран_оригинал: +mad(d.data, W, 0, 0, o, W, 0, 0, r).toFixed(2),
    екранна_снимка_спрямо_немаркиран_оригинал: +mad(s.data, sw, ox, oy, o, W, 0, 0, r).toFixed(2),
  };
}
fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
