-- Pragmas are set per connection in openDb(); this file only creates tables.

CREATE TABLE IF NOT EXISTS contenders (
  number      INTEGER PRIMARY KEY CHECK (number BETWEEN 1 AND 99),
  description TEXT    NOT NULL CHECK (length(description) BETWEEN 1 AND 67),
  created_at  INTEGER NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS votes (
  voter_id         TEXT    PRIMARY KEY,                      -- uuid from cookie
  contender_number INTEGER NOT NULL REFERENCES contenders(number) ON DELETE RESTRICT,
  ip               TEXT    NOT NULL,                         -- for soft abuse checks only
  updated_at       INTEGER NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS settings (
  id            INTEGER PRIMARY KEY CHECK (id = 1),          -- single row
  contest_state TEXT    NOT NULL DEFAULT 'closed'
                CHECK (contest_state IN ('closed', 'open', 'locked', 'published')),
  published_at  INTEGER                                      -- last publish (ms); home shows a "now" chip after it
) STRICT;
INSERT OR IGNORE INTO settings (id) VALUES (1);

-- Admin-set finishing order inside a tie that touches places 1–3 (rock-paper-scissors result).
-- Cleared whenever votes change, since the tie it settled may be gone.
CREATE TABLE IF NOT EXISTS tiebreak (
  contender_number INTEGER PRIMARY KEY REFERENCES contenders(number) ON DELETE CASCADE,
  position         INTEGER NOT NULL                          -- tap order within its tie group, 1 = best
) STRICT;

-- Events an admin has ended (Sündmused tab). A row while ended, none while running or not started yet; reopening
-- deletes it. The contest isn't here: its end is the voting lock (settings.contest_state).
-- New table: CREATE IF NOT EXISTS adds it to an existing DB file on the next start too.
CREATE TABLE IF NOT EXISTS ended_events (
  event    TEXT    PRIMARY KEY CHECK (event IN ('bingo', 'longeropong')),
  ended_at INTEGER NOT NULL
) STRICT;

-- Voter ids this server handed out, and when. A cookie id that isn't here (made up, or from a wiped DB) gets
-- replaced, and a vote only counts from an id at least VOTER_MIN_AGE_MS old: a script can't just send a fresh
-- random id with every vote.
CREATE TABLE IF NOT EXISTS voters (
  id        TEXT    PRIMARY KEY,                             -- uuid, also the voter_id cookie
  issued_at INTEGER NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT    PRIMARY KEY,                            -- 32 random bytes, base64url
  expires_at INTEGER NOT NULL
) STRICT;
