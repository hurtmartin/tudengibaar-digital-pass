// Classic 2-1-3 podium: 1st in the middle and tallest
const PILLARS = [
  { place: 2, height: 'h-36' },
  { place: 1, height: 'h-44' },
  { place: 3, height: 'h-28' },
]

// The jury's top 3. `winners` ([{ place, name, description }]) is null until the admins publish: then the podium
// is a ghost of question marks. Above each pillar the name; on the green the outfit's short description.
// Published, the green fills the outline from the bottom up on mount.
export default function ContestResults({ t, winners }) {
  const ghost = !winners
  return (
    <section aria-label={t.podium} className="mt-[min(100px,12dvh)] flex w-full shrink-0 items-end gap-2">
      {ghost && <p className="sr-only">{t.resultsPending}</p>}
      {PILLARS.map(({ place, height }) => {
        const winner = winners?.find((w) => w.place === place)
        return (
          <div key={place} aria-hidden={ghost} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div className="flex min-h-9 w-full items-end justify-center text-center">
              {winner ? (
                <span className="max-w-full text-base leading-tight font-black wrap-anywhere text-ink">{winner.name}</span>
              ) : (
                <span className="text-2xl font-black text-neon/50">?</span>
              )}
            </div>
            <div className={`relative w-full overflow-hidden rounded-t-2xl border-2 border-b-0 border-neon/70 ${height}`}>
              {winner && <div aria-hidden="true" className="animate-pillar-fill absolute inset-0 origin-bottom bg-neon" />}
              <div className="relative flex h-full flex-col items-center justify-between px-1 pt-2 pb-2 text-center">
                <span className={`max-w-full text-xs leading-tight font-bold wrap-anywhere ${winner ? 'text-space/75' : 'text-neon/50'}`}>
                  {winner ? winner.description : '?'}
                </span>
                <span className={`text-4xl font-black tabular-nums ${winner ? 'text-space/40' : 'text-neon/30'}`}>{place}</span>
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}
