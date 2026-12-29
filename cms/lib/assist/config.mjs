// Настройки на външния помощник (F07). По подразбиране е изключен: без пълна настройка адресът отговаря 404 и сайтът не знае за него.
// Ключът се чете само от средата или от файл на сървъра; не се пази като стойност в настройките, за да не попадне в журнал или в отговор.
import fs from 'node:fs';

/** Цени в долари за милион токена (вход/изход) – по официалната страница, сверени на CHECKED. Друга цена: ASSIST_PRICE_INPUT и ASSIST_PRICE_OUTPUT. */
export const PRICES = {
  source: 'https://platform.claude.com/docs/en/about-claude/pricing', checked: '2026-12-29',
  models: { 'claude-opus-5-6': [4, 20], 'claude-sonnet-5-6': [2, 10], 'claude-haiku-5-5': [0.1, 0.5] }, // Haiku: до 100 000 токена на заявка; тук таванът е далеч под това
};
export const DEFAULT_MODEL = 'claude-opus-5-6';
const num = (v, def, min, max) => { if (v === undefined || v === '') return def; const n = Number(v); return Number.isFinite(n) && n >= min && n <= max ? n : NaN; };

export function assistConfig(e) {
  const off = (missing) => ({ enabled: false, asked: e.ENABLE_ASSIST === '1', missing });
  if (e.ENABLE_ASSIST !== '1') return off([]);
  const missing = [];
  if (e.ASSIST_PROVIDER !== 'claude') missing.push('ASSIST_PROVIDER');
  let key = (e.ASSIST_API_KEY || '').trim();
  if (!key && e.ASSIST_API_KEY_FILE) { try { key = fs.readFileSync(e.ASSIST_API_KEY_FILE, 'utf8').trim(); } catch { /* липсва или не се чете */ } }
  if (!key || /\s/.test(key)) missing.push('ASSIST_API_KEY');
  const model = e.ASSIST_MODEL || DEFAULT_MODEL, known = PRICES.models[model] ?? [];
  const price = { input: num(e.ASSIST_PRICE_INPUT, known[0], 0.000001, 1000), output: num(e.ASSIST_PRICE_OUTPUT, known[1], 0.000001, 1000) };
  if (!(price.input > 0 && price.output > 0)) missing.push('ASSIST_PRICE_INPUT/ASSIST_PRICE_OUTPUT');
  const monthly = num(e.ASSIST_MONTHLY_USD, NaN, 0.01, 100000), daily = num(e.ASSIST_DAILY_USD, monthly, 0.001, 100000);
  if (!(monthly > 0)) missing.push('ASSIST_MONTHLY_USD');
  if (!(daily > 0)) missing.push('ASSIST_DAILY_USD');
  const limits = {
    question: num(e.ASSIST_MAX_QUESTION, 300, 20, 300), promptBytes: num(e.ASSIST_MAX_PROMPT_BYTES, 60000, 2000, 90000), outputTokens: num(e.ASSIST_MAX_OUTPUT_TOKENS, 2000, 200, 8000),
    perVisitorHour: num(e.ASSIST_PER_VISITOR_HOUR, 10, 1, 1000), perHour: num(e.ASSIST_PER_HOUR, 120, 1, 100000), concurrent: num(e.ASSIST_CONCURRENT, 3, 1, 50), timeoutMs: num(e.ASSIST_TIMEOUT_MS, 20000, 100, 60000),
  };
  for (const [k, v] of Object.entries(limits)) if (!Number.isInteger(v)) missing.push(`настройка ${k}`);
  let base = 'https://api.anthropic.com';
  if (e.ASSIST_BASE_URL) { // само за тестовия сървър: истински ключ не може да бъде пратен другаде
    let host = ''; try { host = new URL(e.SITE_URL || 'http://localhost:8080').hostname; } catch { /* невалиден адрес – не е localhost */ }
    if (!['localhost', '127.0.0.1'].includes(host)) throw new Error('ASSIST_BASE_URL е само за тестове на localhost.');
    base = new URL(e.ASSIST_BASE_URL).origin;
  }
  if (missing.length) return off(missing);
  return { enabled: true, asked: true, missing, provider: 'claude', model, base, price, monthly: Math.floor(monthly * 1e6), daily: Math.floor(daily * 1e6), limits, key: () => key };
}
