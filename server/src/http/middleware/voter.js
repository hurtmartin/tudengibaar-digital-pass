import { getCookie, setCookie } from 'hono/cookie'

const COOKIE = 'voter_id'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

// Gives every device a random voter id in an httpOnly cookie; the server only trusts this id.
// Only ids the server issued count (stored in the voters table): a made-up id is replaced like a missing one.
export function voter(db, { isProd, cookiePath }) {
  return async (c, next) => {
    let id = getCookie(c, COOKIE)
    let issuedAt = id && UUID.test(id) ? db.voterIssuedAt(id) : null
    if (issuedAt === null) {
      id = crypto.randomUUID()
      issuedAt = Date.now()
      db.addVoter(id, issuedAt)
      setCookie(c, COOKIE, id, {
        httpOnly: true,
        sameSite: 'Lax',
        secure: isProd,
        maxAge: 2 * 24 * 60 * 60,
        path: cookiePath,
      })
    }
    c.set('voterId', id)
    c.set('voterIssuedAt', issuedAt)
    await next()
  }
}
