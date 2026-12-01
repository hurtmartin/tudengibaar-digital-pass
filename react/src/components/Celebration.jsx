import { useEffect, useRef, useState } from 'react'
import { TOAST_MS } from '../constants.js'
import { useExit } from '../hooks/useExit.js'
import Ufo from './Ufo.jsx'

// Toasts stack top-down as messages are added; TOAST_MS after the last one joined, the whole stack slides back
// up and then goes. A message joining mid-exit cancels it (the exit belongs to the count it started at).
// Messages are only ever appended, so index keys keep the earlier toasts from re-animating.
// A tap on any toast (its small × says so) starts that exit at once, so it never sits over the header for long.
export function Toast({ messages, onDone, closeLabel }) {
  const count = messages.length
  const [leftAt, setLeftAt] = useState(null)
  const leaving = leftAt === count
  useEffect(() => {
    const timer = setTimeout(() => setLeftAt(count), TOAST_MS)
    return () => clearTimeout(timer)
  }, [count])

  return (
    <div
      role="status"
      onAnimationEnd={(e) => leaving && e.target === e.currentTarget && onDone()}
      className={`${leaving ? 'animate-toast-out' : ''} pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))]`}
    >
      {messages.map((message, i) => (
        <button
          key={i}
          type="button"
          onClick={() => setLeftAt(count)}
          className="animate-toast-in glow-neon pointer-events-auto flex cursor-pointer items-center gap-3 rounded-2xl bg-surface py-3 pr-3 pl-5 text-center text-base font-extrabold tracking-wide text-neon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon"
        >
          {message}
          <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
          <span className="sr-only">{closeLabel}</span>
        </button>
      ))}
    </div>
  )
}

// Full-screen takeover: the full bingo card and the finished planet chase
export function FullCelebration({ title, text, closeLabel, onClose: onClosed }) {
  const buttonRef = useRef(null)
  // Fades out first, then unmounts (onClosed)
  const { closing, close: onClose, onAnimationEnd } = useExit(onClosed)

  useEffect(() => {
    buttonRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="full-title"
      onAnimationEnd={onAnimationEnd}
      className={`${closing ? 'animate-fade-out pointer-events-none' : 'animate-fade-in-slow'} fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-space/95 px-6 text-center backdrop-blur`}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => (
          <span
            key={i}
            className="animate-twinkle absolute size-1.5 rounded-full bg-neon"
            style={{ left: `${(i * 41) % 100}%`, top: `${(i * 67) % 100}%`, animationDelay: `${(i % 6) * 0.3}s` }}
          />
        ))}
      </div>

      <Ufo className="animate-float relative w-44 drop-shadow-[0_0_24px_rgba(52,200,108,0.7)]" />
      <h2 id="full-title" className="text-glow relative text-5xl font-black tracking-wider text-neon">
        {title}
      </h2>
      <p className="relative max-w-xs text-lg font-semibold leading-relaxed text-ink">{text}</p>
      <button
        ref={buttonRef}
        type="button"
        onClick={onClose}
        className="relative h-13 rounded-xl bg-neon px-8 text-base font-extrabold uppercase tracking-wider text-space transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon"
      >
        {closeLabel}
      </button>
    </div>
  )
}
