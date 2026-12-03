import { useOutletContext } from 'react-router'
import InfoTip, { InfoList } from '../components/InfoTip.jsx'
import ContestResults from '../components/contest/ContestResults.jsx'
import { EVENTS, contestPhase } from '../data/events.js'
import { useContest } from '../hooks/useContest.js'
import { useNow } from '../hooks/useNow.js'

export default function ContestPage() {
  const { t } = useOutletContext()
  const now = useNow()
  const { state, winners, loading } = useContest()

  if (loading) return <Message>{t.loading}</Message>
  const phase = contestPhase(now, state)

  return (
    <div className="flex flex-1 flex-col items-center gap-5 pt-4">
      {phase === 'register' && (
        <Card
          title={t.contestRegisterTitle}
          info={
            <InfoTip ariaLabel={t.contestInfoLabel} closeLabel={t.close} className="-ml-1.5">
              <InfoList items={t.contestSteps} />
            </InfoTip>
          }
        >
          <p className="text-base font-semibold text-ink">{t.contestRegisterText(EVENTS.contest.formCloses)}</p>
          <a
            href={EVENTS.contest.formUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 flex min-h-12 items-center justify-center rounded-xl bg-neon px-6 font-extrabold tracking-wider text-space uppercase transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon"
          >
            {t.contestRegister} ↗
          </a>
        </Card>
      )}

      {phase === 'judging' && (
        <Card title={t.contestJudgingTitle}>
          <p className="text-base font-semibold text-ink">
            {t.contestJudgingText(EVENTS.contest.time, t.floor(EVENTS.contest.floor))}
          </p>
        </Card>
      )}

      {phase === 'published' && (
        // The ⓘ sits right after the heading, its panel full width under this row; pl-[38px] keeps the heading centred
        <div className="relative flex w-full items-center justify-center pl-[38px]">
          <h2 className="text-glow text-2xl font-black text-neon uppercase">{t.contestWinners}</h2>
          <InfoTip ariaLabel={t.prizeInfoLabel} closeLabel={t.close} className="-ml-1.5">
            <InfoList items={t.prizeSteps} />
          </InfoTip>
        </div>
      )}

      <ContestResults t={t} winners={phase === 'published' ? winners : null} />
    </div>
  )
}

function Card({ title, info = null, children }) {
  return (
    <section className="glow-neon relative flex w-full flex-col items-center gap-3 rounded-2xl bg-surface/85 px-5 py-5 text-center">
      <div className={`flex items-center justify-center ${info ? 'pl-[38px]' : ''}`}>
        <h2 className="text-xl font-black text-neon uppercase">{title}</h2>
        {info}
      </div>
      {children}
    </section>
  )
}

function Message({ children }) {
  return (
    <div className="flex flex-col items-center gap-4 pt-6 text-center text-lg font-semibold text-ink">
      {children}
    </div>
  )
}
