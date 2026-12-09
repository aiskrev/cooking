// Конфигурация на системата за защита на снимките (watermark).
// Единен източник на истината за: версия, варианти, позиции, роли (максимални публични резолюции) и настройки по подразбиране.
// Работи и в Astro (сглобяване), и в администрацията (преглед, настройки) – един и същ код, един и същ резултат.
import crypto from 'node:crypto';

/** Версията на видимия знак. Смяна => нови идентичности на производните => нови хеширани адреси. Никога не се „презаписва“ стар файл. */
export const WATERMARK_VERSION = 'wm-v1';
/** Версия на самия конвейер (геометрия, кодиране, метаданни). Смяна също води до нови производни. */
export const PIPELINE_VERSION = 'wmp-1';

export const ANCHORS = ['NW', 'N', 'NE', 'W', 'C', 'E', 'SW', 'S', 'SE'];
/** A = редакторски подпис, B = монограма, C = двупластов (препоръчан по подразбиране). */
export const VARIANTS = ['signature', 'monogram', 'dual'];
export const VARIANT_LABELS = { signature: 'A · Редакторски подпис', monogram: 'B · Монограма', dual: 'C · Двупластов (препоръчан)' };
export const MODES = ['auto', 'light', 'dark'];
export const YEAR_MODES = ['none', 'single', 'range'];

/**
 * Роли на публичните изображения и най-голямата дълга страна (px), която се разпространява.
 * Одобрени от собственика на 09.12.2026 (решение D – препоръката от docs/image-protection/14). Никога не се увеличава над оригинала.
 */
export const ROLES = {
  hero: { label: 'Герой/заглавна', maxLongEdge: 1600 },
  lightbox: { label: 'Увеличен изглед', maxLongEdge: 1600 },
  gallery: { label: 'Галерия', maxLongEdge: 1280 },
  step: { label: 'Снимка на стъпка', maxLongEdge: 1120 },
  card: { label: 'Карта на рецепта', maxLongEdge: 960 },
  thumb: { label: 'Малка миниатюра', maxLongEdge: 480 },
  social: { label: 'Социални мрежи / Open Graph', maxLongEdge: 1200 },
  schema: { label: 'Структурирани данни (JSON-LD)', maxLongEdge: 1200 },
  print: { label: 'Печат', maxLongEdge: 1600 },
};
export const DEFAULT_ROLE = 'gallery';

/** Под тази ширина (px) на резултата се ползва само монограмата (текстът не се чете). Одобрено на 09.12.2026. */
export const MONOGRAM_ONLY_BELOW = 700;

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  version: WATERMARK_VERSION,
  variant: 'dual',
  position: 'SE',
  insetPct: 4, // отстъп от ръба, % от по-късата страна
  primaryOpacity: 0.28, // одобрено от собственика: вариант C, 0.28
  secondaryEnabled: true,
  secondaryOpacity: 0.08, // одобрено (решение C): вторичен знак включен, 0.08–0.10
  scale: 1,
  adaptiveContrast: true,
  mode: 'auto', // auto = избор по яркостта на мястото; light/dark = принудително
  brandText: 'Модерна кухня с Мишлен щрих',
  monogramText: 'МК',
  domainLabel: 'recipes.ai-commercestudio.com',
  // Носител на авторските права: САМО когато е изрично зададен от собственика. Празно = без „©“ (не се измисля носител).
  copyrightHolder: '', // решение E (09.12.2026): празно, докато собственикът не въведе потвърдено име/фирма
  copyrightYearMode: 'none',
  copyrightYearStart: null,
  socialOpacityBoost: 1.3, // социалните изображения са с малко по-силен знак
  printOpacityFactor: 1, // 1 = непроменен знак при печат (одобрено 09.12.2026)
  roleMax: Object.fromEntries(Object.entries(ROLES).map(([k, v]) => [k, v.maxLongEdge])),
});

const isNum = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>&"']/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** Проверява и допълва настройките. Връща { settings, errors[] }. Невалидна стойност НЕ се приема мълчаливо. */
export function normalizeSettings(input = {}) {
  const s = { ...DEFAULT_SETTINGS, ...(input && typeof input === 'object' ? input : {}) };
  const errors = [];
  const out = { ...DEFAULT_SETTINGS };
  const pick = (key, ok, msg) => { if (key in (input ?? {})) { if (ok(s[key])) out[key] = s[key]; else errors.push(msg); } };
  pick('enabled', (v) => typeof v === 'boolean', 'enabled: булева стойност');
  pick('variant', (v) => VARIANTS.includes(v), `variant: един от ${VARIANTS.join(', ')}`);
  pick('position', (v) => ANCHORS.includes(v), `position: една от ${ANCHORS.join(', ')}`);
  pick('insetPct', (v) => isNum(v, 1, 12), 'insetPct: 1–12');
  pick('primaryOpacity', (v) => isNum(v, 0.05, 0.6), 'primaryOpacity: 0.05–0.6');
  pick('secondaryEnabled', (v) => typeof v === 'boolean', 'secondaryEnabled: булева стойност');
  pick('secondaryOpacity', (v) => isNum(v, 0.02, 0.3), 'secondaryOpacity: 0.02–0.3');
  pick('scale', (v) => isNum(v, 0.5, 2), 'scale: 0.5–2');
  pick('adaptiveContrast', (v) => typeof v === 'boolean', 'adaptiveContrast: булева стойност');
  pick('mode', (v) => MODES.includes(v), `mode: един от ${MODES.join(', ')}`);
  pick('socialOpacityBoost', (v) => isNum(v, 1, 2), 'socialOpacityBoost: 1–2');
  pick('printOpacityFactor', (v) => isNum(v, 0.5, 1.5), 'printOpacityFactor: 0.5–1.5');
  pick('copyrightYearMode', (v) => YEAR_MODES.includes(v), `copyrightYearMode: един от ${YEAR_MODES.join(', ')}`);
  pick('copyrightYearStart', (v) => v === null || (Number.isInteger(v) && v >= 1990 && v <= 2100), 'copyrightYearStart: година 1990–2100');
  for (const [k, max] of [['brandText', 60], ['monogramText', 3], ['domainLabel', 60], ['copyrightHolder', 80]]) {
    if (k in (input ?? {})) { const v = clean(s[k], max + 1000); if (typeof s[k] === 'string' && v.length <= max && (v || k === 'copyrightHolder')) out[k] = v; else errors.push(`${k}: непразен текст до ${max} знака`); }
  }
  if (input?.roleMax && typeof input.roleMax === 'object') {
    out.roleMax = { ...DEFAULT_SETTINGS.roleMax };
    for (const [r, v] of Object.entries(input.roleMax)) {
      if (!(r in ROLES)) errors.push(`roleMax.${r}: непозната роля`);
      else if (!isNum(v, 160, 4096) || !Number.isInteger(v)) errors.push(`roleMax.${r}: цяло число 160–4096`);
      else out.roleMax[r] = v;
    }
  }
  // версията се задава само от кода (WATERMARK_VERSION); сменя се с нов релийз на кода, не от формата
  out.version = WATERMARK_VERSION;
  return { settings: Object.freeze(out), errors };
}

/** Позволени ключове за настройка по снимка (всичко друго се отхвърля). */
export const OVERRIDE_KEYS = ['position', 'scale', 'opacity', 'secondary', 'mode', 'dx', 'dy'];
export function normalizeOverride(o) {
  if (!o || typeof o !== 'object') return { override: null, errors: [] };
  const errors = [], out = {};
  for (const k of Object.keys(o)) if (!OVERRIDE_KEYS.includes(k)) errors.push(`непознато поле „${k}“`);
  if ('position' in o) ANCHORS.includes(o.position) ? (out.position = o.position) : errors.push('position');
  if ('scale' in o) isNum(o.scale, 0.5, 2) ? (out.scale = o.scale) : errors.push('scale: 0.5–2');
  if ('opacity' in o) isNum(o.opacity, 0.05, 0.6) ? (out.opacity = o.opacity) : errors.push('opacity: 0.05–0.6');
  if ('secondary' in o) typeof o.secondary === 'boolean' ? (out.secondary = o.secondary) : errors.push('secondary');
  if ('mode' in o) MODES.includes(o.mode) ? (out.mode = o.mode) : errors.push('mode');
  if ('dx' in o) isNum(o.dx, -30, 30) ? (out.dx = o.dx) : errors.push('dx: −30…30 (% от ширината)');
  if ('dy' in o) isNum(o.dy, -30, 30) ? (out.dy = o.dy) : errors.push('dy: −30…30 (% от височината)');
  return { override: Object.keys(out).length ? out : null, errors };
}

/** Каноничен JSON (сортирани ключове) – основа на всички идентичности. */
export function canonical(v) {
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
export const sha256hex = (x) => crypto.createHash('sha256').update(x).digest('hex');
