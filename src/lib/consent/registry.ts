// ЕДИНСТВЕНОТО място, на което се описват незадължителните услуги. Чете се само при сглобяване (страниците са статични).
//   няма услуги → режим „notice“: кратко известие, че се ползват само необходими бисквитки;
//   има услуги  → режим „consent“: избор „Приеми всички / Отхвърли всички / Настройки“ и нищо не се зарежда преди съгласие.
// Как се добавя услуга: docs/COOKIE-CONSENT-OPERATIONS.md.
import crypto from 'node:crypto';
import type { CategoryId, ClientConfig, ClientService, OptionalCategoryId, OptionalService, Text } from './types.ts';
import { fixtureServices } from './fixture.ts';
import { inventory } from './inventory.ts';
import { nameMatches } from './state.ts';

/** Версия на политиката за бисквитките. При съществена промяна се сменя версията И датата – съгласията се искат отново. */
export const POLICY = { version: '1.0', effective: '2026-12-16', updated: '2026-12-16' };
/** Колко дни се помни изборът. 180 дни е наше решение, а не срок от закона (виж COOKIE-CONSENT-ARCHITECTURE.md). */
export const CONSENT_DAYS = 180;
/** След колко дни информационното известие се показва отново */
export const NOTICE_DAYS = 365;

/** Истинските незадължителни услуги на сайта. Днес няма нито една. */
export const services: OptionalService[] = [];

export const categories: Record<CategoryId, { name: Text; text: Text }> = {
  necessary: {
    name: { bg: 'Строго необходими', en: 'Strictly necessary' },
    text: { bg: 'Нужни са, за да работят сайтът и функциите, които сами заявявате: вход в профила, любими, списък за пазаруване, тема. Винаги са включени.', en: 'Needed for the website and the features you request to work: signing in, favourites, the shopping list and the theme. Always on.' },
  },
  functional: {
    name: { bg: 'Функционални', en: 'Functional' },
    text: { bg: 'Допълнителни удобства, без които сайтът работи.', en: 'Extra conveniences the website works without.' },
  },
  analytics: {
    name: { bg: 'Статистика', en: 'Analytics' },
    text: { bg: 'Показват ни как се използва сайтът.', en: 'Show us how the website is used.' },
  },
  marketing: {
    name: { bg: 'Реклама', en: 'Marketing' },
    text: { bg: 'Използват се за показване и измерване на реклами.', en: 'Used to show and measure advertising.' },
  },
  'external-media': {
    name: { bg: 'Външно съдържание', en: 'External media' },
    text: { bg: 'Видео, карти и друго съдържание, което се зарежда от чужд сайт.', en: 'Videos, maps and other content loaded from another website.' },
  },
};
const ORDER: OptionalCategoryId[] = ['functional', 'analytics', 'marketing', 'external-media'];

/** Проверява настройката при сглобяване: грешка тук спира публикуването, вместо да пусне непроверена услуга. */
export function checkServices(list: OptionalService[]): void {
  const seen = new Set<string>();
  for (const s of list) {
    if (!/^[a-z0-9-]{2,40}$/.test(s.id) || seen.has(s.id)) throw new Error(`Съгласие: невалиден или повторен код на услуга „${s.id}“`);
    seen.add(s.id);
    if (!ORDER.includes(s.category)) throw new Error(`Съгласие: услугата „${s.id}“ е в непозната категория „${s.category}“`);
    for (const f of ['name', 'provider', 'purpose', 'thirdParty'] as const) if (!s[f]?.bg?.trim() || !s[f]?.en?.trim()) throw new Error(`Съгласие: „${s.id}“ няма попълнено „${f}“ на двата езика`);
    for (const u of s.scripts) if (!/^(https:\/\/[a-z0-9.-]+\/|\/(?!\/))[^\s"'<>\\]*$/i.test(u)) throw new Error(`Съгласие: „${s.id}“ има недопустим адрес на скрипт „${u}“`);
    for (const i of s.storage) {
      if (i.category !== s.category) throw new Error(`Съгласие: „${i.name}“ е в категория, различна от тази на „${s.id}“`);
      // иначе оттеглянето би изтрило вход, любими или списък за пазаруване
      const clash = inventory.some((o) => o.kind === i.kind && (nameMatches(i.name, o.name) || nameMatches(o.name, i.name)));
      if (!i.name || i.name === '*' || clash) throw new Error(`Съгласие: „${s.id}“ не може да ползва името „${i.name}“ – то е на необходим запис`);
    }
  }
}

/** Тестовите услуги се допускат само при сглобяване за този компютър – никога за истински адрес. */
export function activeServices(env: Record<string, string | undefined> = process.env): OptionalService[] {
  if (env.CONSENT_FIXTURE !== '1') return services;
  const host = (() => { try { return new URL(env.SITE_URL || 'http://localhost:8080').hostname; } catch { return ''; } })();
  if (host !== 'localhost' && host !== '127.0.0.1') throw new Error('CONSENT_FIXTURE=1 е само за проверки на localhost');
  return fixtureServices;
}

export interface ConsentSetup { mode: 'notice' | 'consent'; services: OptionalService[]; categories: OptionalCategoryId[]; client: ClientConfig }

export function buildSetup(list: OptionalService[]): ConsentSetup {
  checkServices(list);
  const used = ORDER.filter((c) => list.some((s) => s.category === c));
  const names = (s: OptionalService, kind: string) => s.storage.filter((i) => i.kind === kind).map((i) => i.name);
  const client: ClientService[] = list.map((s) => ({ id: s.id, category: s.category, scripts: s.scripts, cookies: names(s, 'cookie'), local: names(s, 'localStorage'), session: names(s, 'sessionStorage') }));
  const fingerprint = crypto.createHash('sha256').update(JSON.stringify(list.map((s) => [s.id, s.category, s.provider.en, s.purpose.en, s.thirdParty.en, s.scripts, s.storage.map((i) => [i.kind, i.name])]))).digest('hex').slice(0, 12);
  return { mode: list.length ? 'consent' : 'notice', services: list, categories: used, client: { policy: POLICY.version, services: fingerprint, categories: used, maxAgeDays: CONSENT_DAYS, list: client } };
}

export const setup = buildSetup(activeServices());
