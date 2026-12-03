import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { openDb } from '../src/db/db.js'

let db
let app

beforeEach(() => {
  db = openDb(':memory:')
  app = createApp(db, { adminPasswordSha256: '0'.repeat(64) })
})
afterEach(() => db.close())

const get = async (path) => {
  const res = await app.request(`/api${path}`)
  return { status: res.status, body: await res.json(), setCookie: res.headers.get('set-cookie') }
}
const fillWinners = () =>
  [1, 2, 3].forEach((place) => db.setWinner(place, `Võitja ${place}`, place === 1 ? 'kuldne robot' : ''))

describe('GET /api/contest', () => {
  it('returns the state with no winners before publishing, and sets no cookie', async () => {
    fillWinners()
    expect(await get('/contest')).toEqual({
      status: 200,
      body: { state: 'closed', publishedAt: null, endedEvents: [], winners: null },
      setCookie: null,
    })
  })

  it('shows the jury winners and the publish time only while published', async () => {
    fillWinners()
    db.setContestState('closed', 'published', 5000)
    expect((await get('/contest')).body).toEqual({
      state: 'published',
      publishedAt: 5000,
      endedEvents: [],
      winners: [
        { place: 1, name: 'Võitja 1', description: 'kuldne robot' },
        { place: 2, name: 'Võitja 2', description: '' },
        { place: 3, name: 'Võitja 3', description: '' },
      ],
    })
    db.setContestState('published', 'closed')
    expect((await get('/contest')).body).toMatchObject({ publishedAt: null, winners: null })
  })

  it('includes the ended events', async () => {
    db.endEvent('bingo')
    expect((await get('/contest')).body.endedEvents).toEqual(['bingo'])
  })
})

describe('the old voting routes are gone', () => {
  it('answers 404 to voting', async () => {
    for (const method of ['PUT', 'DELETE']) {
      const res = await app.request('/api/contest/vote', {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ number: 7 }),
      })
      expect(res.status).toBe(404)
    }
  })
})

describe('GET /api/events', () => {
  it('gives the ended events and the contest state, without a cookie', async () => {
    db.endEvent('longeropong')
    expect(await get('/events')).toEqual({
      status: 200,
      body: { endedEvents: ['longeropong'], contestState: 'closed' },
      setCookie: null,
    })
  })
})
