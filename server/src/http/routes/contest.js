import { Hono } from 'hono'
import { CONTEST_STATE } from '../../rules/contestState.js'

export function contestRoutes(db) {
  const app = new Hono()

  // winners and publishedAt are null until published
  app.get('/', (c) => {
    const published = db.getContestState() === CONTEST_STATE.PUBLISHED
    return c.json({
      state: db.getContestState(),
      publishedAt: published ? db.getPublishedAt() : null,
      endedEvents: db.listEndedEvents(),
      winners: published ? db.listWinners() : null,
    })
  })

  return app
}
