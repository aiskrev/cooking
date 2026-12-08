-- Хешове на снимките (кеш за откриване на дубликати; може да се изгради наново от файловете) и потвърдени „умишлени“ дубликати.
CREATE TABLE media_hashes (
  path    TEXT PRIMARY KEY,           -- <slug>/<файл>
  size    INTEGER NOT NULL,
  mtime   INTEGER NOT NULL,
  sha256  TEXT NOT NULL
);
CREATE INDEX media_hashes_sha ON media_hashes (sha256);

CREATE TABLE media_dupe_ack (
  sha256  TEXT PRIMARY KEY,
  note    TEXT NOT NULL DEFAULT '',
  actor   TEXT NOT NULL,
  at      INTEGER NOT NULL
);
