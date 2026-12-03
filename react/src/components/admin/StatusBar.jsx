import { useEffect, useState } from 'react'
import { ADMIN_STALE_MS } from '../../constants.js'

// Pinned to the top of the admin page, but only once refreshes have been failing for a while: then a tap on the
// events may not reach the server, so it says so with the reason and a retry. Otherwise nothing shows.
export default function StatusBar({ t, updated, pollError, onRetry }) {
  const now = useSecondClock()
  const stale = updated !== null && now - updated.getTime() > ADMIN_STALE_MS
  if (!stale) return null
  const staleSeconds = Math.floor((now - updated.getTime()) / 1000)

  return (
    // No live region: the seconds tick, and a screen reader would read every tick
    <section className="sticky top-2 z-30 flex flex-wrap items-center gap-x-2 rounded-2xl border border-danger/60 bg-surface/95 px-3 py-1 text-sm font-semibold text-danger tabular-nums shadow-[0_12px_32px_-12px_rgba(0,0,0,0.9)] backdrop-blur-sm sm:px-4">
      <WarningIcon />
      {t.staleFor(staleSeconds)}
      {pollError && ` · ${t.adminErrors[pollError] ?? t.adminErrorFallback}`}
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 cursor-pointer rounded-lg px-2 font-extrabold text-ink underline underline-offset-4 hover:text-neon focus-visible:outline-2 focus-visible:outline-neon"
      >
        {t.retry}
      </button>
    </section>
  )
}

// The contest's state as icon + word, never colour alone: grey ring (closed), trophy on solid green (published)
export function StateBadge({ t, state }) {
  const style = {
    closed: 'border-white/30 text-muted',
    published: 'border-neon bg-neon text-space',
  }[state]
  return (
    <span
      aria-live="polite"
      className={`flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-lg font-black tracking-widest uppercase ${style}`}
    >
      {state === 'closed' && <span className="size-2.5 rounded-full border-2 border-current" aria-hidden="true" />}
      {state === 'published' && (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
          <path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 20h8" />
        </svg>
      )}
      {t.stateLabel[state]}
    </span>
  )
}

function WarningIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 2 20h20L12 3Z" />
      <path d="M12 10v4M12 17.5v.01" />
    </svg>
  )
}

// Current time, ticking every second, for "not updated for n s"
function useSecondClock() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}
