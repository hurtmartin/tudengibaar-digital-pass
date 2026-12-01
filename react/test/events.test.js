import { describe, expect, it } from 'vitest'
import { EVENTS, eventStatus } from '../src/data/events.js'

describe('eventStatus', () => {
  const before = (key) => EVENTS[key].startsAt.getTime() - 1
  const after = (key) => EVENTS[key].startsAt.getTime()
  const server = (endedEvents = [], contestState = 'closed') => ({ endedEvents, contestState })

  it('shows only the times without an answer from the server', () => {
    for (const key of ['bingo', 'longeropong', 'contest']) expect(eventStatus(key, after(key), null)).toBe('scheduled')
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

  it('the contest shows only its time while Longeropong runs, is soon until voting opens, live while open, ended once locked', () => {
    const t = after('contest')
    expect(eventStatus('contest', t, server(['bingo']))).toBe('scheduled')
    expect(eventStatus('contest', before('contest'), server(['bingo', 'longeropong']))).toBe('soon')
    expect(eventStatus('contest', t, server(['bingo', 'longeropong']))).toBe('soon')
    expect(eventStatus('contest', t, server(['bingo', 'longeropong'], 'open'))).toBe('live')
    expect(eventStatus('contest', t, server(['bingo', 'longeropong'], 'locked'))).toBe('ended')
    expect(eventStatus('contest', t, server(['bingo', 'longeropong'], 'published'))).toBe('ended')
  })
})
