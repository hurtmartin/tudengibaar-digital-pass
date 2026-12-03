import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { clientIp } from '../clientIp.js'
import { CONTEST_STATE, canTransition, isContestState } from '../../rules/contestState.js'
import { isEndableEvent } from '../../rules/events.js'
import { requireAdmin, SESSION_COOKIE } from '../middleware/requireAdmin.js'
import { createRateLimiter } from '../rateLimit.js'
import { MAX_WINNER_DESCRIPTION, MAX_WINNER_NAME, parseText } from '../validate.js'

const SESSION_MS = 12 * 60 * 60 * 1000

const parsePlace = (s) => (['1', '2', '3'].includes(s) ? Number(s) : null)

export function adminRoutes(db, { adminPasswordSha256, isProd, cookiePath }) {
  const app = new Hono()
  const allowLogin = createRateLimiter({ limit: 5, windowMs: 60 * 1000 })
  const expected = Buffer.from(adminPasswordSha256, 'hex')
  const cookieOptions = { httpOnly: true, sameSite: 'Strict', secure: isProd, path: cookiePath }

  // --- Public: the only routes registered before requireAdmin ---

  app.post('/login', async (c) => {
    if (!allowLogin(clientIp(c))) return c.json({ error: 'rate_limited' }, 429)
    const body = await c.req.json().catch(() => null)
    const password = typeof body?.password === 'string' ? body.password : ''
    // Both sides are 32-byte digests, so timingSafeEqual never sees different lengths
    const given = createHash('sha256').update(password).digest()
    if (!timingSafeEqual(given, expected)) return c.json({ error: 'bad_password' }, 401)

    const token = randomBytes(32).toString('base64url')
    db.createSession(token, Date.now() + SESSION_MS)
    setCookie(c, SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS / 1000 })
    return c.body(null, 204)
  })

  app.post('/logout', (c) => {
    const token = getCookie(c, SESSION_COOKIE)
    if (token) db.deleteSession(token)
    deleteCookie(c, SESSION_COOKIE, cookieOptions)
    return c.body(null, 204)
  })

  // Lets the UI choose between the login form and the dashboard
  app.get('/session', (c) => {
    const token = getCookie(c, SESSION_COOKIE)
    return token && db.isSessionValid(token) ? c.body(null, 204) : c.json({ error: 'unauthorized' }, 401)
  })

  // --- Everything registered below this line requires a valid session ---
  app.use('*', requireAdmin(db))

  // Everything the admin page shows: the contest state, which events are ended, the saved top 3
  app.get('/results', (c) =>
    c.json({ state: db.getContestState(), endedEvents: db.listEndedEvents(), winners: db.listWinners() }),
  )

  app.put('/winners/:place', async (c) => {
    const place = parsePlace(c.req.param('place'))
    if (place === null) return c.json({ error: 'invalid_place' }, 400)
    const body = await c.req.json().catch(() => null)
    const name = parseText(body?.name, 1, MAX_WINNER_NAME)
    const description = parseText(body?.description ?? '', 0, MAX_WINNER_DESCRIPTION)
    if (name === null || description === null) return c.json({ error: 'invalid_winner' }, 400)
    db.setWinner(place, name, description)
    return c.json({ place, name, description })
  })

  app.delete('/winners/:place', (c) => {
    const place = parsePlace(c.req.param('place'))
    if (place === null) return c.json({ error: 'invalid_place' }, 400)
    db.deleteWinner(place)
    return c.body(null, 204)
  })

  // Ends an event ({ ended: true }) or reopens it ({ ended: false }); repeating either is harmless
  app.put('/events/:event', async (c) => {
    const event = c.req.param('event')
    if (!isEndableEvent(event)) return c.json({ error: 'invalid_event' }, 400)
    const body = await c.req.json().catch(() => null)
    if (typeof body?.ended !== 'boolean') return c.json({ error: 'invalid_event' }, 400)
    if (body.ended) db.endEvent(event)
    else db.reopenEvent(event)
    return c.json({ endedEvents: db.listEndedEvents() })
  })

  app.put('/contest-state', async (c) => {
    const body = await c.req.json().catch(() => null)
    const to = body?.state
    if (!isContestState(to)) return c.json({ error: 'invalid_state' }, 400)
    const from = db.getContestState()
    if (to === CONTEST_STATE.PUBLISHED && db.listWinners().length < 3) return c.json({ error: 'winners_missing' }, 409)
    // Compare-and-set, so two admins pressing at once can't skip a state
    if (!canTransition(from, to) || !db.setContestState(from, to)) return c.json({ error: 'invalid_transition' }, 409)
    return c.json({ state: to })
  })

  return app
}
