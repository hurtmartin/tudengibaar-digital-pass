// Events whose end an admin sets by hand (admin page); must match the CHECK in schema.sql.
// The contest isn't one: it isn't in the night's chain.
export const ENDABLE_EVENTS = Object.freeze(['bingo', 'longeropong'])

export function isEndableEvent(value) {
  return ENDABLE_EVENTS.includes(value)
}
