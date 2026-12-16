// Чиста логика (без DOM и без настройки): кога известието е видяно и кога има действително съгласие.
// Правилото навсякъде е „при съмнение – не“: липсващ, повреден, изтекъл или чужд запис означава, че няма съгласие.
import type { ConsentRules, OptionalCategoryId } from './types.ts';

const DAY = 86400e3;
/** Допустимо разминаване на часовника на устройството */
const SKEW = 10 * 60e3;

// ---------- Режим А: информационно известие (не е съгласие) ----------
export const NOTICE_KEY = 'cookie-notice-v2';
/** Ключове от предишни версии на сайта: изтриват се при отваряне на страница */
export const RETIRED_LOCAL_KEYS = ['cookie-notice-v1', 'lang'];

/** Видяно ли е известието. Стойността е само датата на „Разбрах“. */
export function noticeSeen(raw: string | null, maxAgeDays: number, now = Date.now()): boolean {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const at = Date.parse(raw + 'T00:00:00Z');
  return Number.isFinite(at) && at <= now + SKEW && now - at < maxAgeDays * DAY;
}
export const noticeValue = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);

// ---------- Режим Б: съгласие за незадължителни услуги ----------
export const CONSENT_KEY = 'cookie-consent-v1';
export const CONSENT_SCHEMA = 1;
export type DecisionMethod = 'accept-all' | 'reject-all' | 'custom' | 'withdrawn';
export type Choices = Partial<Record<OptionalCategoryId, boolean>>;
export type ConsentStatus = 'unknown' | 'accepted' | 'rejected' | 'custom' | 'withdrawn' | 'expired' | 'invalid' | 'policy-changed';

/** Какво се пази – без имейл, IP, браузър или друг идентификатор. */
export interface ConsentRecord {
  v: number;
  policy: string;
  services: string;
  choices: Record<string, boolean>;
  method: DecisionMethod;
  at: string;
  exp: string;
}
export interface ConsentState { status: ConsentStatus; granted: OptionalCategoryId[]; record: ConsentRecord | null }

const none = (status: ConsentStatus, record: ConsentRecord | null = null): ConsentState => ({ status, granted: [], record });
const METHODS: DecisionMethod[] = ['accept-all', 'reject-all', 'custom', 'withdrawn'];
const STATUS: Record<DecisionMethod, ConsentStatus> = { 'accept-all': 'accepted', 'reject-all': 'rejected', custom: 'custom', withdrawn: 'withdrawn' };

/** Чете и проверява записа. Разрешени са само категории, които са изрично „true“ в действителен запис. */
export function readConsent(raw: string | null, rules: ConsentRules, now = Date.now()): ConsentState {
  if (raw === null || raw === '') return none('unknown');
  if (raw.length > 4096) return none('invalid');
  let r: ConsentRecord;
  try { r = JSON.parse(raw); } catch { return none('invalid'); }
  if (!r || typeof r !== 'object' || Array.isArray(r) || r.v !== CONSENT_SCHEMA) return none('invalid');
  if (typeof r.policy !== 'string' || typeof r.services !== 'string' || !METHODS.includes(r.method)) return none('invalid');
  if (!r.choices || typeof r.choices !== 'object' || Array.isArray(r.choices)) return none('invalid');
  const at = typeof r.at === 'string' ? Date.parse(r.at) : NaN;
  const exp = typeof r.exp === 'string' ? Date.parse(r.exp) : NaN;
  // дата в бъдещето или срок, по-дълъг от настроения = записът не е направен от този код
  if (!Number.isFinite(at) || !Number.isFinite(exp) || at > now + SKEW || exp <= at || exp - at > rules.maxAgeDays * DAY + SKEW) return none('invalid');
  if (r.policy !== rules.policy || r.services !== rules.services) return none('policy-changed', r);
  if (now >= exp) return none('expired', r);
  const keys = Object.keys(r.choices);
  if (keys.length !== rules.categories.length || keys.some((k) => !rules.categories.includes(k as OptionalCategoryId) || typeof r.choices[k] !== 'boolean')) return none('invalid');
  const granted = rules.categories.filter((c) => Object.hasOwn(r.choices, c) && r.choices[c] === true);
  // начинът трябва да отговаря на избора: „отказ“ или „оттеглено“ с включена категория е повреден запис
  if ((r.method === 'reject-all' || r.method === 'withdrawn') && granted.length) return none('invalid');
  if (r.method === 'accept-all' && granted.length !== rules.categories.length) return none('invalid');
  return { status: STATUS[r.method], granted, record: r };
}

/** Нов запис от изричен избор на посетителя. */
export function makeRecord(method: DecisionMethod, choices: Choices, rules: ConsentRules, now = Date.now()): ConsentRecord {
  const all = method === 'accept-all', off = method === 'reject-all' || method === 'withdrawn';
  return {
    v: CONSENT_SCHEMA, policy: rules.policy, services: rules.services, method,
    choices: Object.fromEntries(rules.categories.map((c) => [c, all || (!off && choices[c] === true)])),
    at: new Date(now).toISOString(),
    exp: new Date(now + rules.maxAgeDays * DAY).toISOString(),
  };
}

/** Трябва ли да се попита (пак). Отказът се помни точно колкото приемането. */
export const needsDecision = (s: ConsentState) => ['unknown', 'expired', 'invalid', 'policy-changed'].includes(s.status);

/** Име от списъка: точно съвпадение или начало със звездичка накрая („_ga_*“). */
export const nameMatches = (pattern: string, name: string) => (pattern.endsWith('*') ? pattern.length > 1 && name.startsWith(pattern.slice(0, -1)) : pattern === name);
