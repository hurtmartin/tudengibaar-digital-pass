export default function SmallJoin({ text }) {
  // The capture keeps the joining words: even indexes are names, odd ones joiners
  return text.split(/ (B2B|X) /).map((part, i) =>
    i % 2 ? (
      <span key={i} className="mx-[0.3em] text-[0.7em] font-bold opacity-80">
        {part}
      </span>
    ) : (
      part
    ),
  )
}
