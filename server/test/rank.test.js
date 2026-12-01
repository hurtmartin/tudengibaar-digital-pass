import { describe, expect, it } from 'vitest'
import { hasUnresolvedTie, rank, tieGroups } from '../src/rules/rank.js'

// [number, votes] pairs → result rows, in any order
const rows = (...pairs) => pairs.map(([number, votes]) => ({ number, votes }))
// rank() output as [number, place] pairs, for short expectations
const places = (ranked) => ranked.map((r) => [r.number, r.place])
const order = (...numbers) => numbers.map((number, i) => ({ number, position: i + 1 }))

describe('rank', () => {
  it('ranks by votes, most first, without ties', () => {
    expect(places(rank(rows([1, 3], [2, 9], [3, 5])))).toEqual([[2, 1], [3, 2], [1, 3]])
  })

  it('keeps extra fields', () => {
    expect(rank([{ number: 1, votes: 2, description: 'x' }])).toEqual([{ number: 1, votes: 2, description: 'x', place: 1 }])
  })

  it('leaves out contestants with no votes', () => {
    expect(places(rank(rows([1, 0], [2, 4], [3, 0])))).toEqual([[2, 1]])
  })

  it('handles fewer than 3 ranked contestants and none at all', () => {
    expect(places(rank(rows([1, 1], [2, 2])))).toEqual([[2, 1], [1, 2]])
    expect(rank([])).toEqual([])
  })

  it('lets an unresolved tie share a place, skipping the next ones (1, 1, 3)', () => {
    expect(places(rank(rows([5, 4], [2, 4], [9, 1])))).toEqual([[2, 1], [5, 1], [9, 3]])
  })

  it('applies a full tie-break for 1st', () => {
    expect(places(rank(rows([2, 4], [5, 4], [9, 1]), order(5, 2)))).toEqual([[5, 1], [2, 2], [9, 3]])
  })

  it('applies a tie-break at the podium edge: the loser is 4th', () => {
    const results = rows([1, 9], [2, 8], [4, 3], [9, 3])
    expect(places(rank(results))).toEqual([[1, 1], [2, 2], [4, 3], [9, 3]])
    expect(places(rank(results, order(9)))).toEqual([[1, 1], [2, 2], [9, 3], [4, 4]])
  })

  it('lets the untapped rest of a partly resolved group share the next place', () => {
    const results = rows([1, 5], [2, 5], [3, 5], [4, 5])
    expect(places(rank(results, order(3)))).toEqual([[3, 1], [1, 2], [2, 2], [4, 2]])
    expect(places(rank(results, order(3, 1)))).toEqual([[3, 1], [1, 2], [2, 3], [4, 3]])
  })

  it('lets ties below the podium share a place', () => {
    expect(places(rank(rows([1, 9], [2, 8], [3, 7], [4, 2], [5, 2], [6, 1])))).toEqual([
      [1, 1], [2, 2], [3, 3], [4, 4], [5, 4], [6, 6],
    ])
  })
})

describe('tieGroups', () => {
  it('finds ties that reach the podium', () => {
    expect(tieGroups(rows([5, 4], [2, 4], [9, 1]))).toEqual([[2, 5]])
    expect(tieGroups(rows([1, 9], [2, 8], [9, 3], [4, 3]))).toEqual([[4, 9]])
  })

  it('finds several groups', () => {
    expect(tieGroups(rows([1, 5], [2, 5], [3, 2], [4, 2]))).toEqual([[1, 2], [3, 4]])
  })

  it('ignores ties below the podium and ties at 0 votes', () => {
    expect(tieGroups(rows([1, 9], [2, 8], [3, 7], [4, 2], [5, 2], [6, 0], [7, 0]))).toEqual([])
  })

  it('finds nothing without ties', () => {
    expect(tieGroups(rows([1, 3], [2, 2], [3, 1]))).toEqual([])
  })
})

describe('hasUnresolvedTie', () => {
  it('is true while a podium place is shared', () => {
    expect(hasUnresolvedTie(rank(rows([1, 4], [2, 4])))).toBe(true)
    expect(hasUnresolvedTie(rank(rows([1, 9], [2, 8], [3, 3], [4, 3])))).toBe(true)
  })

  it('is false once tie-breaks settle the podium', () => {
    expect(hasUnresolvedTie(rank(rows([1, 4], [2, 4]), order(2)))).toBe(false)
    expect(hasUnresolvedTie(rank(rows([1, 9], [2, 8], [3, 3], [4, 3], [5, 3]), order(4)))).toBe(false)
  })

  it('is true for a partly resolved group still sharing a podium place', () => {
    expect(hasUnresolvedTie(rank(rows([1, 5], [2, 5], [3, 5]), order(1)))).toBe(true)
  })

  it('is false without ties or with ties only below the podium', () => {
    expect(hasUnresolvedTie(rank(rows([1, 4], [2, 3], [3, 2], [4, 1], [5, 1])))).toBe(false)
  })
})
