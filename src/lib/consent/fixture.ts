// САМО ЗА ТЕСТОВЕ: измислени услуги, с които се проверява пълният център за съгласие (режим Б).
// Включват се с CONSENT_FIXTURE=1 и само при сглобяване за localhost (виж registry.ts). Скриптовете са на същия адрес и
// се подават от браузърния тест – никъде не се прави връзка с истинска услуга за проследяване.
import type { OptionalService } from './types.ts';

const self = { bg: 'Тестова услуга', en: 'Test service' };
const no = { bg: 'Няма (тест)', en: 'None (test)' };
const item = (name: string, kind: 'cookie' | 'localStorage' | 'sessionStorage', category: OptionalService['category']) => ({
  name, kind, category, scope: 'public' as const, provider: self, purpose: { bg: 'Само за проверка', en: 'For testing only' },
  duration: { bg: '1 час', en: '1 hour' }, when: { bg: 'След съгласие', en: 'After consent' }, sent: false,
});

export const fixtureServices: OptionalService[] = [
  {
    id: 'mock-analytics', category: 'analytics', name: { bg: 'Тестова статистика', en: 'Test analytics' }, provider: self,
    purpose: { bg: 'Проверка на спирането преди съгласие', en: 'Checks blocking before consent' }, thirdParty: no,
    storage: [item('_mock_stat', 'cookie', 'analytics'), item('_mock_stat_*', 'cookie', 'analytics'), item('mock-stat', 'localStorage', 'analytics')],
    scripts: ['/consent-mock/analytics.js'],
  },
  {
    id: 'mock-marketing', category: 'marketing', name: { bg: 'Тестова реклама', en: 'Test marketing' }, provider: self,
    purpose: { bg: 'Проверка на избора по категории', en: 'Checks choices by category' }, thirdParty: no,
    storage: [item('_mock_ad', 'cookie', 'marketing'), item('mock-ad', 'sessionStorage', 'marketing')],
    scripts: ['/consent-mock/marketing.js'],
  },
  {
    id: 'mock-video', category: 'external-media', name: { bg: 'Тестово видео', en: 'Test video' }, provider: self,
    purpose: { bg: 'Проверка на вграденото съдържание', en: 'Checks embedded content' }, thirdParty: no,
    storage: [], scripts: [],
  },
];
