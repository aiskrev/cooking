// Astro услуга за изображения със ЗАДЪЛЖИТЕЛЕН вграден watermark (Sharp). Всяка публична производна минава оттук:
// карти, герой, галерия, стъпки, лайтбокс, Open Graph, JSON-LD, миниатюри за търсене – един път, една идентичност.
//
// Ред на обработка (Фаза H): оригинал → ориентация → изрязване/преоразмеряване (стандартната услуга на Astro, без загуби) →
// геометрия на знака → яркост на мястото → знак в пикселите → кодиране (AVIF/WebP/JPEG) → метаданни → запис.
// Оригиналът НИКОГА не се променя и не се копира в dist. Ако обработката се провали – сглобяването пада (НЕ се пуска снимка без знак).
import sharpService, { resolveSharpEncoderOptions } from 'astro/assets/services/sharp';
import sharp from 'sharp';
import crypto from 'node:crypto';
import { ROLES, DEFAULT_ROLE, normalizeOverride, canonical } from './config.mjs';
import { capToRole } from './geometry.mjs';
import { resolveParams, paramsIdentity, composeWatermark, derivativeIdentity, rightsLine } from './render.mjs';
import { buildXmp } from './xmp.mjs';
import { loadSettings } from './settings-file.mjs';

// Ограничена паралелност при обработката на знака (паметта на VPS е ограничена).
sharp.cache(false);
const CONCURRENCY = Math.max(1, Number(process.env.WM_CONCURRENCY || 2));
let active = 0; const waiters = [];
async function gate(fn) {
  if (active >= CONCURRENCY) await new Promise((r) => waiters.push(r));
  active++;
  try { return await fn(); } finally { active--; waiters.shift()?.(); }
}

const srcDims = (src) => (src && typeof src === 'object' && src.width && src.height ? { w: src.width, h: src.height } : null);

/** Допълва една трансформация: ограничава по роля и слага идентичност на знака. Идемпотентна. */
export function finalize(t) {
  const settings = loadSettings();
  const role = t.wmRole in ROLES ? t.wmRole : DEFAULT_ROLE;
  const { override, errors } = normalizeOverride(t.wmOv ? (typeof t.wmOv === 'string' ? JSON.parse(t.wmOv) : t.wmOv) : null);
  if (errors.length) throw new Error(`Невалидна настройка на знака за снимка: ${errors.join(', ')}`);
  const d = srcDims(t.src);
  let { width, height } = t;
  if (d) {
    if (width && !height) height = Math.round(width * d.h / d.w);
    else if (height && !width) width = Math.round(height * d.w / d.h);
    else if (!width && !height) { width = d.w; height = d.h; }
  }
  if (width && height) {
    const c = capToRole(width, height, settings.roleMax[role]);
    width = c.width; height = c.height;
  }
  const params = resolveParams(settings, role, override, width, height);
  return { ...t, width, height, wmRole: role, wmOv: override ? canonical(override) : undefined, wmid: paramsIdentity(params) };
}

const service = {
  ...sharpService,
  // wmid (идентичност на знака: версия, вариант, позиция, прозрачност, роля…) е част от хеша на адреса => промяна = НОВ адрес.
  propertiesToHash: ['src', 'width', 'height', 'format', 'quality', 'fit', 'position', 'background', 'wmid'],
  async validateOptions(options, imageConfig) {
    const v = await sharpService.validateOptions(options, imageConfig);
    return finalize(v);
  },
  async getSrcSet(options, imageConfig, logger) {
    const sets = await sharpService.getSrcSet(options, imageConfig, logger);
    const seen = new Set();
    const out = [];
    for (const s of sets) {
      const transform = finalize(s.transform);
      const key = `${transform.width}x${transform.height}`;
      if (seen.has(key)) continue; // след ограничаването по роля две стъпки може да съвпаднат
      seen.add(key);
      out.push({ ...s, transform, descriptor: typeof s.descriptor === 'string' && s.descriptor.endsWith('w') ? `${transform.width}w` : s.descriptor });
    }
    return out;
  },
  getHTMLAttributes(options) {
    const a = sharpService.getHTMLAttributes(options);
    delete a.wmRole; delete a.wmOv; delete a.wmid;
    return a;
  },
  async transform(inputBuffer, transformOptions, config, logger) {
    return gate(async () => {
      const t = finalize(transformOptions);
      const settings = loadSettings();
      const wanted = t.format;
      if (!wanted || wanted === 'svg') throw new Error(`Защита на снимките: форматът „${wanted}“ не се поддържа за публични снимки (${t.src?.src ?? t.src}).`);
      // 1) преоразмеряване със стандартната услуга, но БЕЗЛОСОВО (PNG), за да няма двойно кодиране със загуби
      const lossless = { ...config, service: { ...config.service, config: { ...config.service.config, png: { compressionLevel: 1 } } } };
      const stage = await sharpService.transform(inputBuffer, { ...t, format: 'png', quality: undefined }, lossless, logger);
      // Стандартната услуга връща НЕОБРАБОТЕНИЯ вход, ако Sharp не може да го декодира – това би било пробив (чист оригинал). Забранено.
      if (stage.format !== 'png') throw new Error(`Защита на снимките: изображението не може да се обработи (${t.src?.src ?? t.src}); необработен файл не се публикува.`);
      const raw = await sharp(stage.data).raw().toBuffer({ resolveWithObject: true });
      const params = resolveParams(settings, t.wmRole, t.wmOv ? JSON.parse(t.wmOv) : null, t.width, t.height);
      if (paramsIdentity(params) !== t.wmid) throw new Error('Защита на снимките: идентичността на знака не съвпада (остарели метаданни).');
      const composed = await composeWatermark(raw.data, raw.info, params);
      let pipe = sharp(composed.data, { raw: { width: composed.info.width, height: composed.info.height, channels: composed.info.channels } });
      const enc = resolveSharpEncoderOptions({ format: wanted, quality: t.quality }, undefined, config.service.config);
      if (wanted === 'webp') pipe = pipe.webp(enc);
      else if (wanted === 'avif') pipe = pipe.avif(enc);
      else if (wanted === 'jpeg' || wanted === 'jpg') pipe = pipe.jpeg(enc);
      else if (wanted === 'png') pipe = pipe.png(enc);
      else pipe = pipe.toFormat(wanted, enc);
      const sourceSha256 = crypto.createHash('sha256').update(inputBuffer).digest('hex');
      const identity = derivativeIdentity({ sourceSha256, width: composed.info.width, height: composed.info.height, fit: t.fit, crop: undefined, format: wanted, quality: t.quality, params });
      const xmp = buildXmp({ assetId: undefined, sourceSha256, identity, params, width: composed.info.width, height: composed.info.height, format: wanted, rights: rightsLine(settings) });
      const data = await pipe.withXmp(xmp).toBuffer();
      return { data, format: wanted };
    });
  },
};
export default service;
