-- Pragmas are set per connection in openDb(); this file only creates tables.

CREATE TABLE IF NOT EXISTS settings (
  id            INTEGER PRIMARY KEY CHECK (id = 1),          -- single row
  contest_state TEXT    NOT NULL DEFAULT 'closed'
                CHECK (contest_state IN ('closed', 'published')),
  published_at  INTEGER                                      -- last publish (ms); home shows a "now" chip after it
) STRICT;
INSERT OR IGNORE INTO settings (id) VALUES (1);

-- Events an admin has ended. A row while ended, none while running or not started yet; reopening deletes it.
-- The contest isn't here: it isn't in the night's chain (see react events.js).
CREATE TABLE IF NOT EXISTS ended_events (
  event    TEXT    PRIMARY KEY CHECK (event IN ('bingo', 'longeropong')),
  ended_at INTEGER NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS winners (
  place       INTEGER PRIMARY KEY CHECK (place BETWEEN 1 AND 3),
  name        TEXT    NOT NULL CHECK (length(name) BETWEEN 1 AND 30),
  description TEXT    NOT NULL CHECK (length(description) <= 50)
) STRICT;

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT    PRIMARY KEY,                            -- 32 random bytes, base64url
  expires_at INTEGER NOT NULL
) STRICT;
