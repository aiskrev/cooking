-- Редакционен работен процес и автозапис на сървъра. Публичното състояние остава в полето „publication“ на рецептата;
-- тук е само етапът преди публикуване (чернова → преглед → одобрена → насрочена) и защитеният от публикуване автозапис.
CREATE TABLE recipe_workflow (
  slug          TEXT PRIMARY KEY,
  stage         TEXT NOT NULL CHECK (stage IN ('draft', 'pending_review', 'approved', 'scheduled')),
  scheduled_at  INTEGER,                 -- мс (UTC), само за „scheduled“
  approved_hash TEXT,                    -- хеш на съдържанието в момента на одобрението (промяна след това → нужен нов преглед)
  requested_by  TEXT,
  requested_at  INTEGER,
  decided_by    TEXT,
  decided_at    INTEGER,
  note          TEXT NOT NULL DEFAULT '',
  updated_at    INTEGER NOT NULL
);
CREATE INDEX idx_workflow_due ON recipe_workflow (stage, scheduled_at);

CREATE TABLE recipe_autosaves (
  slug       TEXT NOT NULL,
  user_id    INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,              -- JSON на полетата
  body       TEXT NOT NULL DEFAULT '',
  base_mtime REAL,                       -- версията на файла, върху която е правена редакцията
  saved_at   INTEGER NOT NULL,
  PRIMARY KEY (slug, user_id)
);
