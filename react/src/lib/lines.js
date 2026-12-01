export const GRID_SIZE = 4

// Win patterns by cell index (0–15): both diagonals and the four corners (rows and columns don't count)
export const PATTERNS = {
  'diag-main': [0, 5, 10, 15],
  'diag-anti': [3, 6, 9, 12],
  corners: [0, 3, 12, 15],
}

// Names of every pattern whose cells are all marked
export function completedPatterns(markedIdx) {
  const marked = new Set(markedIdx)
  return Object.keys(PATTERNS).filter((name) => PATTERNS[name].every((i) => marked.has(i)))
}

const ALL_CELLS = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i)

// Every win the marks make right now: the completed patterns, plus 'full' when every cell is marked
export function currentWins(markedIdx) {
  const wins = completedPatterns(markedIdx)
  return new Set(markedIdx).size === ALL_CELLS.length ? [...wins, 'full'] : wins
}

// Set of cell indexes that belong to a current win. A full card lights every cell: the admins check all 16 songs
export function patternCells(markedIdx) {
  const wins = currentWins(markedIdx)
  if (wins.includes('full')) return new Set(ALL_CELLS)
  return new Set(wins.flatMap((name) => PATTERNS[name]))
}

// True while the marks hold a win not yet spent. A win is spent once confirmed at the info desk,
// so it doesn't send the guest to the desk a second time
export function hasClaimableWin(markedIdx, spent) {
  return currentWins(markedIdx).some((name) => !spent.includes(name))
}

// Unmarked cells that are the last one missing from a win not had yet (a pattern or the full card)
export function nearCells(markedIdx, won) {
  const marked = new Set(markedIdx)
  const near = new Set()
  const goals = Object.entries(PATTERNS)
  if (!won.includes('full')) goals.push(['full', Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i)])
  for (const [name, cells] of goals) {
    if (won.includes(name)) continue
    const missing = cells.filter((i) => !marked.has(i))
    if (missing.length === 1) near.add(missing[0])
  }
  return near
}
