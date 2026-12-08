// Управление на администраторите (само за собственика): създаване, роли, изключване, нулиране на парола, сесии.
// Акаунтите на администрацията са напълно отделни от профилите на посетителите (таблица users) – посетител никога не става администратор автоматично.
import { hashPassword, validatePassword } from './auth.mjs';
import { ROLES } from './rbac.mjs';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const err = (status, error) => ({ ok: false, status, error });

export const listAdmins = (ctx) => ctx.db.all(
  `SELECT u.id, u.email, u.display_name, u.role, u.status, u.can_publish, u.must_change_password, u.totp_enabled, u.created_at, u.last_login_at,
          (SELECT COUNT(*) FROM admin_sessions s WHERE s.user_id = u.id AND s.mfa_verified = 1 AND s.expires_at > ?) AS sessions
   FROM admin_users u ORDER BY u.created_at`, Date.now());

const activeOwners = (ctx, exceptId = 0) => ctx.db.get("SELECT COUNT(*) AS n FROM admin_users WHERE role = 'owner' AND status = 'active' AND id != ?", exceptId).n;

export async function createAdmin(ctx, { email, name, password, role, canPublish = false, createdBy = null }) {
  const e = String(email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(e)) return err(422, 'Невалиден имейл.');
  if (!(role in ROLES)) return err(422, 'Непозната роля.');
  if (role === 'owner') return err(422, 'Допълнителен собственик се създава само от командния ред (create-owner / reset-owner).');
  const bad = validatePassword(password, e);
  if (bad) return err(422, bad);
  if (ctx.db.get('SELECT id FROM admin_users WHERE email = ?', e)) return err(409, 'Вече има администратор с този имейл.');
  const id = ctx.db.run(
    'INSERT INTO admin_users (email, display_name, password_hash, role, status, can_publish, must_change_password, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)',
    e, String(name || e.split('@')[0]).trim().slice(0, 60), await hashPassword(password), role, 'active', canPublish ? 1 : 0, Date.now(), createdBy).id;
  return { ok: true, id };
}

/** Промяна на роля, състояние, право за публикуване. Последният активен собственик не може да бъде понижен или изключен. */
export function updateAdmin(ctx, id, patch, actorId) {
  const u = ctx.db.get('SELECT * FROM admin_users WHERE id = ?', id);
  if (!u) return err(404, 'Няма такъв администратор.');
  const role = patch.role ?? u.role;
  const status = patch.status ?? u.status;
  if (!(role in ROLES)) return err(422, 'Непозната роля.');
  if (!['active', 'disabled'].includes(status)) return err(422, 'Непознато състояние.');
  if (role === 'owner' && u.role !== 'owner') return err(422, 'Ролята „Собственик“ не се дава от интерфейса.');
  if (u.role === 'owner' && (role !== 'owner' || status !== 'active') && activeOwners(ctx, u.id) === 0) {
    return err(409, 'Не може да се понижи или изключи последният активен собственик.');
  }
  if (id === actorId && (status === 'disabled' || role !== u.role)) return err(409, 'Не можете да променяте ролята си или да изключвате собствения си акаунт.');
  const name = patch.display_name !== undefined ? String(patch.display_name).trim().slice(0, 60) || u.display_name : u.display_name;
  const canPublish = patch.can_publish !== undefined ? (patch.can_publish ? 1 : 0) : u.can_publish;
  ctx.db.tx(() => {
    ctx.db.run('UPDATE admin_users SET role = ?, status = ?, can_publish = ?, display_name = ? WHERE id = ?', role, status, canPublish, name, id);
    // нови права важат от следващия вход; изключеният акаунт губи всички сесии веднага
    if (role !== u.role || status !== u.status || canPublish !== u.can_publish) ctx.db.run('DELETE FROM admin_sessions WHERE user_id = ?', id);
  });
  return { ok: true, before: { role: u.role, status: u.status, can_publish: u.can_publish }, after: { role, status, can_publish: canPublish } };
}

/** Собственикът задава нова начална парола; потребителят трябва да я смени при първия вход. */
export async function resetAdminPassword(ctx, id, password) {
  const u = ctx.db.get('SELECT * FROM admin_users WHERE id = ?', id);
  if (!u) return err(404, 'Няма такъв администратор.');
  const bad = validatePassword(password, u.email);
  if (bad) return err(422, bad);
  const hash = await hashPassword(password);
  ctx.db.tx(() => {
    ctx.db.run('UPDATE admin_users SET password_hash = ?, must_change_password = 1 WHERE id = ?', hash, id);
    ctx.db.run('DELETE FROM admin_sessions WHERE user_id = ?', id);
  });
  return { ok: true };
}

// ---- Сесии ----
export const listSessions = (ctx, userId, currentId) => ctx.db.all(
  'SELECT id, created_at, last_seen_at, expires_at, user_agent, ip_hash FROM admin_sessions WHERE user_id = ? AND mfa_verified = 1 AND expires_at > ? ORDER BY last_seen_at DESC', userId, Date.now(),
).map((s) => ({ handle: s.id.slice(0, 16), current: s.id === currentId, created_at: s.created_at, last_seen_at: s.last_seen_at, expires_at: s.expires_at, ua: s.user_agent, ip: s.ip_hash?.slice(0, 8) }));

/** Прекратява една сесия на потребителя по нейния (съкратен) идентификатор. Чужда сесия не може да се докосне. */
export function revokeSession(ctx, userId, handle) {
  if (!/^[0-9a-f]{16}$/.test(String(handle))) return 0;
  return ctx.db.run("DELETE FROM admin_sessions WHERE user_id = ? AND substr(id, 1, 16) = ?", userId, handle).changes;
}
export const revokeAllSessions = (ctx, userId, exceptId = null) =>
  ctx.db.run('DELETE FROM admin_sessions WHERE user_id = ? AND id != ?', userId, exceptId ?? '').changes;
