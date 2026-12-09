// Модулни тестове на системата за защита на снимките: геометрия, версиониране, идентичност, настройки, рисуване.
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {
  WATERMARK_VERSION, PIPELINE_VERSION, ANCHORS, VARIANTS, ROLES, DEFAULT_SETTINGS, MONOGRAM_ONLY_BELOW,
  normalizeSettings, normalizeOverride, canonical,
} from '../../src/lib/watermark/config.mjs';
import { anchorPosition, effectiveVariant, primarySize, secondarySize, oppositeAnchor, secondaryPosition, capToRole, insetPx, primaryRelWidth } from '../../src/lib/watermark/geometry.mjs';
import { resolveParams, paramsIdentity, derivativeIdentity, composeWatermark, regionLuma, rightsLine } from '../../src/lib/watermark/render.mjs';
import { layoutText, unsupportedChars, buildMark, markAspect } from '../../src/lib/watermark/mark.mjs';
import { buildXmp, parseXmp } from '../../src/lib/watermark/xmp.mjs';
import { parseSettingsJson } from '../../src/lib/watermark/settings-file.mjs';

const S = normalizeSettings({}).settings;

test('версията на знака е wm-v1 и е в настройките', () => {
  assert.equal(WATERMARK_VERSION, 'wm-v1');
  assert.equal(S.version, 'wm-v1');
  assert.equal(normalizeSettings({ version: 'wm-v9' }).settings.version, 'wm-v1', 'версията идва само от кода');
});

test('геометрия: 9 позиции, отстъп, без излизане извън кадъра', () => {
  assert.equal(ANCHORS.length, 9);
  const W = 1600, H = 1067, bw = 288, bh = 30, inset = insetPx(W, H, 4);
  assert.equal(inset, Math.round(0.04 * 1067));
  const se = anchorPosition('SE', W, H, bw, bh, inset);
  assert.deepEqual(se, { left: W - bw - inset, top: H - bh - inset });
  assert.deepEqual(anchorPosition('NW', W, H, bw, bh, inset), { left: inset, top: inset });
  const c = anchorPosition('C', W, H, bw, bh, inset);
  assert.equal(c.left, Math.round((W - bw) / 2));
  for (const a of ANCHORS) {
    const p = anchorPosition(a, W, H, bw, bh, inset, 500, -500); // големи отмествания се ограничават
    assert.ok(p.left >= 0 && p.top >= 0 && p.left + bw <= W && p.top + bh <= H, `${a} е в кадъра`);
  }
  assert.throws(() => anchorPosition('XX', W, H, bw, bh, inset));
  // „не плътно в ъгъла“
  assert.ok(se.left + bw < W && se.top + bh < H);
});

test('геометрия: относителна ширина според спецификацията (герой 15–20 %, галерия 17–22 %)', () => {
  assert.ok(primaryRelWidth(1600) >= 0.15 && primaryRelWidth(1600) <= 0.2);
  assert.ok(primaryRelWidth(1000) >= 0.17 && primaryRelWidth(1000) <= 0.22);
  const a = markAspect('signature', resolveParams(S, 'hero', null, 1600, 1067));
  const sz = primarySize('signature', 1600, 1067, 1, 8);
  assert.ok(sz.w >= 0.15 * 1600 && sz.w <= 0.2 * 1600);
  const sec = secondarySize(1600, 1);
  assert.ok(sec.w >= 0.06 * 1600 && sec.w <= 0.1 * 1600, 'вторичен знак 6–10 %');
  assert.ok(a > 4);
});

test('малки изображения получават само монограма, големите – избрания вариант', () => {
  assert.deepEqual(effectiveVariant('dual', MONOGRAM_ONLY_BELOW - 1), { primary: 'ring', secondary: false });
  assert.deepEqual(effectiveVariant('dual', 1200), { primary: 'signature', secondary: true });
  assert.deepEqual(effectiveVariant('signature', 1200), { primary: 'signature', secondary: false });
  assert.deepEqual(effectiveVariant('monogram', 1200), { primary: 'lockup', secondary: false });
});

test('вторичният знак е срещу основния и не е в центъра', () => {
  for (const a of ANCHORS) assert.ok(ANCHORS.includes(oppositeAnchor(a)));
  assert.equal(oppositeAnchor('SE'), 'NW');
  assert.notEqual(oppositeAnchor('C'), 'C');
  const p = secondaryPosition('SE', 1600, 1067, { w: 128, h: 128 });
  assert.ok(p.left < 800 && p.top < 533, 'в горната лява зона');
});

test('ограничаване на публичната резолюция по роля (без увеличаване)', () => {
  assert.deepEqual(capToRole(1536, 1024, 1600), { width: 1536, height: 1024, scale: 1 });
  const c = capToRole(2048, 1365, 1600);
  assert.equal(c.width, 1600); assert.ok(Math.abs(c.height - 1067) <= 1);
  const p = capToRole(1024, 1536, 1280); // портрет – по най-дългата страна
  assert.equal(p.height, 1280); assert.equal(p.width, Math.round(1024 * 1280 / 1536));
  for (const [r, v] of Object.entries(ROLES)) assert.equal(DEFAULT_SETTINGS.roleMax[r], v.maxLongEdge);
});

test('настройки: валидация, граници, непознати роли', () => {
  assert.equal(normalizeSettings({ primaryOpacity: 0.2 }).errors.length, 0);
  for (const bad of [{ primaryOpacity: 2 }, { variant: 'x' }, { position: 'Z' }, { scale: 0 }, { roleMax: { hero: 10 } }, { roleMax: { nope: 800 } }, { copyrightYearStart: 1800 }]) {
    assert.ok(normalizeSettings(bad).errors.length > 0, JSON.stringify(bad));
  }
  assert.ok(!/[<>]/.test(normalizeSettings({ domainLabel: '<b>x</b>' }).settings.domainLabel), 'няма < и >');
  const ov = normalizeOverride({ position: 'NE', scale: 1.2, bogus: 1 });
  assert.ok(ov.errors.some((e) => e.includes('bogus')));
  assert.equal(normalizeOverride({ position: 'NE' }).override.position, 'NE');
  assert.equal(normalizeOverride({ off: true }).errors.length, 1, 'изключване на знака по снимка не е позволено');
});

test('носител на авторските права: не се измисля; „©“ само при изрично зададен', () => {
  assert.equal(S.copyrightHolder, '');
  assert.equal(rightsLine(S), '');
  const s = normalizeSettings({ copyrightHolder: 'Тест ЕООД', copyrightYearMode: 'range', copyrightYearStart: 2024 }).settings;
  assert.equal(rightsLine(s, new Date('2026-06-01T00:00:00Z')), '© 2024–2026 Тест ЕООД');
  assert.equal(rightsLine(normalizeSettings({ copyrightHolder: 'Х', copyrightYearMode: 'none' }).settings), '© Х');
});

test('идентичност: детерминирана; всяка промяна на вход я сменя', () => {
  const base = { sourceSha256: 'a'.repeat(64), width: 1440, height: 960, fit: 'cover', format: 'avif', quality: undefined, params: resolveParams(S, 'hero', null, 1440, 960) };
  const id = derivativeIdentity(base);
  assert.equal(id, derivativeIdentity({ ...base }));
  assert.equal(id.length, 32);
  for (const patch of [{ sourceSha256: 'b'.repeat(64) }, { width: 1200 }, { height: 800 }, { format: 'webp' }, { quality: 70 }, { fit: 'inside' }, { crop: { x: 0, y: 0, w: 0.5, h: 0.5 } },
    { params: resolveParams(S, 'social', null, 1440, 960) }, { params: resolveParams(normalizeSettings({ variant: 'signature' }).settings, 'hero', null, 1440, 960) },
    { params: resolveParams(S, 'hero', { position: 'NW' }, 1440, 960) }, { params: resolveParams(normalizeSettings({ primaryOpacity: 0.3 }).settings, 'hero', null, 1440, 960) }]) {
    assert.notEqual(derivativeIdentity({ ...base, ...patch }), id, JSON.stringify(patch).slice(0, 60));
  }
  assert.equal(canonical({ b: 1, a: [2, { d: 1, c: 2 }] }), '{"a":[2,{"c":2,"d":1}],"b":1}');
});

test('идентичност на знака: версията и конвейерът са част от параметрите', () => {
  const p = resolveParams(S, 'hero', null, 1600, 1067);
  assert.equal(p.watermarkVersion, WATERMARK_VERSION); assert.equal(p.pipelineVersion, PIPELINE_VERSION);
  assert.equal(paramsIdentity(p), paramsIdentity({ ...p }));
  assert.notEqual(paramsIdentity(p), paramsIdentity({ ...p, watermarkVersion: 'wm-v2' }), 'нова версия => нова идентичност => нов адрес');
  assert.equal(resolveParams(S, 'nonexistent', null, 1000, 800).role, 'gallery', 'непозната роля пада към галерия (и пак е със знак)');
});

test('ролята „социални мрежи“ е малко по-силна; „печат“ е непроменена по подразбиране', () => {
  const hero = resolveParams(S, 'hero', null, 1200, 630), soc = resolveParams(S, 'social', null, 1200, 630), pr = resolveParams(S, 'print', null, 1200, 630);
  assert.ok(soc.opacity > hero.opacity);
  assert.equal(pr.opacity, hero.opacity);
});

test('текст: векторно подреждане, кирилица и латиница, неподдържани знаци', () => {
  assert.ok(layoutText('Модерна кухня с Мишлен щрих').width > 5000);
  assert.deepEqual(unsupportedChars('recipes.ai-commercestudio.com'), []);
  assert.deepEqual(unsupportedChars('Модерна кухня'), []);
  assert.deepEqual(unsupportedChars('漢'), ['漢']);
  assert.throws(() => layoutText('漢'));
  const m = buildMark('signature', resolveParams(S, 'hero', null, 1600, 1067), { w: 288, fg: '#fff', shadow: '#000', opacity: 0.2 });
  assert.ok(m.svg.toString().startsWith('<svg') && !/<script|<image|href=/.test(m.svg.toString()), 'SVG се генерира вътрешно – без скриптове и външни препратки');
});

test('настройки от файл: повреден/невалиден файл е грешка, не мълчаливо „без знак“', () => {
  assert.throws(() => parseSettingsJson('{не е json'));
  assert.ok(parseSettingsJson(JSON.stringify({ settings: { primaryOpacity: 9 } })).errors.length > 0);
  assert.ok(parseSettingsJson(JSON.stringify({ settings: { domainLabel: '漢' } })).errors.some((e) => e.includes('не може да се начертае')));
  assert.equal(parseSettingsJson(JSON.stringify({ settings: { variant: 'monogram' } })).settings.variant, 'monogram');
});

test('XMP: метаданни на обработката се записват и четат обратно; права само при зададен носител', () => {
  const p = resolveParams(S, 'hero', null, 1600, 1067);
  const x = buildXmp({ sourceSha256: 'c'.repeat(64), identity: 'deadbeef', params: p, width: 1600, height: 1067, format: 'avif', rights: '' });
  const m = parseXmp(x);
  assert.equal(m.watermarkVersion, 'wm-v1'); assert.equal(m.watermarkApplied, 'true'); assert.equal(m.variant, 'dual'); assert.equal(m.role, 'hero');
  assert.ok(!/dc:rights/.test(x), 'без измислен носител');
  assert.ok(/dc:rights/.test(buildXmp({ sourceSha256: 'c', identity: 'd', params: p, width: 1, height: 1, format: 'webp', rights: '© 2026 Тест' })));
});

async function gradient(w, h, light) {
  const base = light ? 235 : 25;
  return sharp({ create: { width: w, height: h, channels: 3, background: { r: base, g: base, b: base } } }).raw().toBuffer({ resolveWithObject: true });
}
const diffBox = (a, b, info, box) => {
  let n = 0, s = 0;
  for (let y = box.top; y < box.top + box.h; y++) for (let x = box.left; x < box.left + box.w; x++) {
    const i = (y * info.width + x) * info.channels;
    s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n += 3;
  }
  return s / n;
};

test('рисуване: знакът е ВЪВ пикселите, адаптивен контраст светъл/тъмен, останалото е недокоснато', async () => {
  for (const light of [false, true]) {
    const { data, info } = await gradient(1200, 800, light);
    const params = resolveParams(S, 'hero', null, 1200, 800);
    const r = await composeWatermark(Buffer.from(data), info, params);
    assert.equal(r.report.applied, true);
    const primary = r.report.layers.find((l) => l.role === 'primary');
    assert.equal(primary.tone, light ? 'dark' : 'light', 'светъл фон => тъмен знак; тъмен фон => светъл знак');
    assert.ok(diffBox(data, r.data, info, primary) > 0.3, 'основният знак променя пикселите на мястото си');
    const sec = r.report.layers.find((l) => l.role === 'secondary');
    assert.ok(sec && diffBox(data, r.data, info, sec) > 0.05, 'вторичният знак е различим');
    assert.equal(r.data.length, data.length);
    assert.ok(diffBox(data, r.data, info, { left: 560, top: 360, w: 80, h: 80 }) === 0, 'центърът (ястието) е недокоснат');
  }
});

test('рисуване: принудителен режим и изключен адаптивен контраст', async () => {
  const { data, info } = await gradient(1200, 800, true);
  const forced = await composeWatermark(Buffer.from(data), info, resolveParams(S, 'hero', { mode: 'light' }, 1200, 800));
  assert.equal(forced.report.layers[0].tone, 'light');
  const fixed = await composeWatermark(Buffer.from(data), info, resolveParams(normalizeSettings({ adaptiveContrast: false }).settings, 'hero', null, 1200, 800));
  assert.equal(fixed.report.layers[0].tone, 'light');
  const off = await composeWatermark(Buffer.from(data), info, resolveParams(normalizeSettings({ enabled: false }).settings, 'hero', null, 1200, 800));
  assert.equal(off.report.applied, false, 'изключено от собственика (изрично) – единствената легитимна причина за липса на знак');
});

test('рисуване: малка снимка – само монограма; позиция по снимка; регион яркост', async () => {
  const { data, info } = await gradient(480, 320, false);
  const r = await composeWatermark(Buffer.from(data), info, resolveParams(S, 'card', null, 480, 320));
  assert.equal(r.report.layers.length, 1); assert.equal(r.report.layers[0].kind, 'ring');
  const big = await gradient(1200, 800, false);
  const ne = await composeWatermark(Buffer.from(big.data), big.info, resolveParams(S, 'hero', { position: 'NE' }, 1200, 800));
  const pr = ne.report.layers[0];
  assert.ok(pr.left > 600 && pr.top < 100, 'NE = горе вдясно');
  const luma = regionLuma(big.data, big.info, { left: 0, top: 0, w: 100, h: 100 });
  assert.ok(luma.mean < 0.2);
});

test('определеност: два пъти от един вход => същите пиксели (без двойно нанасяне при повторно изпълнение от оригинала)', async () => {
  const { data, info } = await gradient(1000, 700, false);
  const p = resolveParams(S, 'gallery', null, 1000, 700);
  const a = await composeWatermark(Buffer.from(data), info, p), b = await composeWatermark(Buffer.from(data), info, p);
  assert.ok(Buffer.compare(a.data, b.data) === 0);
  // Повторно нанасяне върху вече обработена снимка би я променило – затова конвейерът винаги тръгва от оригинала (виж интеграционните тестове)
  const twice = await composeWatermark(Buffer.from(a.data), info, p);
  assert.ok(Buffer.compare(a.data, twice.data) !== 0, 'контрол: ако се нанесе втори път, пикселите се различават => такова нещо се засича');
});
