import { useCallback, useState } from 'react'
import { ADMIN_UNDO_MS } from '../../constants.js'
import { addContender, deleteContender } from '../../lib/api.js'
import UndoBar from '../UndoBar.jsx'
import ContenderEditDialog from './ContenderEditDialog.jsx'
import TwoTapButton from './TwoTapButton.jsx'

const iconButtonClass =
  'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors focus-visible:outline-2 focus-visible:outline-neon'

// All contestants by number, each with an edit popup and a delete. Without votes the delete happens at once and
// an undo bar brings the contestant back (same number and description) for ADMIN_UNDO_MS. With votes it takes a
// second tap and deletes those votes too, with no undo; those guests can vote again.
export default function ContenderList({ t, rows, act }) {
  const [undo, setUndo] = useState(null) // { number, description } of the contestant just deleted
  const [editing, setEditing] = useState(null) // the contestant whose description is being edited
  const [error, setError] = useState(null)
  const closeUndo = useCallback(() => setUndo(null), [])
  const sorted = [...rows].sort((a, b) => a.number - b.number)
  const errorText = (number, code) => `#${number}: ${t.adminErrors[code] ?? t.adminErrorFallback}`

  async function handleDelete({ number, description, votes }) {
    setError(null)
    const result = await act(() => deleteContender(number, { withVotes: votes > 0 }))
    if (!result.ok) setError(errorText(number, result.code))
    else if (votes === 0) setUndo({ number, description }) // deleted votes can't come back, so no undo for those
  }

  async function handleUndo() {
    const { number, description } = undo
    setUndo(null)
    const result = await act(() => addContender(number, description))
    if (!result.ok) setError(errorText(number, result.code))
  }

  return (
    <section className="flex flex-col gap-2 rounded-2xl bg-surface/85 p-4">
      <h2 className="flex items-baseline justify-between gap-2 text-lg font-extrabold text-ink">
        {t.tabContenders}
        <span className="text-xs font-semibold text-muted tabular-nums">{t.contenderCount(rows.length)}</span>
      </h2>

      {sorted.length === 0 ? (
        <p className="py-2 text-sm text-muted">{t.noContenders}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-white/5">
          {sorted.map((r) => (
            <li key={r.number} className="flex min-h-12 items-center gap-3 text-sm">
              <span className="w-10 shrink-0 font-extrabold text-ink tabular-nums">#{r.number}</span>
              <span className="min-w-0 flex-1 break-words text-ink">{r.description}</span>
              <span className="shrink-0 text-xs text-muted tabular-nums">{t.voteCount(r.votes)}</span>
              <button
                type="button"
                onClick={() => setEditing(r)}
                aria-label={t.editContender(r.number)}
                className={`${iconButtonClass} hover:bg-white/5 hover:text-ink`}
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
                </svg>
              </button>
              {r.votes === 0 ? (
                <button
                  type="button"
                  onClick={() => handleDelete(r)}
                  aria-label={t.deleteContender(r.number)}
                  className={`${iconButtonClass} hover:bg-danger/10 hover:text-danger`}
                >
                  <CrossIcon />
                </button>
              ) : (
                // Deleting votes can't be undone, so it asks for a second tap first
                <TwoTapButton
                  label={
                    <>
                      <CrossIcon />
                      <span className="sr-only">{t.deleteContender(r.number)}</span>
                    </>
                  }
                  // Armed: the same ✕, filled red; the draining bar shows how long the second tap counts
                  armedLabel={
                    <>
                      <CrossIcon />
                      <span className="sr-only">{t.deleteWithVotesConfirm(r.votes)}</span>
                    </>
                  }
                  onPress={() => handleDelete(r)}
                  idleClass="text-muted hover:bg-danger/10 hover:text-danger"
                  armedClass="bg-danger text-space"
                  className="flex h-11 min-w-11 shrink-0 items-center justify-center"
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      {editing && <ContenderEditDialog t={t} contender={editing} act={act} onClose={() => setEditing(null)} />}

      {undo && (
        <UndoBar
          key={undo.number}
          message={t.contenderDeleted(undo.number)}
          undoLabel={t.undo}
          onUndo={handleUndo}
          onDone={closeUndo}
          ms={ADMIN_UNDO_MS}
        />
      )}
    </section>
  )
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}
