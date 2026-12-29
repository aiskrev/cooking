// Доставчик „claude“: Messages API с обикновен fetch, без инструменти и без пакет. Формат, грешки и структуриран изход – сверени на 2026-12-29:
//   https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules · https://platform.claude.com/docs/en/api/errors
// Интерфейс за всеки доставчик: ask({ system, user, schema }) →
//   { ok: true, data, usage, id } | { ok: false, kind: 'busy' | 'unavailable' | 'timeout' | 'bad', usage | null, charged: 'no' | 'usage' | 'unknown', id, code }
export const API_VERSION = '2026-10-21';
const MAX_BYTES = 256 * 1024;
export const requestBody = (cfg, { system, user, schema }) => JSON.stringify({
  model: cfg.model, max_tokens: cfg.limits.outputTokens, system, messages: [{ role: 'user', content: user }],
  output_config: { effort: 'low', format: { type: 'json_schema', schema } },
});

async function readLimited(res) {
  const parts = []; let n = 0;
  for await (const chunk of res.body ?? []) { n += chunk.length; if (n > MAX_BYTES) throw new Error('too large'); parts.push(chunk); }
  return Buffer.concat(parts).toString('utf8');
}
const count = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);

export async function ask(cfg, prompt, doFetch = fetch) {
  const signal = AbortSignal.timeout(cfg.limits.timeoutMs), fail = (kind, charged, o = {}) => ({ ok: false, kind, charged, usage: null, id: '', code: '', ...o });
  let res, text;
  try {
    res = await doFetch(`${cfg.base}/v1/messages`, { method: 'POST', redirect: 'error', signal, headers: { 'content-type': 'application/json', 'x-api-key': cfg.key(), 'anthropic-version': API_VERSION }, body: requestBody(cfg, prompt) });
    text = await readLimited(res);
  } catch (e) { // прекъсната или недовършена: не знаем дали е таксувана
    return fail(signal.aborted ? 'timeout' : 'unavailable', 'unknown', { code: signal.aborted ? 'timeout' : String(e?.cause?.code ?? e?.name ?? 'network').slice(0, 40) });
  }
  const id = /^[\w-]{1,80}$/.exec(res.headers.get('request-id') ?? '')?.[0] ?? '';
  let body = null; try { body = JSON.parse(text); } catch { /* не е JSON */ }
  if (res.status !== 200) {
    const code = `${res.status} ${/^[a-z_]{1,60}$/.exec(body?.error?.type ?? '')?.[0] ?? ''}`.trim(), busy = res.status === 429 || res.status === 529;
    return fail(busy ? 'busy' : 'unavailable', busy || (res.status >= 400 && res.status < 500) ? 'no' : 'unknown', { id, code });
  }
  const u = body?.usage; if (!u || !Number.isSafeInteger(u.input_tokens) || !Number.isSafeInteger(u.output_tokens)) return fail('bad', 'unknown', { id, code: 'usage' });
  const usage = { input: count(u.input_tokens), output: count(u.output_tokens), cacheRead: count(u.cache_read_input_tokens), cacheWrite: count(u.cache_creation_input_tokens) };
  const bad = (code) => fail('bad', 'usage', { usage, id, code });
  if (body.stop_reason !== 'end_turn') return bad(`stop ${/^[a-z_]{1,60}$/.exec(body.stop_reason ?? '')?.[0] ?? '?'}`); // отказ, прекъснат по дължина или извън схемата
  const out = (Array.isArray(body.content) ? body.content : []).filter((b) => b?.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('');
  let data; try { data = JSON.parse(out); } catch { return bad('json'); }
  return { ok: true, data, usage, id };
}
