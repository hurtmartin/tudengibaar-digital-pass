import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { findBursts } from '../../rules/bursts.js'
import { clientIp } from '../clientIp.js'
import { canTransition, isContestState } from '../../rules/contestState.js'
import { isEndableEvent } from '../../rules/events.js'
import { DbError } from '../../db/db.js'
import { requireAdmin, SESSION_COOKIE } from '../middleware/requireAdmin.js'
import { createRateLimiter } from '../rateLimit.js'
import { hasUnresolvedTie, rank, tieGroups } from '../../rules/rank.js'
import { parseBulk, parseDescription, parseNumber } from '../validate.js'

const SESSION_MS = 12 * 60 * 60 * 1000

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

  // Rows in final order (tie-breaks applied) with their place; zero-vote contestants last, with place null.
  // `ties` are the groups that need a tie-break, `tiebreak` what has been tapped so far.
  app.get('/results', (c) => {
    const results = db.results()
    const tiebreak = db.listTiebreak()
    const ranked = rank(results, tiebreak)
    return c.json({
      state: db.getContestState(),
      totalVotes: results.reduce((sum, r) => sum + r.votes, 0),
      rows: [...ranked, ...results.filter((r) => r.votes === 0).map((r) => ({ ...r, place: null }))],
      ties: tieGroups(results),
      tiebreak,
      unresolved: hasUnresolvedTie(ranked),
      bursts: findBursts(db.voteLog()),
      endedEvents: db.listEndedEvents(),
    })
  })

  // Order for one tie group, best first ({ order: [9, 4] }); may be partial. Only while votes are final.
  app.put('/tiebreak', async (c) => {
    const body = await c.req.json().catch(() => null)
    const order = Array.isArray(body?.order) ? body.order.map(parseNumber) : []
    if (order.length === 0 || order.includes(null) || new Set(order).size !== order.length) {
      return c.json({ error: 'invalid_order' }, 400)
    }
    db.setTiebreak(order) // not locked/published → 409, not one current tie group → 400 via app.onError
    return c.body(null, 204)
  })

  app.delete('/tiebreak', (c) => {
    db.clearTiebreak() // not locked/published → 409 via app.onError
    return c.body(null, 204)
  })

  // Deletes exactly the votes of one reported burst: same IP and contestant, inside its time range
  app.post('/bursts/delete', async (c) => {
    const body = await c.req.json().catch(() => null)
    const number = parseNumber(body?.number)
    const { ip, from, to } = body ?? {}
    const validRange = Number.isSafeInteger(from) && Number.isSafeInteger(to) && from <= to
    if (typeof ip !== 'string' || ip === '' || number === null || !validRange) return c.json({ error: 'invalid_burst' }, 400)
    return c.json({ deleted: db.deleteBurst(ip, number, from, to) })
  })

  app.post('/contenders', async (c) => {
    const body = await c.req.json().catch(() => null)
    const number = parseNumber(body?.number)
    if (number === null) return c.json({ error: 'invalid_number' }, 400)
    const description = parseDescription(body?.description)
    if (description === null) return c.json({ error: 'invalid_description' }, 400)
    db.addContender(number, description) // duplicate → 409 via app.onError
    return c.json({ number, description }, 201)
  })

  // Valid lines are inserted even when others fail; every failure is reported with its line number
  app.post('/contenders/bulk', async (c) => {
    const body = await c.req.json().catch(() => null)
    const { ok, errors } = parseBulk(body?.text)
    let added = 0
    for (const { line, number, description } of ok) {
      try {
        db.addContender(number, description)
        added += 1
      } catch (err) {
        if (!(err instanceof DbError)) throw err
        errors.push({ line, error: err.code })
      }
    }
    errors.sort((a, b) => a.line - b.line)
    return c.json({ added, errors })
  })

  // ?withVotes=1 also deletes the contestant's votes (the admin confirmed it); without it, votes → 409
  app.delete('/contenders/:number', (c) => {
    const number = parseNumber(c.req.param('number'))
    if (number === null) return c.json({ error: 'invalid_number' }, 400)
    db.deleteContender(number, { withVotes: c.req.query('withVotes') === '1' }) // missing → 404, has votes → 409 via app.onError
    return c.body(null, 204)
  })

  // Only the description can change: votes point at the number, so they stay with the contestant
  app.patch('/contenders/:number', async (c) => {
    const number = parseNumber(c.req.param('number'))
    if (number === null) return c.json({ error: 'invalid_number' }, 400)
    const body = await c.req.json().catch(() => null)
    const description = parseDescription(body?.description)
    if (description === null) return c.json({ error: 'invalid_description' }, 400)
    db.updateContender(number, description) // missing → 404 via app.onError
    return c.json({ number, description })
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
    // Compare-and-set, so two admins pressing at once can't skip a state
    if (!canTransition(from, to) || !db.setContestState(from, to)) return c.json({ error: 'invalid_transition' }, 409)
    return c.json({ state: to })
  })

  return app
}
