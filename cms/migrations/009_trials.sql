-- Записи за действителна проба в кухня и сигнал „кадърът показва друго“. Само ДОБАВЯ две таблици; съществуващите данни не се променят.
-- Кой е готвил, какво е основанието и бележките по записа са вътрешни: остават тук (и в резервното копие на базата). За сайта се записва само
-- src/content/recipes/_origin.json с дата, порции, отпечатък и публичните бележки за снимки (cms/lib/origin.mjs → syncOrigin).
-- Връщане назад: старият код не чете тези таблици; файлът _origin.json може да се изтрие без последствия за рецептите.
CREATE TABLE recipe_trials (
  id             INTEGER PRIMARY KEY,
  slug           TEXT NOT NULL,                                 -- адресът на рецептата; в кошчето – номерът на записа в кошчето
  cooked_on      TEXT NOT NULL,                                 -- ГГГГ-ММ-ДД
  servings       INTEGER NOT NULL CHECK (servings BETWEEN 1 AND 500),
  rev            TEXT NOT NULL,                                 -- отпечатък на продуктите, порциите, стъпките и температурата, по които е готвено
  result         TEXT NOT NULL CHECK (result IN ('ok', 'changes')), -- ok = става по текста; changes = текстът трябва да се поправи
  basis          TEXT NOT NULL,                                 -- вътрешно: основание (какво е сготвено, измерено, какво се е видяло)
  cooked_by      TEXT NOT NULL DEFAULT '',                      -- вътрешно: кой е готвил
  created_by     TEXT NOT NULL,
  created_at     INTEGER NOT NULL,
  kept_rev       TEXT,                                          -- по-късна редакция, за която редактор е потвърдил, че не променя готвенето
  kept_note      TEXT, kept_by TEXT, kept_at INTEGER,
  revoked_reason TEXT, revoked_by TEXT, revoked_at INTEGER      -- оттеглен запис: остава за справка, но не се показва и не важи
);
CREATE INDEX idx_trials_slug ON recipe_trials (slug, cooked_on);

CREATE TABLE recipe_photo_notes (
  slug       TEXT NOT NULL,
  file       TEXT NOT NULL,
  note_bg    TEXT NOT NULL,
  note_en    TEXT NOT NULL,
  created_by TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (slug, file)
);
