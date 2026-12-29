// F19: устройства с приложението. Всяко получава отделен код за вход, който може да се отмени от профила; пази се само SHA-256 на кода,
// както при сесиите (members.mjs). Кодът важи единствено за /api/account/sync/v1 – не отваря настройките, паролата, коментарите или износа.
import { randomUUID } from 'node:crypto';
import { sha256, randomToken } from './crypto.mjs';

const DAY = 86400e3;
export const DEVICE = { perUser: 10, idleMs: 90 * DAY, absoluteMs: 180 * DAY, prefix: 'mkd_' };
const TOKEN = /^mkd_[A-Za-z0-9_-]{43}$/;
const label = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) : '');

const view = (d, currentId) => ({ id: d.id, name: d.name, platform: d.platform, createdAt: d.created_at, lastSeenAt: d.last_seen_at, expiresAt: Math.min(d.expires_at, d.last_seen_at + DEVICE.idleMs), current: d.id === currentId });
const dropExpired = (ctx, t = Date.now()) => ctx.db.run('DELETE FROM sync_devices WHERE expires_at < ? OR last_seen_at < ?', t, t - DEVICE.idleMs);

export function addDevice(ctx, user, { name, platform, ip }) {
  const t = Date.now(), token = DEVICE.prefix + randomToken(32), id = randomUUID();
  dropExpired(ctx, t);
  const added = ctx.db.tx(() => {
    if (ctx.db.get('SELECT COUNT(*) AS n FROM sync_devices WHERE user_id = ?', user.id).n >= DEVICE.perUser) return false;
    ctx.db.run('INSERT INTO sync_devices (id, user_id, token_hash, name, platform, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      id, user.id, sha256(token), label(name) || 'Телефон', ['android', 'ios'].includes(platform) ? platform : 'other', t, t, t + DEVICE.absoluteMs);
    return true;
  });
  if (!added) return { status: 409, code: 'devices', error: 'Достигнат е броят на устройствата. Премахнете някое от профила си.' };
  ctx.audit('user:' + user.id, 'user.device_added', String(user.id), null, ip);
  return { ok: true, token, device: view(ctx.db.get('SELECT * FROM sync_devices WHERE id = ?', id), id) };
}

/** Профилът и устройството по код; изтекъл код или спрян профил → null (и устройството се маха) */
export function deviceByToken(ctx, token) {
  if (typeof token !== 'string' || !TOKEN.test(token)) return null;
  const d = ctx.db.get('SELECT * FROM sync_devices WHERE token_hash = ?', sha256(token));
  if (!d) return null;
  const t = Date.now(), user = ctx.db.get('SELECT * FROM users WHERE id = ?', d.user_id);
  if (!user || user.status !== 'active' || t > d.expires_at || t - d.last_seen_at > DEVICE.idleMs) { ctx.db.run('DELETE FROM sync_devices WHERE id = ?', d.id); return null; }
  if (t - d.last_seen_at > 5 * 60e3) ctx.db.run('UPDATE sync_devices SET last_seen_at = ? WHERE id = ?', t, d.id);
  return { ...user, device: { id: d.id, name: d.name } };
}

export function listDevices(ctx, userId, currentId = null) {
  dropExpired(ctx);
  return ctx.db.all('SELECT * FROM sync_devices WHERE user_id = ? ORDER BY last_seen_at DESC, id', userId).map((d) => view(d, currentId));
}
export function removeDevice(ctx, userId, id, ip) {
  if (!ctx.db.run('DELETE FROM sync_devices WHERE user_id = ? AND id = ?', userId, String(id)).changes) return { status: 404, error: 'Устройството не е намерено.' };
  ctx.audit('user:' + userId, 'user.device_removed', String(userId), null, ip);
  return { ok: true };
}
/** Нова парола, изход отвсякъде, спрян профил, друга роля */
export const revokeDevices = (ctx, userId) => ctx.db.run('DELETE FROM sync_devices WHERE user_id = ?', userId).changes;
export const purgeDevices = (ctx) => dropExpired(ctx);
