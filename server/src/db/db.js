// The only file that talks to SQLite. Every query is a prepared statement; never build SQL from strings.
import Database from 'better-sqlite3'
import { readFileSync } from 'node:fs'
import { CONTEST_STATE } from '../rules/contestState.js'
import { tieGroups } from '../rules/rank.js'

const SCHEMA = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')

// A rule broken in the DB, with an API error code the routes can return as-is
export class DbError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

const isConstraint = (err, kind) => err?.code === `SQLITE_CONSTRAINT_${kind}`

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
    clearTiebreak: db.prepare('DELETE FROM tiebreak'),
    listTiebreak: db.prepare('SELECT contender_number AS number, position FROM tiebreak ORDER BY position'),
    deleteTiebreakOf: db.prepare('DELETE FROM tiebreak WHERE contender_number = ?'),
    addTiebreak: db.prepare('INSERT INTO tiebreak (contender_number, position) VALUES (?, ?)'),
    listContenders: db.prepare('SELECT number, description FROM contenders ORDER BY number'),
    addContender: db.prepare('INSERT INTO contenders (number, description, created_at) VALUES (?, ?, ?)'),
    deleteContender: db.prepare('DELETE FROM contenders WHERE number = ?'),
    deleteContenderVotes: db.prepare('DELETE FROM votes WHERE contender_number = ?'),
    updateContender: db.prepare('UPDATE contenders SET description = ? WHERE number = ?'),
    upsertVote: db.prepare(`
      INSERT INTO votes (voter_id, contender_number, ip, updated_at) VALUES (?, ?, ?, ?)
      ON CONFLICT (voter_id) DO UPDATE SET
        contender_number = excluded.contender_number, ip = excluded.ip, updated_at = excluded.updated_at`),
    deleteVote: db.prepare('DELETE FROM votes WHERE voter_id = ?'),
    getVote: db.prepare('SELECT contender_number AS number FROM votes WHERE voter_id = ?'),
    voteLog: db.prepare('SELECT ip, contender_number AS number, updated_at AS at FROM votes ORDER BY ip, updated_at'),
    deleteBurst: db.prepare('DELETE FROM votes WHERE ip = ? AND contender_number = ? AND updated_at BETWEEN ? AND ?'),
    results: db.prepare(`
      SELECT c.number, c.description, COUNT(v.voter_id) AS votes
      FROM contenders c LEFT JOIN votes v ON v.contender_number = c.number
      GROUP BY c.number
      ORDER BY votes DESC, c.number ASC`),
    listEndedEvents: db.prepare('SELECT event FROM ended_events ORDER BY ended_at').pluck(),
    // ON CONFLICT, not OR IGNORE: OR IGNORE would also swallow the CHECK on an unknown event
    endEvent: db.prepare('INSERT INTO ended_events (event, ended_at) VALUES (?, ?) ON CONFLICT (event) DO NOTHING'),
    reopenEvent: db.prepare('DELETE FROM ended_events WHERE event = ?'),
    addVoter: db.prepare('INSERT INTO voters (id, issued_at) VALUES (?, ?)'),
    getVoterIssuedAt: db.prepare('SELECT issued_at FROM voters WHERE id = ?').pluck(),
    createSession: db.prepare('INSERT INTO sessions (token, expires_at) VALUES (?, ?)'),
    deleteExpiredSessions: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    getSession: db.prepare('SELECT 1 FROM sessions WHERE token = ? AND expires_at > ?'),
    deleteSession: db.prepare('DELETE FROM sessions WHERE token = ?'),
  }

  const getContestState = () => stmt.getState.get().state

  // State check and write in one synchronous transaction, so a vote can't slip in after a lock
  const castVote = db.transaction((voterId, number, ip, now) => {
    if (getContestState() !== CONTEST_STATE.OPEN) throw new DbError('voting_not_open')
    try {
      stmt.upsertVote.run(voterId, number, ip, now)
    } catch (err) {
      if (isConstraint(err, 'FOREIGNKEY')) throw new DbError('unknown_contender')
      throw err
    }
  })

  // Votes first, then the contestant, in one transaction: a vote can't land in between and block the delete
  const deleteContenderWithVotes = db.transaction((number) => {
    if (stmt.deleteContenderVotes.run(number).changes > 0) stmt.clearTiebreak.run()
    if (stmt.deleteContender.run(number).changes === 0) throw new DbError('not_found')
  })

  // Compare-and-set: only moves if the state is still `from`. Publishing stamps the time (again on a republish);
  // reopening voting means votes can change, so any tie-break is dropped.
  const setContestState = db.transaction((from, to, now) => {
    if (stmt.setState.run(to, from).changes === 0) return false
    if (to === CONTEST_STATE.PUBLISHED) stmt.setPublishedAt.run(now)
    if (to === CONTEST_STATE.OPEN) stmt.clearTiebreak.run()
    return true
  })

  // Tie-breaks only make sense once votes are final. The group is checked inside the transaction, so a vote change
  // (which clears tie-breaks) can't slip in between the check and the write.
  const assertFinal = () => {
    const state = getContestState()
    if (state !== CONTEST_STATE.LOCKED && state !== CONTEST_STATE.PUBLISHED) throw new DbError('votes_not_final')
  }

  // `order`: numbers of one current tie group, best first. Replaces that group's tie-break, other groups stay.
  const setTiebreak = db.transaction((order) => {
    assertFinal()
    const group = tieGroups(stmt.results.all()).find((g) => order.every((n) => g.includes(n)))
    if (!group) throw new DbError('not_tied')
    group.forEach((n) => stmt.deleteTiebreakOf.run(n))
    order.forEach((n, i) => stmt.addTiebreak.run(n, i + 1))
  })

  const clearTiebreak = db.transaction(() => {
    assertFinal()
    stmt.clearTiebreak.run()
  })

  // Removed votes can undo a tie, so the tie-break goes too
  const deleteBurst = db.transaction((ip, number, from, to) => {
    const deleted = stmt.deleteBurst.run(ip, number, from, to).changes
    if (deleted > 0) stmt.clearTiebreak.run()
    return deleted
  })

  const clearVote = db.transaction((voterId) => {
    if (getContestState() !== CONTEST_STATE.OPEN) throw new DbError('voting_not_open')
    stmt.deleteVote.run(voterId)
  })

  return {
    raw: db,
    close: () => db.close(),
    sqliteVersion: () => stmt.sqliteVersion.get().v,

    getContestState,
    setContestState: (from, to, now = Date.now()) => setContestState(from, to, now),
    getPublishedAt: () => stmt.getPublishedAt.get().at,

    listContenders: () => stmt.listContenders.all(),
    addContender(number, description, now = Date.now()) {
      try {
        stmt.addContender.run(number, description, now)
      } catch (err) {
        if (isConstraint(err, 'PRIMARYKEY')) throw new DbError('duplicate_number')
        if (isConstraint(err, 'CHECK')) throw new DbError('invalid_contender')
        throw err
      }
    },
    // Refuses a contestant with votes unless `withVotes`, which deletes those votes too (the admin confirmed it)
    deleteContender(number, { withVotes = false } = {}) {
      if (withVotes) return deleteContenderWithVotes(number)
      try {
        if (stmt.deleteContender.run(number).changes === 0) throw new DbError('not_found')
      } catch (err) {
        // ON DELETE RESTRICT reports as _TRIGGER (not _FOREIGNKEY) in SQLite
        if (isConstraint(err, 'TRIGGER') || isConstraint(err, 'FOREIGNKEY')) throw new DbError('has_votes')
        throw err
      }
    },

    updateContender(number, description) {
      try {
        if (stmt.updateContender.run(description, number).changes === 0) throw new DbError('not_found')
      } catch (err) {
        if (isConstraint(err, 'CHECK')) throw new DbError('invalid_contender')
        throw err
      }
    },

    castVote: (voterId, number, ip, now = Date.now()) => castVote(voterId, number, ip, now),
    clearVote: (voterId) => clearVote(voterId),
    getVote: (voterId) => stmt.getVote.get(voterId)?.number ?? null,
    results: () => stmt.results.all(),
    listTiebreak: () => stmt.listTiebreak.all(),
    setTiebreak: (order) => setTiebreak(order),
    clearTiebreak: () => clearTiebreak(),
    // For spotting scripted bursts (see bursts.js); allowed in any contest state, cleanup usually happens after the lock
    voteLog: () => stmt.voteLog.all(),
    deleteBurst: (ip, number, from, to) => deleteBurst(ip, number, from, to),

    // Keys of the events an admin has ended (see ENDABLE_EVENTS); ending twice or reopening a running one is a no-op
    listEndedEvents: () => stmt.listEndedEvents.all(),
    endEvent: (event, now = Date.now()) => stmt.endEvent.run(event, now),
    reopenEvent: (event) => stmt.reopenEvent.run(event),

    // Voter ids the server issued (see voter.js); issuedAt is null for an id it never handed out
    addVoter: (id, now = Date.now()) => stmt.addVoter.run(id, now),
    voterIssuedAt: (id) => stmt.getVoterIssuedAt.get(id) ?? null,

    createSession: (token, expiresAt) => stmt.createSession.run(token, expiresAt),
    // Expired rows are cleaned up lazily, on the next check
    isSessionValid(token, now = Date.now()) {
      stmt.deleteExpiredSessions.run(now)
      return Boolean(stmt.getSession.get(token, now))
    },
    deleteSession: (token) => stmt.deleteSession.run(token),
  }
}
