-- migrate:no-foreign-keys
-- Роли на администраторите (RBAC), състояние на акаунта, самостоятелно право за публикуване, принудителна смяна на паролата.
-- SQLite не позволява промяна на CHECK, затова таблицата се пресъздава (copy-rename). Външните ключове се изключват за времето на
-- миграцията (виж db.mjs) и се проверяват с foreign_key_check преди потвърждаване – сесиите и кодовете за възстановяване се запазват.

CREATE TABLE admin_users_new (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name  TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('owner', 'admin', 'editor', 'translator', 'moderator', 'viewer')),
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  can_publish   INTEGER NOT NULL DEFAULT 0 CHECK (can_publish IN (0, 1)),   -- право за публикуване, независимо от ролята (за „editor“)
  must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1)),
  totp_secret   TEXT,
  totp_enabled  INTEGER NOT NULL DEFAULT 0 CHECK (totp_enabled IN (0, 1)),
  totp_last_step INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  last_login_at INTEGER,
  created_by    INTEGER
);
INSERT INTO admin_users_new (id, email, display_name, password_hash, role, status, can_publish, must_change_password, totp_secret, totp_enabled, totp_last_step, created_at, last_login_at)
  SELECT id, email, display_name, password_hash, role, 'active', 1, 0, totp_secret, totp_enabled, totp_last_step, created_at, last_login_at FROM admin_users;
DROP TABLE admin_users;
ALTER TABLE admin_users_new RENAME TO admin_users;

CREATE INDEX idx_audit_actor ON audit_events(actor, at DESC);
