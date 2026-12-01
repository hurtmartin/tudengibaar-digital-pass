// Set times are real (23:00–01:30, 01:30–03:00). PLACEHOLDER: names and social links.
// Times are Estonian winter time (+02:00); sets after midnight are on 5 Dec. Sets are in order and don't overlap.
// The mini player (components/DjPlayer.jsx) picks who is on from the phone's clock.
export const DJS = [
  {
    id: 'dj-1',
    name: 'DJ AUS',
    startsAt: new Date('2026-12-01T16:26:00+02:00'),
    endsAt: new Date('2026-12-01T16:29:00+02:00'),
    // startsAt: new Date('2026-12-04T23:00:00+02:00'),
    // endsAt: new Date('2026-12-05T01:00:00+02:00'),
    socials: { instagram: 'https://instagram.com/', soundcloud: 'https://soundcloud.com/', spotify: 'https://open.spotify.com/' },
  },
  {
    id: 'dj-2',
    name: 'DJ LAASENS',
    startsAt: new Date('2026-12-01T16:29:00+02:00'),
    endsAt: new Date('2026-12-01T16:33:00+02:00'),
    // startsAt: new Date('2026-12-05T01:00:00+02:00'),
    // endsAt: new Date('2026-12-05T03:00:00+02:00'),
    socials: { instagram: 'https://instagram.com/', soundcloud: 'https://soundcloud.com/', spotify: 'https://open.spotify.com/' },
  },
]

// Midnight starting the party day: before it the player says the party hasn't started yet
export const PARTY_DAY_STARTS = new Date('2026-12-01T16:23:00+02:00')
// export const PARTY_DAY_STARTS = new Date('2026-12-04T00:00:00+02:00')
