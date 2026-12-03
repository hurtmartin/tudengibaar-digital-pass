export const EVENTS = {
  bingo: {
    path: '/bingo',
    floor: 1,
    time: '22:15',
    startsAt: new Date('2026-12-04T22:15:00+02:00'),
  },
  // Not a page: its home card only shows the slot, with an info box
  longeropong: {
    floor: 3,
    time: '23:00',
    startsAt: new Date('2026-12-04T23:00:00+02:00'),
  },
  contest: {
    path: '/contest',
    floor: 3,
    time: '01:00',
    formUrl: 'https://forms.gle/FVUk3E3NLufjvuBp9',
    formCloses: '00:40',
    formClosesAt: new Date('2026-12-05T00:40:00+02:00'),
  },
  chase: { path: '/chase' },
}

const ORDER = ['bingo', 'longeropong']

// What an event's home card shows at `now` (ms), given the server's { endedEvents }:
// - 'ended'     an admin ended it
// - 'live'      running: the one before it ended and its start time passed
// - 'soon'      the one before it ended, but its start time hasn't come
// - 'scheduled' nothing to say beyond the time: the one before it still runs, bingo before its start,
//               or no answer from the server (`server` null)
export function eventStatus(key, now, server, events = EVENTS) {
  if (!server) return 'scheduled'
  const hasEnded = (k) => server.endedEvents.includes(k)
  if (hasEnded(key)) return 'ended'
  const prev = ORDER[ORDER.indexOf(key) - 1]
  if (prev && !hasEnded(prev)) return 'scheduled'
  if (now < events[key].startsAt.getTime()) return prev ? 'soon' : 'scheduled'
  return 'live'
}

export function contestPhase(now, state, contest = EVENTS.contest) {
  if (state === 'published') return 'published'
  return now < contest.formClosesAt.getTime() ? 'register' : 'judging'
}
