import { Hono } from 'hono'
import { clientIp } from '../clientIp.js'
import { voter } from '../middleware/voter.js'
import { CONTEST_STATE } from '../../rules/contestState.js'
import { createRateLimiter } from '../rateLimit.js'
import { rank } from '../../rules/rank.js'
import { parseNumber } from '../validate.js'

const MINUTE = 60 * 1000
// How old a voter id must be before its vote counts. Phones get theirs when home or the contest page first loads,
// so a guest rarely notices; a script has to fetch an id and wait before every vote instead of voting at once.
export const VOTER_MIN_AGE_MS = 5_000

export function contestRoutes(db, { isProd, cookiePath, voterMinAgeMs = VOTER_MIN_AGE_MS }) {
  const app = new Hono()
  // Per phone (voter cookie): stops one person hammering the button
  const allowVoter = createRateLimiter({ limit: 10, windowMs: MINUTE })
  // Per network: venue Wi-Fi puts the whole party behind one IP, so this is only a ceiling against scripts
  const allowIp = createRateLimiter({ limit: 3000, windowMs: MINUTE })

  app.use(voter(db, { isProd, cookiePath }))

  // Shared by PUT and DELETE. The voter limit is checked first, so one spamming phone uses up only its own allowance.
  app.use('/vote', async (c, next) => {
    if (!allowVoter(c.get('voterId')) || !allowIp(clientIp(c))) return c.json({ error: 'rate_limited' }, 429)
    await next()
  })

  // Places and counts only once published; until then results and publishedAt are null
  app.get('/', (c) => {
    const state = db.getContestState()
    const published = state === CONTEST_STATE.PUBLISHED
    return c.json({
      state,
      contenders: db.listContenders(),
      myVote: db.getVote(c.get('voterId')),
      publishedAt: published ? db.getPublishedAt() : null,
      endedEvents: db.listEndedEvents(),
      results: published ? rank(db.results(), db.listTiebreak()).map(({ number, votes, place }) => ({ number, votes, place })) : null,
    })
  })

  app.put('/vote', async (c) => {
    const body = await c.req.json().catch(() => null)
    const number = parseNumber(body?.number)
    if (number === null) return c.json({ error: 'invalid_number' }, 400)
    // Too new to vote: the client waits retryAfterMs and tries again
    const retryAfterMs = c.get('voterIssuedAt') + voterMinAgeMs - Date.now()
    if (retryAfterMs > 0) return c.json({ error: 'voter_too_new', retryAfterMs }, 403)

    // Closed/locked or unknown number throw a DbError, mapped to 409/404 in app.js.
    // The IP is stored so suspicious bursts can be spotted afterwards.
    db.castVote(c.get('voterId'), number, clientIp(c))
    return c.json({ myVote: number })
  })

  app.delete('/vote', (c) => {
    db.clearVote(c.get('voterId'))
    return c.json({ myVote: null })
  })

  return app
}
