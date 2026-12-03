import { useCallback, useEffect, useState } from 'react'
import { getContest } from '../lib/api.js'
import { saveJSON } from '../lib/storage.js'
import { usePolling } from './usePolling.js'

const POLL_MS = 10_000

// Mirrors GET /api/contest: the contest state and, once published, the jury's top 3
export function useContest() {
  const [data, setData] = useState(null) // { state, winners, publishedAt, endedEvents }
  const [failed, setFailed] = useState(false) // the last request got no answer

  const refresh = useCallback(async () => {
    try {
      setData(await getContest())
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  usePolling(refresh, POLL_MS)

  // Keep home's cached copy current, so its cards are right the moment you go back. Same shape as home saves:
  // without endedEvents, home would show every card as just its time until its own fetch answers.
  const state = data?.state
  const publishedAt = data?.publishedAt
  const endedEvents = data?.endedEvents
  useEffect(() => {
    if (state !== undefined) saveJSON('contest', { state, publishedAt, endedEvents })
  }, [state, publishedAt, endedEvents])

  return {
    state: data?.state ?? null,
    winners: data?.winners ?? null, // [{ place, name, description }] once published, else null
    loading: data === null && !failed,
  }
}
