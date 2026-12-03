import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { DbError } from './db/db.js'
import { adminRoutes } from './http/routes/admin.js'
import { contestRoutes } from './http/routes/contest.js'

// Rules the DB enforces, as HTTP statuses. Routes just call db.* and let these bubble up.
export const MAX_BODY_BYTES = 1024

const DB_ERROR_STATUS = {
  results_published: 409,
}

// Built from config instead of env so tests can create it with an in-memory DB and no port
export function createApp(db, { adminPasswordSha256, staticDir, basePath = '/', isProd = false }) {
  // '/' → '', '/tudengibaar/' → '/tudengibaar'; every route below hangs off it
  const base = basePath.replace(/\/+$/, '')
  const app = new Hono()

  const api = new Hono()
  // The biggest real body is a winner save (about 400 bytes); anything far bigger is refused before it's read
  api.use('*', bodyLimit({ maxSize: MAX_BODY_BYTES, onError: (c) => c.json({ error: 'too_large' }, 413) }))
  api.get('/health', (c) => c.json({ ok: true, sqlite: db.sqliteVersion() }))
  // What the guest pages need to follow the night (DJ player): which events are ended, and the contest state.
  // Read-only and tiny, so no rate limit; phones ask on page load and every 60 s
  api.get('/events', (c) => c.json({ endedEvents: db.listEndedEvents(), contestState: db.getContestState() }))
  api.route('/contest', contestRoutes(db))
  api.route('/admin', adminRoutes(db, { adminPasswordSha256, isProd, cookiePath: `${base}/api/admin` }))
  app.route(`${base}/api`, api)
  app.all(`${base}/api/*`, (c) => c.json({ error: 'not_found' }, 404))

  if (staticDir) {
    app.use(`${base}/*`, serveStatic({ root: staticDir, rewriteRequestPath: (path) => path.slice(base.length) }))
    // SPA fallback: deep links like /bingo get index.html and the router takes over
    app.get(`${base}/*`, serveStatic({ root: staticDir, path: 'index.html' }))
  }

  app.onError((err, c) => {
    if (err instanceof DbError && DB_ERROR_STATUS[err.code]) return c.json({ error: err.code }, DB_ERROR_STATUS[err.code])
    console.error(err)
    return c.json({ error: 'internal' }, 500)
  })

  return app
}
