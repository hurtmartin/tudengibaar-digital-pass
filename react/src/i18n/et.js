export default {
  // ── Shared (several pages) ────────────────────────────────────────────────────
  close: 'Sulge',
  loading: 'Laen…',
  retry: 'Proovi uuesti',
  undo: 'Tühista',
  howTo: 'Kuidas mängida?',
  fullClose: 'Tagasi peole',

  // ── Layout: header, footer, page titles, 404 ──────────────────────────────────
  edition: 'Börsibaar X Kosmos',
  title: 'Tudengibaar',
  passTitle: 'One way trip',
  langLabel: 'Keel',
  backHome: 'Avalehele',
  bingoTitle: 'Bingo',
  // \u00AD: an invisible soft hyphen, so the big heading breaks there (with a hyphen) only when it doesn't fit
  contestTitle: 'Kostüümi\u00ADvõistlus',
  chasePageTitle: 'Planeedid',
  adminTitle: 'Admin',
  notFound: 'Seda lehte ei leitud.',

  // ── Home: event cards (the *Event names are also shown in the DJ player) ──────
  liveNow: 'Nüüd',
  floor: (n) => `${n}. korrus`,
  liveSoon: 'Varsti',
  doneCardFull: 'Kaart täis',
  doneOver: 'Läbi',
  contestRegisterCard: 'Registreeri nüüd',
  contestDone: 'Läbi · tulemused väljas',
  resultsComing: 'Tulemused tulekul',
  resultsOut: 'Tulemused on väljas',
  bingoEvent: 'Muusikabingo',
  longeropongEvent: 'Longeropong',
  contestEvent: 'Kostüümivõistlus',
  chaseEvent: 'Planeedijaht',
  longeropongInfo: 'Longeropongi registreerimine ja reeglid',
  longeropongRegisterTitle: 'Registreerimine',
  // PLACEHOLDER: how pre-registered teams check in on the night. Replace before the event.
  longeropongRegisterSteps: [
    'Eelregistreerunud tiimid: 15 minutit enne algust andke kohtunikule (3. korrus) teada oma osalusest.',
    'Nii teame, mitu tiimi tegelikult mängib.',
  ],
  longeropongRulesTitle: 'Reeglid',
  longeropongRules: [
    'Mängujärjekorra otsustab kivi-paber-käärid, mida viib läbi kohtunik.',
    'Küünarnukk peab olema laua taga, muidu vise ei loe.',
    'Põrkega visked on lubatud, kuid vastastiim võib palli eemale lüüa.',
    'Otseviskeid ei tohi segada ega topsis keerlevat palli välja puhuda.',
    'Üks mäng kestab kuni 8 minutit (5 minutit mängu, 3 minutit laudade vahetuseks).',
  ],
  longeropongRulesNote: 'Viimane sõna on alati kohtunikul.',

  // ── DJ player ─────────────────────────────────────────────────────────────────
  djShow: 'Näita DJ mängijat',
  djHide: 'Peida DJ mängija',
  djUntil: (time) => `kuni ${time}`,
  djNext: (name, time) => `Järgmisena ${name} · ${time}`,
  djStarts: (time) => `alustab ${time}`,
  partyNotStarted: 'Pidu algab varsti!',
  partyOverTitle: 'Pidu on läbi!',
  partyOverLeave: 'Kuidas lahkuda',
  partyOverText: 'Palun lahku peaukse kaudu ja vaata, et midagi maha ei jääks. Aitäh, et tulid!',
  followUs: 'Jälgi meid',
  thanksSponsors: 'Aitäh toetajatele',

  // ── Bingo ─────────────────────────────────────────────────────────────────────
  howToSteps: [
    'Kui kõlab lugu, mis on su kaardil, siis vajuta sellele.',
    'Vajuta uuesti, et märge eemaldada.',
    'Hoia laulul sõrme all, et näha selle täispikka nime.',
  ],
  winPatterns: 'Bingo: diagonaalid, nurgad või täismäng.',
  prizeHint: 'Said bingo? Mine DJ lava juurde (1. korrus) ja saad auhinna. Auhindu on piiratud arv: ainult paar esimest saavad auhinna.',
  bingoStartHint: 'Vajuta laulule, kui kuuled seda mängimas.',
  bingoWinBanner: 'BINGO ✓ DJ lava',
  // Shown while staff hold the banner to confirm the prize was handed over
  bingoClaimConfirm: 'Auhind kätte saadud?',
  diagToast: 'BINGO! Diagonaal täis.',
  cornersToast: 'BINGO! Nurgad koos.',
  fullTitle: 'KOSMILINE!',
  fullText: 'Õnnitlused täismängu saavutamise puhul! Oled ametlikult Tudengibaari muusikabingo võitja!',

  // ── Outfit contest ────────────────────────────────────────────────────────────
  contestRegisterTitle: 'Osale kostüümivõistlusel!',
  contestRegisterText: (time) => `Registreeri oma kostüüm vormi kaudu. Registreerimine sulgub kell ${time}.`,
  contestRegister: 'Registreeri',
  contestInfoLabel: 'Kuidas osaleda?',
  contestSteps: [
    'Registreeri oma kostüüm vormi kaudu kuni 00:40.',
    'Võitjad valib välja žürii.',
    'Tulemused kuulutatakse välja kell 01:00 3. korrusel.',
    'Top 3 saavad auhinna.',
  ],
  contestJudgingTitle: 'Registreerimine on suletud',
  contestJudgingText: (time, floor) => `Žürii valib võitjaid. Tulemused avaldatakse kell ${time} · ${floor}.`,
  contestWinners: 'Võitjad',
  prizeInfoLabel: 'Kust auhinda saada?',
  prizeSteps: [
    'Top 3 saavad auhinna.',
    'Võitjad kutsutakse välja ükshaaval.'
  ],
  podium: 'Poodium',
  resultsPending: 'Tulemusi pole veel avalikustatud.',

  // ── Planet chase ──────────────────────────────────────────────────────────────
  chaseProgress: (n, total) => `${n}/${total} leitud`,
  chaseDisclaimer: 'Ainult lõbu pärast — auhindu ei ole.',
  chaseSteps: [
    'Lahenda planeedid järjest: vajuta helendavale planeedile.',
    'Esimese planeedi küsimus on kohe siin. Iga järgmise planeedi vihje ütleb, kust planeet ja tema küsimus leida.',
    'Sisesta vastus. Suured tähed ja täpitähed ei loe.',
    'Õige vastus avab järgmise planeedi.',
    'Leia kõik 8 planeeti!',
  ],
  planetLabel: (n, status) => `Planeet ${n}, ${{ solved: 'lahendatud', next: 'järgmine', locked: 'lukus' }[status]}`,
  findFirst: (n) => `Leia enne planeet ${n}`,
  solvedToast: 'Lahendatud ✓',
  planetOf: (n, total) => `Planeet ${n}/${total}`,
  // LOOK OVER THIS WITH JEGOR - saan need info
  // Planet 1's riddle itself, then one hint per planet 2–8 (where in the venue the planet and its
  // riddle are). PLACEHOLDER: hints 2–8, replace before the event.
  planetHints:
      ['Millisel planeedil on meie Päikesesüsteemis kõige lühem aasta? Ta teeb tiiru ümber Päikese vaid 88 Maa ööpäevaga.',
        ...Array.from({ length: 7 },
            (_, i)=>
                `See on vihje ${i + 2}.`)],
  planetQuestion: 'Küsimus',
  planetHint: 'Vihje',
  answerLabel: 'Sisesta vastus',
  answerPlaceholder: 'vastus',
  submit: 'Kontrolli',
  checking: 'Kontrollin…',
  wrongAnswer: 'Vale vastus. Proovi uuesti.',
  emptyAnswer: 'Sisesta enne vastus.',
  checkFailed: 'Vastust ei saanud kontrollida. Proovi uuesti.',
  chaseTitle: 'Planeedijaht lahendatud!',
  chaseText: 'Leidsid kõik 8 planeeti. Oled kosmose vallutanud!',

  // ── Admin: shared ─────────────────────────────────────────────────────────────
  saving: 'Salvestan…',
  adminErrors: {
    invalid_transition: 'olek muutus vahepeal, proovi uuesti',
    invalid_winner: 'nimi peab olema 1–30 märki, kirjeldus kuni 50',
    invalid_place: 'vigane koht',
    winners_missing: 'kõik 3 kohta pole täidetud',
    results_published: 'peida enne tulemused',
    rate_limited: 'liiga palju katseid, oota hetk',
    network: 'ühendus puudub',
  },
  adminErrorFallback: 'midagi läks valesti',
  tabEvents: 'Sündmused',

  // ── Admin: login ──────────────────────────────────────────────────────────────
  adminPassword: 'Parool',
  login: 'Logi sisse',
  logout: 'Logi välja',
  badPassword: 'Vale parool.',
  showPassword: 'Näita parooli',
  hidePassword: 'Peida parool',

  // ── Admin: events ──────────────────────────────────────────────────────────────
  endEvent: 'Lõpeta',
  eventEnded: 'Lõppenud',
  eventNotEnded: 'Pole lõppenud',
  reopenVoting: 'Ava uuesti',
  lockConfirm: 'Kindel? Vajuta uuesti',
  staleFor: (s) => `Pole uuendatud ${s} s`,

  // ── Admin: contest (the jury's top 3) ─────────────────────────────────────────
  stateLabel: { closed: 'Avalikustamata', published: 'Avalikustatud' },
  winnerPlace: (place) => `${place}. koht – nimi`,
  description: 'Kirjeldus',
  save: 'Salvesta',
  deleteWinner: (place) => `Kustuta ${place}. koht`,
  winnersIncomplete: 'Täida kõik 3 kohta',
  publishResults: 'Avalikusta tulemused',
  unpublishResults: 'Peida tulemused',

  // ── Admin: this device ────────────────────────────────────────────────────────
  deviceTitle: 'See seade',
  deviceHint: 'Nullib bingo ja planeedijahi ainult selles brauseris; keel jääb alles. Külalise aitamiseks logi /admin-i sisse tema telefonis ja pärast välja.',
  deviceSummary: (marked, solved, total) => `Bingo: ${marked} märgitud · Planeedijaht: ${solved}/${total}`,
  deviceReset: 'Nulli progress',
  deviceResetDone: 'Progress nullitud',
}
