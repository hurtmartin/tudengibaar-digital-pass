import { useState } from 'react'
import { EVENTS } from '../../data/events.js'
import { setEventEnded } from '../../lib/api.js'
import ContestStateButtons, { DANGER, SECONDARY } from './ContestStateButtons.jsx'
import { StateBadge } from './StatusBar.jsx'
import TwoTapButton from './TwoTapButton.jsx'

// Sündmused tab: the night's events in order. Bingo and Longeropong end by hand (phones then move on to the next
// event); the contest ends when voting is locked, so its row has the voting buttons.
export default function EventsPanel({ t, endedEvents, contestState, unresolved, act }) {
  return (
    <section aria-label={t.tabEvents} className="flex flex-col gap-3">
      {['bingo', 'longeropong'].map((key) => (
        <EventRow key={key} t={t} eventKey={key} ended={endedEvents.includes(key)} act={act} />
      ))}
      <Row t={t} eventKey="contest" status={<StateBadge t={t} state={contestState} />}>
        <ContestStateButtons t={t} state={contestState} unresolved={unresolved} act={act} />
      </Row>
    </section>
  )
}

function EventRow({ t, eventKey, ended, act }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handlePress() {
    setBusy(true)
    const result = await act(() => setEventEnded(eventKey, !ended))
    setBusy(false)
    setError(result.ok ? null : (t.adminErrors[result.code] ?? t.adminErrorFallback))
  }

  const status = (
    <span
      className={`rounded-full border-2 px-3 py-1 text-sm font-black tracking-widest uppercase ${
        ended ? 'border-white/30 text-muted' : 'border-neon text-neon'
      }`}
    >
      {ended ? t.eventEnded : t.eventNotEnded}
    </span>
  )

  return (
    <Row t={t} eventKey={eventKey} status={status}>
      <div className="flex w-full sm:w-auto">
        {/* Keyed by the state, so a change from elsewhere (another admin) disarms it. Ending takes two taps. */}
        <TwoTapButton
          key={String(ended)}
          confirm={!ended}
          label={ended ? t.reopenVoting : t.endEvent}
          armedLabel={t.lockConfirm}
          busyLabel={t.saving}
          busy={busy}
          onPress={handlePress}
          idleClass={ended ? SECONDARY : DANGER}
          armedClass="bg-danger text-space"
          className="h-12 flex-1 px-5 sm:min-w-60"
        />
      </div>
      {error && (
        <p role="alert" className="w-full text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </Row>
  )
}

// One event: name, start time and floor, its status, then its buttons
function Row({ t, eventKey, status, children }) {
  const event = EVENTS[eventKey]
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-white/10 bg-surface/85 p-3 sm:p-4">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="font-extrabold tracking-wide text-ink uppercase">{t[`${eventKey}Event`]}</span>
        <span className="text-sm text-muted tabular-nums">{`${event.time} · ${t.floor(event.floor)}`}</span>
      </div>
      {status}
      {children}
    </div>
  )
}
