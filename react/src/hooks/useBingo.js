import { useCallback, useEffect, useMemo, useState } from 'react'
import SONGS from '../data/bingo-songs.json'
import { drawCard, hasRepeatedTitle } from '../lib/draw.js'
import { completedPatterns, currentWins, hasClaimableWin, nearCells, PATTERNS, patternCells } from '../lib/lines.js'
import { loadJSON, saveJSON } from '../lib/storage.js'

const CELEBRATIONS = [...Object.keys(PATTERNS), 'full'] // also every kind of win
const CELL_COUNT = 16

const SONG_BY_ID = new Map(SONGS.map((song) => [song.id, song]))

// Each phone gets its own card: 16 songs drawn from the pool once, kept until the storage is cleared
function freshBingo() {
  return { songs: drawCard(SONGS, CELL_COUNT).map((song) => song.id), marked: [], celebrated: [], spent: [] }
}

// Keeps saved progress valid if the song pool changed after it was stored.
// An old save (a fixed `cardId`) or a card with a song no longer in the pool gets a fresh card.
function loadBingo() {
  const saved = loadJSON('bingo', null)
  const songs = saved?.songs
  const valid =
    Array.isArray(songs) &&
    songs.length === CELL_COUNT &&
    new Set(songs).size === CELL_COUNT &&
    songs.every((id) => SONG_BY_ID.has(id)) &&
    !hasRepeatedTitle(songs.map((id) => SONG_BY_ID.get(id)))
  if (!valid) return freshBingo()
  return {
    songs,
    marked: Array.isArray(saved.marked)
      ? [...new Set(saved.marked)].filter((i) => Number.isInteger(i) && i >= 0 && i < CELL_COUNT)
      : [],
    celebrated: Array.isArray(saved.celebrated) ? saved.celebrated.filter((c) => CELEBRATIONS.includes(c)) : [],
    spent: Array.isArray(saved.spent) ? saved.spent.filter((c) => CELEBRATIONS.includes(c)) : [],
  }
}

export function useBingo() {
  const [bingo, setBingo] = useState(loadBingo)
  // Wins being celebrated right now. A new win joins at once (no queue); the list clears when the toast stack goes
  const [active, setActive] = useState([])
  // The card as it was before the last reset, while it can still be undone
  const [beforeReset, setBeforeReset] = useState(null)

  useEffect(() => saveJSON('bingo', bingo), [bingo])

  const cells = useMemo(() => bingo.songs.map((id) => SONG_BY_ID.get(id)), [bingo.songs])
  const marked = useMemo(() => new Set(bingo.marked), [bingo.marked])
  const winCells = useMemo(() => patternCells(bingo.marked), [bingo.marked])
  const near = useMemo(() => nearCells(bingo.marked, bingo.celebrated), [bingo.marked, bingo.celebrated])
  // Wins confirmed at the info desk are spent: completing them again doesn't show the banner
  const claimable = hasClaimableWin(bingo.marked, bingo.spent)

  // Stable so the toast's auto-dismiss timer isn't restarted on every render
  const dismissCelebration = useCallback(() => setActive([]), [])
  const dismissUndo = useCallback(() => setBeforeReset(null), [])

  // Each celebration fires once per card: the flags persist and unmarking never clears them.
  // The full card replaces every pattern win still being celebrated.
  function toggle(idx) {
    // Marking after a reset keeps the fresh card; an undo would silently drop the new marks
    setBeforeReset(null)
    if (marked.has(idx)) {
      setBingo({ ...bingo, marked: bingo.marked.filter((i) => i !== idx) })
      return
    }
    const next = [...bingo.marked, idx]
    const won = next.length === CELL_COUNT ? ['full'] : completedPatterns(next)
    const fresh = won.filter((kind) => !bingo.celebrated.includes(kind))
    setBingo({ ...bingo, marked: next, celebrated: [...bingo.celebrated, ...fresh] })
    if (fresh.includes('full')) setActive(['full'])
    else if (fresh.length) setActive((a) => [...a, ...fresh])
  }

  return {
    cells,
    marked,
    toggle,
    winCells,
    near,
    claimable,
    // An admin at the info desk confirmed the win: every win on the card now is spent
    claim: () => {
      const won = currentWins(bingo.marked).filter((kind) => !bingo.spent.includes(kind))
      setBingo({ ...bingo, spent: [...bingo.spent, ...won] })
    },
    celebration: active,
    dismissCelebration,
    // Same card, clean slate
    reset: () => {
      setActive([])
      setBeforeReset(bingo)
      setBingo({ songs: bingo.songs, marked: [], celebrated: [], spent: [] })
    },
    canUndoReset: beforeReset !== null,
    undoReset: () => {
      setBingo(beforeReset)
      setBeforeReset(null)
    },
    dismissUndo,
  }
}
