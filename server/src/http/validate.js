// Same limits as the DB CHECKs (schema.sql) and react constants.js; these give clear 400s, the DB is the backstop.
export const MAX_WINNER_NAME = 30
export const MAX_WINNER_DESCRIPTION = 50

// Trimmed, `min`–`max` characters counted as code points (NFC, so õ is always one), like SQLite's length().
// `min` 0 allows an empty string (the description is optional).
export function parseText(s, min, max) {
  if (typeof s !== 'string') return null
  const text = s.normalize('NFC').trim()
  const length = [...text].length
  return length >= min && length <= max ? text : null
}
