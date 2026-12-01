import { describe, expect, it } from 'vitest'
import { completedPatterns, currentWins, hasClaimableWin, nearCells, patternCells } from '../src/lib/lines.js'

const ALL = Array.from({ length: 16 }, (_, i) => i)

describe('completedPatterns', () => {
  it('finds the main diagonal', () => {
    expect(completedPatterns([0, 5, 10, 15])).toEqual(['diag-main'])
  })

  it('finds the anti diagonal', () => {
    expect(completedPatterns([3, 6, 9, 12])).toEqual(['diag-anti'])
  })

  it('finds the four corners', () => {
    expect(completedPatterns([0, 3, 12, 15])).toEqual(['corners'])
  })

  it('does not count rows or columns', () => {
    expect(completedPatterns([4, 5, 6, 7])).toEqual([])
    expect(completedPatterns([1, 5, 9, 13])).toEqual([])
  })

  it('lists every pattern on a full card', () => {
    expect(completedPatterns(ALL)).toHaveLength(3)
  })

  it('drops a pattern once one of its cells is unmarked', () => {
    expect(completedPatterns([0, 5, 10])).toEqual([])
  })
})

describe('patternCells', () => {
  it('returns the cells of completed patterns only', () => {
    expect([...patternCells([0, 5, 10, 15, 1])].sort((a, b) => a - b)).toEqual([0, 5, 10, 15])
  })

  it('returns every cell on a full card', () => {
    expect(patternCells(ALL)).toEqual(new Set(ALL))
  })
})

describe('currentWins', () => {
  it('adds full only when every cell is marked', () => {
    expect(currentWins([0, 5, 10, 15])).toEqual(['diag-main'])
    expect(currentWins(ALL)).toEqual(['diag-main', 'diag-anti', 'corners', 'full'])
  })
})

describe('hasClaimableWin', () => {
  it('is true for a win not yet confirmed', () => {
    expect(hasClaimableWin([0, 5, 10, 15], [])).toBe(true)
  })

  it('is false for a win completed again after it was confirmed', () => {
    expect(hasClaimableWin([0, 5, 10, 15], ['diag-main'])).toBe(false)
  })

  it('is true when a new win joins a confirmed one', () => {
    expect(hasClaimableWin([0, 3, 5, 10, 12, 15], ['diag-main'])).toBe(true)
  })

  it('is false once the wins on the card were confirmed, and true again for a later full card', () => {
    const confirmed = currentWins(ALL.slice(1)) // diag-anti, the only win with cell 0 unmarked
    expect(hasClaimableWin(ALL.slice(1), confirmed)).toBe(false)
    expect(hasClaimableWin(ALL, confirmed)).toBe(true)
  })

  it('is false with no win', () => {
    expect(hasClaimableWin([0, 5], [])).toBe(false)
  })
})

describe('nearCells', () => {
  it('returns the one cell missing from a pattern', () => {
    expect([...nearCells([0, 5, 10], [])]).toEqual([15])
  })

  it('ignores patterns already won', () => {
    expect([...nearCells([0, 5, 10], ['diag-main'])]).toEqual([])
  })

  it('ignores rows', () => {
    expect([...nearCells([4, 5, 6], [])]).toEqual([])
  })

  it('returns the last cell of the full card until the card is won', () => {
    expect(nearCells(ALL.slice(1), ['diag-main', 'corners'])).toEqual(new Set([0]))
    expect(nearCells(ALL.slice(1), ['full', ...completedPatterns(ALL)])).toEqual(new Set())
  })

  it('is empty when nothing is one away', () => {
    expect(nearCells([0, 1], [])).toEqual(new Set())
  })
})
