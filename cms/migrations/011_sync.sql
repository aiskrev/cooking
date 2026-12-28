-- F19 „Синхронизация“: версии на личните записи, отметки за промени и изтривания, изпълнени операции и устройства с отделен код за вход.
-- Само ДОБАВЯ таблици, един изглед и тригери. Любими, дневник и списък за пазаруване остават в старите си таблици; тригерите отбелязват
-- и промените от старите маршрути, затова стар код работи с базата след миграцията, без да знае за нея.
-- Връщане назад (данните на старите функции не се губят): docs/roadmap/cooking-20/SYNC_BG.md, раздел „Миграция, копие и връщане назад“.

-- seq расте при всяка промяна на профила; epoch се сменя при връщане на базата от копие; floor – до коя промяна белезите за изтрито вече са махнати
CREATE TABLE sync_state (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  epoch   TEXT NOT NULL,
  seq     INTEGER NOT NULL DEFAULT 0,
  floor   INTEGER NOT NULL DEFAULT 0
);

-- Един ред на обект. seq е и версията му: не се повтаря, дори обектът да е изтрит и създаден отново.
-- data е попълнено само за видовете без собствена таблица (меню, последна стъпка, колекции, втора версия на бележка).
CREATE TABLE sync_objects (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,
  id         TEXT NOT NULL,
  seq        INTEGER NOT NULL,
  deleted    INTEGER NOT NULL DEFAULT 0,
  data       TEXT,
  at         INTEGER NOT NULL,                          -- кога е направена промяната (по часовника на сървъра)
  PRIMARY KEY (user_id, kind, id)
);
CREATE INDEX idx_sync_feed ON sync_objects(user_id, seq);

-- Изпълнени операции: повторената заявка получава същия отговор, без да се изпълни втори път. Пазят се 30 дни.
CREATE TABLE sync_ops (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  op_key     TEXT NOT NULL,
  hash       TEXT NOT NULL,                             -- SHA-256 на операцията: същият ключ с друго съдържание се отказва
  result     TEXT NOT NULL,                             -- само изходът и версията, без съдържанието на записа
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, op_key)
);
CREATE INDEX idx_sync_ops_created ON sync_ops(created_at);

-- Устройства с приложението. Пази се само SHA-256 на кода за вход.
CREATE TABLE sync_devices (
  id           TEXT PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash   TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL,
  platform     TEXT NOT NULL CHECK (platform IN ('android', 'ios', 'other')),
  created_at   INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at   INTEGER NOT NULL
);
CREATE INDEX idx_sync_devices_user ON sync_devices(user_id);

-- Отбелязва промяна: INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (…).
-- Без ON CONFLICT: в тригер важи правилото на външната заявка (INSERT OR REPLACE), а не написаното тук.
-- При изтриване на профил каскадата изпълнява тригерите, когато потребителят вече го няма – тогава не се пише нищо.
CREATE VIEW sync_touch AS SELECT user_id, kind, id, deleted FROM sync_objects;
CREATE TRIGGER sync_touch_insert INSTEAD OF INSERT ON sync_touch WHEN EXISTS (SELECT 1 FROM users WHERE id = NEW.user_id) BEGIN
  INSERT INTO sync_state (user_id, epoch) SELECT NEW.user_id, lower(hex(randomblob(8))) WHERE NOT EXISTS (SELECT 1 FROM sync_state WHERE user_id = NEW.user_id);
  UPDATE sync_state SET seq = seq + 1 WHERE user_id = NEW.user_id;
  INSERT INTO sync_objects (user_id, kind, id, seq, at) SELECT NEW.user_id, NEW.kind, NEW.id, 0, 0
    WHERE NOT EXISTS (SELECT 1 FROM sync_objects WHERE user_id = NEW.user_id AND kind = NEW.kind AND id = NEW.id);
  UPDATE sync_objects SET seq = (SELECT seq FROM sync_state WHERE user_id = NEW.user_id), deleted = NEW.deleted, data = NULL,
    at = CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER) WHERE user_id = NEW.user_id AND kind = NEW.kind AND id = NEW.id;
END;

CREATE TRIGGER sync_fav_add AFTER INSERT ON favorites BEGIN INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (NEW.user_id, 'favorite', NEW.recipe_slug, 0); END;
CREATE TRIGGER sync_fav_del AFTER DELETE ON favorites BEGIN INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (OLD.user_id, 'favorite', OLD.recipe_slug, 1); END;

-- Готвенето (diary) и бележката към него (note) имат отделни версии: оценка от едното устройство не пречи на бележка от другото.
CREATE TRIGGER sync_cook_add AFTER INSERT ON cook_events WHEN NEW.uid IS NOT NULL BEGIN
  INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (NEW.user_id, 'diary', NEW.uid, 0);
  INSERT INTO sync_touch (user_id, kind, id, deleted) SELECT NEW.user_id, 'note', NEW.uid, 0 WHERE NEW.note IS NOT NULL OR NEW.changes IS NOT NULL;
END;
CREATE TRIGGER sync_cook_edit AFTER UPDATE ON cook_events WHEN NEW.uid IS NOT NULL AND (OLD.uid IS NOT NEW.uid OR OLD.recipe_slug IS NOT NEW.recipe_slug OR OLD.cooked_at IS NOT NEW.cooked_at
  OR OLD.cooked_on IS NOT NEW.cooked_on OR OLD.servings IS NOT NEW.servings OR OLD.rating IS NOT NEW.rating OR OLD.collections IS NOT NEW.collections OR OLD.family IS NOT NEW.family OR OLD.titles IS NOT NEW.titles)
  BEGIN INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (NEW.user_id, 'diary', NEW.uid, 0); END;
CREATE TRIGGER sync_note_edit AFTER UPDATE ON cook_events WHEN NEW.uid IS NOT NULL AND (OLD.note IS NOT NEW.note OR OLD.changes IS NOT NEW.changes
  OR (OLD.uid IS NOT NEW.uid AND (NEW.note IS NOT NULL OR NEW.changes IS NOT NULL)))
  BEGIN INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (NEW.user_id, 'note', NEW.uid, 0); END;
CREATE TRIGGER sync_cook_del AFTER DELETE ON cook_events WHEN OLD.uid IS NOT NULL BEGIN
  INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (OLD.user_id, 'diary', OLD.uid, 1);
  INSERT INTO sync_touch (user_id, kind, id, deleted) SELECT OLD.user_id, 'note', OLD.uid, 1 WHERE EXISTS (SELECT 1 FROM sync_objects WHERE user_id = OLD.user_id AND kind = 'note' AND id = OLD.uid);
END;
CREATE TRIGGER sync_photo_add AFTER INSERT ON diary_photos BEGIN INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (NEW.user_id, 'photo', NEW.id, 0); END;
CREATE TRIGGER sync_photo_del AFTER DELETE ON diary_photos BEGIN INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (OLD.user_id, 'photo', OLD.id, 1); END;

CREATE TRIGGER sync_list_add AFTER INSERT ON shopping_lists BEGIN INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (NEW.user_id, 'list', 'main', 0); END;
CREATE TRIGGER sync_list_edit AFTER UPDATE ON shopping_lists WHEN OLD.data IS NOT NEW.data BEGIN INSERT INTO sync_touch (user_id, kind, id, deleted) VALUES (NEW.user_id, 'list', 'main', 0); END;

-- Заварените записи получават версия по същия път; белезите за изтрито от дневника остават белези.
INSERT INTO sync_touch (user_id, kind, id, deleted) SELECT user_id, 'favorite', recipe_slug, 0 FROM favorites ORDER BY user_id, created_at;
INSERT INTO sync_touch (user_id, kind, id, deleted) SELECT user_id, 'diary', uid, 0 FROM cook_events WHERE uid IS NOT NULL ORDER BY user_id, id;
INSERT INTO sync_touch (user_id, kind, id, deleted) SELECT user_id, 'note', uid, 0 FROM cook_events WHERE uid IS NOT NULL AND (note IS NOT NULL OR changes IS NOT NULL) ORDER BY user_id, id;
INSERT INTO sync_touch (user_id, kind, id, deleted) SELECT user_id, 'photo', id, 0 FROM diary_photos ORDER BY user_id, created_at;
INSERT INTO sync_touch (user_id, kind, id, deleted) SELECT user_id, 'diary', uid, 1 FROM diary_deleted d WHERE NOT EXISTS (SELECT 1 FROM cook_events c WHERE c.user_id = d.user_id AND c.uid = d.uid);
INSERT INTO sync_touch (user_id, kind, id, deleted) SELECT user_id, 'list', 'main', 0 FROM shopping_lists;
