// „Защита на медията“: настройки на видимия знак (watermark), настройка по снимка и ПРЕГЛЕД с абсолютно същия код като в сглобяването.
// Нищо тук не променя оригиналите: настройките са в _media-protection.json до рецептите, а настройката по снимка – в photos.<файл>.wm.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { photoDir, readRecipe, writeRecipe, recordRevision, listPhotoFiles, SLUG_RE } from './recipes.mjs';
import { normalizeSettings, normalizeOverride, DEFAULT_SETTINGS, ROLES, WATERMARK_VERSION, VARIANT_LABELS, canonical } from '../../src/lib/watermark/config.mjs';
import { parseSettingsJson } from '../../src/lib/watermark/settings-file.mjs';
import { resolveParams, composeWatermark, paramsIdentity, rightsLine } from '../../src/lib/watermark/render.mjs';
import { capToRole } from '../../src/lib/watermark/geometry.mjs';
import { buildXmp } from '../../src/lib/watermark/xmp.mjs';
import { unsupportedChars } from '../../src/lib/watermark/mark.mjs';

const FILE_RE = /^[A-Za-z0-9._-]+$/;
const fileOf = (ctx) => path.join(ctx.config.contentDir, '_media-protection.json');

export function readProtection(ctx) {
  let text = null;
  try { text = fs.readFileSync(fileOf(ctx), 'utf8'); } catch { /* няма файл = по подразбиране */ }
  if (text === null) return { settings: normalizeSettings({}).settings, errors: [], stored: false };
  try { const r = parseSettingsJson(text); return { settings: r.settings, errors: r.errors, stored: true }; }
  catch (e) { return { settings: normalizeSettings({}).settings, errors: ['Файлът с настройките е повреден: ' + e.message], stored: true }; }
}

/** input: частичен обект с настройки. Невалидна стойност НЕ се записва мълчаливо. Не променя оригинали. Връща { ok, changed } | { status, error, errors }. */
export function saveProtection(ctx, input) {
  if (!input || typeof input !== 'object') return { status: 400, error: 'Невалидна заявка.' };
  const cur = readProtection(ctx).settings;
  const merged = { ...cur, ...input, roleMax: { ...cur.roleMax, ...(input.roleMax ?? {}) } };
  delete merged.version;
  const { settings, errors } = normalizeSettings(merged);
  const bad = ['brandText', 'monogramText', 'domainLabel', 'copyrightHolder'].flatMap((k) => unsupportedChars(settings[k]).map((c) => `${k}: знакът „${c}“ не може да се начертае в знака`));
  const all = [...errors, ...bad];
  if (all.length) return { status: 422, error: 'Невалидни настройки: ' + all.join('; '), errors: all };
  const changed = Object.keys(settings).filter((k) => canonical(settings[k]) !== canonical(cur[k]));
  const f = fileOf(ctx), tmp = f + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify({ version: 1, settings }, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, f);
  return { ok: true, changed, before: Object.fromEntries(changed.map((k) => [k, cur[k]])), after: Object.fromEntries(changed.map((k) => [k, settings[k]])) };
}

export const roleList = () => Object.entries(ROLES).map(([k, v]) => ({ key: k, label: v.label, max: v.maxLongEdge }));

/** Преглед на публичната производна (същият код като при сглобяването). Връща { buf, report } | null. Входът е само slug+файл (без произволни пътища). */
export async function previewPublic(ctx, slug, file, { role = 'hero', override = null, settingsPatch = null, width = null } = {}) {
  if (!SLUG_RE.test(slug) || !FILE_RE.test(file)) return null;
  const src = path.join(photoDir(ctx, slug), file);
  if (!fs.existsSync(src)) return null;
  const base = readProtection(ctx).settings;
  const { settings } = normalizeSettings({ ...base, ...(settingsPatch ?? {}), roleMax: base.roleMax });
  const roleKey = role in ROLES ? role : 'hero';
  const meta = await sharp(src, { limitInputPixels: ctx.config.upload.maxPixels }).metadata();
  const sw = (meta.orientation ?? 1) >= 5 ? meta.height : meta.width, sh = (meta.orientation ?? 1) >= 5 ? meta.width : meta.height;
  const cap = capToRole(sw, sh, settings.roleMax[roleKey]);
  const outW = Math.min(cap.width, width ?? cap.width);
  const pipe = sharp(src, { limitInputPixels: ctx.config.upload.maxPixels }).rotate().resize({ width: outW, withoutEnlargement: true });
  const raw = await pipe.raw().toBuffer({ resolveWithObject: true });
  const params = resolveParams(settings, roleKey, normalizeOverride(override).override, outW, raw.info.height);
  const out = await composeWatermark(raw.data, raw.info, params);
  const buf = await sharp(out.data, { raw: { width: out.info.width, height: out.info.height, channels: out.info.channels } })
    .webp({ quality: 82, effort: 3 }).withXmp(buildXmp({ sourceSha256: 'preview', identity: paramsIdentity(params), params, width: out.info.width, height: out.info.height, format: 'webp', rights: rightsLine(settings) })).toBuffer();
  return { buf, report: out.report, identity: paramsIdentity(params), width: out.info.width, height: out.info.height };
}

/** Записва/изчиства настройката на знака за снимка (в photos.<файл>.wm на българския оригинал). override=null → връща към глобалните. */
export function setOverride(ctx, slug, file, override, userId = null) {
  if (!SLUG_RE.test(slug) || !FILE_RE.test(file)) return { status: 400, error: 'Невалиден адрес или файл.' };
  const r = readRecipe(ctx, slug);
  if (!r || r.error) return { status: 404, error: 'Рецептата не е намерена.' };
  if (!listPhotoFiles(ctx, slug).includes(file) || !r.data.photos?.[file]) return { status: 404, error: 'Снимката не е намерена.' };
  let ov = null;
  if (override !== null) {
    const n = normalizeOverride(override);
    if (n.errors.length) return { status: 422, error: 'Невалидна настройка: ' + n.errors.join(', ') };
    ov = n.override;
  }
  const data = { ...r.data, photos: { ...r.data.photos, [file]: { ...r.data.photos[file] } } };
  if (ov) data.photos[file].wm = ov; else delete data.photos[file].wm;
  writeRecipe(ctx, slug, data, r.body);
  recordRevision(ctx, slug, 'media.watermark', data, r.body, userId);
  return { ok: true, override: ov };
}

export { VARIANT_LABELS, WATERMARK_VERSION, DEFAULT_SETTINGS };
