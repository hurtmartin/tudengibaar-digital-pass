import { useEffect, useRef, useState } from 'react'

// A button that fires only after being held down for `ms`, so a stray tap can't trigger it.
// While held, a bar fills along the bottom; letting go early cancels. Once it fired it keeps the held look,
// so a parent fading it out shows the confirmation, not the idle label.
export default function HoldButton({ label, holdingLabel, ms, onHold, idleClass, holdingClass, className = '' }) {
  const [holding, setHolding] = useState(false)
  const [fired, setFired] = useState(false)
  const timer = useRef(null)

  function start() {
    if (timer.current || fired) return
    setHolding(true)
    timer.current = setTimeout(() => {
      timer.current = null
      setFired(true)
      onHold()
    }, ms)
  }

  function stop() {
    if (fired) return
    clearTimeout(timer.current)
    timer.current = null
    setHolding(false)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  const isKey = (e) => e.key === 'Enter' || e.key === ' '

  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => isKey(e) && !e.repeat && (e.preventDefault(), start())}
      onKeyUp={(e) => isKey(e) && stop()}
      onBlur={stop}
      // Long-press would otherwise open the phone's context menu or select text
      onContextMenu={(e) => e.preventDefault()}
      className={`relative cursor-pointer touch-none overflow-hidden rounded-xl font-extrabold tracking-wider uppercase select-none [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon ${
        holding ? holdingClass : idleClass
      } ${className}`}
    >
      {holding ? holdingLabel : label}
      {holding && (
        <span
          aria-hidden="true"
          className="animate-drain absolute inset-x-0 bottom-0 h-1 origin-left bg-space/45"
          style={{ animationDuration: `${ms}ms`, animationDirection: 'reverse' }}
        />
      )}
    </button>
  )
}
