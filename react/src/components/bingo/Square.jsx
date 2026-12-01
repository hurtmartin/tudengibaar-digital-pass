import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { SONG_PEEK_MS } from '../../constants.js'

// One song on the card. Shows the short title/artist when the song list has one, the full name otherwise.
// Tap marks it; holding it for SONG_PEEK_MS shows the full title and artist in a popup above the square
// instead (letting go closes it, and that press doesn't mark). Screen readers always get the full name.
export default function Square({ title, artist, shortTitle, shortArtist, marked, inWin, near, onToggle }) {
  // Top centre of the square (viewport px) while the full name shows; null otherwise
  const [peek, setPeek] = useState(null)
  const timer = useRef(null)
  const start = useRef(null) // where the press began, to cancel the hold on a drag
  const peeked = useRef(false) // this press showed the popup, so its click must not mark the square

  useEffect(() => () => clearTimeout(timer.current), [])

  function handleDown(e) {
    peeked.current = false
    start.current = { x: e.clientX, y: e.clientY }
    const square = e.currentTarget
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const box = square.getBoundingClientRect()
      peeked.current = true
      setPeek({ x: box.left + box.width / 2, y: box.top })
    }, SONG_PEEK_MS)
  }

  function handleMove(e) {
    if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) endPress()
  }

  function endPress() {
    clearTimeout(timer.current)
    start.current = null
    setPeek(null)
  }

  return (
    <button
      type="button"
      aria-label={`${title}, ${artist}`}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={endPress}
      onPointerLeave={endPress}
      onPointerCancel={endPress}
      // Holding would otherwise open the phone's context menu or select the text
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (peeked.current) {
          peeked.current = false
          return
        }
        // Short buzz as tap feedback; Android only, iOS has no vibrate
        navigator.vibrate?.(12)
        onToggle()
      }}
      aria-pressed={marked}
      className={`relative flex min-h-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-xl p-1 text-center select-none [-webkit-touch-callout:none] transition-[transform,background-color,box-shadow] duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon ${
        // Marked squares are filled, not crossed out, so the song stays readable
        marked
          ? `bg-neon-dim ${inWin ? 'glow-neon' : 'border border-neon/60'}`
          : 'border border-white/15 bg-surface-2/80 hover:border-white/30 hover:bg-surface-2'
      }`}
    >
      <span className="line-clamp-3 text-[clamp(0.7rem,3.8cqw,0.875rem)] leading-tight font-bold break-words text-ink">
        {shortTitle ?? title}
      </span>
      <span
        className={`max-w-full truncate text-[clamp(0.625rem,3cqw,0.75rem)] leading-tight font-medium ${
          marked ? 'text-ink' : 'text-muted'
        }`}
      >
        {shortArtist ?? artist}
      </span>
      {/* One tap from a win: a pulsing dashed outline points at the square */}
      {near && (
        <span
          className="animate-route-pulse pointer-events-none absolute inset-0 rounded-xl border-2 border-dashed border-neon"
          aria-hidden="true"
        />
      )}
      {peek && <SongPeek title={title} artist={artist} x={peek.x} y={peek.y} />}
    </button>
  )
}

// The full name above the held square. Rendered on <body> so the card's rounded, clipped squares don't cut it;
// kept 0.5rem inside the screen edges. Hidden from screen readers: the square's label already has the full name.
function SongPeek({ title, artist, x, y }) {
  const ref = useRef(null)
  // Centred over the square, then nudged (before paint) so its real width stays 8px inside the screen
  const [left, setLeft] = useState(x)
  useLayoutEffect(() => {
    const half = ref.current.offsetWidth / 2
    setLeft(Math.min(Math.max(x, half + 8), window.innerWidth - half - 8))
  }, [x])
  return createPortal(
    <div
      ref={ref}
      aria-hidden="true"
      className="animate-fade-in pointer-events-none fixed z-50 w-max max-w-[min(16rem,calc(100vw-1rem))] -translate-x-1/2 -translate-y-full rounded-xl border border-neon/50 bg-surface px-3 py-2 text-center shadow-[0_12px_32px_-8px_rgba(0,0,0,0.9)]"
      style={{ left, top: y - 8 }}
    >
      <p className="text-sm leading-snug font-extrabold text-ink">{title}</p>
      <p className="text-xs leading-snug font-semibold text-muted">{artist}</p>
    </div>,
    document.body,
  )
}
