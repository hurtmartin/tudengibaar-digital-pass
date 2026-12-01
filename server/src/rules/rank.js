// Places for the published results. Equal votes share a place (1, 2, 2, 4), except where admins set a tie-break:
// tapped contestants get their own places in tap order, the untapped rest of the group shares the next one.
// Contestants with no votes aren't ranked.
export const PODIUM_PLACES = 3

// results: [{ number, votes, … }]; tiebreak: [{ number, position }]. Returns the rows (extra fields kept) with `place`.
export function rank(results, tiebreak = []) {
  const position = new Map(tiebreak.map((t) => [t.number, t.position]))
  const ranked = []
  let place = 1
  for (const group of groupByVotes(results)) {
    const tapped = group.filter((r) => position.has(r.number)).sort((a, b) => position.get(a.number) - position.get(b.number))
    const rest = group.filter((r) => !position.has(r.number))
    tapped.forEach((r, i) => ranked.push({ ...r, place: place + i }))
    rest.forEach((r) => ranked.push({ ...r, place: place + tapped.length }))
    place += group.length
  }
  return ranked
}

// Tie groups that reach the podium and so need a tie-break: 2+ contestants on equal votes whose shared place is 1–3
// (a tie for 3rd spans 3–4 and counts). Each group is its numbers, ascending.
export function tieGroups(results) {
  const groups = []
  let place = 1
  for (const group of groupByVotes(results)) {
    if (group.length > 1 && place <= PODIUM_PLACES) groups.push(group.map((r) => r.number).sort((a, b) => a - b))
    place += group.length
  }
  return groups
}

// True if a podium place is still shared after the tie-break (the pillar would show stacked numbers)
export function hasUnresolvedTie(ranked) {
  const onPodium = ranked.filter((r) => r.place <= PODIUM_PLACES).map((r) => r.place)
  return new Set(onPodium).size < onPodium.length
}

// Contestants with votes, grouped by equal votes, most votes first
function groupByVotes(results) {
  const groups = new Map()
  for (const r of results) {
    if (r.votes === 0) continue
    if (!groups.has(r.votes)) groups.set(r.votes, [])
    groups.get(r.votes).push(r)
  }
  return [...groups.entries()].sort(([a], [b]) => b - a).map(([, group]) => group.sort((a, b) => a.number - b.number))
}
