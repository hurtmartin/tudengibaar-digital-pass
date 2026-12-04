import { eventStatus } from '../data/events.js'

// What the DJ player shows at `now` (ms):
// - before the party day      → { kind: 'before' }
// - a DJ is on                → { kind: 'dj', dj }
// - no DJ, an event is on     → { kind: 'event', eventKey, nextDj }   (e.g. bingo before the first set)
// - no DJ, an event starts before the next DJ → { kind: 'soon', eventKey }   (e.g. 4 Dec before bingo)
// - no DJ, no event, more due → { kind: 'next', nextDj }
// - every set is over         → { kind: 'over' }
// `djs` are in order; `events` is the EVENTS object (entries without times are never on);
// `dayStartsAt` is when the player stops saying "not started" (the doors opening).
// `server` ({ endedEvents, contestState }, or null without an answer) follows the admins: an event is on while
// its home card says "now" (see eventStatus), and the first set after bingo starts only once bingo is ended
// (and not before its own start). Every other set follows the clock. Without an answer everything follows the
// clock, and an event counts as on from its start (it has no end time).
export function nowPlaying(now, djs, events, dayStartsAt, server = null) {
  if (now < dayStartsAt.getTime()) return { kind: 'before' }
  const bingoStart = events.bingo?.startsAt?.getTime()
  const afterBingo = bingoStart === undefined ? undefined : djs.find((d) => d.startsAt.getTime() >= bingoStart)
  const bingoEnded = !server || server.endedEvents.includes('bingo')
  const canPlay = (d) => d !== afterBingo || bingoEnded
  const dj = djs.find((d) => canPlay(d) && now >= d.startsAt.getTime() && now < d.endsAt.getTime())
  if (dj) return { kind: 'dj', dj }
  // The first set not over yet: may be past its start, still waiting for bingo to end
  const nextDj = djs.find((d) => d.endsAt.getTime() > now)
  if (!nextDj) return { kind: 'over' }
  const keys = Object.keys(events).filter((key) => events[key].startsAt)
  const isOn = (key) =>
    server ? eventStatus(key, now, server, events) === 'live' : now >= events[key].startsAt.getTime()
  const eventKey = keys.find(isOn)
  if (eventKey) return { kind: 'event', eventKey, nextDj }
  // The first thing still to come, if it's an event rather than the next DJ
  const soonKey = keys
    .filter((key) => events[key].startsAt > now && events[key].startsAt < nextDj.startsAt)
    .sort((a, b) => events[a].startsAt - events[b].startsAt)[0]
  return soonKey ? { kind: 'soon', eventKey: soonKey } : { kind: 'next', nextDj }
}

// "22:50" in Estonian time, whatever the phone's own time zone
export function clockTime(date) {
  return date.toLocaleTimeString('et-EE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Tallinn' })
}
