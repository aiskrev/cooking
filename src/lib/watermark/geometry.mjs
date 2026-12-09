// Чиста геометрия на знака: размери, позиции, избор на вариант. Без входно-изходни операции – лесно за тестване.
import { MONOGRAM_ONLY_BELOW, ANCHORS } from './config.mjs';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Относителна ширина на основния знак според ширината на резултата (начални стойности за визуален тест). */
export function primaryRelWidth(outW) {
  if (outW >= 1400) return 0.18; // герой: 15–20 %
  if (outW >= 900) return 0.2; // галерия: 17–22 %
  return 0.26; // по-малките: пропорционално по-широк, за да остане четим
}

/** Кой знак реално се чертае при дадена ширина. Малките изображения получават само монограма (без вторичен знак). */
export function effectiveVariant(variant, outW) {
  if (outW < MONOGRAM_ONLY_BELOW) return { primary: 'ring', secondary: false };
  if (variant === 'signature') return { primary: 'signature', secondary: false };
  if (variant === 'monogram') return { primary: 'lockup', secondary: false };
  return { primary: 'signature', secondary: true };
}

/** Размер на основния знак (px). Монограмата-пръстен при малки изображения е квадратна. */
export function primarySize(kind, outW, outH, scale, aspect) {
  if (kind === 'ring') {
    const d = clamp(Math.round(outW * 0.13 * scale), 28, 120);
    return { w: d, h: d };
  }
  const w = Math.round(clamp(outW * primaryRelWidth(outW) * scale, 90, outW * 0.5));
  return { w, h: Math.round(w / aspect) };
}

/** Размер на вторичния знак: 6–10 % от ширината. */
export function secondarySize(outW, scale) {
  const d = Math.round(clamp(outW * 0.08 * Math.sqrt(scale), 40, 170));
  return { w: d, h: d };
}

export const insetPx = (outW, outH, insetPct) => Math.round((insetPct / 100) * Math.min(outW, outH));

/** Горен-ляв ъгъл на кутия boxW×boxH, закотвена в една от 9 позиции; dx/dy са отместване в % от ширината/височината. */
export function anchorPosition(anchor, outW, outH, boxW, boxH, inset, dxPct = 0, dyPct = 0) {
  if (!ANCHORS.includes(anchor)) throw new Error(`Непозната позиция: ${anchor}`);
  const col = anchor.includes('W') ? 0 : anchor.includes('E') ? 2 : 1;
  const row = anchor.includes('N') ? 0 : anchor.includes('S') ? 2 : 1;
  let left = col === 0 ? inset : col === 2 ? outW - boxW - inset : Math.round((outW - boxW) / 2);
  let top = row === 0 ? inset : row === 2 ? outH - boxH - inset : Math.round((outH - boxH) / 2);
  left += Math.round((dxPct / 100) * outW);
  top += Math.round((dyPct / 100) * outH);
  return { left: clamp(left, 0, Math.max(0, outW - boxW)), top: clamp(top, 0, Math.max(0, outH - boxH)) };
}

/** Противоположен ъгъл за вторичния знак (само ъгли/ръбове; центърът не се ползва агресивно). */
export function oppositeAnchor(anchor) {
  const map = { NW: 'SE', N: 'S', NE: 'SW', W: 'E', C: 'NW', E: 'W', SW: 'NE', S: 'N', SE: 'NW' };
  return map[anchor];
}

/** Позиция на вторичния знак: по-навътре от ръба (≈ 18 % от страните), а не плътно в ъгъла – „вътрешна“ зона срещу изрязване. */
export function secondaryPosition(primaryAnchor, outW, outH, box, dxPct = 0, dyPct = 0) {
  const a = oppositeAnchor(primaryAnchor);
  const inset = Math.round(0.18 * Math.min(outW, outH));
  return anchorPosition(a, outW, outH, box.w, box.h, inset, dxPct, dyPct);
}

/** Ограничава крайните размери по най-дългата страна според ролята; никога не увеличава. Връща { width, height, scale }. */
export function capToRole(width, height, maxLongEdge) {
  const long = Math.max(width, height);
  if (!maxLongEdge || long <= maxLongEdge) return { width, height, scale: 1 };
  const s = maxLongEdge / long;
  return { width: Math.max(1, Math.round(width * s)), height: Math.max(1, Math.round(height * s)), scale: s };
}
