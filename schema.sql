CREATE TABLE IF NOT EXISTS counter (id INTEGER PRIMARY KEY CHECK (id = 1), visits INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS status (id INTEGER PRIMARY KEY CHECK (id = 1), mode TEXT NOT NULL, text TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, name TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')), approved INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS messages_by_state ON messages (approved, id);
INSERT OR IGNORE INTO counter (id, visits) VALUES (1, 0);
INSERT OR IGNORE INTO status (id, mode, text) VALUES (1, 'Away', 'brb, studying');
