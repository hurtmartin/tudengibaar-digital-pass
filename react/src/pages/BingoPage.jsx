import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router'
import BingoGrid from '../components/bingo/BingoGrid.jsx'
import { FullCelebration, Toast } from '../components/Celebration.jsx'
import { BINGO_CLAIM_HOLD_MS, BINGO_MARKED_NAME_MS, BINGO_RESET_CONFIRM_MS, BINGO_UNDO_MS } from '../constants.js'
import HowTo from '../components/bingo/HowTo.jsx'
import UndoBar from '../components/UndoBar.jsx'
import HoldButton from '../components/bingo/HoldButton.jsx'
import { useBingo } from '../hooks/useBingo.js'
import { glideIntoViewOnOpen } from '../lib/glide.js'

// One toast per win being celebrated; the full card has its own takeover instead
function toastsFor(t, celebration) {
  if (celebration.includes('full')) return []
  return celebration.map((kind) => (kind === 'corners' ? t.cornersToast : t.diagToast))
}

export default function BingoPage() {
  const { t } = useOutletContext()
  const { cells, marked, toggle, winCells, near, claimable, claim, celebration, dismissCelebration, reset, canUndoReset, undoReset, dismissUndo } =
    useBingo()
  const toasts = toastsFor(t, celebration)

  // On a screen too short for the card at its minimum size, glide down to it on open (like the chase)
  const cardRef = useRef(null)
  useEffect(() => glideIntoViewOnOpen(cardRef.current), [])

  // The song just marked, shown by its full name above the card for BINGO_MARKED_NAME_MS (`at` restarts it on
  // every mark, even of the same song)
  const [justMarked, setJustMarked] = useState(null)
  useEffect(() => {
    if (!justMarked) return
    const timer = setTimeout(() => setJustMarked(null), BINGO_MARKED_NAME_MS)
    return () => clearTimeout(timer)
  }, [justMarked])
  function handleToggle(index) {
    setJustMarked(marked.has(index) ? null : { song: cells[index], at: Date.now() })
    toggle(index)
  }

  return (
    <>
      <HowTo t={t} />
      <StatusLine t={t} claimable={claimable} onClaim={claim} started={marked.size > 0} justMarked={justMarked} />

      {/* The card fills what's left of the screen above the footer, but never shrinks below squares of
          BINGO_MIN_SQUARE_PX (70px → card 19.625rem: 4 squares + 3 gaps of 6px + 8px padding each side).
          min-h keeps room for that card plus the reset row; on a short screen the page then scrolls. */}
      <section className="mt-3 flex min-h-[23.125rem] flex-1 items-center justify-center [container-type:size]">
        {/* Square card sized to whichever is smaller: the width, or the height minus the reset row (2.75rem + gap),
            but at least the minimum card (or the full width, on a phone too narrow for it) */}
        <div ref={cardRef} className="flex w-[max(min(19.625rem,100cqw),min(100cqw,calc(100cqh-3.5rem)))] flex-col gap-3">
          <BingoGrid
            cells={cells}
            marked={marked}
            winCells={winCells}
            near={near}
            celebration={celebration}
            onToggle={handleToggle}
          />
          <ResetButton t={t} onReset={reset} />
        </div>
      </section>

      {toasts.length > 0 && <Toast messages={toasts} onDone={dismissCelebration} closeLabel={t.close} />}
      {celebration.includes('full') && (
        <FullCelebration title={t.fullTitle} text={t.fullText} closeLabel={t.fullClose} onClose={dismissCelebration} />
      )}
      {canUndoReset && <UndoBar message={t.resetDone} undoLabel={t.undo} onUndo={undoReset} onDone={dismissUndo} ms={BINGO_UNDO_MS} />}
    </>
  )
}

// One fixed-height line above the card, so the card never resizes: how to start on a fresh card,
// where to go while an unclaimed win holds, empty otherwise.
// Right after a mark (no banner showing) it names the song marked, in full, as confirmation.
// The banner is also the admins' confirm button at the info desk: held down for 3 s, it goes away.
// It pops in when a win is had and fades out (claimed, or the line broken) before it unmounts
function StatusLine({ t, claimable, onClaim, started, justMarked }) {
  const [shown, setShown] = useState(claimable)
  // Each time a win appears counts as a new banner: a fresh confirm button, even if the old one was still fading
  const [wasClaimable, setWasClaimable] = useState(claimable)
  const [round, setRound] = useState(0)
  // Adjusting state while rendering: the banner mounts the moment a win appears
  if (claimable !== wasClaimable) {
    setWasClaimable(claimable)
    if (claimable) {
      setShown(true)
      setRound(round + 1)
    }
  }
  const leaving = shown && !claimable

  return (
    <div role="status" className="mt-2 flex h-9 shrink-0 items-center justify-center text-center">
      {shown ? (
        <div
          onAnimationEnd={(e) => leaving && e.target === e.currentTarget && setShown(false)}
          className={leaving ? 'animate-banner-out pointer-events-none' : 'animate-banner-in'}
        >
          <HoldButton
            key={round}
            label={t.bingoWinBanner}
            holdingLabel={t.bingoClaimConfirm}
            ms={BINGO_CLAIM_HOLD_MS}
            onHold={onClaim}
            idleClass="glow-neon bg-surface text-neon"
            holdingClass="bg-neon text-space"
            className="h-9 px-4 text-sm"
          />
        </div>
      ) : justMarked ? (
        <span key={justMarked.at} className="animate-fade-in line-clamp-2 text-[0.8125rem] leading-tight font-semibold text-ink">
          ✓ {justMarked.song.title} – {justMarked.song.artist}
        </span>
      ) : (
        !started && <span className="text-[0.8125rem] font-medium text-muted">{t.bingoStartHint}</span>
      )}
    </div>
  )
}

function ResetButton({ t, onReset }) {
  const [armed, setArmed] = useState(false)

  // A second tap soon after confirms the reset
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), BINGO_RESET_CONFIRM_MS)
    return () => clearTimeout(timer)
  }, [armed])

  return (
    <button
      type="button"
      onClick={() => {
        if (armed) {
          setArmed(false)
          onReset()
        } else {
          setArmed(true)
        }
      }}
      className={`mx-auto min-h-11 rounded-full px-3 text-xs font-semibold underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-neon ${
        armed ? 'text-danger' : 'text-muted'
      }`}
    >
      {armed ? t.resetConfirm : t.reset}
    </button>
  )
}
