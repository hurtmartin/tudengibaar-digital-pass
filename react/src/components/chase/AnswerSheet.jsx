import { useEffect, useId, useRef, useState } from 'react'
import { useBackToClose } from '../../hooks/useBackToClose.js'
import { useExit } from '../../hooks/useExit.js'

// Bottom sheet for answering the `next` planet's riddle
export default function AnswerSheet({ number, total, t, onSubmit, onClose: onClosed }) {
  // Every way of closing goes through `onClose`, so the phone's Back closes the sheet too.
  // It slides down first and unmounts (onClosed) when that animation ends.
  const { closing, close, onAnimationEnd } = useExit(onClosed)
  const onClose = useBackToClose(true, close)
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)
  // Planet 1's text is its question, never hidden; later planets' hints start blurred
  const [hintShown, setHintShown] = useState(false)
  const hintHidden = number !== 1 && !hintShown
  const inputRef = useRef(null)
  const titleId = useId()
  const inputId = useId()
  const errorId = useId()

  // Esc closes, background scroll locked, focus returns to the planet on close
  useEffect(() => {
    const previouslyFocused = document.activeElement
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    inputRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [onClose])

  function fail(message) {
    setError(message)
    setShakeKey((k) => k + 1)
    inputRef.current?.select()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (checking) return
    if (!answer.trim()) return fail(t.emptyAnswer)
    setChecking(true)
    let ok
    try {
      ok = await onSubmit(answer)
    } catch {
      // Checking needs Web Crypto, which browsers only give to HTTPS pages (and localhost).
      // Never leave the button stuck on "checking": say so and let them try again.
      ok = null
    }
    setChecking(false)
    if (ok) onClose()
    else fail(ok === null ? t.checkFailed : t.wrongAnswer)
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center">
      <div
        className={`absolute inset-0 bg-black/70 backdrop-blur-sm ${closing ? 'animate-fade-out pointer-events-none' : 'animate-fade-in'}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onAnimationEnd={onAnimationEnd}
        className={`${closing ? 'animate-sheet-out' : 'animate-sheet-in'} relative w-full max-w-md rounded-t-3xl border-t border-x border-neon/40 bg-surface px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_-10px_rgba(52,200,108,0.35)]`}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-2xl font-extrabold text-ink">
            {t.planetOf(number, total)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-neon"
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {/* Planet 1 asks its riddle right here; every later one only hints where the planet and its riddle are */}
        <p className="mt-2 text-xs font-bold tracking-wider text-neon uppercase">
          {number === 1 ? t.planetQuestion : t.planetHint}
        </p>
        {/* A hint starts as blurred text with an eye after it; tapping either shows the hint for this opening */}
        {hintHidden ? (
          <button
            type="button"
            onClick={() => setHintShown(true)}
            aria-label={t.showHint}
            className="relative mt-1 block max-w-full rounded-lg text-left text-base leading-relaxed before:absolute before:-inset-x-1 before:-inset-y-2 focus-visible:outline-2 focus-visible:outline-neon"
          >
            {/* Same text, same line height as the shown hint, so the sheet keeps its size; the ::before only
                widens the tap area, outside the layout */}
            <span aria-hidden="true" className="text-ink/90 blur-[5px] select-none">
              {t.planetHints[number - 1]}
            </span>
            <svg viewBox="0 0 24 24" className="ml-2 inline-block size-5 align-[-0.25em] text-neon" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        ) : (
          <p className="mt-1 text-base leading-relaxed text-ink/90">{t.planetHints[number - 1]}</p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3" noValidate>
          <label htmlFor={inputId} className="text-sm font-bold text-ink">
            {t.answerLabel}
          </label>
          <div key={shakeKey} className={shakeKey ? 'animate-shake' : ''}>
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value)
                if (error) setError('')
              }}
              placeholder={t.answerPlaceholder}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              className={`h-13 w-full rounded-xl border-2 bg-space px-4 text-base font-semibold text-ink placeholder:text-white/35 outline-none transition-colors focus:border-neon ${
                error ? 'border-danger' : 'border-white/15'
              }`}
            />
          </div>
          <p id={errorId} role="alert" className="min-h-5 text-sm font-semibold text-danger">
            {error}
          </p>
          <button
            type="submit"
            disabled={checking}
            className="h-13 rounded-xl bg-neon text-base font-extrabold uppercase tracking-wider text-space transition-[transform,opacity] duration-150 active:scale-[0.98] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon"
          >
            {checking ? t.checking : t.submit}
          </button>
        </form>
      </div>
    </div>
  )
}
