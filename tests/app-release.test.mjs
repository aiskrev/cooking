// Бутонът „Свалете за Android“ се появява само с верен запис за подписан и публикуван файл.
import test from 'node:test';
import assert from 'node:assert/strict';
import { appRelease, parseAppRelease } from '../src/lib/app-release.ts';

const ok = { version: '1.0.0', url: 'https://github.com/aiskrev/cooking/releases/download/app-v1.0.0/moderna-kuhnya-1.0.0.apk', bytes: 68472930, sha256: 'a'.repeat(64), certificateSha256: 'b'.repeat(64), date: '2026-12-25' };
test('записът в проекта е верен или още го няма', () => assert.ok(appRelease === null || appRelease.version));
test('без публикуван файл няма бутон, а верен запис минава', () => { assert.equal(parseAppRelease(null), null); assert.deepEqual(parseAppRelease(ok), ok); });
test('чужд, пробен, неподписан и непроверим файл се отказват', () => {
  const bad = [
    { url: 'https://example.com/a.apk' }, { url: ok.url.replace('https', 'http') }, { url: ok.url.replace('aiskrev/cooking', 'aiskrev/drugo') },
    { url: ok.url.replace('.apk', '-unsigned.apk') }, { url: ok.url.replace('.apk', '-preview.apk') }, { url: ok.url.replace('.apk', '.zip') },
    { sha256: 'a'.repeat(63) }, { bytes: 0 }, { version: '1.0' }, { date: '25.12.2026' },
    { certificateSha256: 'fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c' }, // пробният ключ на Android
  ];
  for (const x of bad) assert.throws(() => parseAppRelease({ ...ok, ...x }), JSON.stringify(x));
});
