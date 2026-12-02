import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDb } from '../src/db/db.js'

let db
beforeEach(() => {
  db = openDb(':memory:')
})
afterEach(() => db.close())

describe('openDb', () => {
  it('creates every table', () => {
    const tables = db.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").pluck().all()
    expect(tables).toEqual(['contenders', 'ended_events', 'sessions', 'settings', 'tiebreak', 'voters', 'votes'])
  })

  it('turns foreign keys on: a vote for an unknown contender is rejected', () => {
    expect(() =>
      db.raw.prepare("INSERT INTO votes (voter_id, contender_number, ip, updated_at) VALUES ('v1', 42, 'x', 0)").run(),
    ).toThrow(/FOREIGN KEY/)
  })

  it('starts closed with one settings row', () => {
    expect(db.getContestState()).toBe('closed')
    expect(db.raw.prepare('SELECT COUNT(*) FROM settings').pluck().get()).toBe(1)
  })

  it('rejects an invalid state string at the DB level', () => {
    expect(() => db.raw.prepare("UPDATE settings SET contest_state = 'paused'").run()).toThrow(/CHECK/)
  })
})

describe('publishing', () => {
  const lock = () => {
    db.setContestState('closed', 'open')
    db.setContestState('open', 'locked')
  }

  it('accepts the published state at the DB level', () => {
    expect(() => db.raw.prepare("UPDATE settings SET contest_state = 'published'").run()).not.toThrow()
  })

  it('has no publish time before the first publish', () => {
    expect(db.getPublishedAt()).toBeNull()
  })

  it('stamps the publish time, and again on a republish', () => {
    lock()
    expect(db.setContestState('locked', 'published', 1000)).toBe(true)
    expect(db.getPublishedAt()).toBe(1000)
    db.setContestState('published', 'locked', 2000)
    expect(db.getPublishedAt()).toBe(1000) // unpublishing keeps it
    db.setContestState('locked', 'published', 3000)
    expect(db.getPublishedAt()).toBe(3000)
  })

  it('does not stamp when the compare-and-set fails', () => {
    expect(db.setContestState('locked', 'published', 1000)).toBe(false)
    expect(db.getPublishedAt()).toBeNull()
  })
})

describe('tie-break reset', () => {
  const tiebreakCount = () => db.raw.prepare('SELECT COUNT(*) FROM tiebreak').pluck().get()
  const setTiebreak = (...numbers) =>
    numbers.forEach((n, i) => db.raw.prepare('INSERT INTO tiebreak (contender_number, position) VALUES (?, ?)').run(n, i + 1))

  beforeEach(() => {
    db.addContender(1, 'one')
    db.addContender(2, 'two')
    db.setContestState('closed', 'open')
    db.castVote('v1', 1, '1.1.1.1', 100)
    db.castVote('v2', 2, '2.2.2.2', 100)
    db.setContestState('open', 'locked')
    setTiebreak(1, 2)
  })

  it('clears on reopening voting', () => {
    db.setContestState('locked', 'open')
    expect(tiebreakCount()).toBe(0)
  })

  it('stays on publish and unpublish', () => {
    db.setContestState('locked', 'published')
    db.setContestState('published', 'locked')
    expect(tiebreakCount()).toBe(2)
  })

  it('clears when a burst deletes votes', () => {
    expect(db.deleteBurst('1.1.1.1', 1, 0, 200)).toBe(1)
    expect(tiebreakCount()).toBe(0)
  })

  it('stays when a burst delete matches nothing', () => {
    expect(db.deleteBurst('9.9.9.9', 1, 0, 200)).toBe(0)
    expect(tiebreakCount()).toBe(2)
  })

  it('clears when a contestant is deleted with their votes', () => {
    db.deleteContender(1, { withVotes: true })
    expect(tiebreakCount()).toBe(0)
  })
})

describe('ended events', () => {
  it('starts with none ended, lists them in the order they ended', () => {
    expect(db.listEndedEvents()).toEqual([])
    db.endEvent('longeropong', 2000)
    db.endEvent('bingo', 1000)
    expect(db.listEndedEvents()).toEqual(['bingo', 'longeropong'])
  })

  it('ending twice and reopening a running event are no-ops', () => {
    db.endEvent('bingo')
    db.endEvent('bingo')
    expect(db.listEndedEvents()).toEqual(['bingo'])
    db.reopenEvent('bingo')
    db.reopenEvent('bingo')
    expect(db.listEndedEvents()).toEqual([])
  })

  it('rejects an unknown event at the DB level', () => {
    expect(() => db.endEvent('contest')).toThrow(/CHECK/)
  })
})
