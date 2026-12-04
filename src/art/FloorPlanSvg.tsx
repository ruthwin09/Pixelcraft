import type { Phase } from '../engine/hidden'

export interface FloorHotspot {
  id: string
  ariaLabel: string
  visibleLabel: string
}

interface FloorPlanSvgProps {
  phase: Phase
  hazardLevel: number
  harisCueVisible: boolean
  lastInitiativeTarget: string | null
  onHotspotActivate: (id: string) => void
  showAssemblyArrow?: boolean
}

/**
 * Hand-authored Floor 4 Architectural SVG Plan (Section 8.3 #1, R3, R8).
 * During the 15s silence (phase === 'silence'), interactive hotspots are focusable
 * and clickable/key-activatable, but display NO tooltips, NO prompts, and NO visible text labels.
 */
export function FloorPlanSvg({
  phase,
  hazardLevel,
  harisCueVisible,
  lastInitiativeTarget,
  onHotspotActivate,
  showAssemblyArrow = false,
}: FloorPlanSvgProps) {
  const isSilence = phase === 'silence'
  const showLabels = !isSilence

  const handleKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onHotspotActivate(id)
    }
  }

  const corridorOpacity = Math.max(0, Math.min(0.42, (hazardLevel - 0.18) * 0.55))

  return (
    <svg
      viewBox="0 0 760 470"
      className="h-full w-full select-none"
      role="img"
      aria-label={
        isSilence
          ? 'Floor 4 architectural plan. Workstation area, corridor, exits, and adjacent rooms.'
          : 'Interactive Floor 4 map with focusable stations and exits.'
      }
    >
      {/* Paper floor base */}
      <rect x="8" y="8" width="744" height="454" rx="14" fill="#FBF8F1" stroke="#D5CEC0" strokeWidth="2" />

      {/* Exterior perimeter walls */}
      <rect x="28" y="28" width="704" height="414" rx="8" fill="#F6F1E7" stroke="#64748B" strokeWidth="3" />

      {/* Main horizontal corridor */}
      <rect x="28" y="182" width="704" height="72" fill="#EFE8DA" stroke="#94A3B8" strokeWidth="1.5" />
      {corridorOpacity > 0.02 && (
        <rect x="28" y="182" width="704" height="72" fill="#94A3B8" opacity={corridorOpacity} />
      )}

      {/* Service shaft (source of fault) */}
      <rect x="330" y="34" width="96" height="58" rx="4" fill="#E2DDD2" stroke="#64748B" strokeWidth="1.5" />
      <line x1="330" y1="34" x2="426" y2="92" stroke="#94A3B8" strokeWidth="1" />
      <line x1="426" y1="34" x2="330" y2="92" stroke="#94A3B8" strokeWidth="1" />
      {showLabels && (
        <text x="378" y="67" textAnchor="middle" fontSize="10" fill="#475569" fontWeight="600">
          SERVICE SHAFT
        </text>
      )}

      {/* Room 4B (Haris) - Top Right */}
      <g
        role="button"
        tabIndex={0}
        aria-label="Room 4B colleague workstation"
        onClick={() => onHotspotActivate('haris-room')}
        onKeyDown={(e) => handleKeyDown(e, 'haris-room')}
        className="cursor-pointer focus:outline-none"
      >
        <rect
          x="520"
          y="34"
          width="204"
          height="148"
          rx="4"
          fill={lastInitiativeTarget === 'haris-room' ? '#E4ECF5' : '#FAF6EE'}
          stroke="#4A6FA5"
          strokeWidth={lastInitiativeTarget === 'haris-room' ? '2.2' : '1.4'}
        />
        {/* Glass partition */}
        <line x1="520" y1="182" x2="660" y2="182" stroke="#4A6FA5" strokeWidth="3" strokeDasharray="6 3" />
        {/* Haris desk */}
        <rect x="572" y="72" width="100" height="44" rx="4" fill="#E5DEC9" stroke="#8C8270" strokeWidth="1.2" />
        <circle cx="622" cy="134" r="11" fill="#D5CEC0" stroke="#64748B" strokeWidth="1.2" />
        {showLabels && (
          <text x="622" y="56" textAnchor="middle" fontSize="11" fill="#1F2933" fontWeight="600">
            Room 4B · Haris {harisCueVisible ? '(on call)' : ''}
          </text>
        )}
      </g>

      {/* Open-plan workstation bay (Bottom Left: Your desk, Priya, Meera, Dev) */}
      <rect x="34" y="264" width="430" height="170" rx="6" fill="#FAF6EE" stroke="#CBD5E1" strokeWidth="1.2" />

      {/* Partition lines */}
      <line x1="185" y1="274" x2="185" y2="424" stroke="#CBD5E1" strokeWidth="2" />
      <line x1="325" y1="274" x2="325" y2="424" stroke="#CBD5E1" strokeWidth="2" />

      {/* User's chair & desk (Hotspot) */}
      <g
        role="button"
        tabIndex={0}
        aria-label="Your workstation desk and chair"
        onClick={() => onHotspotActivate('user-desk')}
        onKeyDown={(e) => handleKeyDown(e, 'user-desk')}
        className="cursor-pointer focus:outline-none"
      >
        <rect
          x="62"
          y="290"
          width="102"
          height="52"
          rx="5"
          fill={lastInitiativeTarget === 'user-desk' ? '#DCE7F5' : '#E5DEC9'}
          stroke="#4A6FA5"
          strokeWidth="1.8"
        />
        <rect x="86" y="298" width="54" height="26" rx="2" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
        <circle cx="113" cy="364" r="13" fill="#4A6FA5" opacity="0.22" stroke="#4A6FA5" strokeWidth="1.5" />
        {showLabels && (
          <text x="113" y="394" textAnchor="middle" fontSize="11" fill="#1F2933" fontWeight="600">
            Your Desk
          </text>
        )}
      </g>

      {/* Colleague Priya & Meera desks (Hotspot) */}
      <g
        role="button"
        tabIndex={0}
        aria-label="Colleagues Priya and Meera desks"
        onClick={() => onHotspotActivate('colleague-desk')}
        onKeyDown={(e) => handleKeyDown(e, 'colleague-desk')}
        className="cursor-pointer focus:outline-none"
      >
        <rect
          x="204"
          y="290"
          width="102"
          height="52"
          rx="5"
          fill={lastInitiativeTarget === 'colleague-desk' ? '#DCE7F5' : '#E5DEC9'}
          stroke="#8C8270"
          strokeWidth="1.5"
        />
        <circle cx="232" cy="364" r="11" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
        <circle cx="278" cy="364" r="11" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
        {showLabels && (
          <text x="255" y="394" textAnchor="middle" fontSize="11" fill="#1F2933" fontWeight="500">
            Priya · Meera
          </text>
        )}
      </g>

      {/* Dev desk */}
      <g>
        <rect x="344" y="290" width="102" height="52" rx="5" fill="#E5DEC9" stroke="#8C8270" strokeWidth="1.2" />
        <circle cx="395" cy="364" r="11" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
        {showLabels && (
          <text x="395" y="394" textAnchor="middle" fontSize="11" fill="#1F2933" fontWeight="500">
            Dev
          </text>
        )}
      </g>

      {/* Corridor Door (Hotspot) */}
      <g
        role="button"
        tabIndex={0}
        aria-label="Main corridor fire door"
        onClick={() => onHotspotActivate('corridor-door')}
        onKeyDown={(e) => handleKeyDown(e, 'corridor-door')}
        className="cursor-pointer focus:outline-none"
      >
        <rect
          x="284"
          y="246"
          width="66"
          height="18"
          rx="3"
          fill={lastInitiativeTarget === 'corridor-door' ? '#4A6FA5' : '#CBD5E1'}
          stroke="#1F2933"
          strokeWidth="1.3"
        />
        <path d="M292 254a24 24 0 0 1 24-22v22" fill="none" stroke="#64748B" strokeWidth="1.2" strokeDasharray="3 2" />
        {showLabels && (
          <text x="317" y="236" textAnchor="middle" fontSize="10" fill="#1F2933" fontWeight="600">
            Corridor Door
          </text>
        )}
      </g>

      {/* Alarm Pull Station (Hotspot, unlabeled during silence) */}
      <g
        role="button"
        tabIndex={0}
        aria-label="Wall manual alarm pull station"
        onClick={() => onHotspotActivate('alarm-pull')}
        onKeyDown={(e) => handleKeyDown(e, 'alarm-pull')}
        className="cursor-pointer focus:outline-none"
      >
        <rect
          x="456"
          y="250"
          width="24"
          height="28"
          rx="4"
          fill={lastInitiativeTarget === 'alarm-pull' ? '#4A6FA5' : '#E2E8F0'}
          stroke="#475569"
          strokeWidth="1.5"
        />
        <rect x="462" y="256" width="12" height="10" rx="1.5" fill="#F8FAFC" stroke="#475569" strokeWidth="1" />
        {showLabels && (
          <text x="468" y="294" textAnchor="middle" fontSize="9.5" fill="#475569" fontWeight="600">
            Pull Station
          </text>
        )}
      </g>

      {/* Lift Lobby (Top Left) */}
      <g
        role="button"
        tabIndex={0}
        aria-label="Passenger lifts lobby"
        onClick={() => onHotspotActivate('lift')}
        onKeyDown={(e) => handleKeyDown(e, 'lift')}
        className="cursor-pointer focus:outline-none"
      >
        <rect
          x="176"
          y="36"
          width="136"
          height="136"
          rx="6"
          fill={lastInitiativeTarget === 'lift' ? '#DCE7F5' : '#F1EDE4'}
          stroke="#64748B"
          strokeWidth="1.6"
        />
        <rect x="194" y="58" width="44" height="44" rx="3" fill="#FAF6EE" stroke="#64748B" strokeWidth="1.2" />
        <rect x="250" y="58" width="44" height="44" rx="3" fill="#FAF6EE" stroke="#64748B" strokeWidth="1.2" />
        <line x1="194" y1="58" x2="238" y2="102" stroke="#94A3B8" strokeWidth="1" />
        <line x1="250" y1="58" x2="294" y2="102" stroke="#94A3B8" strokeWidth="1" />
        {showLabels && (
          <text x="244" y="136" textAnchor="middle" fontSize="11" fill="#1F2933" fontWeight="600">
            Lifts (A & B)
          </text>
        )}
      </g>

      {/* Primary Stairwell (Top Left corner) */}
      <g
        role="button"
        tabIndex={0}
        aria-label="West stairwell exit"
        onClick={() => onHotspotActivate('stairwell')}
        onKeyDown={(e) => handleKeyDown(e, 'stairwell')}
        className="cursor-pointer focus:outline-none"
      >
        <rect
          x="36"
          y="36"
          width="124"
          height="136"
          rx="6"
          fill={lastInitiativeTarget === 'stairwell' ? '#DCE7F5' : '#EBF2FA'}
          stroke="#4A6FA5"
          strokeWidth="1.8"
        />
        {/* Stair treads */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line
            key={i}
            x1="52"
            y1={54 + i * 11}
            x2="144"
            y2={54 + i * 11}
            stroke="#4A6FA5"
            strokeWidth="1.4"
          />
        ))}
        {showLabels && (
          <text x="98" y="144" textAnchor="middle" fontSize="11" fill="#1F2933" fontWeight="600">
            Stairwell West
          </text>
        )}
      </g>

      {/* Secondary / Other Exit (Bottom Right) */}
      <g
        role="button"
        tabIndex={0}
        aria-label="East alternate stairwell exit"
        onClick={() => onHotspotActivate('other-exit')}
        onKeyDown={(e) => handleKeyDown(e, 'other-exit')}
        className="cursor-pointer focus:outline-none"
      >
        <rect
          x="530"
          y="264"
          width="194"
          height="170"
          rx="6"
          fill={lastInitiativeTarget === 'other-exit' ? '#DCE7F5' : '#EBF2FA'}
          stroke="#4A6FA5"
          strokeWidth="1.8"
        />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line
            key={i}
            x1="560"
            y1={288 + i * 12}
            x2="694"
            y2={288 + i * 12}
            stroke="#4A6FA5"
            strokeWidth="1.4"
          />
        ))}
        {showLabels && (
          <text x="627" y="392" textAnchor="middle" fontSize="11" fill="#1F2933" fontWeight="600">
            Other Exit (East Stairs)
          </text>
        )}
      </g>

      {/* Assembly arrow (hidden until late / report, Section 8.3 #1) */}
      {showAssemblyArrow && (
        <g>
          <path
            d="M113 316 L113 218 L98 218 L98 110"
            fill="none"
            stroke="#4A6FA5"
            strokeWidth="3"
            strokeDasharray="6 4"
          />
          <polygon points="98,96 90,112 106,112" fill="#4A6FA5" />
          <text x="112" y="212" fontSize="10.5" fill="#4A6FA5" fontWeight="700">
            Assembly Plaza Route
          </text>
        </g>
      )}
    </svg>
  )
}
