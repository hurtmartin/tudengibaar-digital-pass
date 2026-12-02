import { useCallback, useEffect, useState } from 'react'
import { deleteVote, getContest, putVote } from '../lib/api.js'
import { saveJSON } from '../lib/storage.js'
import { usePolling } from './usePolling.js'

const POLL_MS = 10_000

// The server is the source of truth; this mirrors GET /api/contest and refetches when a write is refused
export function useContest() {
  const [data, setData] = useState(null) // { state, contenders, myVote }
  const [error, setError] = useState(null) // ApiError code of the last failed request
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setData(await getContest())
      setError(null)
    } catch (err) {
      setError(err.code)
    }
  }, [])

  usePolling(refresh, POLL_MS)

  // Keep home's cached copy current, so its cards are right the moment you go back. Same shape as home saves:
  // without endedEvents, home would show every card as just its time until its own fetch answers.
  const state = data?.state
  const myVote = data?.myVote
  const publishedAt = data?.publishedAt
  const endedEvents = data?.endedEvents
  useEffect(() => {
    if (state !== undefined) saveJSON('contest', { state, myVote, publishedAt, endedEvents })
  }, [state, myVote, publishedAt, endedEvents])

  // Resolves true when the server accepted the change
  async function write(call) {
    setBusy(true)
    try {
      const { myVote } = await call().catch(async (err) => {
        // The phone's voter id is only seconds old (first visit just now): wait until it counts, then try once more
        if (err.code !== 'voter_too_new') throw err
        await new Promise((resolve) => setTimeout(resolve, err.retryAfterMs + 250))
        return call()
      })
      setData((d) => ({ ...d, myVote }))
      setError(null)
      return true
    } catch (err) {
      setError(err.code)
      // 409: voting was locked meanwhile; refetch so the locked view shows
      if (err.status === 409) await refresh()
      return false
    } finally {
      setBusy(false)
    }
  }

  return {
    state: data?.state ?? null,
    contenders: data?.contenders ?? [],
    myVote: data?.myVote ?? null,
    results: data?.results ?? null, // [{ number, votes, place }] once published, else null
    loading: data === null && error === null,
    error,
    busy,
    vote: (number) => write(() => putVote(number)),
    unvote: () => write(deleteVote),
    retry: refresh,
  }
}
