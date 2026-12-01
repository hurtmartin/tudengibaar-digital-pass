import { useEffect, useRef, useState } from 'react'

// One popup open at a time across a set of items (podium numbers and list rows share one).
// Mouse: hovering opens, leaving closes, a click keeps it open. Touch and keyboard: a tap/Enter toggles.
// A tap anywhere outside the open item, or Escape, closes it.
// Spread `wrapper(key)` on the element holding the button and its popup, and `button(key)` on the button.
export function usePopup() {
  const [openKey, setOpenKey] = useState(null)
  const pointer = useRef('') // type of the pointer that pressed last, so a click knows if it came from a mouse

  useEffect(() => {
    if (openKey === null) return
    const onDown = (e) => {
      if (!e.target.closest?.(`[data-popup="${openKey}"]`)) setOpenKey(null)
    }
    const onKey = (e) => e.key === 'Escape' && setOpenKey(null)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [openKey])

  return {
    isOpen: (key) => openKey === key,
    wrapper: (key) => ({
      'data-popup': key,
      onPointerEnter: (e) => e.pointerType === 'mouse' && setOpenKey(key),
      onPointerLeave: (e) => e.pointerType === 'mouse' && setOpenKey((k) => (k === key ? null : k)),
    }),
    button: (key) => ({
      'aria-expanded': openKey === key,
      onPointerDown: (e) => {
        pointer.current = e.pointerType
      },
      onClick: () => {
        const mouse = pointer.current === 'mouse'
        pointer.current = ''
        setOpenKey((k) => (mouse ? key : k === key ? null : key))
      },
    }),
  }
}
