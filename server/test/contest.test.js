import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { openDb } from '../src/db/db.js'

let db
let app
let ipCounter = 0

beforeEach(() => {
  db = openDb(':memory:')
  db.addContender(7, 'punane tulnukas')
  db.addContender(12, 'hõbedane robot')
  // Most tests vote right after the first visit; the minimum age has its own tests below
  app = createApp(db, { adminPasswordSha256: '0'.repeat(64), voterMinAgeMs: 0 })
})
afterEach(() => db.close())

// A phone: keeps its cookie between requests, like a browser would
function phone(ip = `10.0.0.${++ipCounter}`) {
  let cookie = ''
  return async (method, path, body) => {
    const res = await app.request(`/api/contest${path}`, {
      method,
      headers: { cookie, 'x-forwarded-for': ip, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0]
    return { status: res.status, body: await res.json(), setCookie: set }
  }
}

const open = () => db.setContestState('closed', 'open')
const voteRows = () => db.raw.prepare('SELECT COUNT(*) FROM votes').pluck().get()

describe('GET /api/contest', () => {
  it('sets an httpOnly voter cookie on the first visit only', async () => {
    const req = phone()
    const first = await req('GET', '')
    expect(first.setCookie).toMatch(/^voter_id=[0-9a-f-]{36};/)
    expect(first.setCookie).toMatch(/HttpOnly/)
    expect(first.setCookie).toMatch(/SameSite=Lax/)
    expect(first.setCookie).toMatch(/Path=\/api\/contest/)
    expect((await req('GET', '')).setCookie).toBeNull()
  })

  it('returns state, contenders and no vote yet', async () => {
    expect((await phone()('GET', '')).body).toEqual({
      state: 'closed',
      contenders: [
        { number: 7, description: 'punane tulnukas' },
        { number: 12, description: 'hõbedane robot' },
      ],
      myVote: null,
      publishedAt: null,
      endedEvents: [],
      results: null,
    })
  })

  it('hides results while locked, shows places and counts once published, hides them again on unpublish', async () => {
    open()
    const req = phone()
    await req('PUT', '/vote', { number: 12 })
    await phone()('PUT', '/vote', { number: 12 })
    await phone()('PUT', '/vote', { number: 7 })
    db.setContestState('open', 'locked')
    expect((await req('GET', '')).body).toMatchObject({ state: 'locked', publishedAt: null, results: null })

    db.setContestState('locked', 'published', 5000)
    expect((await req('GET', '')).body).toMatchObject({
      state: 'published',
      myVote: 12,
      publishedAt: 5000,
      results: [
        { number: 12, votes: 2, place: 1 },
        { number: 7, votes: 1, place: 2 },
      ],
    })

    db.setContestState('published', 'locked')
    expect((await req('GET', '')).body).toMatchObject({ publishedAt: null, results: null })
  })

  it('leaves contestants without votes out of the results', async () => {
    open()
    await phone()('PUT', '/vote', { number: 7 })
    db.setContestState('open', 'locked')
    db.setContestState('locked', 'published')
    expect((await phone()('GET', '')).body.results).toEqual([{ number: 7, votes: 1, place: 1 }])
  })
})

describe('PUT /api/contest/vote', () => {
  it('rejects votes while closed and while locked', async () => {
    const req = phone()
    expect(await req('PUT', '/vote', { number: 7 })).toMatchObject({ status: 409, body: { error: 'voting_not_open' } })
    open()
    db.setContestState('open', 'locked')
    expect(await req('PUT', '/vote', { number: 7 })).toMatchObject({ status: 409, body: { error: 'voting_not_open' } })
    expect(voteRows()).toBe(0)
  })

  it('rejects an unknown contender with 404 and bad input with 400', async () => {
    open()
    const req = phone()
    expect(await req('PUT', '/vote', { number: 42 })).toMatchObject({ status: 404, body: { error: 'unknown_contender' } })
    expect(await req('PUT', '/vote', { number: 0 })).toMatchObject({ status: 400, body: { error: 'invalid_number' } })
    expect(await req('PUT', '/vote', { number: 'x' })).toMatchObject({ status: 400, body: { error: 'invalid_number' } })
  })

  it('records a vote, and a second vote replaces it (one row, not two)', async () => {
    open()
    const req = phone()
    expect(await req('PUT', '/vote', { number: 7 })).toMatchObject({ status: 200, body: { myVote: 7 } })
    expect(await req('PUT', '/vote', { number: 12 })).toMatchObject({ status: 200, body: { myVote: 12 } })
    expect(voteRows()).toBe(1)
    expect((await req('GET', '')).body.myVote).toBe(12)
  })

  it('rate-limits each phone to 10 vote requests per minute', async () => {
    open()
    const req = phone('10.8.8.8')
    for (let i = 0; i < 10; i++) expect((await req('PUT', '/vote', { number: 7 })).status).toBe(200)
    expect(await req('PUT', '/vote', { number: 7 })).toMatchObject({ status: 429, body: { error: 'rate_limited' } })
    // Another phone on the same Wi-Fi is not affected
    expect((await phone('10.8.8.8')('PUT', '/vote', { number: 12 })).status).toBe(200)
  })

  it('lets a whole party on one Wi-Fi vote (200 phones, one IP)', async () => {
    open()
    const party = Array.from({ length: 200 }, () => phone('10.7.7.7'))
    const statuses = await Promise.all(party.map((req, i) => req('PUT', '/vote', { number: i % 2 ? 7 : 12 }).then((r) => r.status)))
    expect(statuses.every((s) => s === 200)).toBe(true)
    expect(voteRows()).toBe(200)
  })

  it('caps one IP at 3000 vote requests per minute', { timeout: 60_000 }, async () => {
    open()
    for (let i = 0; i < 3000; i++) expect((await phone('10.6.6.6')('PUT', '/vote', { number: 7 })).status).toBe(200)
    expect((await phone('10.6.6.6')('PUT', '/vote', { number: 7 })).status).toBe(429)
    // Other networks still vote
    expect((await phone('10.6.6.7')('PUT', '/vote', { number: 7 })).status).toBe(200)
  })
})

describe('voter ids', () => {
  const voterRows = () => db.raw.prepare('SELECT COUNT(*) FROM voters').pluck().get()

  it('replaces a made-up id instead of letting it vote', async () => {
    open()
    const res = await app.request('/api/contest/vote', {
      method: 'PUT',
      headers: { cookie: 'voter_id=11111111-2222-3333-4444-555555555555', 'content-type': 'application/json' },
      body: JSON.stringify({ number: 7 }),
    })
    expect(res.headers.get('set-cookie')).toMatch(/^voter_id=[0-9a-f-]{36};/)
    expect(res.headers.get('set-cookie')).not.toMatch(/11111111-2222/)
    expect(voterRows()).toBe(1)
  })

  it('refuses a vote from an id younger than the minimum age, then takes it', async () => {
    app = createApp(db, { adminPasswordSha256: '0'.repeat(64), voterMinAgeMs: 5_000 })
    open()
    const req = phone()
    await req('GET', '')
    const early = await req('PUT', '/vote', { number: 7 })
    expect(early).toMatchObject({ status: 403, body: { error: 'voter_too_new' } })
    expect(early.body.retryAfterMs).toBeGreaterThan(0)
    expect(early.body.retryAfterMs).toBeLessThanOrEqual(5_000)
    expect(voteRows()).toBe(0)

    // Six seconds later
    db.raw.prepare('UPDATE voters SET issued_at = issued_at - 6000').run()
    expect(await req('PUT', '/vote', { number: 7 })).toMatchObject({ status: 200, body: { myVote: 7 } })
  })

  it('refuses a vote sent with no cookie at all (a fresh id every time)', async () => {
    app = createApp(db, { adminPasswordSha256: '0'.repeat(64) })
    open()
    for (let i = 0; i < 5; i++) expect((await phone()('PUT', '/vote', { number: 7 })).status).toBe(403)
    expect(voteRows()).toBe(0)
  })
})

describe('DELETE /api/contest/vote', () => {
  it('removes the vote while open', async () => {
    open()
    const req = phone()
    await req('PUT', '/vote', { number: 7 })
    expect(await req('DELETE', '/vote')).toMatchObject({ status: 200, body: { myVote: null } })
    expect(voteRows()).toBe(0)
  })

  it('is blocked once voting is locked, and the vote stays', async () => {
    open()
    const req = phone()
    await req('PUT', '/vote', { number: 7 })
    db.setContestState('open', 'locked')
    expect(await req('DELETE', '/vote')).toMatchObject({ status: 409, body: { error: 'voting_not_open' } })
    expect((await req('GET', '')).body.myVote).toBe(7)
  })
})

describe('event status', () => {
  it('GET /api/contest includes the ended events', async () => {
    db.endEvent('bingo')
    expect((await phone()('GET', '')).body.endedEvents).toEqual(['bingo'])
  })

  it('GET /api/events gives the ended events and the contest state, without a cookie', async () => {
    db.endEvent('longeropong')
    open()
    const res = await app.request('/api/events')
    expect(res.headers.get('set-cookie')).toBeNull()
    expect(await res.json()).toEqual({ endedEvents: ['longeropong'], contestState: 'open' })
  })
})
