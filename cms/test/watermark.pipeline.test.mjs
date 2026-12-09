// Конвейер (услугата за изображения на Astro): нанасяне, метаданни, идемпотентност, без двойно нанасяне, версия, паралелност, откази.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wm-'));
const settingsFile = path.join(tmp, '_media-protection.json');
process.env.MEDIA_PROTECTION_FILE = settingsFile;
const { default: service, finalize } = await import('../../src/lib/watermark/astro-service.mjs');
const { parseXmp } = await import('../../src/lib/watermark/xmp.mjs');
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

const logger = { warn() {}, info() {}, error() {} };
const config = { service: { entrypoint: '', config: { webp: { quality: 72, effort: 3 }, avif: { quality: 45, effort: 2 } } } };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const src = await sharp({ create: { width: 1536, height: 1024, channels: 3, noise: { type: 'gaussian', mean: 110, sigma: 40 } } }).webp({ quality: 90 }).toBuffer();
const esm = { src: '/src/x.webp', width: 1536, height: 1024, format: 'webp' };
const opts = (over = {}) => ({ src: esm, width: 1440, height: 960, format: 'webp', fit: 'cover', wmRole: 'hero', ...over });
const run = async (over, input = src) => { const t = await service.validateOptions(opts(over), {}); return service.transform(input, t, config, logger); };
const meta = async (buf) => ({ m: await sharp(buf).metadata(), x: parseXmp((await sharp(buf).metadata()).xmp) });

test('всеки формат (AVIF/WebP/JPEG): знак в пикселите + метаданни; входът е недокоснат', async () => {
  const before = sha(src);
  for (const format of ['avif', 'webp', 'jpeg']) {
    const out = await run({ format });
    assert.equal(out.format, format);
    const { m, x } = await meta(out.data);
    assert.equal(m.width, 1440); assert.equal(m.height, 960);
    assert.equal(x.watermarkApplied, 'true'); assert.equal(x.watermarkVersion, 'wm-v1'); assert.equal(x.variant, 'dual'); assert.equal(x.role, 'hero');
    assert.equal(x.sourceSha256, before, 'метаданните сочат към контролната сума на оригинала');
    assert.notEqual(sha(out.data), before);
  }
  assert.equal(sha(src), before, 'оригиналът е байт-за-байт същият');
});

test('пикселите наистина се различават от контролния (без знак) резултат в зоната на знака', async () => {
  const on = await run({ format: 'jpeg' });
  fs.writeFileSync(settingsFile, JSON.stringify({ settings: { enabled: false } }));
  const off = await run({ format: 'jpeg' });
  fs.rmSync(settingsFile);
  assert.equal((await meta(off.data)).x.watermarkApplied, 'false');
  const a = await sharp(on.data).raw().toBuffer({ resolveWithObject: true }), b = await sharp(off.data).raw().toBuffer();
  let d = 0, n = 0;
  const W = a.info.width, C = a.info.channels;
  for (let y = 880; y < 940; y++) for (let x = 1100; x < 1400; x++) { const i = (y * W + x) * C; d += Math.abs(a.data[i] - b[i]); n++; }
  assert.ok(d / n > 2, `среден контраст в зоната на знака: ${(d / n).toFixed(2)}`);
});

test('идемпотентност: същият вход => същият файл; смяна на настройка => друг файл (и друг хеш на адреса)', async () => {
  const a = await run({ format: 'webp' }), b = await run({ format: 'webp' });
  assert.equal(sha(a.data), sha(b.data));
  const t1 = await service.validateOptions(opts({ format: 'webp' }), {});
  fs.writeFileSync(settingsFile, JSON.stringify({ settings: { variant: 'signature' } }));
  const t2 = await service.validateOptions(opts({ format: 'webp' }), {});
  const c = await service.transform(src, t2, config, logger);
  fs.rmSync(settingsFile);
  assert.notEqual(t1.wmid, t2.wmid, 'новите настройки => нова идентичност => нов адрес');
  assert.notEqual(sha(a.data), sha(c.data));
  assert.ok(service.propertiesToHash.includes('wmid'));
});

test('няма двойно нанасяне: от оригинала винаги една и съща производна; обработена снимка като вход се засича по метаданните', async () => {
  const once = await run({ format: 'png' });
  const again = await run({ format: 'png' });
  assert.equal(sha(once.data), sha(again.data), 'повторно изпълнение от оригинала = същият резултат (не се натрупва)');
  // контрол: ако по грешка подадем вече обработена снимка, метаданните на входа го издават (и сглобяването го отхвърля чрез контрола на dist)
  const x = (await meta(once.data)).x;
  assert.equal(x.watermarkApplied, 'true');
  const chained = await run({ format: 'png', width: 1440, height: 960 }, once.data);
  assert.equal((await meta(chained.data)).x.sourceSha256, sha(once.data), 'веригата се вижда: източникът не е чистият оригинал');
  assert.notEqual((await meta(chained.data)).x.sourceSha256, sha(src));
});

test('роли и най-голяма публична резолюция: ограничаване по дълга страна, без увеличаване', async () => {
  const big = { src: { src: '/src/big.webp', width: 2048, height: 1365, format: 'webp' }, width: 2048, format: 'webp', wmRole: 'hero' };
  const t = await service.validateOptions({ ...big }, {});
  assert.equal(t.width, 1600); assert.ok(Math.abs(t.height - 1067) <= 1);
  const small = await service.validateOptions(opts({ width: 480, height: 320, wmRole: 'thumb' }), {});
  assert.equal(small.width, 480);
  const soc = await service.validateOptions(opts({ width: 1600, height: 1067, wmRole: 'social' }), {});
  assert.equal(soc.width, 1200, 'социалната роля е най-много 1200');
  assert.deepEqual(finalize({ ...opts(), wmRole: 'unknown' }).wmRole, 'gallery', 'непозната роля пада към „галерия“ (пак със знак)');
});

test('srcset: всеки кандидат е със знак и с идентичност; описателите съвпадат с реалната ширина', async () => {
  const base = await service.validateOptions(opts({ widths: [480, 800, 1120, 1600, 2400], width: undefined, height: undefined }), {});
  const sets = await service.getSrcSet({ ...base, widths: [480, 800, 1120, 1600, 2400] }, {}, logger);
  assert.ok(sets.length >= 3);
  for (const s of sets) { assert.ok(s.transform.wmid, 'всяка стъпка има идентичност'); assert.equal(s.descriptor, `${s.transform.width}w`); assert.ok(s.transform.width <= 1536, 'не над ширината на оригинала (без увеличаване)'); }
});

test('паралелност: много едновременни обработки завършват коректно (ограничена паралелност)', async () => {
  const outs = await Promise.all(Array.from({ length: 8 }, (_, i) => run({ format: 'webp', width: 800 + i * 10, height: Math.round((800 + i * 10) * 2 / 3) })));
  for (const o of outs) assert.equal((await meta(o.data)).x.watermarkApplied, 'true');
});

test('откази: повреден вход, неподдържан формат, повредени/невалидни настройки – сглобяването пада, а НЕ се пуска чиста снимка', async () => {
  await assert.rejects(() => run({ format: 'webp' }, Buffer.from('това не е снимка'.repeat(40))));
  const trunc = src.subarray(0, 800); // валиден заглавен блок, повредено тяло
  await assert.rejects(() => run({ format: 'webp' }, trunc));
  await assert.rejects(() => run({ format: 'svg' }));
  fs.writeFileSync(settingsFile, '{повреден json');
  await assert.rejects(() => service.validateOptions(opts({ format: 'webp' }), {}));
  fs.writeFileSync(settingsFile, JSON.stringify({ settings: { primaryOpacity: 5 } }));
  await assert.rejects(() => service.validateOptions(opts({ format: 'webp' }), {}), /Невалидни настройки/);
  fs.writeFileSync(settingsFile, JSON.stringify({ settings: { domainLabel: '漢字' } }));
  await assert.rejects(() => service.validateOptions(opts({ format: 'webp' }), {}), /Невалидни настройки/);
  fs.rmSync(settingsFile);
  await assert.rejects(() => service.validateOptions(opts({ wmOv: JSON.stringify({ off: true }) }), {}), /Невалидна настройка/);
});

test('атрибутите на img не съдържат вътрешните полета на знака', () => {
  const a = service.getHTMLAttributes({ ...opts(), wmid: 'x', wmOv: '{}' }, {});
  assert.ok(!('wmRole' in a) && !('wmid' in a) && !('wmOv' in a));
});
