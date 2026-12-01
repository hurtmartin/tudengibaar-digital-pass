import { describe, expect, it } from 'vitest'
import { canTransition, isContestState } from '../src/rules/contestState.js'

describe('contest state machine', () => {
  it('knows the published state', () => {
    expect(isContestState('published')).toBe(true)
  })

  it('publishes only from locked, and unpublishes back to locked', () => {
    expect(canTransition('locked', 'published')).toBe(true)
    expect(canTransition('published', 'locked')).toBe(true)
    expect(canTransition('open', 'published')).toBe(false)
    expect(canTransition('closed', 'published')).toBe(false)
  })

  it('never reopens straight from published', () => {
    expect(canTransition('published', 'open')).toBe(false)
  })

  it('keeps the old moves', () => {
    expect(canTransition('closed', 'open')).toBe(true)
    expect(canTransition('open', 'locked')).toBe(true)
    expect(canTransition('locked', 'open')).toBe(true)
  })
})
