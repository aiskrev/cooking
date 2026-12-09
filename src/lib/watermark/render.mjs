// Нанасяне на видимия знак ВЪРХУ пикселите на публичната производна (никога върху оригинала).
// Входът е вече преоразмерена (и завъртяна по EXIF) растерна снимка; изходът е същата снимка със знак „изпечен“ в пикселите.
import sharp from 'sharp';
import { PIPELINE_VERSION, WATERMARK_VERSION, DEFAULT_SETTINGS, ROLES, DEFAULT_ROLE, normalizeOverride, canonical, sha256hex } from './config.mjs';
import { effectiveVariant, primarySize, secondarySize, insetPx, anchorPosition, secondaryPosition, capToRole } from './geometry.mjs';
import { buildMark, markAspect } from './mark.mjs';

const LIGHT = '#FBF7F0'; // слонова кост
const DARK = '#1B1410'; // топло черно
const BRIGHT_ABOVE = 0.56; // средна яркост над това => тъмен знак

/** Средна яркост (0–1) и разсейване на правоъгълна област от суров буфер (редки проби – бързо и детерминирано). */
export function regionLuma(raw, info, box) {
  const { width: W, height: H, channels: C } = info;
  const x0 = Math.max(0, box.left), y0 = Math.max(0, box.top);
  const x1 = Math.min(W, box.left + box.w), y1 = Math.min(H, box.top + box.h);
  const stepX = Math.max(1, Math.floor((x1 - x0) / 48)), stepY = Math.max(1, Math.floor((y1 - y0) / 24));
  let n = 0, s = 0, s2 = 0;
  for (let y = y0; y < y1; y += stepY) for (let x = x0; x < x1; x += stepX) {
    const i = (y * W + x) * C;
    const l = (0.2126 * raw[i] + 0.7152 * raw[i + 1] + 0.0722 * raw[i + 2]) / 255;
    n++; s += l; s2 += l * l;
  }
  if (!n) return { mean: 0.5, sd: 0 };
  const mean = s / n;
  return { mean, sd: Math.sqrt(Math.max(0, s2 / n - mean * mean)) };
}

/**
 * Решава всички параметри на знака за дадена роля и размер на резултата. Чиста функция (без пикселите) – тя определя и идентичността.
 * settings – нормализирани настройки; override – (по избор) настройка за конкретна снимка.
 */
export function resolveParams(settings = DEFAULT_SETTINGS, role = DEFAULT_ROLE, override = null, outW, outH) {
  const ov = normalizeOverride(override).override ?? {};
  const roleKnown = role in ROLES ? role : DEFAULT_ROLE;
  const eff = effectiveVariant(settings.variant, outW ?? 99999);
  let opacity = ov.opacity ?? settings.primaryOpacity;
  if (roleKnown === 'social') opacity = Math.min(0.6, opacity * settings.socialOpacityBoost);
  if (roleKnown === 'print') opacity = Math.min(0.6, opacity * settings.printOpacityFactor);
  const params = {
    enabled: settings.enabled !== false,
    watermarkVersion: WATERMARK_VERSION,
    pipelineVersion: PIPELINE_VERSION,
    role: roleKnown,
    variant: settings.variant,
    primaryKind: eff.primary,
    secondary: eff.secondary && (ov.secondary ?? settings.secondaryEnabled),
    position: ov.position ?? settings.position,
    insetPct: settings.insetPct,
    opacity: Math.round(opacity * 1000) / 1000,
    secondaryOpacity: settings.secondaryOpacity,
    scale: ov.scale ?? settings.scale,
    mode: ov.mode ?? settings.mode,
    adaptive: settings.adaptiveContrast,
    dx: ov.dx ?? 0, dy: ov.dy ?? 0,
    brandText: settings.brandText, monogramText: settings.monogramText, domainLabel: settings.domainLabel,
    rightsLine: rightsLine(settings),
  };
  return params;
}

/** „© 2026 Носител“ – САМО ако носителят е изрично зададен. Никога не се измисля. */
export function rightsLine(settings, now = new Date()) {
  const holder = (settings.copyrightHolder ?? '').trim();
  if (!holder) return '';
  const y = now.getUTCFullYear();
  const start = settings.copyrightYearStart;
  const yr = settings.copyrightYearMode === 'none' ? '' : settings.copyrightYearMode === 'range' && start && start < y ? `${start}–${y}` : String(start && settings.copyrightYearMode === 'single' ? start : y);
  return `© ${yr ? yr + ' ' : ''}${holder}`.trim();
}

/** Кратка стабилна идентичност на параметрите на знака (за хеша на адреса на производната). */
export function paramsIdentity(params) {
  // rightsLine зависи от годината само ако е „range“/текуща година – включена е в идентичността умишлено (смяна на годината = нова версия)
  return sha256hex(canonical(params)).slice(0, 12);
}

/**
 * Пълна идентичност на производна (Фаза G): оригинал, размери, изрязване, формат, качество, вариант, позиция, параметри, версия.
 * Една и съща идентичност => същият файл (не се обработва пак). Нова версия => нов файл от ПЪРВОНАЧАЛНИЯ оригинал.
 */
export function derivativeIdentity({ sourceSha256, width, height, fit, crop, format, quality, params }) {
  return sha256hex(canonical({ sourceSha256, width, height, fit, crop, format, quality, params: params, v: [WATERMARK_VERSION, PIPELINE_VERSION] })).slice(0, 32);
}

function pickColors(params, luma) {
  let light;
  if (params.mode === 'light') light = true;
  else if (params.mode === 'dark') light = false;
  else if (!params.adaptive) light = true;
  else light = luma.mean <= BRIGHT_ABOVE;
  return { fg: light ? LIGHT : DARK, shadow: light ? DARK : LIGHT, tone: light ? 'light' : 'dark' };
}

/**
 * Нанася знака върху суров буфер (RGB/RGBA, пълна размерност на производната).
 * Връща { raw, info, report } – report описва какво е направено (за метаданни и тестове).
 */
export async function composeWatermark(rawBuf, info, params) {
  const { width: W, height: H } = info;
  if (!params.enabled) return { data: rawBuf, info, report: { applied: false } };
  const cfg = { brandText: params.brandText, monogramText: params.monogramText, domainLabel: params.domainLabel, rightsLine: params.rightsLine };
  const layers = [];
  const report = { applied: true, tone: null, layers: [] };

  const place = async (kind, box, anchorFn, opacity, role) => {
    const aspect = markAspect(kind, cfg);
    const size = role === 'secondary' ? secondarySize(W, params.scale) : primarySize(kind, W, H, params.scale, aspect);
    const probe = { left: 0, top: 0, w: size.w, h: size.h };
    const pos = anchorFn(size);
    probe.left = pos.left; probe.top = pos.top;
    const luma = regionLuma(rawBuf, info, probe);
    const colors = pickColors(params, luma);
    const px = Math.max(1, Math.round(W / 1400));
    const m = buildMark(kind, cfg, { w: size.w, fg: colors.fg, shadow: colors.shadow, opacity, shadowRatio: luma.sd > 0.18 ? 0.7 : 0.5, shadowPx: px });
    layers.push({ input: m.svg, left: Math.max(0, pos.left - m.pad), top: Math.max(0, pos.top - m.pad), blend: 'over' });
    report.layers.push({ role, kind, left: pos.left, top: pos.top, w: size.w, h: size.h, tone: colors.tone, luma: +luma.mean.toFixed(3), opacity });
    return colors;
  };

  const inset = insetPx(W, H, params.insetPct);
  await place(params.primaryKind, null, (s) => anchorPosition(params.position, W, H, s.w, s.h, inset, params.dx, params.dy), params.opacity, 'primary');
  if (params.secondary) {
    await place('ring', null, (s) => secondaryPosition(params.position, W, H, s, params.dx, params.dy), params.secondaryOpacity, 'secondary');
  }
  let pipe = sharp(rawBuf, { raw: { width: W, height: H, channels: info.channels } }).composite(layers);
  if (info.channels === 3) pipe = pipe.removeAlpha(); // композицията добавя алфа канал; без него файловете са по-малки и пикселите – еднакви на входа
  const out = await pipe.raw().toBuffer({ resolveWithObject: true });
  report.tone = report.layers[0]?.tone ?? null;
  return { data: out.data, info: out.info, report };
}

/** Удобство: суров буфер от sharp-обект (след всички преоразмерявания). Сваля алфа канала, ако няма нужда. */
export async function toRaw(pipeline) {
  return pipeline.ensureAlpha(1).raw().toBuffer({ resolveWithObject: true });
}

export { capToRole };
