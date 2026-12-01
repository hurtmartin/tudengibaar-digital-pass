export const CONTEST_STATE = Object.freeze({ CLOSED: 'closed', OPEN: 'open', LOCKED: 'locked', PUBLISHED: 'published' })

// locked → open lets an admin undo a lock pressed by mistake; published → locked hides the results again.
// No published → open: unpublish first, so reopening always passes through locked.
const TRANSITIONS = Object.freeze({
  closed: ['open'],
  open: ['locked'],
  locked: ['open', 'published'],
  published: ['locked'],
})

export function isContestState(value) {
  return Object.values(CONTEST_STATE).includes(value)
}

export function canTransition(from, to) {
  return TRANSITIONS[from]?.includes(to) ?? false
}
