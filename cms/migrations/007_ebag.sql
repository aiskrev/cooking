-- eBag: връзка на профила с акаунт в eBag, еднократни кодове при свързване, запомнени избори, изпратени колички;
-- списък за пазаруване в профила. Миграцията само ДОБАВЯ таблици и индекси; не променя съществуващи данни.
-- Връщане назад: виж docs/EBAG-INTEGRATION.md (раздел „Връщане назад“). Старият код не чете тези таблици.

-- Регистрацията на сайта като клиент на eBag (Dynamic Client Registration); една за адрес за връщане
CREATE TABLE ebag_client (
  redirect_uri TEXT PRIMARY KEY,
  data_enc     TEXT NOT NULL,                           -- AES-256-GCM: client_id и (ако има) client_secret
  created_at   INTEGER NOT NULL
);

CREATE TABLE ebag_links (
  user_id      INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  rev          TEXT NOT NULL,                           -- сменя се при всяко свързване и подновяване
  tokens_enc   TEXT NOT NULL,                           -- AES-256-GCM: кодовете за достъп и подновяване; никога в чист вид
  expires_at   INTEGER NOT NULL,                        -- на кода за достъп
  connected_at INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);

-- Започнати свързвания: 10 минути, за еднократна употреба, вързани към сесията
CREATE TABLE ebag_oauth_states (
  state_hash   TEXT PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id   TEXT NOT NULL REFERENCES user_sessions(id) ON DELETE CASCADE,
  verifier_enc TEXT NOT NULL,
  locale       TEXT NOT NULL CHECK (locale IN ('bg', 'en')),
  expires_at   INTEGER NOT NULL
);
CREATE INDEX idx_ebag_states_expires ON ebag_oauth_states(expires_at);

-- Кой продукт е избран последно за дадена съставка – предлага се пръв следващия път
CREATE TABLE ebag_choices (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  need_key   TEXT NOT NULL,
  product_id TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, need_key)
);

-- Изпратени колички: един и същ ключ никога не се изпълнява два пъти. Пазят се 24 часа.
CREATE TABLE ebag_applies (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idem_key   TEXT NOT NULL,
  result     TEXT,                                      -- NULL = още се изпълнява
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, idem_key)
);

CREATE TABLE shopping_lists (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  rev        INTEGER NOT NULL,
  data       TEXT NOT NULL,                             -- JSON: рецепти, порции, редове и отметки
  updated_at INTEGER NOT NULL
);
