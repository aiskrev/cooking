// Проверка на Cloudflare Access: когато е включена (CF_ACCESS_TEAM_DOMAIN + CF_ACCESS_AUD), всяка заявка към /admin/** трябва да носи
// валиден подписан JWT (заглавка Cf-Access-Jwt-Assertion), издаден от политиката за достъп на собственика. Така администрацията остава
// недостъпна и при грешка в проксито на хоста или при заобикаляне на Cloudflare (директна заявка към произхода няма JWT → 403).
// Без нови зависимости: RS256 с node:crypto; ключовете (JWKS) се теглят от https://<екип>.cloudflareaccess.com/cdn-cgi/access/certs и се кешират.
import crypto from 'node:crypto';

const b64u = (s) => Buffer.from(s, 'base64url');

export function cfAccessSettings(config) {
  const team = config.cfAccess?.teamDomain;
  const aud = config.cfAccess?.aud;
  if (!team || !aud) return null;
  const host = /\./.test(team) ? team : `${team}.cloudflareaccess.com`;
  return { issuer: `https://${host}`, certsUrl: `https://${host}/cdn-cgi/access/certs`, aud };
}

let cache = { at: 0, keys: null };
async function loadKeys(settings, fetchKeys) {
  if (cache.keys && Date.now() - cache.at < 3600e3) return cache.keys;
  const body = fetchKeys ? await fetchKeys(settings.certsUrl) : await (await fetch(settings.certsUrl, { signal: AbortSignal.timeout(5000) })).json();
  cache = { at: Date.now(), keys: body.keys ?? [] };
  return cache.keys;
}
export const resetCfKeyCache = () => { cache = { at: 0, keys: null }; };

/** Проверява JWT. Връща { ok:true, email, sub } или { ok:false, reason }. Никога не хвърля. */
export async function verifyCfJwt(token, settings, { fetchKeys, now = Date.now() } = {}) {
  try {
    if (typeof token !== 'string' || token.length > 8192) return { ok: false, reason: 'missing' };
    const parts = token.split('.');
    if (parts.length !== 3) return { ok: false, reason: 'format' };
    const header = JSON.parse(b64u(parts[0]).toString('utf8'));
    if (header.alg !== 'RS256') return { ok: false, reason: 'alg' }; // никога „none“ или симетричен алгоритъм
    const keys = await loadKeys(settings, fetchKeys);
    const jwk = keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
    if (!jwk) { resetCfKeyCache(); return { ok: false, reason: 'kid' }; }
    const okSig = crypto.verify('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]), crypto.createPublicKey({ key: jwk, format: 'jwk' }), b64u(parts[2]));
    if (!okSig) return { ok: false, reason: 'signature' };
    const p = JSON.parse(b64u(parts[1]).toString('utf8'));
    const t = Math.floor(now / 1000);
    if (p.iss !== settings.issuer) return { ok: false, reason: 'issuer' };
    const aud = Array.isArray(p.aud) ? p.aud : [p.aud];
    if (!aud.includes(settings.aud)) return { ok: false, reason: 'audience' };
    if (typeof p.exp !== 'number' || p.exp + 30 < t) return { ok: false, reason: 'expired' };
    if (typeof p.nbf === 'number' && p.nbf - 30 > t) return { ok: false, reason: 'not-yet' };
    return { ok: true, email: typeof p.email === 'string' ? p.email.toLowerCase() : null, sub: p.sub ?? null };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}
