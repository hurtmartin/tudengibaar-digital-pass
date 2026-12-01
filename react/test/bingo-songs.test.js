import { describe, expect, it } from 'vitest'
import songs from '../src/data/bingo-songs.json'
import { drawCard, drawRandom, hasRepeatedTitle } from '../src/lib/draw.js'

describe('bingo song pool', () => {
  it('has the 70 playlist songs', () => {
    expect(songs).toHaveLength(70)
  })

  it('has unique ids and never repeats a song', () => {
    expect(new Set(songs.map((s) => s.id)).size).toBe(songs.length)
    expect(new Set(songs.map((s) => `${s.title}|${s.artist}`)).size).toBe(songs.length)
  })

  it('has short names only where they are shorter than the full ones', () => {
    for (const song of songs) {
      if ('shortTitle' in song) expect(song.shortTitle.length).toBeLessThan(song.title.length)
      if ('shortArtist' in song) expect(song.shortArtist.length).toBeLessThan(song.artist.length)
    }
  })

  it('has non-empty title and artist for every song', () => {
    for (const song of songs) {
      expect(song.title.trim()).not.toBe('')
      expect(song.artist.trim()).not.toBe('')
    }
  })
})

describe('drawRandom', () => {
  const ids = songs.map((s) => s.id)

  it('draws 16 distinct songs from the pool', () => {
    const card = drawRandom(ids, 16)
    expect(card).toHaveLength(16)
    expect(new Set(card).size).toBe(16)
    for (const id of card) expect(ids).toContain(id)
  })

  it('can draw the last song of the pool', () => {
    // random() just below 1 always picks the last remaining item
    expect(drawRandom(ids, 1, () => 0.9999)).toEqual([ids.at(-1)])
  })

  it('leaves the pool untouched', () => {
    const before = [...ids]
    drawRandom(ids, 16)
    expect(ids).toEqual(before)
  })
})

describe('drawCard', () => {
  it('never puts two versions of one song on a card', () => {
    // Kesköödisko is in the pool twice, by different artists
    expect(songs.filter((s) => s.title === 'Kesköödisko')).toHaveLength(2)
    for (let i = 0; i < 500; i++) {
      const card = drawCard(songs, 16)
      expect(card).toHaveLength(16)
      expect(hasRepeatedTitle(card)).toBe(false)
    }
  })

  it('ignores case when comparing titles', () => {
    expect(hasRepeatedTitle([{ title: 'Push It' }, { title: 'push it' }])).toBe(true)
  })
})
