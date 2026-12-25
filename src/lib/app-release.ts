// Публикуваният файл на приложението за Android (src/lib/app-release.json). null = още няма подписан и качен файл:
// тогава никъде няма бутон за сваляне, а остава само упътването за iPhone.
import data from './app-release.json' with { type: 'json' };

export interface AppRelease {
  version: string;
  /** Публичният адрес на подписания APK (GitHub Releases на това хранилище) */
  url: string;
  bytes: number;
  sha256: string;
  /** SHA-256 на сертификата: еднакъв за всяка следваща версия */
  certificateSha256: string;
  /** Дата на публикуване, ГГГГ-ММ-ДД */
  date: string;
}

/** Отказва запис, който би завел посетителя до грешен, пробен или непроверим файл. */
export function parseAppRelease(v: unknown): AppRelease | null {
  if (v === null) return null;
  const r = v as AppRelease;
  const ok = /^\d+\.\d+\.\d+$/.test(r.version)
    && /^https:\/\/github\.com\/aiskrev\/cooking\/releases\/download\/[\w.-]+\/[\w.-]+\.apk$/.test(r.url) && !/unsigned|preview|debug|fixture|test/i.test(r.url)
    && Number.isInteger(r.bytes) && r.bytes > 0
    && /^[0-9a-f]{64}$/.test(r.sha256) && /^[0-9a-f]{64}$/.test(r.certificateSha256)
    // сертификатът на пробния ключ на Android е еднакъв за всички и не доказва от кого е файлът
    && r.certificateSha256 !== 'fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c'
    && /^\d{4}-\d{2}-\d{2}$/.test(r.date);
  if (!ok) throw new Error('src/lib/app-release.json не е валиден запис за публикувано приложение');
  return r;
}
export const appRelease = parseAppRelease(data);

/** Трайният адрес в QR кода и в бутона: винаги води до текущия файл (src/pages/app/android.astro). */
export const ANDROID_PATH = '/app/android/';
