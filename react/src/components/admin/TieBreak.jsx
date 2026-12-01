import { useState } from 'react'
import { clearTiebreak, setTiebreak } from '../../lib/api.js'

// Ties that reach the podium (from the server's `ties`), settled by hand, e.g. rock-paper-scissors on stage.
// Tapping a contestant puts them next in their group's finishing order and saves it at once; the untapped rest
// share the next place. "Alusta otsast" drops every group's order. Shown only once votes are final.
export default function TieBreak({ t, ties, tiebreak, rows, act }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const row = (n) => rows.find((r) => r.number === n)
  const position = new Map(tiebreak.map((tb) => [tb.number, tb.position]))

  async function run(call) {
    setBusy(true)
    const result = await act(call)
    setBusy(false)
    setError(result.ok ? null : (t.adminErrors[result.code] ?? t.adminErrorFallback))
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border-2 border-neon/50 bg-surface/85 p-4 lg:col-span-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-extrabold text-ink">{t.tiebreakTitle}</h2>
        {tiebreak.length > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(clearTiebreak)}
            className="min-h-11 cursor-pointer px-2 text-sm font-semibold text-muted underline-offset-4 hover:underline disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-neon"
          >
            {t.tiebreakClear}
          </button>
        )}
      </div>
      <p className="text-xs text-muted">{t.tiebreakHint}</p>

      {ties.map((group) => {
        // Tapped ones in tap order; the group starts at the best place any of them holds
        const tapped = group.filter((n) => position.has(n)).sort((a, b) => position.get(a) - position.get(b))
        const place = Math.min(...group.map((n) => row(n)?.place ?? Infinity))
        return (
          <div key={group.join('-')} className="flex flex-col gap-1">
            <h3 className="text-sm font-bold text-muted">{t.tiebreakGroup(place)}</h3>
            <ul className="flex flex-col gap-1">
              {group.map((n) => {
                const at = tapped.indexOf(n) + 1 // 0 = not tapped yet
                return (
                  <li key={n}>
                    <button
                      type="button"
                      disabled={busy || at > 0}
                      aria-label={at > 0 ? undefined : t.tiebreakPick(n)}
                      onClick={() => run(() => setTiebreak([...tapped, n]))}
                      className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors disabled:cursor-default focus-visible:outline-2 focus-visible:outline-neon ${
                        at > 0 ? 'bg-neon/15 text-neon' : 'bg-space/60 text-ink hover:bg-space'
                      }`}
                    >
                      <span
                        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-black tabular-nums ${
                          at > 0 ? 'bg-neon text-space' : 'border-2 border-dashed border-white/25'
                        }`}
                      >
                        {at > 0 && place + at - 1}
                      </span>
                      <span className="w-8 shrink-0 font-extrabold tabular-nums">#{n}</span>
                      <span className="min-w-0 flex-1 break-words">{row(n)?.description}</span>
                      <span className="shrink-0 font-black tabular-nums">{row(n)?.votes}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}

      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </section>
  )
}
