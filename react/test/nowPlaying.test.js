import { describe, expect, it } from 'vitest'
import { DJS as lineup, PARTY_DAY_STARTS } from '../src/data/djs.js'
import { EVENTS as REAL_EVENTS } from '../src/data/events.js'
import { clockTime, nowPlaying } from '../src/lib/nowPlaying.js'

const at = (iso) => new Date(iso).getTime()
const djA = { id: 'a', startsAt: new Date('2026-12-04T21:00:00+02:00'), endsAt: new Date('2026-12-04T22:15:00+02:00') }
const djB = { id: 'b', startsAt: new Date('2026-12-04T22:50:00+02:00'), endsAt: new Date('2026-12-05T00:00:00+02:00') }
const DJS = [djA, djB]
const DAY = new Date('2026-12-04T00:00:00+02:00')
const EVENTS = {
  bingo: { startsAt: new Date('2026-12-04T22:15:00+02:00') },
  chase: {},
}
// The server's answer: which events the admins ended
const ended = (...keys) => ({ endedEvents: keys, contestState: 'closed' })

describe('nowPlaying', () => {
  const play = (now, djs, events, server = ended()) => nowPlaying(now, djs, events, DAY, server)

  it('says the party has not started before the party day', () => {
    expect(play(at('2026-11-29T21:00:00+02:00'), DJS, EVENTS)).toEqual({ kind: 'before' })
    expect(play(at('2026-12-03T23:59:59+02:00'), DJS, EVENTS)).toEqual({ kind: 'before' })
  })

  it('shows the next DJ on the party day before the first set', () => {
    expect(play(at('2026-12-04T00:00:00+02:00'), DJS, EVENTS)).toEqual({ kind: 'next', nextDj: djA })
  })

  it('shows the next DJ in a gap between sets with no event on', () => {
    const late = { id: 'c', startsAt: new Date('2026-12-05T01:00:00+02:00'), endsAt: new Date('2026-12-05T02:00:00+02:00') }
    expect(play(at('2026-12-05T00:30:00+02:00'), [djA, djB, late], EVENTS, ended('bingo'))).toEqual({ kind: 'next', nextDj: late })
  })

  it('shows the DJ from the start of the set up to (not including) its end', () => {
    expect(play(at('2026-12-04T21:00:00+02:00'), DJS, EVENTS)).toEqual({ kind: 'dj', dj: djA })
    expect(play(at('2026-12-04T22:14:59+02:00'), DJS, EVENTS)).toEqual({ kind: 'dj', dj: djA })
  })

  it('shows the live event and the next DJ between sets', () => {
    expect(play(at('2026-12-04T22:15:00+02:00'), DJS, EVENTS)).toEqual({ kind: 'event', eventKey: 'bingo', nextDj: djB })
  })

  it('keeps the event on past the start of the next set until an admin ends it, then hands over', () => {
    expect(play(at('2026-12-04T23:10:00+02:00'), DJS, EVENTS)).toEqual({ kind: 'event', eventKey: 'bingo', nextDj: djB })
    expect(play(at('2026-12-04T23:10:00+02:00'), DJS, EVENTS, ended('bingo'))).toEqual({ kind: 'dj', dj: djB })
  })

  it('starts the set after bingo at its own time, even when bingo ended early', () => {
    expect(play(at('2026-12-04T22:40:00+02:00'), DJS, EVENTS, ended('bingo'))).toEqual({ kind: 'next', nextDj: djB })
    expect(play(at('2026-12-04T22:50:00+02:00'), DJS, EVENTS, ended('bingo'))).toEqual({ kind: 'dj', dj: djB })
  })

  it('follows the clock alone without an answer from the server', () => {
    expect(play(at('2026-12-04T22:30:00+02:00'), DJS, EVENTS, null)).toEqual({ kind: 'event', eventKey: 'bingo', nextDj: djB })
    expect(play(at('2026-12-04T22:50:00+02:00'), DJS, EVENTS, null)).toEqual({ kind: 'dj', dj: djB })
  })

  it('is over after the last set', () => {
    expect(play(at('2026-12-05T00:00:00+02:00'), DJS, EVENTS)).toEqual({ kind: 'over' })
  })
})

describe('clockTime', () => {
  it('shows Estonian time', () => {
    expect(clockTime(new Date('2026-12-04T20:50:00Z'))).toBe('22:50')
  })
})

describe('DJ lineup', () => {
  it('has sets in order that never overlap', () => {
    for (const [i, dj] of lineup.entries()) {
      expect(dj.endsAt > dj.startsAt).toBe(true)
      if (i > 0) expect(dj.startsAt >= lineup[i - 1].endsAt).toBe(true)
    }
  })

  it('shows bingo coming, bingo until ended, the first DJ from 23:00, then the sets back to back', () => {
    const play = (iso, server) => nowPlaying(at(iso), lineup, REAL_EVENTS, PARTY_DAY_STARTS, server)
    const running = { endedEvents: [], contestState: 'closed' }
    const over = { endedEvents: ['bingo'], contestState: 'closed' }
    expect(play('2026-12-04T21:59:59+02:00', running)).toEqual({ kind: 'before' })
    expect(play('2026-12-04T22:00:00+02:00', running)).toEqual({ kind: 'soon', eventKey: 'bingo' })
    expect(play('2026-12-04T22:14:59+02:00', running)).toEqual({ kind: 'soon', eventKey: 'bingo' })
    expect(play('2026-12-04T22:30:00+02:00', running)).toEqual({ kind: 'event', eventKey: 'bingo', nextDj: lineup[0] })
    expect(play('2026-12-04T22:55:00+02:00', over)).toEqual({ kind: 'next', nextDj: lineup[0] })
    expect(play('2026-12-04T23:05:00+02:00', running)).toEqual({ kind: 'event', eventKey: 'bingo', nextDj: lineup[0] })
    expect(play('2026-12-04T23:05:00+02:00', over)).toEqual({ kind: 'dj', dj: lineup[0] })
    expect(play('2026-12-05T01:30:00+02:00', running)).toEqual({ kind: 'dj', dj: lineup[1] })
    expect(play('2026-12-05T03:00:00+02:00', over)).toEqual({ kind: 'over' })
  })

  it('has a name and unique id for every DJ', () => {
    expect(new Set(lineup.map((dj) => dj.id)).size).toBe(lineup.length)
    for (const dj of lineup) expect(dj.name.trim()).not.toBe('')
  })
})
