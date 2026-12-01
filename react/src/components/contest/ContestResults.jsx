import { useId, useLayoutEffect, useRef } from 'react'
import { usePopup } from '../../hooks/usePopup.js'

// Classic 2-1-3 podium: 1st in the middle and tallest. `align` keeps a pillar's popup on screen.
const PILLARS = [
  { place: 2, height: 'h-36', align: 'left-0' },
  { place: 1, height: 'h-44', align: 'left-1/2 -translate-x-1/2' },
  { place: 3, height: 'h-28', align: 'right-0' },
]
// The list box fits exactly 3 rows: 3 × 44px (min-h-11) + 2 × 4px (gap-1) + 8px (p-1) = 148px
const LIST_BOX = 'max-h-[148px]'

// Podium + ranked list under "Voting closed" and the vote card. `results` ([{ number, votes, place }], only
// contestants with votes) is null until the admins publish: then both show as a ghost of question marks,
// with one row per contestant so the list already has its real length.
export default function ContestResults({ t, results, contenders, myVote }) {
  const popup = usePopup()
  const describe = (n) => contenders.find((c) => c.number === n)?.description

  if (!results) {
    return (
      <div className="mt-21 flex w-full shrink-0 flex-col gap-4">
        <p className="sr-only">{t.resultsPending}</p>
        {/* Placeholder only; the line above is what a screen reader gets */}
        <div className="contents" aria-hidden="true">
          <Podium ghost />
          <div className={`${LIST_BOX} w-full overflow-hidden rounded-2xl bg-surface/60 p-1`}>
            <ul className="flex flex-col gap-1">
              {contenders.map((c) => (
                <li key={c.number} className="flex min-h-11 items-center gap-3 rounded-xl bg-surface/60 px-4 text-sm font-extrabold text-muted/50">
                  <span className="w-8">?.</span>
                  <span>#?</span>
                  <span className="flex-1 text-right">?</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    )
  }

  const entry = { t, popup, describe, myVote }
  return (
    <div className="mt-21 flex w-full shrink-0 flex-col gap-4">
      <Podium entry={entry} results={results} />
      {results.length > 0 && <RankedList entry={entry} results={results} />}
    </div>
  )
}

// Outline always drawn. Above each pillar: the "your vote" tag and the number(s); on the green: votes and place.
// Published, the green fills the outline from the bottom up on mount; the ghost stays an empty outline, and so does
// a place nobody holds (e.g. no 3rd after a tie for 2nd).
function Podium({ ghost = false, entry, results }) {
  const t = entry?.t
  return (
    <section aria-label={t?.podium} className="flex w-full items-end gap-2">
      {PILLARS.map(({ place, height, align }) => {
        const here = ghost ? [] : results.filter((r) => r.place === place)
        const mine = here.some((r) => r.number === entry?.myVote)
        const hollow = ghost || here.length === 0
        return (
          <div key={place} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            {mine && (
              <span className="rounded-full border-2 border-neon px-2 py-0.5 text-[0.7rem] font-black tracking-wider text-neon uppercase">
                {t.yourVoteTag}
              </span>
            )}
            <div className="flex min-h-9 flex-wrap items-end justify-center gap-x-2 text-2xl font-black">
              {ghost ? (
                <span className="text-neon/50">?</span>
              ) : here.length === 0 ? (
                <span className="text-muted">–</span>
              ) : (
                here.map((r) => (
                  <Entry key={r.number} entry={entry} id={`podium-${r.number}`} number={r.number} align={align} className="text-ink">
                    #{r.number}
                  </Entry>
                ))
              )}
            </div>
            <div className={`relative w-full overflow-hidden rounded-t-2xl border-2 border-b-0 border-neon/70 ${height}`}>
              {!hollow && (
                <div aria-hidden="true" className="animate-pillar-fill absolute inset-0 origin-bottom bg-neon" />
              )}
              <div className="relative flex h-full flex-col items-center justify-between px-1 pt-2 pb-2">
                {/* Tied numbers share one pillar, and their counts are equal */}
                <span className={`text-xs font-bold tabular-nums ${ghost ? 'text-neon/50' : 'text-space/75'}`}>
                  {ghost ? '?' : here.length > 0 && t.voteCount(here[0].votes)}
                </span>
                <span className={`text-4xl font-black tabular-nums ${hollow ? 'text-neon/30' : 'text-space/40'}`}>{place}</span>
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}

// Everyone with votes, best first, in its own scroll box. The guest's pick is full green, and each time the page
// opens the box scrolls (the page doesn't) so that row is in the middle.
// Scrollbars are hidden app-wide, so a fade + chevron at an edge shows there's more that way (tap = one page).
function RankedList({ entry, results }) {
  const frame = useRef(null)
  const box = useRef(null)
  const pick = useRef(null)
  useLayoutEffect(() => {
    if (!pick.current) return
    box.current.scrollTop = pick.current.offsetTop - (box.current.clientHeight - pick.current.offsetHeight) / 2
  }, [])

  // Which edges have more beyond them, as data attributes (no re-render on every scroll event).
  // Runs after each render too, since a poll can change the list's length.
  const updateEdges = () => {
    const { scrollTop, clientHeight, scrollHeight } = box.current
    frame.current.dataset.up = scrollTop > 1
    frame.current.dataset.down = scrollTop + clientHeight < scrollHeight - 1
  }
  useLayoutEffect(updateEdges)
  const page = (direction) => box.current.scrollBy({ top: direction * (box.current.clientHeight - 44), behavior: 'smooth' })

  return (
    <div ref={frame} className="group relative w-full">
      <ScrollHint edge="up" onClick={() => page(-1)} />
      <ScrollHint edge="down" onClick={() => page(1)} />
      {/* relative: rows' offsetTop is measured from the box. data-popup-boundary: popups flip up at its bottom edge. */}
      <div
        ref={box}
        onScroll={updateEdges}
        data-popup-boundary
        className={`relative ${LIST_BOX} w-full overflow-y-auto overscroll-contain rounded-2xl bg-surface/60 p-1`}
      >
        <ul aria-label={entry.t.results} className="flex flex-col gap-1">
          {results.map((r) => {
            const mine = r.number === entry.myVote
            return (
              <li key={r.number} ref={mine ? pick : undefined}>
                <Entry
                  entry={entry}
                  id={`list-${r.number}`}
                  number={r.number}
                  align="inset-x-0"
                  className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-4 py-2 text-left text-sm ${
                    mine ? 'bg-neon font-extrabold text-space' : 'bg-surface/60 text-ink'
                  }`}
                >
                  <span className={`w-8 shrink-0 font-black tabular-nums ${mine ? '' : 'text-muted'}`}>{r.place}.</span>
                  <span className="font-extrabold tabular-nums">#{r.number}</span>
                  <span className={`flex-1 text-right font-bold tabular-nums ${mine ? '' : 'text-muted'}`}>{entry.t.voteCount(r.votes)}</span>
                </Entry>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

// Fade + chevron over one edge of the list box, shown while the list continues past that edge (the frame's
// data-up / data-down). The fade lets taps through to the rows; only the chevron is a button (one page per tap).
// Just a shortcut for touch scrolling, so it's hidden from screen readers and Tab.
function ScrollHint({ edge, onClick }) {
  const up = edge === 'up'
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 z-10 flex h-10 justify-center from-space/80 to-transparent opacity-0 transition-opacity duration-200 ${
        up
          ? 'top-0 items-start rounded-t-2xl bg-linear-to-b group-data-[up=true]:opacity-100 [&>button]:group-data-[up=true]:pointer-events-auto'
          : 'bottom-0 items-end rounded-b-2xl bg-linear-to-t group-data-[down=true]:opacity-100 [&>button]:group-data-[down=true]:pointer-events-auto'
      }`}
    >
      <button type="button" tabIndex={-1} onClick={onClick} className="pointer-events-none cursor-pointer px-4 py-0.5">
        <svg viewBox="0 0 24 24" className="size-5 text-muted/60 transition-colors hover:text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={up ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'} />
        </svg>
      </button>
    </div>
  )
}

// A contestant number (on a pillar or a list row) that shows the description in a popup
function Entry({ entry, id, number, align, className, children }) {
  const { popup, describe } = entry
  const popupId = useId()
  return (
    <span {...popup.wrapper(id)} className={`relative ${align === 'inset-x-0' ? 'block' : 'inline-block'}`}>
      <button
        type="button"
        {...popup.button(id)}
        aria-controls={popupId}
        className={`cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon ${className}`}
      >
        {children}
      </button>
      <Popup id={popupId} align={align} open={popup.isOpen(id)}>
        #{number} – {describe(number)}
      </Popup>
    </span>
  )
}

// Opens under its item; if that would cross the bottom of the list box (or the screen) and there's room above,
// it opens above instead (measured before paint, so it never shows in the wrong place first).
// Fades and scales in and out. Closed it is display:none (transition-discrete lets the fade-out finish first),
// so a hidden popup under the last row doesn't make the list box scroll further.
function Popup({ id, align, open, children }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (!open) return
    const el = ref.current
    const anchor = el.parentElement.getBoundingClientRect()
    const bound = el.closest('[data-popup-boundary]')?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight }
    const need = el.offsetHeight + 8 // + the mt-2 gap
    // A data attribute, not className: React rewrites className when `open` changes but never touches this
    el.dataset.side = anchor.bottom + need > bound.bottom && anchor.top - need >= bound.top ? 'above' : 'below'
  }, [open])
  return (
    <span
      ref={ref}
      id={id}
      role="tooltip"
      className={`absolute top-full z-30 mt-2 origin-top rounded-xl border border-neon/50 bg-surface px-3 py-2 text-left text-sm font-semibold break-words text-ink normal-case shadow-[0_12px_32px_-8px_rgba(0,0,0,0.9)] transition-[opacity,scale,display] transition-discrete duration-200 ease-out-soft data-[side=above]:top-auto data-[side=above]:bottom-full data-[side=above]:mt-0 data-[side=above]:mb-2 data-[side=above]:origin-bottom ${
        align === 'inset-x-0' ? 'inset-x-0' : `w-56 max-w-[80vw] ${align}`
      } ${open ? 'block scale-100 opacity-100 starting:scale-95 starting:opacity-0' : 'hidden scale-95 opacity-0'}`}
    >
      {children}
    </span>
  )
}
