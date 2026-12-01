import { useCallback, useState } from 'react'

// Lets an overlay play its exit animation before it goes: `close()` only marks it closing, so it can switch to its
// "out" animation class; when that animation ends on the element given `onAnimationEnd`, `onClosed` runs (which
// unmounts it, or hides it for an overlay that stays mounted, like InfoTip). Animations bubbling up from children are ignored.
export function useExit(onClosed) {
  const [closing, setClosing] = useState(false)
  const close = useCallback(() => setClosing(true), [setClosing])
  const onAnimationEnd = (e) => {
    if (!closing || e.target !== e.currentTarget) return
    setClosing(false)
    onClosed()
  }
  return { closing, close, onAnimationEnd }
}
