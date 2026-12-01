import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'
import AnswerSheet from '../components/chase/AnswerSheet.jsx'
import { FullCelebration, Toast } from '../components/Celebration.jsx'
import PlanetCanvas from '../components/chase/PlanetCanvas.jsx'
import { ROUTE_DRAW_MS } from '../constants.js'
import InfoTip, { InfoList } from '../components/InfoTip.jsx'
import { PLANETS } from '../data/planets.js'
import { useChase } from '../hooks/useChase.js'
import { glideIntoViewOnOpen, prefersReducedMotion } from '../lib/glide.js'

function scrollToPlanet(index, smooth) {
  document
    .getElementById(PLANETS[index].id)
    ?.scrollIntoView({ behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto', block: 'center' })
}

export default function ChasePage() {
  const { t } = useOutletContext()
  const { solvedCount, total, statusOf, submit, justSolved, celebrating, dismiss } = useChase()
  const [openIndex, setOpenIndex] = useState(null)
  const [toast, setToast] = useState(null)
  const [showComplete, setShowComplete] = useState(false)
  const closeSheet = useCallback(() => setOpenIndex(null), [])
  const closeToast = useCallback(() => setToast(null), [])
  // The next planet when the page opened (progress is saved, so this survives a reload)
  const [startAt] = useState(solvedCount)

  // Bring the next planet into view on open: a stoppable glide, or a jump with reduced motion
  useEffect(() => {
    if (startAt < total) return glideIntoViewOnOpen(document.getElementById(PLANETS[startAt].id))
  }, [startAt, total])

  // After a solve, bring the newly unlocked planet into view
  useEffect(() => {
    if (justSolved === null || justSolved + 1 >= total) return
    const timer = setTimeout(() => scrollToPlanet(justSolved + 1, true), prefersReducedMotion() ? 0 : ROUTE_DRAW_MS)
    return () => clearTimeout(timer)
  }, [justSolved, total])

  // Let the finished route glow for a moment before the takeover
  useEffect(() => {
    if (!celebrating) return
    const timer = setTimeout(() => setShowComplete(true), prefersReducedMotion() ? 0 : ROUTE_DRAW_MS)
    return () => clearTimeout(timer)
  }, [celebrating])

  function handlePlanet(i) {
    const status = statusOf(i)
    if (status === 'next') return setOpenIndex(i)
    // key restarts the toast when the same message is triggered again
    setToast({ key: Date.now(), message: status === 'solved' ? t.solvedToast : t.findFirst(solvedCount + 1) })
    // A locked planet also shows where the next one is
    if (status === 'locked') scrollToPlanet(solvedCount, true)
  }

  return (
    <>
      <PlanetCanvas
        planets={PLANETS}
        solvedCount={solvedCount}
        statusOf={statusOf}
        justSolved={justSolved}
        t={t}
        onPlanet={handlePlanet}
      >
        <div className="relative z-20 flex flex-col items-center">
          <InfoTip label={t.howTo} closeLabel={t.close} chevron>
            <InfoList items={t.chaseSteps} note={t.chaseDisclaimer} />
          </InfoTip>
          <p className="-mt-1 text-xs font-semibold text-muted tabular-nums">{t.chaseProgress(solvedCount, total)}</p>
        </div>
      </PlanetCanvas>

      {openIndex !== null && (
        <AnswerSheet
          key={openIndex}
          number={openIndex + 1}
          total={total}
          t={t}
          onSubmit={(answer) => submit(openIndex, answer)}
          onClose={closeSheet}
        />
      )}

      {toast && <Toast key={toast.key} messages={[toast.message]} onDone={closeToast} closeLabel={t.close} />}
      {showComplete && (
        <FullCelebration
          title={t.chaseTitle}
          text={t.chaseText}
          closeLabel={t.fullClose}
          onClose={() => {
            setShowComplete(false)
            dismiss()
          }}
        />
      )}
    </>
  )
}
