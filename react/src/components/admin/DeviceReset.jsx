import { useCallback, useState } from 'react'
import { ADMIN_UNDO_MS } from '../../constants.js'
import { PLANETS } from '../../data/planets.js'
import { loadJSON, saveJSON } from '../../lib/storage.js'
import UndoBar from '../UndoBar.jsx'

// Progress kept in this browser; `lang` is left alone
const LOCAL_KEYS = ['bingo', 'chase']

// Soft reset of THIS browser's progress: bingo card and planet chase. Both live only on the phone, so this can't
// reach anyone else's; to help a guest, log in to /admin on their phone. Resets at once; "Võta tagasi" puts it back.
export default function DeviceReset({ t }) {
  const [undo, setUndo] = useState(null) // what was here before the reset
  const [, setStorageVersion] = useState(0) // localStorage isn't React state: bump after writing so the summary redraws
  const closeUndo = useCallback(() => setUndo(null), [])

  // Writing undefined drops the key (JSON.stringify skips it), so the pages start fresh
  const writeLocal = (values) => LOCAL_KEYS.forEach((k) => saveJSON(k, values[k] ?? undefined))

  function handleReset() {
    const local = Object.fromEntries(LOCAL_KEYS.map((k) => [k, loadJSON(k, null)]))
    writeLocal({})
    setStorageVersion((v) => v + 1)
    setUndo(local)
  }

  function handleUndo() {
    writeLocal(undo)
    setUndo(null)
    setStorageVersion((v) => v + 1)
  }

  const marked = loadJSON('bingo', null)?.marked?.length ?? 0
  const solved = loadJSON('chase', null)?.solvedCount ?? 0
  const hasProgress = LOCAL_KEYS.some((k) => loadJSON(k, null) !== null)

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-surface/85 p-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="text-lg font-extrabold text-ink">{t.deviceTitle}</h2>
        <p className="text-xs text-muted">{t.deviceHint}</p>
        <p className="text-sm font-semibold text-ink tabular-nums">{t.deviceSummary(marked, solved, PLANETS.length)}</p>
      </div>
      <button
        type="button"
        onClick={handleReset}
        disabled={!hasProgress}
        className="min-h-11 shrink-0 cursor-pointer rounded-xl border-2 border-danger px-5 text-sm font-extrabold tracking-wider text-danger uppercase transition-[background-color,opacity] hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon"
      >
        {t.deviceReset}
      </button>

      {undo && (
        <UndoBar message={t.deviceResetDone} undoLabel={t.undo} onUndo={handleUndo} onDone={closeUndo} ms={ADMIN_UNDO_MS} />
      )}
    </section>
  )
}
