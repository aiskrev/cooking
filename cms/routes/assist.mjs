// POST /api/assist/v1/ask – външният помощник в рецептата (F07). Без пълна настройка маршрутът не съществува (404).
// Приема само адрес, език, версия, номер на стъпка, порции, номера на замени и въпроса. Не чете бисквитки, профил, дневник или история; нищо от въпроса не се записва.
import { bodyLimit } from 'hono/body-limit';
import { clientIp, originOk } from '../lib/http.mjs';
import { allow } from '../lib/community.mjs';
import { risksOf } from '../../src/lib/assist/risk.ts';
import { costOf, reserve, settle, worstCost } from '../lib/assist/budget.mjs';
import { ask as claude, requestBody } from '../lib/assist/claude.mjs';
import { redact, SCHEMA, system, user } from '../lib/assist/prompt.mjs';
import { material, published } from '../lib/assist/source.mjs';
import { verify } from '../lib/assist/verify.mjs';

const PROVIDERS = { claude };
const ERR = {
  body: [400, 'Невалидна заявка.'], origin: [403, 'Заявката е от друг произход.'], type: [415, 'Заявката трябва да е JSON.'],
  long: [400, 'Въпросът е твърде дълъг.'], risk: [422, 'По въпроси за безопасност и здраве показваме само написаното в рецептата.'],
  rate: [429, 'Зададохте много въпроси за кратко време. Опитайте отново след малко.'], busy: [503, 'Помощникът е зает в момента. Опитайте отново след малко.'],
  budget: [503, 'Лимитът на помощника за момента е изчерпан.'], timeout: [503, 'Помощникът не отговори навреме.'], unavailable: [503, 'Помощникът не е достъпен в момента.'], bad: [503, 'Отговорът не премина проверката и не се показва.'],
};
const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
/** Само очакваните полета; непознато поле е отказ, за да не започне страницата да праща повече */
export function readAsk(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  const keys = ['slug', 'lang', 'v', 'step', 'servings', 'swaps', 'q']; if (Object.keys(b).length !== keys.length || !keys.every((k) => Object.hasOwn(b, k))) return null;
  if (typeof b.slug !== 'string' || b.slug.length > 120 || !['bg', 'en'].includes(b.lang) || typeof b.v !== 'string' || b.v.length > 60 || typeof b.q !== 'string') return null;
  if (!(b.step === null || int(b.step, 0, 200)) || !int(b.servings, 1, 24) || !Array.isArray(b.swaps) || b.swaps.length > 20) return null;
  if (!b.swaps.every((s) => s && typeof s === 'object' && Object.keys(s).length === 2 && int(s.i, 0, 200) && typeof s.id === 'string' && s.id.length <= 200)) return null;
  const q = b.q.normalize('NFC').replace(/\p{Cc}+/gu, ' ').replace(/\s+/g, ' ').trim();
  return q ? { ...b, q } : null;
}

export function registerAssist(app, ctx) {
  const cfg = ctx.config.assist;
  if (!cfg.enabled) return;
  let running = 0;
  const log = (why, r = {}) => console.warn(`[assist] ${why}${r.code ? ` (${r.code})` : ''}${r.id ? ` · ${r.id}` : ''}`); // без въпрос, рецепта, ключ и адрес на посетителя
  const small = bodyLimit({ maxSize: 4096, onError: (c) => c.json({ error: 'Заявката е твърде голяма.' }, 413) });
  app.post('/api/assist/v1/ask', small, async (c) => {
    const no = (k) => c.json({ error: ERR[k][1], code: k }, ERR[k][0]);
    if (!originOk(ctx, c)) return no('origin');
    if (!/^application\/json(?:;|$)/i.test(c.req.header('content-type') ?? '')) return no('type');
    let b = null; try { b = readAsk(await c.req.json()); } catch { /* не е JSON */ }
    if (!b) return no('body');
    if (b.q.length > cfg.limits.question) return no('long');
    if (risksOf(b.q).length) return no('risk');
    const rec = published(ctx, b.slug, b.lang, b.v); if (rec.error) return c.json({ error: rec.error, code: rec.status === 409 ? 'stale' : 'missing' }, rec.status);
    const m = material(b.slug, b.lang, rec, b); if (!m) return no('body');
    if (running >= cfg.limits.concurrent) return no('busy');
    if (!allow(ctx, `assist:ip:${ctx.ipHash(clientIp(c))}`, cfg.limits.perVisitorHour, 3600e3)) return no('rate');
    if (!allow(ctx, 'assist:all', cfg.limits.perHour, 3600e3)) return no('busy');
    const prompt = { system: system(b.lang), user: user(m.data, redact(b.q)), schema: SCHEMA }, bytes = Buffer.byteLength(requestBody(cfg, prompt));
    if (bytes > cfg.limits.promptBytes) { log('рецептата е твърде дълга'); return no('unavailable'); }
    const hold = reserve(ctx, cfg, worstCost(cfg.price, bytes, cfg.limits.outputTokens)); if (!hold) return no('budget');
    running++; let r = { ok: false, kind: 'unavailable', charged: 'unknown', usage: null, code: 'internal' }, checked = null;
    try {
      r = await PROVIDERS[cfg.provider](cfg, prompt); if (r.ok) checked = verify(m, r.data);
    } catch { checked = null; } finally {
      running--; settle(ctx, hold, { actual: r.usage ? costOf(cfg.price, r.usage) : r.charged === 'no' ? 0 : null, usage: r.usage, ok: !!checked?.ok });
    }
    if (!r.ok) { log(r.kind, r); return no(r.kind); }
    if (!checked?.ok) { log(`отговорът е отказан: ${checked?.why ?? 'проверка'}`, r); return no('bad'); }
    const parts = (l) => l.map((p) => ({ text: p.text, ...(p.ref?.k === 'step' ? { href: `#stapka-${p.ref.n}` } : {}), ...(p.ref ? { ref: p.ref } : {}) }));
    return c.json({ v: b.v, found: checked.answer.found, facts: parts(checked.answer.facts), calc: parts(checked.answer.calc), suggestions: parts(checked.answer.suggestions) });
  });
}
