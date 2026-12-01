import { useState } from 'react'
import { setContestState } from '../../lib/api.js'
import TwoTapButton from './TwoTapButton.jsx'

// The moves allowed from each state (same rules as the server's contestState.js). Locked has two: reopen and publish.
const NEXT = { closed: ['open'], open: ['locked'], locked: ['open', 'published'], published: ['locked'] }

// The voting buttons (Sündmused tab): the allowed next steps from `state`. Locking ends the contest event on phones.
// `unresolved`: a podium place is still a tie, so Publish warns on its confirm tap
export default function ContestStateButtons({ t, state, unresolved, act }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handlePress(next) {
    setBusy(true)
    const result = await act(() => setContestState(next))
    setBusy(false)
    setError(result.ok ? null : (t.adminErrors[result.code] ?? t.adminErrorFallback))
  }

  return (
    <>
      <div className="flex w-full gap-2 sm:w-auto">
        {NEXT[state].map((next) => {
          const button = buttonFor(t, state, next, unresolved)
          return (
            <TwoTapButton
              key={`${state}-${next}`}
              confirm={button.confirm ?? false}
              label={button.label}
              armedLabel={button.armedLabel ?? t.lockConfirm}
              busyLabel={t.saving}
              busy={busy}
              onPress={() => handlePress(next)}
              idleClass={button.idleClass}
              armedClass="bg-danger text-space"
              className={`h-12 flex-1 px-5 ${NEXT[state].length > 1 ? 'sm:min-w-44' : 'sm:min-w-60'}`}
            />
          )
        })}
      </div>
      {error && (
        <p role="alert" className="w-full text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </>
  )
}

export const PRIMARY = 'bg-neon text-space hover:brightness-110'
export const SECONDARY = 'border-2 border-white/25 text-ink hover:border-white/50'
export const DANGER = 'border-2 border-danger text-danger hover:bg-danger/10'

// Label and look of the button that moves `state` → `next`. Lock, publish and unpublish need a second tap.
function buttonFor(t, state, next, unresolved) {
  if (next === 'open') return { label: state === 'locked' ? t.reopenVoting : t.openVoting, idleClass: state === 'locked' ? SECONDARY : PRIMARY }
  if (next === 'published') return { confirm: true, label: t.publishResults, armedLabel: unresolved ? t.publishTieConfirm : null, idleClass: PRIMARY }
  if (state === 'published') return { confirm: true, label: t.unpublishResults, idleClass: SECONDARY }
  return { confirm: true, label: t.lockVoting, idleClass: DANGER }
}
