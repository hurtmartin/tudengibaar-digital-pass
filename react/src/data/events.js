// `time` is the start as a display label; `startsAt` is the same moment (Estonian winter time, +02:00).
// Events end by hand on the admin page, not by the clock (see eventStatus).
// `floor` is where in the building the event is; home and the contest page show it.
// Longeropong and the contest run past midnight (the contest's slot is on 5 Dec). The chase runs all night: no times.
export const EVENTS = {
  bingo: {
    path: '/bingo',
    floor: 1,
    time: '22:15',
    startsAt: new Date('2026-12-01T16:24:00+02:00'),
    // startsAt: new Date('2026-12-04T22:15:00+02:00'),
  },
  // Not a page: its home card only shows the slot, with an info box
  longeropong: {
    floor: 3,
    time: '23:00',
    startsAt: new Date('2026-12-01T16:26:00+02:00'),
    // startsAt: new Date('2026-12-04T23:00:00+02:00'),
  },
  contest: {
    path: '/contest',
    floor: 3,
    time: '01:00',
    startsAt: new Date('2026-12-01T16:28:00+02:00'),
    // startsAt: new Date('2026-12-05T01:00:00+02:00'),
  },
  chase: { path: '/chase' },
}

// The events in the night's order; each one waits for the one before it to end
const ORDER = ['bingo', 'longeropong', 'contest']

// Whether an event has ended, from the server's answer: bingo and Longeropong by an admin's "Lõpeta",
// the contest once voting is locked (or published)
function hasEnded(key, server) {
  if (key === 'contest') return server.contestState === 'locked' || server.contestState === 'published'
  return server.endedEvents.includes(key)
}

// What an event's home card shows at `now` (ms), given the server's { endedEvents, contestState }:
// - 'ended'     an admin ended it (the contest: voting locked)
// - 'live'      running: the one before it ended and its start time passed (the contest: voting is open)
// - 'soon'      the one before it ended, but its start time hasn't come (the contest: voting not open yet)
// - 'scheduled' nothing to say beyond the time: the one before it still runs, bingo before its start,
//               or no answer from the server (`server` null)
export function eventStatus(key, now, server, events = EVENTS) {
  if (!server) return 'scheduled'
  if (hasEnded(key, server)) return 'ended'
  const prev = ORDER[ORDER.indexOf(key) - 1]
  if (prev && !hasEnded(prev, server)) return 'scheduled'
  if (key === 'contest') return server.contestState === 'open' ? 'live' : 'soon'
  if (now < events[key].startsAt.getTime()) return prev ? 'soon' : 'scheduled'
  return 'live'
}
