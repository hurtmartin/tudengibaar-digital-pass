import { PAGE_GLIDE } from '../constants.js'

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// On opening a page: a slow glide that centres `el` on the screen, after a short pause so the top is seen first
// (the next planet on the chase, the card on bingo). Any touch, wheel or key stops it where it is, so the guest
// is never forced there. Does nothing when the page already fits the screen.
// The browser's smooth scroll is too fast to stop and can't be slowed, so this steps it per frame.
// Returns a function that cancels it.
const STOP_EVENTS = ['touchstart', 'wheel', 'pointerdown', 'keydown']
export function glideToCenter(el) {
  if (!el) return () => {}
  let delay, frame
  const stop = () => {
    clearTimeout(delay)
    cancelAnimationFrame(frame)
    for (const type of STOP_EVENTS) window.removeEventListener(type, stop)
  }
  for (const type of STOP_EVENTS) window.addEventListener(type, stop, { passive: true })

  // Where `el` is centred; measured each frame, so images loading meanwhile don't throw it off
  const target = () => {
    const { top, height } = el.getBoundingClientRect()
    const max = document.documentElement.scrollHeight - innerHeight
    return Math.min(Math.max(scrollY + top + height / 2 - innerHeight / 2, 0), max)
  }
  delay = setTimeout(() => {
    const from = scrollY
    // Longer trips take longer, up to a cap
    const { baseMs, msPerPx, maxMs } = PAGE_GLIDE
    const duration = Math.min(baseMs + Math.abs(target() - from) * msPerPx, maxMs)
    const start = performance.now()
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1)
      const eased = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2 // ease-in-out cubic
      scrollTo(0, from + (target() - from) * eased)
      if (p < 1) frame = requestAnimationFrame(step)
      else stop()
    }
    frame = requestAnimationFrame(step)
  }, PAGE_GLIDE.delayMs)
  return stop
}

// Brings `el` into view on opening a page: the stoppable glide, or a jump with reduced motion.
// The browser's own scroll restore is off meanwhile, so a reload doesn't jump back to the old position.
// Returns a cleanup function (for a useEffect).
export function glideIntoViewOnOpen(el) {
  const { scrollRestoration } = history
  history.scrollRestoration = 'manual'
  let stopGlide = () => {}
  if (prefersReducedMotion()) el?.scrollIntoView({ behavior: 'auto', block: 'center' })
  else stopGlide = glideToCenter(el)
  return () => {
    stopGlide()
    history.scrollRestoration = scrollRestoration
  }
}
