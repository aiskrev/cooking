-- F07 „Помощник в рецептата“: само сборният разход по дни – за дневния и месечния таван. Няма въпроси, отговори, рецепти, профили и адреси.
-- Само ДОБАВЯ таблица; без включен доставчик остава празна. Връщане назад: docs/roadmap/cooking-20/ASSIST_BG.md.
CREATE TABLE assist_spend (
  day           TEXT PRIMARY KEY,                -- ГГГГ-ММ-ДД по UTC
  reserved      INTEGER NOT NULL DEFAULT 0,      -- заделено за заявки, които още нямат известен разход (милионни от долара)
  spent         INTEGER NOT NULL DEFAULT 0,      -- действителен разход по отчета на доставчика (милионни от долара)
  calls         INTEGER NOT NULL DEFAULT 0,
  failed        INTEGER NOT NULL DEFAULT 0,      -- без годен отговор
  input_tokens  INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0
);
