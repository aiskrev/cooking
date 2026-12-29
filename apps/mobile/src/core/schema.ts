// Стъпките на местната база. Само се добавят в края: вече пусната стъпка не се променя, а старите данни не се трият.
/** UUID v4 направо в SQLite: стъпката минава, преди да има друг код */
const UUID = "lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', 1 + (abs(random()) % 4), 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))";

export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID;
   CREATE TABLE recipe (locale TEXT NOT NULL, id TEXT NOT NULL, pos INTEGER NOT NULL, body TEXT NOT NULL, PRIMARY KEY (locale, id));
   CREATE TABLE detail (locale TEXT NOT NULL, id TEXT NOT NULL, sha TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY (locale, id));
   CREATE VIRTUAL TABLE search USING fts5(locale UNINDEXED, id UNINDEXED, title, rest, extra, tokenize = "unicode61 remove_diacritics 0");
   CREATE TABLE favorite (id TEXT PRIMARY KEY, at INTEGER NOT NULL);
   CREATE TABLE cooked (id TEXT PRIMARY KEY, at INTEGER NOT NULL, times INTEGER NOT NULL);
   CREATE TABLE viewed (id TEXT PRIMARY KEY, at INTEGER NOT NULL);
   CREATE TABLE collection (id TEXT PRIMARY KEY, name TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE collection_item (collection TEXT NOT NULL REFERENCES collection(id) ON DELETE CASCADE, id TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (collection, id));
   CREATE TABLE batch (id TEXT PRIMARY KEY, recipe TEXT NOT NULL, body TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE manual (id TEXT PRIMARY KEY, text TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE edit (k TEXT PRIMARY KEY, body TEXT NOT NULL);
   CREATE TABLE checked (k TEXT PRIMARY KEY);
   CREATE TABLE session (recipe TEXT PRIMARY KEY, body TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE timer (id TEXT PRIMARY KEY, body TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE offline (id TEXT PRIMARY KEY, files TEXT NOT NULL, bytes INTEGER NOT NULL, at INTEGER NOT NULL);`,
  // F19. cooking – всяко готвене поотделно, с постоянен номер; „cooked“ остава за екрана „Сготвени“ и за броя. От старите редове е известна
  // само последната дата, затова всеки става едно готвене. sync_known – последното известно от профила; sync_mine – чакащите промени;
  // sync_send – пакетът на път; sync_left – непратеното на излязъл профил (не се вижда никъде). Кодът за вход никога не е в базата.
  `CREATE TABLE cooking (id TEXT PRIMARY KEY, recipe TEXT NOT NULL, at INTEGER NOT NULL, body TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', changes TEXT NOT NULL DEFAULT '');
   CREATE INDEX cooking_recipe ON cooking (recipe);
   CREATE TABLE sync_known (kind TEXT NOT NULL, id TEXT NOT NULL, ver INTEGER NOT NULL, at INTEGER NOT NULL, data TEXT, PRIMARY KEY (kind, id)) WITHOUT ROWID;
   CREATE TABLE sync_mine (kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT, at INTEGER NOT NULL, base INTEGER NOT NULL, hold INTEGER, PRIMARY KEY (kind, id)) WITHOUT ROWID;
   CREATE TABLE sync_send (n INTEGER PRIMARY KEY, body TEXT NOT NULL);
   CREATE TABLE sync_left (user INTEGER PRIMARY KEY, body TEXT NOT NULL, at INTEGER NOT NULL);
   INSERT INTO cooking (id, recipe, at, body) SELECT ${UUID}, id, at,
     json_object('recipe', id, 'titles', json('{}'), 'date', strftime('%Y-%m-%d', at / 1000, 'unixepoch', 'localtime'), 'servings', NULL, 'rating', NULL, 'collections', json('[]'), 'family', json('false'), 'created', at) FROM cooked;`,
];
