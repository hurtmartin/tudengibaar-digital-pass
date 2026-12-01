import { useEffect, useState } from 'react'
import { ADMIN_STALE_MS } from '../../constants.js'

// Pinned to the top of the admin page, so the voting state is always in view (its buttons are on the Sündmused tab).
// Also says when the numbers were last refreshed, and warns once refreshes have been failing for a while.
export default function StatusBar({ t, state, totalVotes, updated, pollError, onRetry }) {
  const now = useSecondClock()
  const staleSeconds = updated ? Math.floor((now - updated.getTime()) / 1000) : 0
  const stale = updated !== null && now - updated.getTime() > ADMIN_STALE_MS

  return (
    <section
      aria-label={t.tabVoting}
      className="sticky top-2 z-30 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-white/10 bg-surface/95 p-3 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.9)] backdrop-blur-sm sm:p-4"
    >
      <StateBadge t={t} state={state} />

      <div className="flex min-w-0 flex-1 flex-col text-sm">
        <span className="font-extrabold text-ink tabular-nums">{t.totalVotes(totalVotes)}</span>
        {stale ? (
          // No live region: the seconds tick, and a screen reader would read every tick
          <span className="flex flex-wrap items-center gap-x-2 font-semibold text-danger tabular-nums">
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
          </span>
        ) : (
          <span className="text-muted tabular-nums">{updated && t.updatedAt(updated.toTimeString().slice(0, 8))}</span>
        )}
      </div>
    </section>
  )
}

// State as icon + word, never colour alone: grey ring (closed), pulsing green dot (open), lock (locked),
// trophy on solid green (published)
export function StateBadge({ t, state }) {
  const style = {
    closed: 'border-white/30 text-muted',
    open: 'border-neon text-neon glow-neon',
    locked: 'border-danger text-danger',
    published: 'border-neon bg-neon text-space',
  }[state]
  return (
    <span
      aria-live="polite"
      className={`flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-lg font-black tracking-widest uppercase ${style}`}
    >
      {state === 'open' && <span className="animate-route-pulse size-2.5 rounded-full bg-neon" aria-hidden="true" />}
      {state === 'closed' && <span className="size-2.5 rounded-full border-2 border-current" aria-hidden="true" />}
      {state === 'locked' && (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      )}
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
