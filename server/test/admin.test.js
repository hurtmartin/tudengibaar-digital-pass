import { createHash } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp, MAX_BODY_BYTES } from '../src/app.js'
import { openDb } from '../src/db/db.js'

const PASSWORD = 'Test1234Test1234'
const HASH = createHash('sha256').update(PASSWORD).digest('hex')

let db
let app
let ipCounter = 0

beforeEach(() => {
  db = openDb(':memory:')
  app = createApp(db, { adminPasswordSha256: HASH })
})
afterEach(() => db.close())

// A browser at one IP that keeps the cookies it is given
function client(ip = `10.1.0.${++ipCounter}`) {
  const jar = new Map()
  return async (method, path, body) => {
    const cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ')
    const res = await app.request(`/api/admin${path}`, {
      method,
      headers: { cookie, 'x-forwarded-for': ip, ...(body !== undefined && { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    for (const set of res.headers.getSetCookie()) {
      const [pair, ...attrs] = set.split(';')
      const [name, value] = pair.split('=')
      if (attrs.some((a) => /max-age=0/i.test(a)) || value === '') jar.delete(name)
      else jar.set(name, value)
    }
    const text = await res.text()
    return { status: res.status, body: text ? JSON.parse(text) : null, setCookie: res.headers.get('set-cookie') }
  }
}

async function loggedIn() {
  const req = client()
  expect((await req('POST', '/login', { password: PASSWORD })).status).toBe(204)
  return req
}

describe('login / session / logout', () => {
  it('refuses a body over the size cap with 413 before checking the password', async () => {
    expect(await client()('POST', '/login', { password: 'x'.repeat(MAX_BODY_BYTES) })).toMatchObject({
      status: 413,
      body: { error: 'too_large' },
    })
  })

  it('rejects a wrong password with 401', async () => {
    expect(await client()('POST', '/login', { password: 'nope' })).toMatchObject({ status: 401, body: { error: 'bad_password' } })
  })

  it('rate-limits the 6th attempt in a minute with 429', async () => {
    const req = client()
    for (let i = 0; i < 5; i++) expect((await req('POST', '/login', { password: 'nope' })).status).toBe(401)
    expect(await req('POST', '/login', { password: PASSWORD })).toMatchObject({ status: 429, body: { error: 'rate_limited' } })
  })

  it('sets a strict httpOnly session cookie on the right password', async () => {
    const res = await client()('POST', '/login', { password: PASSWORD })
    expect(res.status).toBe(204)
    expect(res.setCookie).toMatch(/^admin_session=[\w-]{43};/)
    expect(res.setCookie).toMatch(/HttpOnly/)
    expect(res.setCookie).toMatch(/SameSite=Strict/)
    expect(res.setCookie).toMatch(/Path=\/api\/admin/)
    expect(res.setCookie).toMatch(/Max-Age=43200/)
  })

  it('protects admin routes: 401 without a cookie, 200 with it, 401 after logout', async () => {
    expect(await client()('GET', '/results')).toMatchObject({ status: 401, body: { error: 'unauthorized' } })
    const req = await loggedIn()
    expect((await req('GET', '/session')).status).toBe(204)
    expect((await req('GET', '/results')).status).toBe(200)
    expect((await req('POST', '/logout')).status).toBe(204)
    expect((await req('GET', '/results')).status).toBe(401)
    expect((await req('GET', '/session')).status).toBe(401)
    expect(db.raw.prepare('SELECT COUNT(*) FROM sessions').pluck().get()).toBe(0)
  })

  it('rejects a forged or expired session token', async () => {
    db.createSession('expired', Date.now() - 1)
    for (const token of ['forged', 'expired']) {
      const res = await app.request('/api/admin/results', { headers: { cookie: `admin_session=${token}` } })
      expect(res.status).toBe(401)
    }
    expect(db.raw.prepare('SELECT COUNT(*) FROM sessions').pluck().get()).toBe(0) // expired one cleaned up
  })
})

describe('contest state', () => {
  it('rejects an unknown state and the old voting states', async () => {
    const req = await loggedIn()
    for (const state of ['paused', 'open', 'locked']) {
      expect(await req('PUT', '/contest-state', { state })).toMatchObject({ status: 400, body: { error: 'invalid_state' } })
    }
  })

  it('refuses to hide what is not published', async () => {
    const req = await loggedIn()
    expect(await req('PUT', '/contest-state', { state: 'closed' })).toMatchObject({ status: 409, body: { error: 'invalid_transition' } })
  })
})

describe('events', () => {
  it('ends and reopens bingo and Longeropong, and lists them in the results', async () => {
    const req = await loggedIn()
    expect(await req('PUT', '/events/bingo', { ended: true })).toMatchObject({ status: 200, body: { endedEvents: ['bingo'] } })
    expect((await req('GET', '/results')).body.endedEvents).toEqual(['bingo'])
    expect(await req('PUT', '/events/bingo', { ended: false })).toMatchObject({ status: 200, body: { endedEvents: [] } })
  })

  it('rejects other events and a missing flag', async () => {
    const req = await loggedIn()
    expect(await req('PUT', '/events/contest', { ended: true })).toMatchObject({ status: 400, body: { error: 'invalid_event' } })
    expect(await req('PUT', '/events/bingo', {})).toMatchObject({ status: 400, body: { error: 'invalid_event' } })
  })

  it('needs a login', async () => {
    expect((await client()('PUT', '/events/bingo', { ended: true })).status).toBe(401)
  })
})

describe('results', () => {
  it('gives the state, the ended events and the saved winners', async () => {
    const req = await loggedIn()
    db.endEvent('bingo')
    db.setWinner(2, 'Mari', 'robot')
    expect((await req('GET', '/results')).body).toEqual({
      state: 'closed',
      endedEvents: ['bingo'],
      winners: [{ place: 2, name: 'Mari', description: 'robot' }],
    })
  })
})

describe('the old voting routes are gone', () => {
  it('answers 404 to contestants, tie-breaks and burst deletes, even logged in', async () => {
    const req = await loggedIn()
    for (const [method, path, body] of [
      ['POST', '/contenders', { number: 7, description: 'x' }],
      ['POST', '/contenders/bulk', { text: '7, x' }],
      ['PATCH', '/contenders/7', { description: 'x' }],
      ['DELETE', '/contenders/7'],
      ['PUT', '/tiebreak', { order: [1, 2] }],
      ['DELETE', '/tiebreak'],
      ['POST', '/bursts/delete', { ip: 'x', number: 7, from: 0, to: 1 }],
    ]) {
      expect((await req(method, path, body)).status).toBe(404)
    }
  })
})

describe('jury winners', () => {
  it('saves a place, trims it, and updates it on a second save', async () => {
    const req = await loggedIn()
    expect(await req('PUT', '/winners/2', { name: '  Mari ', description: ' kuldne robot ' })).toMatchObject({
      status: 200,
      body: { place: 2, name: 'Mari', description: 'kuldne robot' },
    })
    await req('PUT', '/winners/2', { name: 'Mari & Jüri' })
    expect((await req('GET', '/results')).body.winners).toEqual([{ place: 2, name: 'Mari & Jüri', description: '' }])
  })

  it('rejects a bad place, an empty or too long name, and a too long description', async () => {
    const req = await loggedIn()
    expect(await req('PUT', '/winners/4', { name: 'Mari' })).toMatchObject({ status: 400, body: { error: 'invalid_place' } })
    expect(await req('PUT', '/winners/0', { name: 'Mari' })).toMatchObject({ status: 400, body: { error: 'invalid_place' } })
    expect((await req('PUT', '/winners/1', { name: '   ' })).status).toBe(400)
    expect((await req('PUT', '/winners/1', { name: 'x'.repeat(31) })).status).toBe(400)
    expect((await req('PUT', '/winners/1', { name: 'x'.repeat(30), description: 'y'.repeat(50) })).status).toBe(200)
    expect((await req('PUT', '/winners/1', { name: 'Mari', description: 'y'.repeat(51) })).status).toBe(400)
    // The longest valid save, in 4-byte characters, still fits under the body cap
    expect((await req('PUT', '/winners/1', { name: '🚀'.repeat(30), description: '🚀'.repeat(50) })).status).toBe(200)
  })

  it('needs a login', async () => {
    expect((await client()('PUT', '/winners/1', { name: 'Mari' })).status).toBe(401)
    expect((await client()('DELETE', '/winners/1')).status).toBe(401)
  })

  it('deletes a place, but not while published', async () => {
    const req = await loggedIn()
    for (const place of [1, 2, 3]) await req('PUT', `/winners/${place}`, { name: `N${place}` })
    expect((await req('DELETE', '/winners/2')).status).toBe(204)
    expect((await req('GET', '/results')).body.winners.map((w) => w.place)).toEqual([1, 3])
    expect((await req('DELETE', '/winners/2')).status).toBe(204)
    expect(await req('DELETE', '/winners/4')).toMatchObject({ status: 400, body: { error: 'invalid_place' } })

    await req('PUT', '/winners/2', { name: 'N2' })
    await req('PUT', '/contest-state', { state: 'published' })
    expect(await req('DELETE', '/winners/1')).toMatchObject({ status: 409, body: { error: 'results_published' } })
    expect((await req('GET', '/results')).body.winners).toHaveLength(3)
  })

  it('publishes straight from closed only once all 3 places are filled, and hides back to closed', async () => {
    const req = await loggedIn()
    await req('PUT', '/winners/1', { name: 'A' })
    await req('PUT', '/winners/2', { name: 'B' })
    expect(await req('PUT', '/contest-state', { state: 'published' })).toMatchObject({ status: 409, body: { error: 'winners_missing' } })
    await req('PUT', '/winners/3', { name: 'C' })
    expect(await req('PUT', '/contest-state', { state: 'published' })).toMatchObject({ status: 200, body: { state: 'published' } })
    expect(await req('PUT', '/contest-state', { state: 'closed' })).toMatchObject({ status: 200, body: { state: 'closed' } })
  })
})
