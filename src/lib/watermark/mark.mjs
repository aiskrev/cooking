// Построяване на самия знак като векторна графика (SVG, генерирана вътрешно – никога от външен/качен файл).
// Текстът е от векторни контури на Lora (glyphs.mjs): без шрифт при изпълнение, еднакъв резултат на всяка машина.
import { GLYPHS, GLYPH_META } from './glyphs.mjs';

const UPM = GLYPH_META.upm;
const fmt = (n) => String(Math.round(n * 100) / 100);

/** Знаци, които няма да могат да се начертаят (за проверка на настройките). */
export function unsupportedChars(text) {
  return [...String(text)].filter((ch) => ch !== ' ' && !GLYPHS[ch]);
}

/** Подрежда текст в единици на шрифта (1000 = 1 em). tracking – допълнително разстояние (в em). */
export function layoutText(text, tracking = 0) {
  const items = [];
  let x = 0;
  for (const ch of String(text)) {
    if (ch === ' ') { x += GLYPH_META.space + tracking * UPM; continue; }
    const g = GLYPHS[ch];
    if (!g) throw new Error(`Неподдържан знак за знака: „${ch}“`);
    items.push({ d: g[1], x });
    x += g[0] + tracking * UPM;
  }
  return { items, width: Math.max(0, x - tracking * UPM) };
}

/** SVG-фрагмент за текст с начало (x,y=базова линия) и размер на шрифта в единици на чертежа. */
function textMarkup(text, { size, x, y, tracking = 0, anchor = 'start' }) {
  const { items, width } = layoutText(text, tracking);
  const k = size / UPM;
  const w = width * k;
  const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
  const body = items.map((it) => `<path transform="translate(${fmt(x0 + it.x * k)} ${fmt(y)}) scale(${+k.toFixed(6)})" d="${it.d}"/>`).join('');
  return { markup: body, width: w };
}

/** Чертежи в „единици на чертежа“ (1 единица ≈ 1/1000 от ширината на шрифта). Връща { markup, w, h } с начало (0,0). */
function drawSignature(cfg) {
  const S = 1000; // размер на фирменото име
  const cap = GLYPH_META.capHeight / UPM * S;
  const top = 0;
  const base1 = top + cap * 1.06;
  const brand = textMarkup(cfg.brandText, { size: S, x: 0, y: base1, tracking: 0.012 });
  const W = brand.width;
  const ds = cfg.domainLabel ? 470 : 0;
  let markup = brand.markup, h = base1 + S * 0.26;
  if (cfg.domainLabel) {
    const label = cfg.rightsLine ? `${cfg.rightsLine}  ·  ${cfg.domainLabel}` : cfg.domainLabel;
    let size = ds;
    let dom = textMarkup(label, { size, x: W, y: 0, tracking: 0.07, anchor: 'end' });
    if (dom.width > W * 0.82) { size = ds * (W * 0.82) / dom.width; dom = textMarkup(label, { size, x: W, y: 0, tracking: 0.07, anchor: 'end' }); }
    const base2 = base1 + S * 0.26 + size * 0.95;
    dom = textMarkup(label, { size, x: W, y: base2, tracking: 0.07, anchor: 'end' });
    const ruleY = base2 - size * 0.3;
    const gap = S * 0.16;
    const ruleEnd = W - dom.width - gap;
    markup += dom.markup;
    if (ruleEnd > S * 0.3) markup += `<path fill="none" stroke-width="${fmt(S * 0.026)}" stroke-linecap="butt" d="M0 ${fmt(ruleY)}H${fmt(ruleEnd)}"/>`;
    h = base2 + size * 0.28;
  }
  return { markup, w: W, h };
}

/** Пръстен с монограма (напр. „МК“). Квадрат със страна 2R. */
function drawRing(cfg, R = 500) {
  const stroke = R * 0.075;
  const size = R * 0.86;
  const cap = GLYPH_META.capHeight / UPM * size;
  const t = textMarkup(cfg.monogramText, { size, x: R, y: R + cap / 2, tracking: 0.04, anchor: 'middle' });
  return { markup: `<circle cx="${R}" cy="${R}" r="${fmt(R - stroke / 2)}" fill="none" stroke-width="${fmt(stroke)}"/>` + t.markup, w: 2 * R, h: 2 * R };
}

/** Монограма + кратък адрес (вариант B): пръстен вляво, адресът вдясно, вертикално центриран. */
function drawLockup(cfg) {
  const R = 500, ring = drawRing(cfg, R);
  const size = 330;
  const cap = GLYPH_META.capHeight / UPM * size;
  const gap = 420;
  const dom = textMarkup(cfg.domainLabel || '', { size, x: 2 * R + gap, y: R + cap / 2, tracking: 0.08 });
  const rule = `<path fill="none" stroke-width="${fmt(R * 0.03)}" d="M${2 * R + gap / 2} ${R * 0.35}V${R * 1.65}"/>`;
  return { markup: ring.markup + (cfg.domainLabel ? rule + dom.markup : ''), w: cfg.domainLabel ? 2 * R + gap + dom.width : 2 * R, h: 2 * R };
}

export function markAspect(kind, cfg) {
  const d = kind === 'signature' ? drawSignature(cfg) : kind === 'lockup' ? drawLockup(cfg) : drawRing(cfg);
  return d.w / d.h;
}

/**
 * Готов SVG за знака с ширина `w` px (височината следва пропорциите).
 * colors: { fg, shadow } ; opacity – непрозрачност на цялото; shadowRatio – яркост на „противоположния щрих“ спрямо знака.
 * Връща { svg: Buffer, width, height, pad } – pad е вътрешният ръб за сянката (за позициониране).
 */
export function buildMark(kind, cfg, { w, fg, shadow, opacity, shadowRatio = 0.5, shadowPx = 1 }) {
  const d = kind === 'signature' ? drawSignature(cfg) : kind === 'lockup' ? drawLockup(cfg) : drawRing(cfg);
  const k = w / d.w;
  const h = Math.max(1, Math.round(d.h * k));
  const pad = Math.ceil(shadowPx) + 1;
  const W = Math.round(w) + 2 * pad, H = h + 2 * pad;
  const inner = `<g transform="translate(${pad} ${pad}) scale(${+k.toFixed(6)})">${d.markup}</g>`;
  const shade = `<g transform="translate(${fmt(shadowPx)} ${fmt(shadowPx)})" fill="${shadow}" stroke="${shadow}" opacity="${fmt(shadowRatio)}">${inner}</g>`;
  const main = `<g fill="${fg}" stroke="${fg}">${inner}</g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g opacity="${fmt(opacity)}">${shade}${main}</g></svg>`;
  return { svg: Buffer.from(svg, 'utf8'), width: W, height: H, pad, innerW: Math.round(w), innerH: h };
}
