// The only file that talks to SQLite. Every query is a prepared statement; never build SQL from strings.
import Database from 'better-sqlite3'
import { readFileSync } from 'node:fs'
import { CONTEST_STATE } from '../rules/contestState.js'

const SCHEMA = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')

// A rule broken in the DB, with an API error code the routes can return as-is
export class DbError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

export function openDb(path) {
  const db = new Database(path)
  // Per connection, not in schema.sql: SQLite forgets these on every new connection
  db.pragma('foreign_keys = ON')
  db.pragma('journal_mode = WAL')
  // Several Passenger processes may share the file; wait for a lock instead of failing
  db.pragma('busy_timeout = 5000')
  db.exec(SCHEMA)

  const stmt = {
    sqliteVersion: db.prepare('SELECT sqlite_version() AS v'),
    getState: db.prepare('SELECT contest_state AS state FROM settings WHERE id = 1'),
    setState: db.prepare('UPDATE settings SET contest_state = ? WHERE id = 1 AND contest_state = ?'),
    setPublishedAt: db.prepare('UPDATE settings SET published_at = ? WHERE id = 1'),
    getPublishedAt: db.prepare('SELECT published_at AS at FROM settings WHERE id = 1'),
    listEndedEvents: db.prepare('SELECT event FROM ended_events ORDER BY ended_at').pluck(),
    // ON CONFLICT, not OR IGNORE: OR IGNORE would also swallow the CHECK on an unknown event
    endEvent: db.prepare('INSERT INTO ended_events (event, ended_at) VALUES (?, ?) ON CONFLICT (event) DO NOTHING'),
    reopenEvent: db.prepare('DELETE FROM ended_events WHERE event = ?'),
    listWinners: db.prepare('SELECT place, name, description FROM winners ORDER BY place'),
    setWinner: db.prepare(`
      INSERT INTO winners (place, name, description) VALUES (?, ?, ?)
      ON CONFLICT (place) DO UPDATE SET name = excluded.name, description = excluded.description`),
    deleteWinner: db.prepare('DELETE FROM winners WHERE place = ?'),
    createSession: db.prepare('INSERT INTO sessions (token, expires_at) VALUES (?, ?)'),
    deleteExpiredSessions: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    getSession: db.prepare('SELECT 1 FROM sessions WHERE token = ? AND expires_at > ?'),
    deleteSession: db.prepare('DELETE FROM sessions WHERE token = ?'),
  }

  const getContestState = () => stmt.getState.get().state

  // Compare-and-set: only moves if the state is still `from`. Publishing stamps the time (again on a republish).
  const setContestState = db.transaction((from, to, now) => {
    if (stmt.setState.run(to, from).changes === 0) return false
    if (to === CONTEST_STATE.PUBLISHED) stmt.setPublishedAt.run(now)
    return true
  })

  const deleteWinner = db.transaction((place) => {
    if (getContestState() === CONTEST_STATE.PUBLISHED) throw new DbError('results_published')
    stmt.deleteWinner.run(place)
  })

  return {
    raw: db,
    close: () => db.close(),
    sqliteVersion: () => stmt.sqliteVersion.get().v,

    getContestState,
    setContestState: (from, to, now = Date.now()) => setContestState(from, to, now),
    getPublishedAt: () => stmt.getPublishedAt.get().at,

    // Keys of the events an admin has ended (see ENDABLE_EVENTS); ending twice or reopening a running one is a no-op
    listEndedEvents: () => stmt.listEndedEvents.all(),
    endEvent: (event, now = Date.now()) => stmt.endEvent.run(event, now),
    reopenEvent: (event) => stmt.reopenEvent.run(event),

    listWinners: () => stmt.listWinners.all(),
    setWinner: (place, name, description) => stmt.setWinner.run(place, name, description),
    deleteWinner: (place) => deleteWinner(place),

    createSession: (token, expiresAt) => stmt.createSession.run(token, expiresAt),
    // Expired rows are cleaned up lazily, on the next check
    isSessionValid(token, now = Date.now()) {
      stmt.deleteExpiredSessions.run(now)
      return Boolean(stmt.getSession.get(token, now))
    },
    deleteSession: (token) => stmt.deleteSession.run(token),
  }
}
