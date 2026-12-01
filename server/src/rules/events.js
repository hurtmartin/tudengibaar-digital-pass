// Events whose end an admin sets by hand (Sündmused tab); must match the CHECK in schema.sql.
// The contest isn't one: it ends when voting is locked.
export const ENDABLE_EVENTS = Object.freeze(['bingo', 'longeropong'])

export function isEndableEvent(value) {
  return ENDABLE_EVENTS.includes(value)
}
