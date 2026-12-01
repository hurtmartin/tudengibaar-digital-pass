import { Link } from 'react-router'
import ProgressText from '../ProgressText.jsx'

// One full-width row: icon, then name and status, then (while live or soon) a chip on the right.
// done: darker green fill, the app's "finished" signal, kept quieter than what's still open.
// chip: { kind, label }. 'live' (the event is running) is a solid chip and a slowly breathing glow; 'soon' (up next,
// its start time not reached yet) an outlined chip. Neither shows when done.
// icon: a placeholder until custom button art arrives (see icons.jsx).
// Without `to` it's a plain, smaller card (an event with no page), and `info` (an ⓘ InfoTip) sits at its right end.
export default function EventButton({ to, name, detail, progress, icon, chip, info, done = false }) {
  const showLive = chip?.kind === 'live' && !done
  const showSoon = chip?.kind === 'soon' && !done
  const Card = to ? Link : 'div'
  return (
    <Card
      to={to}
      className={`glow-neon relative flex items-center gap-4 rounded-2xl px-4 text-left ${
        to
          ? 'min-h-20 py-3 transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon'
          : 'min-h-14 py-2'
      } ${
        done ? 'bg-neon-dim' : 'bg-surface/85'
      } ${showLive ? 'animate-live-breathe' : ''}`}
    >
      <span className={`shrink-0 ${done ? 'text-ink' : 'text-neon'}`}>{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={`${to ? 'text-base' : 'text-sm'} leading-tight font-extrabold tracking-wide text-ink uppercase`}>{name}</span>
        {done ? (
          <span className="text-sm font-bold text-ink tabular-nums">✓ {detail}</span>
        ) : progress == null ? (
          <span className="text-glow text-sm font-bold text-neon tabular-nums">{detail}</span>
        ) : (
          <ProgressText progress={progress} className="text-sm font-bold">
            {detail}
          </ProgressText>
        )}
      </span>
      {showLive && (
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-neon px-2 py-0.5 text-[0.65rem] font-black tracking-wider text-space uppercase">
          <span className="animate-route-pulse size-1.5 rounded-full bg-space" aria-hidden="true" />
          {chip.label}
        </span>
      )}
      {showSoon && (
        <span className="shrink-0 rounded-full border border-neon/60 px-2 py-0.5 text-[0.65rem] font-black tracking-wider text-neon uppercase">
          {chip.label}
        </span>
      )}
      {info}
      {/* Chevron: this card is a button that opens a page */}
      {to && (
        <svg
          viewBox="0 0 24 24"
          className={`size-5 shrink-0 ${done ? 'text-ink/80' : 'text-neon/80'}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m9 6 6 6-6 6" />
        </svg>
      )}
    </Card>
  )
}
