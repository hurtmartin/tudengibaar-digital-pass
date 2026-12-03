import { useId, useState } from 'react'
import { WINNER_DESCRIPTION_MAX, WINNER_NAME_MAX } from '../../constants.js'
import { deleteWinner, setContestState, setWinner } from '../../lib/api.js'
import TwoTapButton, { PRIMARY, SECONDARY } from './TwoTapButton.jsx'

export default function WinnersEditor({ t, winners, state, act }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const published = state === 'published'
  const complete = winners.length === 3

  async function handlePress() {
    setBusy(true)
    const result = await act(() => setContestState(published ? 'closed' : 'published'))
    setBusy(false)
    setError(result.ok ? null : (t.adminErrors[result.code] ?? t.adminErrorFallback))
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <h3 className="text-sm font-extrabold tracking-wide text-muted uppercase">{t.contestWinners}</h3>
      {[1, 2, 3].map((place) => {
        const saved = winners.find((w) => w.place === place)
        // Keyed by what's saved: a save (here or by another admin) refills the boxes, typing doesn't reset them
        return (
          <WinnerRow
            key={`${place}-${saved?.name}-${saved?.description}`}
            t={t}
            place={place}
            saved={saved}
            published={published}
            act={act}
          />
        )
      })}
      <div className="flex flex-col gap-1">
        {/* Keyed by the state, so a change from elsewhere (another admin) disarms it */}
        <TwoTapButton
          key={state}
          label={published ? t.unpublishResults : t.publishResults}
          armedLabel={t.lockConfirm}
          busyLabel={t.saving}
          busy={busy}
          disabled={!published && !complete}
          onPress={handlePress}
          idleClass={published ? SECONDARY : PRIMARY}
          armedClass="bg-danger text-space"
          className="h-12 w-full px-5 sm:w-auto sm:min-w-60 sm:self-start"
        />
        {!published && !complete && <p className="text-sm text-muted">{t.winnersIncomplete}</p>}
        {error && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

function WinnerRow({ t, place, saved, published, act }) {
  const [name, setName] = useState(saved?.name ?? '')
  const [description, setDescription] = useState(saved?.description ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const id = useId()
  const changed = name.trim() !== (saved?.name ?? '') || description.trim() !== (saved?.description ?? '')
  const canSave = changed && name.trim() !== '' && !busy

  async function run(call) {
    setBusy(true)
    const result = await act(call)
    setBusy(false)
    setError(result.ok ? null : (t.adminErrors[result.code] ?? t.adminErrorFallback))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (canSave) run(() => setWinner(place, name.trim(), description.trim()))
  }

  const input =
    'h-11 min-w-0 rounded-xl border-2 border-white/15 bg-space px-3 text-ink outline-none transition-colors focus:border-neon'
  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1">
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={`${id}-name`} className="flex min-w-40 flex-[2] flex-col gap-1 text-xs font-bold text-muted">
          {t.winnerPlace(place)}
          <input
            id={`${id}-name`}
            value={name}
            maxLength={WINNER_NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
            className={input}
          />
        </label>
        <label htmlFor={`${id}-description`} className="flex min-w-32 flex-1 flex-col gap-1 text-xs font-bold text-muted">
          <span className="flex justify-between gap-2">
            {t.description}
            <span className="tabular-nums">{`${description.length}/${WINNER_DESCRIPTION_MAX}`}</span>
          </span>
          <input
            id={`${id}-description`}
            value={description}
            maxLength={WINNER_DESCRIPTION_MAX}
            onChange={(e) => setDescription(e.target.value)}
            autoComplete="off"
            className={input}
          />
        </label>
        <button
          type="submit"
          disabled={!canSave}
          aria-busy={busy}
          className="h-11 cursor-pointer rounded-xl bg-neon px-4 text-sm font-extrabold tracking-wider text-space uppercase transition-opacity disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon"
        >
          {busy ? t.saving : t.save}
        </button>
        {saved && !published && (
          <button
            type="button"
            onClick={() => run(() => deleteWinner(place))}
            disabled={busy}
            aria-label={t.deleteWinner(place)}
            className="flex size-11 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-wait disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-neon"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </form>
  )
}
