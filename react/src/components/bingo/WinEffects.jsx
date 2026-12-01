import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Ufo from '../Ufo.jsx'
import { BINGO_UFO_FLIGHT_MS } from '../../constants.js'

// Cell centers as a % of the grid, for drawing over the squares
const C = [12.5, 37.5, 62.5, 87.5]
const UFO_ASPECT = 64 / 120 // the saucer's viewBox height / width
const FLIGHT_SHARE = 0.85 // of the UFO animation spent flying; it fades on the last cell for the rest

// How far back along the unit direction (dx, dy) from point (x, y) a w×h saucer is fully off the screen.
// It leaves through whichever edge it reaches first.
function offscreenDistance(x, y, dx, dy, w, h) {
  const [vw, vh] = [window.innerWidth, window.innerHeight]
  const along = (pos, d, half, size) => (d > 0 ? (pos + half) / d : d < 0 ? (size - pos + half) / -d : Infinity)
  return Math.min(along(x, dx, w / 2, vw), along(y, dy, h / 2, vh))
}

// Measures where the saucer flies in the viewport: from off the screen, along the line, to its last cell.
// Also how far into the flight it reaches the first cell, so the beam starts drawing right behind it.
function useFlight(gridRef, first, last, widthShare) {
  const [flight, setFlight] = useState(null)
  useLayoutEffect(() => {
    const r = gridRef.current.getBoundingClientRect()
    const at = (cell) => [r.left + (C[cell % 4] / 100) * r.width, r.top + (C[Math.floor(cell / 4)] / 100) * r.height]
    const [[x1, y1], [x2, y2]] = [at(first), at(last)]
    const length = Math.hypot(x2 - x1, y2 - y1)
    const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length]
    const w = r.width * widthShare
    const h = w * UFO_ASPECT
    const lead = offscreenDistance(x1, y1, dx, dy, w, h)
    setFlight({ w, h, x0: x1 - dx * lead, y0: y1 - dy * lead, x1: x2, y1: y2, reachShare: lead / (lead + length) })
  }, [gridRef, first, last, widthShare])
  return flight
}

// The UFO flies in from off the screen along the completed diagonal, drawing a beam behind it, and lands on the last cell.
// `small` shrinks the saucer when several fly at once. It's read once at mount: a later win joining
// mustn't resize a saucer already in flight
export function LineEffect({ cells, small: smallAtMount }) {
  const [small] = useState(smallAtMount)
  const gridRef = useRef(null)
  const [first, last] = [cells[0], cells[cells.length - 1]]
  const [x1, y1, x2, y2] = [C[first % 4], C[Math.floor(first / 4)], C[last % 4], C[Math.floor(last / 4)]]
  const flight = useFlight(gridRef, first, last, small ? 0.24 : 0.32)
  // Tilt into the direction of flight
  const tilt = x2 < x1 ? -1 : 1
  const flightMs = BINGO_UFO_FLIGHT_MS * FLIGHT_SHARE

  return (
    <>
      <svg
        ref={gridRef}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-10 size-full"
        aria-hidden="true"
      >
        {flight && (
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            pathLength="1"
            strokeDasharray="1"
            className="animate-beam"
            // Starts when the saucer reaches the first cell and is fully drawn as it lands (60% of the beam animation)
            style={{
              filter: 'drop-shadow(0 0 6px var(--color-neon))',
              animationDelay: `${flight.reachShare * flightMs}ms`,
              animationDuration: `${((1 - flight.reachShare) * flightMs) / 0.6}ms`,
            }}
            stroke="var(--color-neon)"
            strokeWidth="5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      {/* Fixed full-screen layer, so the saucer isn't clipped by the card or the page column */}
      {flight &&
        createPortal(
          <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
            <div
              className="animate-ufo-line absolute top-0 left-0"
              style={{
                width: flight.w,
                height: flight.h,
                animationDuration: `${BINGO_UFO_FLIGHT_MS}ms`,
                '--ufo-x0': `${flight.x0 - flight.w / 2}px`,
                '--ufo-y0': `${flight.y0 - flight.h / 2}px`,
                '--ufo-x1': `${flight.x1 - flight.w / 2}px`,
                '--ufo-y1': `${flight.y1 - flight.h / 2}px`,
                '--ufo-r0': `${-10 * tilt}deg`,
                '--ufo-r1': `${6 * tilt}deg`,
              }}
            >
              <Ufo className="size-full drop-shadow-[0_0_14px_rgba(52,200,108,0.7)]" />
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

// Rings burst out of each corner square in turn, clockwise from top left
const CORNERS = [
  [C[0], C[0]],
  [C[3], C[0]],
  [C[3], C[3]],
  [C[0], C[3]],
]

export function CornersEffect() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
      {[0, 1].flatMap((wave) =>
        CORNERS.map(([left, top], i) => (
          <span
            key={`${wave}-${i}`}
            className="animate-corner-burst absolute aspect-square w-[24%] rounded-full border-[3px] border-neon shadow-[0_0_18px_var(--color-neon),inset_0_0_18px_var(--color-neon)]"
            style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${wave * 650 + i * 140}ms` }}
          />
        )),
      )}
    </div>
  )
}
