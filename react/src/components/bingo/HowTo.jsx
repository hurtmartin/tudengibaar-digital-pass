import InfoTip, { InfoList } from '../InfoTip.jsx'
import { GRID_SIZE, PATTERNS } from '../../lib/lines.js'

const ALL_CELLS = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i)
// The ways to win, drawn as tiny cards: a diagonal, the four corners, the full card
const GUIDE = [PATTERNS['diag-main'], PATTERNS.corners, ALL_CELLS]

function MiniCard({ cells }) {
  const lit = new Set(cells)
  return (
    <div className="grid size-14 grid-cols-4 gap-0.5 rounded-md border border-neon/40 p-1">
      {ALL_CELLS.map((i) => (
        <span key={i} className={`rounded-[2px] ${lit.has(i) ? 'bg-neon shadow-[0_0_4px_var(--color-neon)]' : 'bg-white/10'}`} />
      ))}
    </div>
  )
}

// The how-to opens as a panel over the dimmed page, so the card never resizes
export default function HowTo({ t }) {
  return (
    <div className="relative flex flex-col items-center">
      <InfoTip label={t.howTo} closeLabel={t.close} chevron>
        <InfoList items={t.howToSteps} />
        {/* Pictures instead of words; screen readers get the label */}
        <div role="img" aria-label={t.winPatterns} className="mt-3 flex gap-4">
          {GUIDE.map((cells, i) => (
            <MiniCard key={i} cells={cells} />
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">{t.prizeHint}</p>
      </InfoTip>
    </div>
  )
}
