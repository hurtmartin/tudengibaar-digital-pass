import { describe, expect, it } from 'vitest'
import { canTransition, isContestState } from '../src/rules/contestState.js'

describe('contest state machine', () => {
  it('knows only closed and published', () => {
    expect(isContestState('closed')).toBe(true)
    expect(isContestState('published')).toBe(true)
    for (const old of ['open', 'locked', 'paused']) expect(isContestState(old)).toBe(false)
  })

  it('publishes from closed and hides back to closed', () => {
    expect(canTransition('closed', 'published')).toBe(true)
    expect(canTransition('published', 'closed')).toBe(true)
    expect(canTransition('closed', 'closed')).toBe(false)
    expect(canTransition('published', 'published')).toBe(false)
    expect(canTransition('closed', 'open')).toBe(false)
  })
})
