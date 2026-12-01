// `count` distinct items picked at random from `items` (partial Fisher–Yates), in random order
export function drawRandom(items, count, random = Math.random) {
  const pool = [...items]
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (pool.length - i))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, count)
}

// True if two of the songs share a title (two versions of one song)
export function hasRepeatedTitle(songs) {
  const titles = songs.map((song) => song.title.toLowerCase())
  return new Set(titles).size < titles.length
}

// A card of `count` songs from the pool. Two versions of one song never share a card:
// when one plays you couldn't tell which to mark.
export function drawCard(pool, count, random = Math.random) {
  let card
  do card = drawRandom(pool, count, random)
  while (hasRepeatedTitle(card))
  return card
}
