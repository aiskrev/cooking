-- F17 „Личен кулинарен дневник“: към „Сготвих“ (cook_events) се добавят стабилен идентификатор, лична оценка, промени, колекции и семеен белег,
-- собствени снимки и белег за изтрито. Само ДОБАВЯ колони, таблици и индекси: стар код работи с базата и след нея (не чете новото).
-- Личната оценка тук няма нищо общо с таблицата ratings и не влиза в общата оценка на рецептата.
ALTER TABLE cook_events ADD COLUMN uid TEXT;
ALTER TABLE cook_events ADD COLUMN cooked_on TEXT;            -- ГГГГ-ММ-ДД, както е избран; NULL – извежда се от cooked_at
ALTER TABLE cook_events ADD COLUMN rating INTEGER CHECK (rating IS NULL OR rating BETWEEN 1 AND 5);
ALTER TABLE cook_events ADD COLUMN changes TEXT CHECK (changes IS NULL OR length(changes) <= 500);
ALTER TABLE cook_events ADD COLUMN collections TEXT;          -- JSON списък от имена
ALTER TABLE cook_events ADD COLUMN family INTEGER NOT NULL DEFAULT 0;
ALTER TABLE cook_events ADD COLUMN titles TEXT;               -- JSON {bg,en}: името, ако рецептата вече не е в сайта
-- старите отметки получават идентификатор; датите им остават каквито са
UPDATE cook_events SET uid = lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))), 2) || '-'
  || substr('89ab', (abs(random()) % 4) + 1, 1) || substr(lower(hex(randomblob(2))), 2) || '-' || lower(hex(randomblob(6)));
CREATE UNIQUE INDEX ux_cook_events_uid ON cook_events(user_id, uid);

-- Самите файлове са в DATA_DIR/diary/<профил>/, извън сайта; дават се само на собственика.
CREATE TABLE diary_photos (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id         TEXT NOT NULL,
  event_id   INTEGER NOT NULL REFERENCES cook_events(id) ON DELETE CASCADE,
  bytes      INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX idx_diary_photos_event ON diary_photos(event_id);

CREATE TABLE diary_deleted (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  uid        TEXT NOT NULL,
  deleted_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, uid)
);
