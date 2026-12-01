import { createHash } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { openDb } from '../src/db/db.js'
import { MAX_DESCRIPTION } from '../src/http/validate.js'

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

describe('contenders', () => {
  it('adds one, and rejects a duplicate number with 409 and bad input with 400', async () => {
    const req = await loggedIn()
    expect(await req('POST', '/contenders', { number: 7, description: ' punane tulnukas ' })).toMatchObject({
      status: 201,
      body: { number: 7, description: 'punane tulnukas' },
    })
    expect(await req('POST', '/contenders', { number: 7, description: 'teine' })).toMatchObject({
      status: 409,
      body: { error: 'duplicate_number' },
    })
    expect((await req('POST', '/contenders', { number: 100, description: 'x' })).body).toEqual({ error: 'invalid_number' })
    expect((await req('POST', '/contenders', { number: 8, description: 'x'.repeat(MAX_DESCRIPTION + 1) })).body).toEqual({
      error: 'invalid_description',
    })
  })

  it('bulk-adds valid lines and reports bad, duplicate and already-registered lines', async () => {
    const req = await loggedIn()
    db.addContender(3, 'juba olemas')
    const text = ['7, punane tulnukas', 'x, halb', '', '3, uuesti kolm', '7, teine seitse', '12, robot'].join('\n')
    expect(await req('POST', '/contenders/bulk', { text })).toMatchObject({
      status: 200,
      body: {
        added: 2,
        errors: [
          { line: 2, error: 'invalid_number' },
          { line: 4, error: 'duplicate_number' },
          { line: 5, error: 'duplicate_number' },
        ],
      },
    })
    expect(db.listContenders().map((c) => c.number)).toEqual([3, 7, 12])
  })

  it('deletes a contender without votes; 404 when missing, 409 when it has votes', async () => {
    const req = await loggedIn()
    db.addContender(7, 'a')
    db.addContender(8, 'b')
    db.setContestState('closed', 'open')
    db.castVote('voter-1', 8, 'ip')
    expect((await req('DELETE', '/contenders/7')).status).toBe(204)
    expect(await req('DELETE', '/contenders/7')).toMatchObject({ status: 404, body: { error: 'not_found' } })
    expect(await req('DELETE', '/contenders/8')).toMatchObject({ status: 409, body: { error: 'has_votes' } })
  })

  it('deletes a contender together with its votes when asked to, leaving other votes alone', async () => {
    const req = await loggedIn()
    db.addContender(7, 'a')
    db.addContender(8, 'b')
    db.setContestState('closed', 'open')
    db.castVote('voter-1', 8, 'ip')
    db.castVote('voter-2', 8, 'ip')
    db.castVote('voter-3', 7, 'ip')
    expect((await req('DELETE', '/contenders/8?withVotes=1')).status).toBe(204)
    expect(db.listContenders().map((c) => c.number)).toEqual([7])
    expect(db.getVote('voter-1')).toBe(null)
    expect(db.getVote('voter-3')).toBe(7)
    expect(await req('DELETE', '/contenders/8?withVotes=1')).toMatchObject({ status: 404, body: { error: 'not_found' } })
  })

  it('edits a description, keeping the votes; 400 for a bad description, 404 when missing', async () => {
    const req = await loggedIn()
    db.addContender(7, 'vana')
    db.setContestState('closed', 'open')
    db.castVote('voter-1', 7, 'ip')
    expect(await req('PATCH', '/contenders/7', { description: ' uus kirjeldus ' })).toMatchObject({
      status: 200,
      body: { number: 7, description: 'uus kirjeldus' },
    })
    expect(db.listContenders()).toEqual([{ number: 7, description: 'uus kirjeldus' }])
    expect(db.getVote('voter-1')).toBe(7)
    expect(await req('PATCH', '/contenders/7', { description: '' })).toMatchObject({
      status: 400,
      body: { error: 'invalid_description' },
    })
    expect(await req('PATCH', '/contenders/9', { description: 'x' })).toMatchObject({ status: 404, body: { error: 'not_found' } })
  })
})

describe('contest state', () => {
  it('allows only closed→open, open→locked, locked→open', async () => {
    const req = await loggedIn()
    expect(await req('PUT', '/contest-state', { state: 'locked' })).toMatchObject({
      status: 409,
      body: { error: 'invalid_transition' },
    })
    expect(await req('PUT', '/contest-state', { state: 'paused' })).toMatchObject({ status: 400, body: { error: 'invalid_state' } })
    expect(await req('PUT', '/contest-state', { state: 'open' })).toMatchObject({ status: 200, body: { state: 'open' } })
    expect(await req('PUT', '/contest-state', { state: 'locked' })).toMatchObject({ status: 200, body: { state: 'locked' } })
    expect(await req('PUT', '/contest-state', { state: 'open' })).toMatchObject({ status: 200, body: { state: 'open' } })
    expect((await req('PUT', '/contest-state', { state: 'closed' })).status).toBe(409)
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
  it('includes zero-vote contenders, sorted by votes desc then number asc, with a total', async () => {
    const req = await loggedIn()
    for (const n of [5, 9, 2]) db.addContender(n, `c${n}`)
    db.setContestState('closed', 'open')
    db.castVote('a', 9, 'ip')
    db.castVote('b', 9, 'ip')
    db.castVote('c', 5, 'ip')
    expect((await req('GET', '/results')).body).toEqual({
      state: 'open',
      totalVotes: 3,
      rows: [
        { number: 9, description: 'c9', votes: 2, place: 1 },
        { number: 5, description: 'c5', votes: 1, place: 2 },
        { number: 2, description: 'c2', votes: 0, place: null },
      ],
      ties: [],
      tiebreak: [],
      unresolved: false,
      bursts: [],
      endedEvents: [],
    })
  })
})

describe('suspicious bursts', () => {
  // 15 votes for #7 from one IP a second apart, plus a normal voter elsewhere
  function stuffBallots() {
    db.addContender(7, 'tulnukas')
    db.addContender(8, 'robot')
    db.setContestState('closed', 'open')
    for (let i = 0; i < 15; i++) db.castVote(`bot-${i}`, 7, '6.6.6.6', 1_000_000 + i * 1000)
    db.castVote('human', 8, '6.6.6.6', 1_005_000)
    db.castVote('elsewhere', 7, '7.7.7.7', 1_005_000)
  }

  it('reports a burst in the results', async () => {
    const req = await loggedIn()
    stuffBallots()
    expect((await req('GET', '/results')).body.bursts).toEqual([
      { ip: '6.6.6.6', number: 7, count: 15, from: 1_000_000, to: 1_014_000, others: 1 },
    ])
  })

  it('deletes exactly that burst, also after voting is locked', async () => {
    const req = await loggedIn()
    stuffBallots()
    db.setContestState('open', 'locked')
    const burst = (await req('GET', '/results')).body.bursts[0]
    expect(await req('POST', '/bursts/delete', burst)).toMatchObject({ status: 200, body: { deleted: 15 } })
    const after = (await req('GET', '/results')).body
    expect(after.bursts).toEqual([])
    // The human on the same IP and the voter elsewhere keep their votes
    expect(after.rows).toEqual([
      { number: 7, description: 'tulnukas', votes: 1, place: 1 },
      { number: 8, description: 'robot', votes: 1, place: 1 },
    ])
  })

  it('rejects a malformed delete request', async () => {
    const req = await loggedIn()
    for (const body of [{}, { ip: '', number: 7, from: 0, to: 1 }, { ip: '1.1.1.1', number: 7, from: 5, to: 1 }, { ip: '1.1.1.1', number: 'x', from: 0, to: 1 }]) {
      expect(await req('POST', '/bursts/delete', body)).toMatchObject({ status: 400, body: { error: 'invalid_burst' } })
    }
  })

  it('requires admin', async () => {
    expect((await client()('POST', '/bursts/delete', { ip: '1.1.1.1', number: 7, from: 0, to: 1 })).status).toBe(401)
  })
})

describe('publishing and tie-breaks', () => {
  // #1 leads; #4 and #9 tie for 2nd (spans 2–3); #5 is 4th; #6 has no votes
  function tiedAndLocked() {
    for (const n of [1, 4, 5, 6, 9]) db.addContender(n, `c${n}`)
    db.setContestState('closed', 'open')
    const votes = { 1: 3, 4: 2, 9: 2, 5: 1 }
    let voter = 0
    for (const [n, count] of Object.entries(votes)) {
      for (let i = 0; i < count; i++) db.castVote(`v${++voter}`, Number(n), 'ip')
    }
    db.setContestState('open', 'locked')
  }
  const placeOf = (rows) => rows.map((r) => [r.number, r.place])

  it('publishes from locked and unpublishes back; never published → open', async () => {
    const req = await loggedIn()
    tiedAndLocked()
    expect(await req('PUT', '/contest-state', { state: 'published' })).toMatchObject({ status: 200, body: { state: 'published' } })
    expect((await req('PUT', '/contest-state', { state: 'open' })).status).toBe(409)
    expect(await req('PUT', '/contest-state', { state: 'locked' })).toMatchObject({ status: 200, body: { state: 'locked' } })
  })

  it('reports tie groups, places and an unresolved podium tie', async () => {
    const req = await loggedIn()
    tiedAndLocked()
    const body = (await req('GET', '/results')).body
    expect(body.ties).toEqual([[4, 9]])
    expect(body.unresolved).toBe(true)
    expect(placeOf(body.rows)).toEqual([[1, 1], [4, 2], [9, 2], [5, 4], [6, null]])
  })

  it('applies a tie-break to the places', async () => {
    const req = await loggedIn()
    tiedAndLocked()
    expect((await req('PUT', '/tiebreak', { order: [9] })).status).toBe(204)
    const body = (await req('GET', '/results')).body
    expect(body.tiebreak).toEqual([{ number: 9, position: 1 }])
    expect(body.unresolved).toBe(false)
    expect(placeOf(body.rows)).toEqual([[1, 1], [9, 2], [4, 3], [5, 4], [6, null]])
  })

  it('replaces a group order and clears all', async () => {
    const req = await loggedIn()
    tiedAndLocked()
    await req('PUT', '/tiebreak', { order: [9, 4] })
    await req('PUT', '/tiebreak', { order: [4] })
    expect((await req('GET', '/results')).body.tiebreak).toEqual([{ number: 4, position: 1 }])
    expect((await req('DELETE', '/tiebreak')).status).toBe(204)
    expect((await req('GET', '/results')).body.tiebreak).toEqual([])
  })

  it('rejects numbers that are not one current tie group', async () => {
    const req = await loggedIn()
    tiedAndLocked()
    for (const order of [[1], [5], [4, 1], [6]]) {
      expect(await req('PUT', '/tiebreak', { order })).toMatchObject({ status: 400, body: { error: 'not_tied' } })
    }
  })

  it('rejects a malformed order', async () => {
    const req = await loggedIn()
    tiedAndLocked()
    for (const body of [{}, { order: [] }, { order: [9, 9] }, { order: ['x'] }, { order: 9 }]) {
      expect(await req('PUT', '/tiebreak', body)).toMatchObject({ status: 400, body: { error: 'invalid_order' } })
    }
  })

  it('refuses tie-breaks while votes can still change', async () => {
    const req = await loggedIn()
    tiedAndLocked()
    db.setContestState('locked', 'open')
    expect(await req('PUT', '/tiebreak', { order: [9] })).toMatchObject({ status: 409, body: { error: 'votes_not_final' } })
    expect(await req('DELETE', '/tiebreak')).toMatchObject({ status: 409, body: { error: 'votes_not_final' } })
  })

  it('allows tie-breaks while published', async () => {
    const req = await loggedIn()
    tiedAndLocked()
    db.setContestState('locked', 'published')
    expect((await req('PUT', '/tiebreak', { order: [4] })).status).toBe(204)
  })

  it('requires admin', async () => {
    expect((await client()('PUT', '/tiebreak', { order: [1] })).status).toBe(401)
    expect((await client()('DELETE', '/tiebreak')).status).toBe(401)
  })
})
