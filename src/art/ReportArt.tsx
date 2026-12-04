import type { PersonOutcome } from '../engine/report'

/**
 * Custom SVG report illustrations (Section 8.3 #5):
 * 1. Silhouette row (5 people on the floor)
 * 2. Blank 15-second poster motif
 * 3. Practised egress sequence diagram
 */
export function PeopleSilhouetteRow({ people }: { people: PersonOutcome[] }) {
  return (
    <div className="grid grid-cols-5 gap-3">
      {people.map((person) => {
        const badgeColor =
          person.status === 'got out early'
            ? '#70A288'
            : person.status === 'got out late'
              ? '#E0A33A'
              : '#94A3B8'

        return (
          <div
            key={person.id}
            className="rounded-lg border border-white/10 bg-[#171C24] p-3 text-left flex flex-col justify-between"
          >
            <div>
              <svg viewBox="0 0 64 72" className="h-14 w-12 mb-2" aria-hidden="true">
                <circle cx="32" cy="18" r="10" fill={badgeColor} opacity="0.9" />
                <path
                  d="M14 66c1.5-16 8-24 18-24s16.5 8 18 24H14z"
                  fill={badgeColor}
                  opacity="0.72"
                />
              </svg>
              <div className="text-sm font-semibold text-[#F6F1E7]">{person.name}</div>
              <div className="text-xs text-[#94A3B8] mb-2">{person.role}</div>
            </div>
            <div>
              <span
                className="inline-block rounded px-2 py-0.5 text-[11px] font-medium mb-2"
                style={{ backgroundColor: `${badgeColor}24`, color: badgeColor }}
              >
                {person.status}
              </span>
              <p className="text-xs leading-relaxed text-[#CBD5E1]">{person.sentence}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function FifteenSecondsPosterSvg({ waited }: { waited: boolean }) {
  return (
    <svg viewBox="0 0 360 80" className="w-64 h-14 mx-auto" aria-hidden="true">
      <line x1="20" y1="40" x2="340" y2="40" stroke="#334155" strokeWidth="1.5" />
      <circle cx="20" cy="40" r="3.5" fill="#94A3B8" />
      <circle cx="340" cy="40" r="3.5" fill={waited ? '#E0A33A' : '#70A288'} />
      <text x="180" y="26" textAnchor="middle" fontSize="11" fill="#94A3B8" letterSpacing="2">
        00:00 — 00:15
      </text>
    </svg>
  )
}

export function BetterSequenceDiagramSvg() {
  const steps = [
    'Leave early',
    'Feel the door',
    'Avoid lifts',
    'Tell neighbours',
    'Report missing',
  ]
  return (
    <svg viewBox="0 0 700 100" className="w-full h-24" role="img" aria-label="Practised five-step emergency egress sequence">
      {steps.map((step, idx) => {
        const x = 16 + idx * 138
        return (
          <g key={step}>
            <rect x={x} y="20" width="118" height="54" rx="8" fill="#171C24" stroke="#E0A33A" strokeOpacity="0.45" />
            <text x={x + 59} y="41" textAnchor="middle" fontSize="10" fill="#E0A33A" fontWeight="600">
              STEP {idx + 1}
            </text>
            <text x={x + 59} y="59" textAnchor="middle" fontSize="11.5" fill="#F6F1E7" fontWeight="500">
              {step}
            </text>
            {idx < steps.length - 1 && (
              <path d={`M ${x + 120} 47 L ${x + 136} 47`} stroke="#E0A33A" strokeWidth="1.5" />
            )}
          </g>
        )
      })}
    </svg>
  )
}
