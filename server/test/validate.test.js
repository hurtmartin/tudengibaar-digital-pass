import { describe, expect, it } from 'vitest'
import { parseText } from '../src/http/validate.js'

describe('parseText', () => {
  it('trims', () => {
    expect(parseText('  Mari  ', 1, 30)).toBe('Mari')
  })

  it('accepts max characters and rejects one more, counting õäöü as one each', () => {
    expect(parseText('õ'.repeat(30), 1, 30)).toBe('õ'.repeat(30))
    expect(parseText('õ'.repeat(31), 1, 30)).toBeNull()
  })

  it('counts a decomposed õ (o + combining tilde) as one character', () => {
    expect(parseText('õ'.repeat(30), 1, 30)).toBe('õ'.repeat(30))
  })

  it('counts emoji by code point', () => {
    expect(parseText('🚀'.repeat(30), 1, 30)).not.toBeNull()
  })

  it('rejects empty, whitespace-only and non-strings when a minimum is set', () => {
    for (const bad of ['', '   ', null, undefined, 7, {}]) expect(parseText(bad, 1, 30)).toBeNull()
  })

  it('allows an empty string when the minimum is 0', () => {
    expect(parseText('  ', 0, 50)).toBe('')
  })
})
