import { describe, expect, it } from 'vitest'
import { EVENTS, contestPhase, eventStatus } from '../src/data/events.js'

describe('eventStatus', () => {
  const before = (key) => EVENTS[key].startsAt.getTime() - 1
  const after = (key) => EVENTS[key].startsAt.getTime()
  const server = (endedEvents = []) => ({ endedEvents })

  it('shows only the times without an answer from the server', () => {
    for (const key of ['bingo', 'longeropong']) expect(eventStatus(key, after(key), null)).toBe('scheduled')
  })

  it('bingo: no chip before its start, live from it until ended', () => {
    expect(eventStatus('bingo', before('bingo'), server())).toBe('scheduled')
    expect(eventStatus('bingo', after('bingo'), server())).toBe('live')
    expect(eventStatus('bingo', after('bingo'), server(['bingo']))).toBe('ended')
  })

  it('Longeropong shows only its time while bingo runs, then is soon until its start, then live until ended', () => {
    expect(eventStatus('longeropong', after('longeropong'), server())).toBe('scheduled')
    expect(eventStatus('longeropong', before('longeropong'), server(['bingo']))).toBe('soon')
    expect(eventStatus('longeropong', after('longeropong'), server(['bingo']))).toBe('live')
    expect(eventStatus('longeropong', after('longeropong'), server(['bingo', 'longeropong']))).toBe('ended')
  })
})

describe('contestPhase', () => {
  const closes = EVENTS.contest.formClosesAt.getTime()

  it('is register until the form closes, then judging, whatever the server says short of published', () => {
    for (const state of [null, 'closed', 'open', 'locked']) {
      expect(contestPhase(closes - 1, state)).toBe('register')
      expect(contestPhase(closes, state)).toBe('judging')
    }
  })

  it('is published once an admin publishes, even before the form closes', () => {
    expect(contestPhase(closes - 1, 'published')).toBe('published')
    expect(contestPhase(closes, 'published')).toBe('published')
  })
})
