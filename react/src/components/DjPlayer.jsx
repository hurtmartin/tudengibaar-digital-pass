import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { DJS, PARTY_DAY_STARTS } from '../data/djs.js'
import { EVENTS } from '../data/events.js'
import { ORGANISERS } from '../data/organisers.js'
import { SponsorLogos } from './Footer.jsx'
import { useBackToClose } from '../hooks/useBackToClose.js'
import { useExit } from '../hooks/useExit.js'
import { useNow } from '../hooks/useNow.js'
import { usePolling } from '../hooks/usePolling.js'
import { getEvents } from '../lib/api.js'
import { clockTime, nowPlaying } from '../lib/nowPlaying.js'
import { loadJSON, saveJSON } from '../lib/storage.js'
import SmallJoin from './SmallJoin.jsx'

// Mini player floating bottom-left on every page: who is playing and until when.
// Layering: above the page, footer and bottom bars (undo z-30, contest confirm z-20); under every sheet, popup and
// dim layer (z-40 and up) and the toasts and full-screen celebrations (z-50).
// Tapping ♪ or swiping it left docks it into the left edge, leaving a small ♪ tab there; tapping the tab brings it
// back (remembered per phone). When the party ends it comes out once, so the way out is seen. Tapping the DJ's name opens their info;
// tapping an event's name (bingo, the contest) opens its page, unless that page is already open.
export default function DjPlayer({ t }) {
  const now = useNow()
  const { pathname } = useLocation()
  // Which events the admins ended: asked on page open, when the tab is shown again, and every EVENTS_POLL_MS.
  // Without an answer the player follows the clock alone.
  const [server, setServer] = useState(null)
  usePolling(() => {
    getEvents().then(setServer, () => setServer(null))
  }, EVENTS_POLL_MS)
  const playing = nowPlaying(now, DJS, EVENTS, PARTY_DAY_STARTS, server)
  // Grey while nothing has started yet: before the party day, and on it until the first event or set
  const idle = playing.kind === 'before' || playing.kind === 'soon'
  // The ♪ is grey too once every set is over: no music playing either way
  const silent = idle || playing.kind === 'over'
  const [collapsed, setCollapsed] = useState(() => loadJSON('player', null)?.collapsed ?? false)
  // Whether the "party over" unfold already happened on this phone: it happens once, folding again sticks
  const [overShown, setOverShown] = useState(() => loadJSON('player', null)?.overShown ?? false)
  if (playing.kind === 'over' && !overShown) {
    // Adjusting state while rendering (React's pattern for state that follows other values): no flash of the folded player
    setOverShown(true)
    setCollapsed(false)
  }
  useEffect(() => saveJSON('player', { collapsed, overShown }), [collapsed, overShown])
  const [infoDj, setInfoDj] = useState(null)
  const closeInfo = useCallback(() => setInfoDj(null), [setInfoDj])
  const [leaveOpen, setLeaveOpen] = useState(false)
  const closeLeave = useCallback(() => setLeaveOpen(false), [setLeaveOpen])

  // Dragging follows the finger both ways: the open player left into the edge, the tab right out of it. Let go
  // past SWIPE_PX and it docks or opens, else it springs back. A drag never also counts as a tap (name, tab)
  const rowRef = useRef(null)
  const tabRef = useRef(null)
  const swipe = useRef(null)
  const swiped = useRef(false)
  const [drag, setDrag] = useState(null) // the row's offset in px (0 open, negative towards docked) while dragged
  function swipeStart(e) {
    swipe.current = { x: e.clientX, y: e.clientY, dx: 0 }
    swiped.current = false
  }
  function swipeMove(e) {
    const s = swipe.current
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (!swiped.current) {
      // Not a sideways drag (yet): leave the tap or the page scroll alone
      if (Math.abs(dx) < DRAG_START_PX || Math.abs(dx) < Math.abs(dy)) return
      swiped.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
      s.docked = tabRef.current.offsetWidth - rowRef.current.offsetWidth
      s.from = collapsed ? s.docked : 0
    }
    s.dx = dx
    setDrag(Math.max(s.docked, Math.min(0, s.from + dx)))
  }
  function swipeEnd() {
    const dx = swipe.current?.dx ?? 0
    if (swiped.current) {
      if (!collapsed && dx < -SWIPE_PX) setCollapsed(true)
      if (collapsed && dx > SWIPE_PX) setCollapsed(false)
    }
    swipe.current = null
    setDrag(null)
  }
  function swallowSwipeClick(e) {
    if (!swiped.current) return
    swiped.current = false
    e.preventDefault()
    e.stopPropagation()
  }

  // The DJ whose name can be tapped: the one on now, or the next one up
  const dj = playing.kind === 'dj' ? playing.dj : playing.nextDj
  const [title, detail] = {
    dj: () => [playing.dj.name, t.djUntil(clockTime(playing.dj.endsAt))],
    event: () => [t[`${playing.eventKey}Event`], t.djNext(playing.nextDj.name, clockTime(playing.nextDj.startsAt))],
    next: () => [playing.nextDj.name, t.djStarts(clockTime(playing.nextDj.startsAt))],
    over: () => [t.partyOverTitle, null],
    before: () => [t.partyNotStarted, null],
    soon: () => [t[`${playing.eventKey}Event`], t.djStarts(clockTime(EVENTS[playing.eventKey].startsAt))],
  }[playing.kind]()
  // The page of the event in the title, when it has one and it isn't the page already open
  const eventPath = playing.eventKey ? EVENTS[playing.eventKey].path : undefined
  const eventLink = eventPath && eventPath !== pathname ? eventPath : null
  const nameClass = 'truncate text-left text-sm leading-tight font-extrabold underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-neon'

  return (
    <>
      {/* The row itself lets taps through to the page (pointer-events-none), so the hidden tab's spot doesn't
          catch them while open; the panel and the docked tab take them, and their drags bubble up to the row.
          A panel pulled out of the left edge: flush with it, no left border. Docked, the whole row slides off the
          edge except the handle on its right end, which stays as a tab there (like a phone's edge panel).
          Open, the handle is hidden and out of reach. */}
      <div
        ref={rowRef}
        onPointerDown={swipeStart}
        onPointerMove={swipeMove}
        onPointerUp={swipeEnd}
        onPointerCancel={swipeEnd}
        onClickCapture={swallowSwipeClick}
        className={`fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-0 z-[35] pointer-events-none flex touch-pan-y items-center ${
          drag === null ? 'transition-transform duration-300 ease-out-soft' : ''
        }`}
        style={{
          transform:
            drag !== null ? `translateX(${drag}px)` : collapsed ? `translateX(calc(-100% + ${HANDLE_WIDTH}))` : 'none',
        }}
      >
        <div
          inert={collapsed}
          className="pointer-events-auto flex max-w-[calc(100vw-0.75rem)] items-center rounded-r-2xl border border-l-0 border-white/10 bg-surface/95 p-1.5 pl-[env(safe-area-inset-left)] shadow-[0_8px_30px_-6px_rgba(0,0,0,0.8)] backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label={t.djHide}
            className={`flex h-11 w-12 shrink-0 items-center justify-center rounded-r-xl transition-colors focus-visible:outline-2 focus-visible:outline-neon ${
              silent ? 'bg-white/10 text-muted hover:bg-white/15' : 'bg-neon/15 text-neon hover:bg-neon/25'
            }`}
          >
            <MusicNote className="size-5" />
          </button>
          <div className="min-w-0">
            <div className="flex w-max max-w-[min(16rem,calc(100vw-6rem))] flex-col px-3" aria-live="polite">
              {playing.kind === 'dj' || playing.kind === 'next' ? (
                <button type="button" onClick={() => setInfoDj(dj)} className={`${nameClass} text-ink`}>
                  <SmallJoin text={title} />
                </button>
              ) : eventLink ? (
                <Link to={eventLink} className={`${nameClass} ${idle ? 'text-muted' : 'text-ink'}`}>
                  {title}
                </Link>
              ) : (
                <span
                  className={`truncate text-sm leading-tight font-extrabold ${idle ? 'text-muted' : 'text-ink'}`}
                >
                  {title}
                </span>
              )}
              {detail && <span className="truncate text-xs text-muted tabular-nums">{detail}</span>}
              {/* After the last set: a small link to how to leave, opening a sheet */}
              {playing.kind === 'over' && (
                <button
                  type="button"
                  onClick={() => setLeaveOpen(true)}
                  className="truncate text-left text-xs font-bold text-neon underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-neon"
                >
                  {t.partyOverLeave}
                </button>
              )}
            </div>
          </div>
        </div>
        {/* The tab on the edge, its tap area reaching 44px out to the right */}
        <button
          ref={tabRef}
          type="button"
          inert={!collapsed}
          onClick={() => setCollapsed(false)}
          aria-label={t.djShow}
          className={`relative flex h-11 shrink-0 items-center justify-center rounded-r-lg border border-l-0 border-white/10 bg-surface/95 shadow-[0_8px_30px_-6px_rgba(0,0,0,0.8)] backdrop-blur-sm transition-opacity duration-300 before:absolute before:inset-y-0 before:left-0 before:w-11 focus-visible:outline-2 focus-visible:outline-neon ${
            collapsed || drag !== null ? 'opacity-100' : 'opacity-0'
          } ${collapsed ? 'pointer-events-auto' : ''} ${silent ? 'text-muted' : 'text-neon'}`}
          style={{ width: HANDLE_WIDTH }}
        >
          <MusicNote className="size-3" />
        </button>
      </div>
      {infoDj && <DjSheet dj={infoDj} t={t} onClose={closeInfo} />}
      {leaveOpen && (
        <Sheet label={t.partyOverLeave} closeLabel={t.close} onClose={closeLeave} below={<LeaveExtras t={t} />}>
          <h2 className="pt-1.5 text-2xl font-extrabold text-ink">{t.partyOverLeave}</h2>
          <p className="mt-2 text-lg leading-relaxed font-semibold text-ink">{t.partyOverText}</p>
        </Sheet>
      )}
    </>
  )
}

const EVENTS_POLL_MS = 60_000
const HANDLE_WIDTH = '1.75rem' // the ♪ tab left on the screen's edge while docked
const DRAG_START_PX = 8 // sideways movement before the player starts following the finger
const SWIPE_PX = 50 // how far left the player has to be dragged to dock when let go

function MusicNote({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  )
}

// One DJ's name and social links
function DjSheet({ dj, t, onClose }) {
  const links = dj.artists ? (
    <ul className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
      {dj.artists.map((artist) => (
        <li key={artist.name} className="flex flex-col gap-3">
          <h3 className="text-xs font-extrabold tracking-widest text-muted uppercase">{artist.name}</h3>
          <SocialLinks name={artist.name} socials={artist.socials} />
        </li>
      ))}
    </ul>
  ) : (
    dj.socials && <SocialLinks name={dj.name} socials={dj.socials} className="mt-5 border-t border-white/10 pt-4" />
  )
  return (
    <Sheet label={dj.name} closeLabel={t.close} onClose={onClose} below={links}>
      <h2 className="text-2xl font-extrabold text-ink">
        <SmallJoin text={dj.name} />
      </h2>
    </Sheet>
  )
}

// Under "Kuidas lahkuda", like an extension of the footer: the organisers' links, then thanks to the sponsors.
// Quieter than the leaving text above it: small muted headings, logos at footer size for the sponsors.
function LeaveExtras({ t }) {
  return (
    <div className="mt-6 flex flex-col gap-6 border-t border-white/10 pt-5">
      <section aria-labelledby="leave-follow">
        <h3 id="leave-follow" className="text-center text-xs font-extrabold tracking-widest text-muted uppercase">
          {t.followUs}
        </h3>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {ORGANISERS.filter((org) => org.socials).map(({ socials, ...logo }) => (
            <li key={logo.alt} className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <img {...logo} className="h-6 w-auto" />
              <SocialLinks name={logo.alt} socials={socials} />
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="leave-sponsors">
        <h3 id="leave-sponsors" className="text-center text-xs font-extrabold tracking-widest text-muted uppercase">
          {t.thanksSponsors}
        </h3>
        <div className="mt-3">
          <SponsorLogos />
        </div>
      </section>
    </div>
  )
}

// Round icon links, one per known platform in `socials` (a DJ's or an organiser's)
function SocialLinks({ name, socials, className = '' }) {
  return (
    <div className={`flex gap-3 ${className}`}>
      {SOCIALS.filter(({ key }) => socials?.[key]).map(({ key, label, Icon }) => (
        <a
          key={key}
          href={socials[key]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${name}: ${label}`}
          className="flex size-12 items-center justify-center rounded-full border border-neon/40 text-neon transition-colors hover:bg-neon/15 focus-visible:outline-2 focus-visible:outline-neon"
        >
          <Icon />
        </a>
      ))}
    </div>
  )
}

// Bottom sheet from the player: a dimmed page, the panel sliding up, ✕ top right. `label` names the dialog.
// `children` sit beside the ✕; `below` spans the full width under them.
function Sheet({ label, closeLabel, onClose: onClosed, children, below }) {
  // Closing first slides the sheet down; it unmounts (onClosed) when that animation ends.
  // Every way of closing goes through `onClose`, so the phone's Back slides it away too.
  const { closing, close, onAnimationEnd } = useExit(onClosed)
  const onClose = useBackToClose(true, close)
  const closeRef = useRef(null)

  // Esc closes, background scroll locked, focus returns to the player on close
  useEffect(() => {
    const previouslyFocused = document.activeElement
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [onClose])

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
        aria-label={label}
        onAnimationEnd={onAnimationEnd}
        className={`${closing ? 'animate-sheet-out' : 'animate-sheet-in'} relative max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-x border-t border-neon/40 bg-surface px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_-10px_rgba(52,200,108,0.35)]`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">{children}</div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-neon"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        {below}
      </div>
    </div>
  )
}

// Simple line icons standing in for the platform logos
function SocialIcon({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const SOCIALS = [
  {
    key: 'instagram',
    label: 'Instagram',
    Icon: () => (
      <SocialIcon>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17.5 6.5h.01" />
      </SocialIcon>
    ),
  },
  {
    key: 'soundcloud',
    label: 'SoundCloud',
    Icon: () => (
      <SocialIcon>
        <path d="M10 17V8.5A5.5 5.5 0 0 1 20 11a3 3 0 0 1 0 6Z" />
        <path d="M7 17v-6M4 17v-4M1.5 17v-2" />
      </SocialIcon>
    ),
  },
  {
    key: 'spotify',
    label: 'Spotify',
    Icon: () => (
      <SocialIcon>
        <circle cx="12" cy="12" r="10" />
        <path d="M7 9.5c3.5-1 7-.6 10 1M7.5 13c2.8-.8 5.5-.4 8 .8M8 16.2c2-.5 4-.3 5.8.6" />
      </SocialIcon>
    ),
  },
  {
    key: 'linktree',
    label: 'Linktree',
    Icon: () => (
      <SocialIcon>
        {/* Seven arms from the centre (none straight down), then a separate stem under the gap */}
        <path d="M12 2.5v7M4.7 9.5h14.6M6.9 4.4l10.2 10.2M17.1 4.4 6.9 14.6M12 15v6" />
      </SocialIcon>
    ),
  },
]
