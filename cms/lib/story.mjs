// §23 Режим „разказ“: снимките на рецептата като поредица 01, 02, … с незадължително заглавие на етапа,
// подпис (BG/EN), връзка със стъпка от приготвянето и описание (alt). Работи с текущата галерия (същият ред,
// същите имена на файлове); не пренаписва текста на стъпките и не изисква точно десет снимки.
import { readRecipe, listPhotoFiles, normalize, writeRecipe, recordRevision, PLACEHOLDER_ALT } from './recipes.mjs';
import { readTranslation, writeTranslation, afterSourceSaved } from './translations.mjs';

/** Примерни заглавия на етапи (само подсказка в полето; нищо не се попълва автоматично). */
export const STAGE_HINTS = ['Продукти', 'Подготовка', 'Обработка', 'Готвене', 'Междинна стъпка', 'Завършване', 'Детайл', 'Поднасяне', 'Финален щрих', 'Готово ястие'];

const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export function storyModel(ctx, slug, r = readRecipe(ctx, slug)) {
  const d = r.data, meta = d.photos ?? {};
  const files = listPhotoFiles(ctx, slug).sort((x, y) => (meta[x]?.order ?? 1e9) - (meta[y]?.order ?? 1e9) || x.localeCompare(y, 'en', { numeric: true }));
  const en = readTranslation(ctx, slug);
  const enPhotos = en && !en.error ? en.data.photos ?? {} : null;
  const stepOf = new Map((d.steps ?? []).map((s, i) => [s.photo, i + 1]).filter(([p]) => p));
  return {
    slug, title: d.title ?? slug, mtime: r.mtime, hasEnglish: !!enPhotos,
    steps: (d.steps ?? []).map((s, i) => ({ n: i + 1, text: clip(s.text ?? s.title ?? '', 90) })),
    items: files.map((f, i) => ({
      n: i + 1, file: f, stage: meta[f]?.stage ?? '', caption: meta[f]?.caption ?? '', alt: meta[f]?.alt ?? '',
      placeholder: String(meta[f]?.alt ?? '').includes(PLACEHOLDER_ALT), step: stepOf.get(f) ?? null,
      captionEn: enPhotos?.[f]?.caption ?? '', enKnown: !!enPhotos?.[f],
    })),
  };
}

/**
 * Записва разказа. Пипа САМО: photos.<файл>.stage / caption / alt, връзката снимка↔стъпка (steps[i].photo)
 * и английския подпис (само ако снимката вече е в превода). Текстът на стъпките не се променя.
 */
export function saveStory(ctx, slug, { items, expectedMtime }, userId) {
  const r = readRecipe(ctx, slug);
  if (!r || r.error) return { ok: false, status: 404, error: 'Рецептата не е намерена.' };
  if (typeof expectedMtime === 'number' && Math.abs(expectedMtime - r.mtime) > 1) return { ok: false, status: 409, conflict: true, mtime: r.mtime, error: 'Рецептата е променена междувременно (друг раздел или потребител). Презаредете страницата.' };
  if (!Array.isArray(items) || !items.length) return { ok: false, status: 400, error: 'Няма снимки за запис.' };
  const files = new Set(listPhotoFiles(ctx, slug));
  const photos = { ...(r.data.photos ?? {}) };
  const steps = (r.data.steps ?? []).map((s) => ({ ...s }));
  const errors = [];
  const enCaps = {};
  for (const it of items.slice(0, 500)) {
    const f = String(it?.file ?? '');
    if (!files.has(f)) { errors.push(`Няма снимка „${f}“.`); continue; }
    const m = { ...(photos[f] ?? { alt: PLACEHOLDER_ALT }) };
    const stage = clip(it.stage, 60), caption = clip(it.caption, 300), alt = clip(it.alt, 300);
    if (stage) m.stage = stage; else delete m.stage;
    if (caption) m.caption = caption; else delete m.caption;
    if (alt) { if (alt.length < 5) { errors.push(`„${f}“: описанието (alt) трябва да е поне 5 знака.`); continue; } m.alt = alt; }
    photos[f] = m;
    if ('step' in it) {
      const want = it.step == null || it.step === '' ? null : Number(it.step);
      if (want !== null && !(Number.isInteger(want) && want >= 1 && want <= steps.length)) { errors.push(`„${f}“: няма стъпка ${it.step}.`); continue; }
      steps.forEach((s, i) => { if (s.photo === f && i + 1 !== want) delete s.photo; });
      if (want !== null) steps[want - 1].photo = f;
    }
    if (typeof it.captionEn === 'string') enCaps[f] = clip(it.captionEn, 300);
  }
  if (errors.length) return { ok: false, status: 422, error: errors.join(' '), errors };
  const d = normalize({ ...r.data, photos, steps }, r.data);
  d.date = String(r.data.date).slice(0, 10);
  writeRecipe(ctx, slug, d, r.body);
  recordRevision(ctx, slug, 'save', d, r.body, userId);
  let enSaved = 0, enSkipped = 0;
  const en = readTranslation(ctx, slug);
  if (en && !en.error && Object.keys(enCaps).length) {
    const ep = { ...(en.data.photos ?? {}) };
    let changed = false;
    for (const [f, cap] of Object.entries(enCaps)) {
      if (!ep[f]) { if (cap) enSkipped++; continue; }
      if ((ep[f].caption ?? '') === cap) continue;
      ep[f] = { ...ep[f] }; if (cap) ep[f].caption = cap; else delete ep[f].caption;
      changed = true; enSaved++;
    }
    if (changed) writeTranslation(ctx, slug, { ...en.data, photos: ep }, en.body);
  }
  afterSourceSaved(ctx, slug, d, r.body, userId);
  const fresh = readRecipe(ctx, slug);
  return { ok: true, mtime: fresh.mtime, enSaved, enSkipped, model: storyModel(ctx, slug, fresh) };
}
