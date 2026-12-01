import { useEffect, useId, useRef, useState } from 'react'
import { updateContender } from '../../lib/api.js'
import { buttonClass, inputClass, MAX_DESCRIPTION } from './ContenderEditor.jsx'

// Popup for changing one contestant's description. The number can't change: votes point at it.
// A native modal <dialog>: Esc, the focus trap and the dimmed backdrop come with it.
export default function ContenderEditDialog({ t, contender, act, onClose }) {
  const dialogRef = useRef(null)
  const [description, setDescription] = useState(contender.description)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const inputId = useId()
  const titleId = useId()
  const length = [...description.trim()].length
  const unchanged = description.trim() === contender.description

  useEffect(() => {
    dialogRef.current.showModal()
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    const result = await act(() => updateContender(contender.number, description))
    setBusy(false)
    if (result.ok) dialogRef.current.close()
    else setError(t.adminErrors[result.code] ?? t.adminErrorFallback)
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={titleId}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl bg-surface p-5 text-ink backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <h2 id={titleId} className="text-lg font-extrabold">
          {t.editContender(contender.number)}
        </h2>
        <label htmlFor={inputId} className="flex justify-between text-xs font-bold text-muted">
          {t.description}
          <span className={`tabular-nums ${length > MAX_DESCRIPTION ? 'text-danger' : ''}`}>
            {length}/{MAX_DESCRIPTION}
          </span>
        </label>
        <input
          id={inputId}
          type="text"
          autoFocus
          maxLength={MAX_DESCRIPTION}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value)
            setError(null)
          }}
          className={`${inputClass} w-full`}
        />
        <p role="alert" className="min-h-5 text-sm font-semibold text-danger">
          {error}
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current.close()}
            className="h-12 cursor-pointer rounded-xl border-2 border-white/15 px-5 font-extrabold tracking-wider text-muted uppercase transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon"
          >
            {t.cancel}
          </button>
          <button type="submit" disabled={busy || unchanged || length === 0} aria-busy={busy} className={buttonClass}>
            {busy ? t.saving : t.save}
          </button>
        </div>
      </form>
    </dialog>
  )
}
