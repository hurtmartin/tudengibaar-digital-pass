export const CONTEST_STATE = Object.freeze({ CLOSED: 'closed', PUBLISHED: 'published' })

// Closed until an admin publishes the jury's top 3; hiding goes back to closed
const TRANSITIONS = Object.freeze({
  closed: ['published'],
  published: ['closed'],
})

export function isContestState(value) {
  return Object.values(CONTEST_STATE).includes(value)
}

export function canTransition(from, to) {
  return TRANSITIONS[from]?.includes(to) ?? false
}
