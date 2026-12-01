// Demo data for showing off the contest (see DEMO.md): adds 20 contestants and 100 votes straight into the DB.
// Votes are split at random: one contestant gets 40, one 20, one 10, and the other 30 are spread over the rest
// with at most 9 each, so the podium is always clear. Run from server/: node scripts/seed-demo.js
// Uses DB_PATH like the server (default data/tudengibaar.db). Safe while the server runs (WAL + busy timeout).
import { randomInt, randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { openDb } from '../src/db/db.js'

const CONTESTANTS = [
  [12, 'Hõbedane tulnukas antennidega'],
  [17, 'Astronaut kuldse visiiriga'],
  [21, 'Saturn koos rõngastega'],
  [23, 'Must auk (tolmuimejaga)'],
  [28, 'Rakett, mis ei startinud'],
  [31, 'Roheline marslane'],
  [34, 'Kosmosekass skafandris'],
  [38, 'Komeet sädelevas sabas'],
  [42, 'Galaktika keiser'],
  [45, 'Kuu kraatritega'],
  [49, 'UFO koos lehmaga'],
  [53, 'Tähelaev Börsibaar'],
  [56, 'Kosmoseturist kohvriga'],
  [60, 'Robot R2-Õlu'],
  [64, 'Päike prillidega'],
  [67, 'Meteoriit, mis kukkus baari'],
  [71, 'Kosmosepirukas'],
  [75, 'Neoonroheline alien-DJ'],
  [82, 'Satelliit pool-katki'],
  [88, 'Linnutee šokolaadibatoon'],
]
const TOP = [40, 20, 10]
const REST_VOTES = 30
const REST_MAX = 9 // below 3rd place's 10
const VOTE_SPREAD_MS = 60 * 60 * 1000 // vote times spread over the last hour

const dbPath = process.env.DB_PATH ?? 'data/tudengibaar.db'
mkdirSync(dirname(dbPath), { recursive: true })
const db = openDb(dbPath)
const taken = new Set(db.listContenders().map((c) => c.number))
const clash = CONTESTANTS.filter(([n]) => taken.has(n)).map(([n]) => `#${n}`)
if (clash.length > 0) {
  console.error(`Already in the DB: ${clash.join(', ')}. Delete the DB file (server stopped) and run again.`)
  process.exit(1)
}

// Shuffle, so who wins changes every run
const order = CONTESTANTS.map(([n]) => n)
for (let i = order.length - 1; i > 0; i--) {
  const j = randomInt(i + 1)
  ;[order[i], order[j]] = [order[j], order[i]]
}
const votes = new Map(order.map((n, i) => [n, TOP[i] ?? 0]))
const rest = order.slice(TOP.length)
for (let left = REST_VOTES; left > 0; ) {
  const n = rest[randomInt(rest.length)]
  if (votes.get(n) < REST_MAX) {
    votes.set(n, votes.get(n) + 1)
    left -= 1
  }
}

const insertVote = db.raw.prepare('INSERT INTO votes (voter_id, contender_number, ip, updated_at) VALUES (?, ?, ?, ?)')
const now = Date.now()
db.raw.transaction(() => {
  for (const [number, description] of CONTESTANTS) db.addContender(number, description)
  for (const [number, count] of votes) {
    for (let i = 0; i < count; i++) {
      // Own IP per vote, so the suspicious-burst check stays quiet
      const ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
      insertVote.run(`demo-${randomUUID()}`, number, ip, now - randomInt(VOTE_SPREAD_MS))
    }
  }
  // Votes changed, so an old tie-break no longer applies
  db.raw.prepare('DELETE FROM tiebreak').run()
})()

const top = [...votes].sort((a, b) => b[1] - a[1])
console.log(`Added ${CONTESTANTS.length} contestants and ${top.reduce((s, [, v]) => s + v, 0)} votes.`)
console.log(top.map(([n, v]) => `#${n}: ${v}`).join('  '))
db.close()
