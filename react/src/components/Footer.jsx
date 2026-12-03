import { ORGANISERS, SPONSORS } from '../data/organisers.js'

// One row per group
function LogoGroup({ logos }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
      {logos.map(({ src, alt, width, height }) => (
        <img key={alt} src={src} alt={alt} width={width} height={height} className="h-5 w-auto opacity-80" />
      ))}
    </div>
  )
}

export function SponsorLogos() {
  return (
    <div className="@container w-full">
      <div className="grid grid-cols-2 place-items-center gap-x-6 gap-y-3 @min-[23rem]:flex @min-[23rem]:flex-wrap @min-[23rem]:items-center @min-[23rem]:justify-center">
        {SPONSORS.map(({ src, alt, width, height }) => (
          <img key={alt} src={src} alt={alt} width={width} height={height} className="h-5 w-auto opacity-80" />
        ))}
      </div>
    </div>
  )
}

export default function Footer() {
  return (
    // Organisers on top, sponsors below. Gaps keep the logos' clear space: one logo height (20px) beside each other
    <footer className="flex flex-col items-center gap-4 border-t border-white/10 px-2 pt-4 pb-1">
      <LogoGroup logos={ORGANISERS} />
      <SponsorLogos />
    </footer>
  )
}
