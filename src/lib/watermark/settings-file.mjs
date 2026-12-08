// Зареждане на настройките „Защита на медията“ (файл _media-protection.json до рецептите; пише се от администрацията).
// Липсващ файл = стойностите по подразбиране. ПОВРЕДЕН/невалиден файл = грешка (сглобяването не бива мълчаливо да пусне снимки без знак).
import fs from 'node:fs';
import path from 'node:path';
import { normalizeSettings } from './config.mjs';
import { unsupportedChars } from './mark.mjs';

export function settingsPath(cwd = process.cwd()) {
  return process.env.MEDIA_PROTECTION_FILE || path.join(cwd, 'src/content/recipes/_media-protection.json');
}

export function parseSettingsJson(text) {
  const raw = JSON.parse(text);
  const { settings, errors } = normalizeSettings(raw?.settings ?? raw);
  const bad = ['brandText', 'monogramText', 'domainLabel', 'copyrightHolder'].flatMap((k) => unsupportedChars(settings[k]).map((c) => `${k}: знакът „${c}“ не може да се начертае`));
  return { settings, errors: [...errors, ...bad] };
}

let cache = null;
export function loadSettings(file = settingsPath()) {
  let st;
  try { st = fs.statSync(file); } catch { st = null; }
  const key = st ? `${file}:${st.mtimeMs}:${st.size}` : `${file}:none`;
  if (cache?.key === key) return cache.settings;
  let settings;
  if (!st) settings = normalizeSettings({}).settings;
  else {
    const r = parseSettingsJson(fs.readFileSync(file, 'utf8'));
    if (r.errors.length) throw new Error(`Невалидни настройки за защита на снимките (${file}): ${r.errors.join('; ')}`);
    settings = r.settings;
  }
  cache = { key, settings };
  return settings;
}
