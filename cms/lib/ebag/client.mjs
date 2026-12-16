// Връзка с MCP сървъра на eBag (https://ebag.bg/mcp/about): OAuth 2.1 с PKCE и повикване на инструменти (Streamable HTTP, JSON отговори).
// Само документираните адреси и само четирите нужни инструмента. Кодовете за достъп никога не влизат в грешки и журнали.
import crypto from 'node:crypto';

export const TOOLS = ['search_products', 'get_product', 'get_cart', 'update_cart_item'];
export const SCOPE = 'shopping';
const TIMEOUT_MS = 15e3;
const MAX_BYTES = 2 * 1024 * 1024;
const PROTOCOL = '2025-06-18';

/**
 * code: 'auth' – връзката вече не важи; 'rate' – твърде много заявки; 'unavailable' – няма отговор (не се знае дали е изпълнено);
 * 'schema' – eBag отговаря в непознат вид; 'tool' – инструментът върна грешка; toolCode – кодът на eBag.
 */
export class EbagError extends Error {
  constructor(code, detail = '', toolCode = null) { super(`eBag: ${code}${detail ? ` (${detail})` : ''}`); this.code = code; this.toolCode = toolCode; }
}

export const endpoints = (base) => ({
  mcp: `${base}/mcp`, authorize: `${base}/mcp/oauth/authorize/`, token: `${base}/mcp/oauth/token/`, revoke: `${base}/mcp/oauth/revoke/`, register: `${base}/mcp/oauth/register/`,
});

async function readLimited(res) {
  const chunks = []; let n = 0;
  if (!res.body) return '';
  for await (const ch of res.body) { n += ch.length; if (n > MAX_BYTES) throw new EbagError('schema', 'твърде голям отговор'); chunks.push(ch); }
  return Buffer.concat(chunks).toString('utf8');
}

/** Заявка с ограничено време, без пренасочване. Връща { status, data }; data е null, ако отговорът не е JSON. */
async function send(fetchFn, url, init) {
  let res, text;
  try {
    res = await fetchFn(url, { ...init, redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) });
    text = await readLimited(res);
  } catch (e) {
    if (e instanceof EbagError) throw e;
    throw new EbagError('unavailable', e?.name === 'TimeoutError' ? 'изтекло време' : 'няма връзка');
  }
  let data = null;
  try { data = JSON.parse(text); } catch { /* не е JSON */ }
  return { status: res.status, data };
}

// ---------- OAuth ----------
export const newVerifier = () => crypto.randomBytes(48).toString('base64url');
export const challengeOf = (verifier) => crypto.createHash('sha256').update(verifier).digest('base64url');

/** Регистрира сайта като клиент (RFC 7591): публичен клиент с PKCE, без тайна. */
export async function registerClient(fetchFn, base, { redirectUri, name }) {
  const { status, data } = await send(fetchFn, endpoints(base).register, {
    method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ client_name: name, redirect_uris: [redirectUri], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: SCOPE }),
  });
  if (status === 429) throw new EbagError('rate');
  if (status >= 500) throw new EbagError('unavailable', `регистрация ${status}`);
  if (status >= 300 || typeof data?.client_id !== 'string' || !data.client_id) throw new EbagError('schema', `регистрация ${status}`);
  return { id: data.client_id, ...(typeof data.client_secret === 'string' && data.client_secret ? { secret: data.client_secret } : {}) };
}

export function authorizeUrl(base, { client, redirectUri, state, challenge }) {
  const e = endpoints(base), u = new URL(e.authorize);
  for (const [k, v] of Object.entries({ response_type: 'code', client_id: client.id, redirect_uri: redirectUri, scope: SCOPE, state, code_challenge: challenge, code_challenge_method: 'S256', resource: e.mcp })) u.searchParams.set(k, v);
  return u.href;
}

const form = (client, fields) => ({
  method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
  body: new URLSearchParams({ ...fields, client_id: client.id, ...(client.secret ? { client_secret: client.secret } : {}) }).toString(),
});

async function tokenRequest(fetchFn, base, client, fields, previousRefresh) {
  const { status, data } = await send(fetchFn, endpoints(base).token, form(client, { ...fields, resource: endpoints(base).mcp }));
  if (status === 429) throw new EbagError('rate');
  if (status >= 500) throw new EbagError('unavailable', `код ${status}`);
  if (status >= 300) throw new EbagError('auth', typeof data?.error === 'string' ? data.error.replace(/[^a-z_]/gi, '').slice(0, 40) : String(status));
  const refresh = typeof data?.refresh_token === 'string' && data.refresh_token ? data.refresh_token : previousRefresh;
  if (typeof data?.access_token !== 'string' || !data.access_token || String(data.token_type ?? 'bearer').toLowerCase() !== 'bearer' || !refresh) throw new EbagError('schema', 'отговор за код');
  // разрешението трябва да е точно поисканото
  if (typeof data.scope === 'string' && !data.scope.split(' ').includes(SCOPE)) throw new EbagError('auth', 'без разрешение за пазаруване');
  const ttl = Number(data.expires_in);
  return { access: data.access_token, refresh, expiresAt: Date.now() + (Number.isFinite(ttl) && ttl > 0 ? Math.min(ttl, 86400) : 3600) * 1000 };
}
export const exchangeCode = (f, base, client, { code, verifier, redirectUri }) => tokenRequest(f, base, client, { grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: redirectUri });
export const refreshTokens = (f, base, client, refresh) => tokenRequest(f, base, client, { grant_type: 'refresh_token', refresh_token: refresh }, refresh);

/** Прекратява връзката в eBag (RFC 7009). true – eBag потвърди. */
export async function revoke(fetchFn, base, client, refresh) {
  try { return (await send(fetchFn, endpoints(base).revoke, form(client, { token: refresh, token_type_hint: 'refresh_token' }))).status < 300; } catch { return false; }
}

// ---------- MCP ----------
let rpcId = 0;
async function rpc(fetchFn, base, access, method, params) {
  const id = ++rpcId;
  const { status, data } = await send(fetchFn, endpoints(base).mcp, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${access}`, 'mcp-protocol-version': PROTOCOL },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  });
  if (status === 401 || status === 403) throw new EbagError('auth', String(status));
  if (status === 429) throw new EbagError('rate');
  if (status >= 500) throw new EbagError('unavailable', String(status));
  if (status >= 300 || !data || data.jsonrpc !== '2.0') throw new EbagError('schema', `${method} ${status}`);
  if (data.error) throw new EbagError('schema', `${method} ${Number(data.error.code) || ''}`);
  return data.result;
}

export async function listTools(fetchFn, base, access) {
  const out = []; let cursor;
  for (let i = 0; i < 5; i++) {
    const r = await rpc(fetchFn, base, access, 'tools/list', cursor ? { cursor } : {});
    if (!Array.isArray(r?.tools)) throw new EbagError('schema', 'tools/list');
    out.push(...r.tools);
    if (!r.nextCursor) break;
    cursor = r.nextCursor;
  }
  return out;
}

export async function callTool(fetchFn, base, access, name, args) {
  if (!TOOLS.includes(name)) throw new Error(`Инструментът „${name}“ не е разрешен.`);
  const r = await rpc(fetchFn, base, access, 'tools/call', { name, arguments: args });
  let body = r?.structuredContent;
  if (!body || typeof body !== 'object') {
    const text = Array.isArray(r?.content) ? r.content.find((x) => x?.type === 'text')?.text : null;
    try { body = JSON.parse(text); } catch { body = null; }
  }
  const err = body?.error ?? body?.result?.error;
  if (r?.isError || err) {
    const code = typeof err?.code === 'string' ? err.code.slice(0, 60) : 'unknown';
    if (/rate|too_many/i.test(code)) throw new EbagError('rate');
    throw new EbagError('tool', `${name}: ${code}`, code);
  }
  if (!body) throw new EbagError('schema', name);
  return body.result ?? body;
}
