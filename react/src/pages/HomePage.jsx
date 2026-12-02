import { useState } from 'react'
import { RESULTS_NEW_MS } from '../constants.js'
import { useOutletContext } from 'react-router'
import EventButton from '../components/home/EventButton.jsx'
import { CupIcon, MusicIcon, PlanetIcon, ShirtIcon } from '../components/home/icons.jsx'
import InfoTip, { InfoList } from '../components/InfoTip.jsx'
import { EVENTS, eventStatus } from '../data/events.js'
import { useChase } from '../hooks/useChase.js'
import { useNow } from '../hooks/useNow.js'
import { usePolling } from '../hooks/usePolling.js'
import { getContest } from '../lib/api.js'
import { loadJSON, saveJSON } from '../lib/storage.js'

// Home rechecks the contest (and which events the admins ended) now and then, so it updates without a reload
const CONTEST_POLL_MS = 30_000

export default function HomePage() {
  const { t } = useOutletContext()
  const { solvedCount, total } = useChase()

  // Read once on open, not useBingo(): that would deal a card just for looking at home.
  // "full" stays celebrated until a reset.
  const [cardFull] = useState(() => loadJSON('bingo', null)?.celebrated?.includes('full') ?? false)
  const now = useNow()

  // Start from the last known answer so a reload doesn't flash the outlined button, then check the server
  // every CONTEST_POLL_MS while home is open. Offline keeps the cached vote, but the cards fall back to their times.
  const [contest, setContest] = useState(() => loadJSON('contest', null))
  const [online, setOnline] = useState(true)
  usePolling(() => {
    getContest().then(
      ({ state, myVote, publishedAt, endedEvents }) => {
        setContest({ state, myVote, publishedAt, endedEvents })
        saveJSON('contest', { state, myVote, publishedAt, endedEvents })
        setOnline(true)
      },
      () => setOnline(false),
    )
  }, CONTEST_POLL_MS)
  const voted = contest?.myVote != null
  const published = contest?.state === 'published'
  // Voting closed, results not out yet: still something to come, so not shown as done
  const locked = contest?.state === 'locked'
  // Fresh results get the "now" chip (and the open look, so it shows) for RESULTS_NEW_MS; a republish restarts it.
  // Compares the server's publish time with the phone's clock; a few minutes of drift only shifts the window.
  const resultsNew = published && contest.publishedAt != null && now < contest.publishedAt + RESULTS_NEW_MS

  // Each event's place in the night (see eventStatus); without an answer from the server only the times show
  const server = online && contest?.endedEvents ? { endedEvents: contest.endedEvents, contestState: contest.state } : null
  const status = (key) => eventStatus(key, now, server)
  // The card's line while not done: start time and floor
  const detailFor = (key) => `${EVENTS[key].time} · ${t.floor(EVENTS[key].floor)}`
  const chipFor = (key) => ({ live: { kind: 'live', label: t.liveNow }, soon: { kind: 'soon', label: t.liveSoon } })[status(key)]
  const bingoOver = status('bingo') === 'ended'
  const longeropongOver = status('longeropong') === 'ended'

  return (
    // One full-width row per activity, in the night's order, right under the title; Layout centres the two together
    <div className="mt-6 flex flex-col gap-3">
      <EventButton
        to={EVENTS.bingo.path}
        icon={<MusicIcon />}
        name={t.bingoEvent}
        // A full card is the guest's part done, but the event isn't: "Kaart täis" in the open look (like the contest's
        // "Hääl lisatud"). Once an admin ends bingo: green ✓ Läbi, full card or not
        detail={bingoOver ? t.doneOver : cardFull ? t.doneCardFull : detailFor('bingo')}
        done={bingoOver}
        chip={chipFor('bingo')}
      />
      {/* No page of its own: shows the slot, the ⓘ explains check-in and rules */}
      <EventButton
        icon={<CupIcon />}
        name={t.longeropongEvent}
        detail={longeropongOver ? t.doneOver : detailFor('longeropong')}
        done={longeropongOver}
        chip={chipFor('longeropong')}
        info={
          // Long content: the panel starts right under the site name in the header, not under this card
          <InfoTip ariaLabel={t.longeropongInfo} closeLabel={t.close} belowId="site-title">
            <h3 className="mb-1 font-extrabold text-neon">{t.longeropongRegisterTitle}</h3>
            <InfoList items={t.longeropongRegisterSteps} />
            <h3 className="mt-4 mb-1 font-extrabold text-neon">{t.longeropongRulesTitle}</h3>
            <InfoList items={t.longeropongRules} note={t.longeropongRulesNote} />
          </InfoTip>
        }
      />
      <EventButton
        to={EVENTS.contest.path}
        icon={<ShirtIcon />}
        name={t.contestEvent}
        detail={published ? t.resultsOut : locked ? t.resultsComing : voted ? t.doneVoted : detailFor('contest')}
        // Done (green) only once it's fully over: results published and their 15 minutes of "now" passed
        done={published && !resultsNew}
        chip={resultsNew ? { kind: 'live', label: t.liveNow } : locked ? { kind: 'soon', label: t.liveSoon } : chipFor('contest')}
      />
      {/* Sets the timed events apart from the all-night chase: thin, faint and inset, quieter than the footer's line */}
      <hr className="mx-6 border-white/[0.07]" />
      <EventButton
        to={EVENTS.chase.path}
        icon={<PlanetIcon />}
        name={t.chaseEvent}
        detail={t.chaseProgress(solvedCount, total)}
        progress={solvedCount / total}
        done={solvedCount >= total}
      />
    </div>
  )
}
