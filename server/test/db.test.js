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
    expect(tables).toEqual(['ended_events', 'sessions', 'settings', 'winners'])
  })

  it('starts closed with one settings row', () => {
    expect(db.getContestState()).toBe('closed')
    expect(db.raw.prepare('SELECT COUNT(*) FROM settings').pluck().get()).toBe(1)
  })

  it('rejects an invalid state string at the DB level, the old voting states too', () => {
    for (const state of ['paused', 'open', 'locked']) {
      expect(() => db.raw.prepare('UPDATE settings SET contest_state = ?').run(state)).toThrow(/CHECK/)
    }
  })
})

describe('publishing', () => {
  it('has no publish time before the first publish', () => {
    expect(db.getPublishedAt()).toBeNull()
  })

  it('stamps the publish time, and again on a republish', () => {
    expect(db.setContestState('closed', 'published', 1000)).toBe(true)
    expect(db.getPublishedAt()).toBe(1000)
    db.setContestState('published', 'closed', 2000)
    expect(db.getPublishedAt()).toBe(1000) // hiding keeps it
    db.setContestState('closed', 'published', 3000)
    expect(db.getPublishedAt()).toBe(3000)
  })

  it('does not stamp when the compare-and-set fails', () => {
    expect(db.setContestState('published', 'closed', 1000)).toBe(false)
    expect(db.getPublishedAt()).toBeNull()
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
