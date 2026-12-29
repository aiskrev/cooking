-- Контрол на качеството: отделна база DATA_DIR/quality.sqlite. Данните са производни – получават се отново с една проверка.
-- Връщане назад: спрете услугата и изтрийте quality.sqlite, quality.sqlite-wal, quality.sqlite-shm и quality-cache.json. Основната база (cms.sqlite) не се пипа.
CREATE TABLE quality_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT NOT NULL CHECK (status IN ('running', 'succeeded', 'cancelled', 'failed')),
  mode TEXT NOT NULL CHECK (mode IN ('full', 'changed')),
  deep INTEGER NOT NULL DEFAULT 0,
  modules TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  started_by TEXT NOT NULL,
  release_id TEXT,
  stage TEXT NOT NULL DEFAULT '',
  step INTEGER NOT NULL DEFAULT 0,
  steps INTEGER NOT NULL DEFAULT 0,
  done INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  heartbeat_at INTEGER NOT NULL,
  cancel_requested INTEGER NOT NULL DEFAULT 0,
  input TEXT NOT NULL DEFAULT '{}',
  summary TEXT,
  coverage TEXT,
  metrics TEXT,
  stats TEXT,
  error TEXT
) STRICT;
-- най-много една проверка наведнъж, и при едновременни заявки
CREATE UNIQUE INDEX quality_one_running ON quality_runs (status) WHERE status = 'running';

-- Един проблем = един ред, колкото и пъти да е намерен
CREATE TABLE quality_issues (
  key TEXT PRIMARY KEY,
  check_id TEXT NOT NULL,
  module TEXT NOT NULL,
  code TEXT NOT NULL,
  severity TEXT NOT NULL,
  certainty TEXT NOT NULL,
  lang TEXT NOT NULL,
  slug TEXT NOT NULL,
  url TEXT NOT NULL,
  cause TEXT NOT NULL,
  evidence TEXT NOT NULL,
  expected TEXT NOT NULL,
  actual TEXT NOT NULL,
  edit TEXT NOT NULL,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  first_run INTEGER NOT NULL,
  last_run INTEGER NOT NULL,
  resolved_at INTEGER
) STRICT;
CREATE INDEX quality_issues_open ON quality_issues (resolved_at, severity, module);
CREATE INDEX quality_issues_slug ON quality_issues (slug);

CREATE TABLE quality_run_issues (
  run_id INTEGER NOT NULL REFERENCES quality_runs (id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  PRIMARY KEY (run_id, key)
) STRICT, WITHOUT ROWID;
