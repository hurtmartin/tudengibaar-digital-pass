export default {
  // ── Shared (several pages) ────────────────────────────────────────────────────
  close: 'Close',
  loading: 'Loading…',
  retry: 'Retry',
  undo: 'Undo',
  howTo: 'How to play?',
  fullClose: 'Back to the party',

  // ── Layout: header, footer, page titles, 404 ──────────────────────────────────
  edition: 'Stock Market Bar X Space',
  title: 'Tudengibaar',
  passTitle: 'One way trip',
  langLabel: 'Language',
  backHome: 'Back to home',
  bingoTitle: 'Bingo',
  contestTitle: 'Outfit Contest',
  chasePageTitle: 'Planets',
  adminTitle: 'Admin',
  notFound: 'Page not found.',

  // ── Home: event cards (the *Event names are also shown in the DJ player) ──────
  liveNow: 'Now',
  floor: (n) => `${n}${['st', 'nd', 'rd'][n - 1] ?? 'th'} floor`,
  liveSoon: 'Soon',
  doneCardFull: 'Card full',
  doneOver: 'Over',
  contestRegisterCard: 'Sign up now',
  contestDone: 'Over · results are out',
  resultsComing: 'Results coming soon',
  resultsOut: 'Results are out',
  bingoEvent: 'Music bingo',
  longeropongEvent: 'Longeropong',
  contestEvent: 'Outfit Contest',
  chaseEvent: 'Planet chase',
  longeropongInfo: 'Longeropong check-in and rules',
  longeropongRegisterTitle: 'Check-in',
  // PLACEHOLDER: how pre-registered teams check in on the night. Replace before the event.
  longeropongRegisterSteps: [
    'Pre-registered teams: let the referee (3rd floor) know about your participation 15 min before the start.',
    'That way we know how many teams are actually playing.',
  ],
  longeropongRulesTitle: 'Rules',
  longeropongRules: [
    'The order of play is decided by rock-paper-scissors, conducted by the referee.',
    'The elbow has to be behind the table, otherwise the throw doesn’t count.',
    'Bounces are allowed, but the other team can flick them away.',
    'Interrupting straight throws is not allowed, neither is blowing away the ball while it’s spinning in the cup.',
    'Each game lasts up to 8 minutes (5 minutes for playing, 3 min for changing tables).',
  ],
  longeropongRulesNote: 'The referee always has the final say.',

  // ── DJ player ─────────────────────────────────────────────────────────────────
  djShow: 'Show DJ player',
  djHide: 'Hide DJ player',
  djUntil: (time) => `until ${time}`,
  djNext: (name, time) => `Next up: ${name} · ${time}`,
  djStarts: (time) => `starts at ${time}`,
  partyNotStarted: "The party starts soon!",
  partyOverTitle: 'The party is over!',
  partyOverLeave: 'How to leave',
  partyOverText: "Please leave through the front door, and make sure you don't leave anything behind. Thanks for coming!",
  followUs: 'Follow us',
  thanksSponsors: 'Thanks to our sponsors',

  // ── Bingo ─────────────────────────────────────────────────────────────────────
  howToSteps: [
    'When a song on your card plays, tap it.',
    'Tap again to remove the mark.',
    'Hold a song to see its full name.',
  ],
  winPatterns: 'Bingo: diagonals, corners or the full game.',
  prizeHint: 'Got a bingo? Go to the DJ stage (1st floor) to claim a prize. Prizes are limited: only the first few get one.',
  bingoStartHint: 'Tap a song when you hear it play.',
  bingoWinBanner: 'BINGO ✓ DJ stage',
  // Shown while staff hold the banner to confirm the prize was handed over
  bingoClaimConfirm: 'Prize handed over?',
  diagToast: 'BINGO! Diagonal complete.',
  cornersToast: 'BINGO! Corners down.',
  fullTitle: 'COSMIC!',
  fullText: 'Congratulations on completing the full game! You are officially a Tudengibaar music bingo winner!',

  // ── Outfit contest ────────────────────────────────────────────────────────────
  contestRegisterTitle: 'Join the outfit contest!',
  contestRegisterText: (time) => `Sign up your outfit through the form. Registration closes at ${time}.`,
  contestRegister: 'Sign up',
  contestInfoLabel: 'How to take part?',
  contestSteps: [
    'Sign up your outfit in the form by 00:40.',
    'The jury picks the winners.',
    'Results are announced at 01:00 on the 3rd floor.',
    'The top 3 get a prize.',
  ],
  contestJudgingTitle: 'Registration is closed',
  contestJudgingText: (time, floor) => `The jury is picking the winners. Results are revealed at ${time} · ${floor}.`,
  contestWinners: 'Winners',
  prizeInfoLabel: 'Where to get the prize?',
  prizeSteps:[
    'The top 3 get a prize.',
    'Winners are called out one by one.'
  ],
  podium: 'Podium',
  resultsPending: 'Results have not been published yet.',

  // ── Planet chase (chaseProgress is also on the home card) ─────────────────────
  chaseProgress: (n, total) => `${n}/${total} found`,
  chaseDisclaimer: 'Just for fun — no prizes.',
  chaseSteps: [
    'Solve them in order: tap the glowing planet.',
    'The first planet’s question is right here. For each planet after it, the hint tells you where to find the planet and its question.',
    'Enter the answer. Capitals and accents don’t matter.',
    'A correct answer unlocks the next planet.',
    'Find all 8 planets!',
  ],
  planetLabel: (n, status) => `Planet ${n}, ${{ solved: 'solved', next: 'next', locked: 'locked' }[status]}`,
  findFirst: (n) => `Find planet ${n} first`,
  solvedToast: 'Completed ✓',
  planetOf: (n, total) => `Planet ${n}/${total}`,
  // LOOK OVER THIS WITH JEGOR
  // Planet 1's riddle itself, then one hint per planet 2–8 (where in the venue the planet and its
  // riddle are). PLACEHOLDER: hints 2–8, replace before the event.
  planetHints: [
      'Which planet has the shortest year in our Solar System, completing one orbit around the Sun in just 88 Earth days?',
        ...Array.from({ length: 7 },
            (_, i) =>
                `This is hint ${i + 2}.`)],
  planetQuestion: 'Question',
  planetHint: 'Hint',
  answerLabel: 'Enter the answer',
  answerPlaceholder: 'answer',
  submit: 'Check',
  checking: 'Checking…',
  wrongAnswer: 'Wrong answer. Try again.',
  emptyAnswer: 'Enter an answer first.',
  checkFailed: 'Couldn’t check the answer. Try again.',
  chaseTitle: 'Planet chase complete!',
  // LOOK OVER THIS WITH JEGOR
  chaseText: 'You found all 8 planets. You have conquered space itself!',

  // ── Admin: shared ─────────────────────────────────────────────────────────────
  saving: 'Saving…',
  adminErrors: {
    invalid_transition: 'state changed meanwhile, try again',
    invalid_winner: 'name must be 1–30 characters, description up to 50',
    invalid_place: 'invalid place',
    winners_missing: 'not all 3 places are filled',
    results_published: 'hide the results first',
    rate_limited: 'too many tries, wait a moment',
    network: 'no connection',
  },
  adminErrorFallback: 'something went wrong',
  tabEvents: 'Events',

  // ── Admin: login ──────────────────────────────────────────────────────────────
  adminPassword: 'Password',
  login: 'Log in',
  logout: 'Log out',
  badPassword: 'Wrong password.',
  showPassword: 'Show password',
  hidePassword: 'Hide password',

  // ── Admin: events ──────────────────────────────────────────────────────────────
  endEvent: 'End',
  eventEnded: 'Ended',
  eventNotEnded: 'Not ended',
  reopenVoting: 'Re-open',
  lockConfirm: 'Sure? Tap again',
  staleFor: (s) => `Not updated for ${s} s`,

  // ── Admin: contest (the jury's top 3) ─────────────────────────────────────────
  stateLabel: { closed: 'Not published', published: 'Published' },
  winnerPlace: (place) => `${place}${['st', 'nd', 'rd'][place - 1]} place – name`,
  description: 'Description',
  save: 'Save',
  deleteWinner: (place) => `Delete ${place}${['st', 'nd', 'rd'][place - 1]} place`,
  winnersIncomplete: 'Fill in all 3 places',
  publishResults: 'Publish results',
  unpublishResults: 'Hide results',

  // ── Admin: this device ────────────────────────────────────────────────────────
  deviceTitle: 'This device',
  deviceHint: "Resets bingo and the planet chase in this browser only; the language stays. To help a guest, log in to /admin on their phone, then log out.",
  deviceSummary: (marked, solved, total) => `Bingo: ${marked} marked · Planet chase: ${solved}/${total}`,
  deviceReset: 'Reset progress',
  deviceResetDone: 'Progress reset',
}
