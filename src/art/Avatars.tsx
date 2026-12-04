import type { CharacterId } from '../engine/decisions'

interface AvatarProps {
  character: CharacterId
  pose?: 'calm' | 'uneasy'
  size?: number
  className?: string
}

const PALETTES: Record<CharacterId, { bg: string; shirt: string; hair: string; skin: string }> = {
  priya: { bg: '#E5EDF7', shirt: '#4A6FA5', hair: '#232B38', skin: '#D49A73' },
  dev: { bg: '#E8EFEA', shirt: '#3B6E6C', hair: '#1E242E', skin: '#C78A63' },
  haris: { bg: '#EDE9E0', shirt: '#6C6458', hair: '#2B2724', skin: '#DCAA86' },
  meera: { bg: '#EAEAF4', shirt: '#5D689E', hair: '#27232E', skin: '#CE926D' },
  anil: { bg: '#E4EAF2', shirt: '#344966', hair: '#4A5568', skin: '#C98F6B' },
  system: { bg: '#EAE4D8', shirt: '#4A6FA5', hair: '#1F2933', skin: '#D9D2C5' },
}

/**
 * Hand-authored flat character avatars with alternate calm/uneasy poses swapped strictly by state (Section 8.3).
 */
export function CharacterAvatar({
  character,
  pose = 'calm',
  size = 36,
  className = '',
}: AvatarProps) {
  const p = PALETTES[character] ?? PALETTES.system

  if (character === 'system') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        className={className}
        aria-hidden="true"
      >
        <circle cx="20" cy="20" r="19" fill={p.bg} stroke="#CBD5E1" strokeWidth="1" />
        <rect x="13" y="13" width="14" height="14" rx="3" fill="#4A6FA5" opacity="0.2" />
        <circle cx="20" cy="20" r="4" fill="#4A6FA5" />
      </svg>
    )
  }

  const isUneasy = pose === 'uneasy'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="19" fill={p.bg} stroke="#D5CEC0" strokeWidth="1" />
      {/* Shoulders */}
      <path
        d={isUneasy ? 'M9 36c1.5-6 5.5-8.5 11-8.5s9.5 2.5 11 8.5' : 'M8 36c1.5-7 5.5-9.5 12-9.5s10.5 2.5 12 9.5'}
        fill={p.shirt}
      />
      {/* Neck */}
      <rect x="17.5" y="22.5" width="5" height="5" rx="2" fill={p.skin} />
      {/* Head */}
      <circle cx="20" cy="17.5" r="6.8" fill={p.skin} />
      {/* Hair / Accessories per character */}
      {character === 'priya' && (
        <path
          d="M13 17c0-4.8 3.2-8 7-8s7 3.2 7 8c-1.5-2.2-4-3.2-7-3.2s-5.5 1-7 3.2z"
          fill={p.hair}
        />
      )}
      {character === 'meera' && (
        <>
          <path d="M13 18c0-5 3-8.5 7-8.5s7 3.5 7 8.5c-2-2.5-4.5-3.4-7-3.4s-5 0.9-7 3.4z" fill={p.hair} />
          <circle cx="26.5" cy="13.5" r="2.6" fill={p.hair} />
        </>
      )}
      {character === 'dev' && (
        <path d="M13.2 16c.5-4 3.5-6.6 6.8-6.6 3.5 0 6.3 2.5 6.8 6.6-1.8-1.6-4.2-2.1-6.8-2.1-2.5 0-5 .5-6.8 2.1z" fill={p.hair} />
      )}
      {character === 'haris' && (
        <>
          <path d="M13.5 16c.4-3.8 3.2-6.2 6.5-6.2s6.1 2.4 6.5 6.2c-2-1.4-4-1.8-6.5-1.8s-4.5.4-6.5 1.8z" fill={p.hair} />
          {/* Headphones */}
          <path d="M12.5 17.5a7.5 7.5 0 0 1 15 0" fill="none" stroke="#1F2933" strokeWidth="1.6" />
          <rect x="11.2" y="15.5" width="2.4" height="5" rx="1.2" fill="#1F2933" />
          <rect x="26.4" y="15.5" width="2.4" height="5" rx="1.2" fill="#1F2933" />
        </>
      )}
      {character === 'anil' && (
        <>
          <path d="M13.5 15.5c.7-3.6 3.2-5.8 6.5-5.8s5.8 2.2 6.5 5.8c-2-1.2-4.2-1.6-6.5-1.6s-4.5.4-6.5 1.6z" fill={p.hair} />
          {/* Glasses */}
          <rect x="15.2" y="16.3" width="3.8" height="2.6" rx="0.6" fill="none" stroke="#1F2933" strokeWidth="1" />
          <rect x="21" y="16.3" width="3.8" height="2.6" rx="0.6" fill="none" stroke="#1F2933" strokeWidth="1" />
          <line x1="19" y1="17.5" x2="21" y2="17.5" stroke="#1F2933" strokeWidth="1" />
        </>
      )}

      {/* Facial expression swapped by pose (static) */}
      <circle cx="17.5" cy="17.8" r="0.85" fill="#1F2933" />
      <circle cx="22.5" cy="17.8" r="0.85" fill="#1F2933" />
      {isUneasy ? (
        <>
          <line x1="16" y1="15.5" x2="18.6" y2="16.1" stroke="#1F2933" strokeWidth="0.9" strokeLinecap="round" />
          <line x1="24" y1="15.5" x2="21.4" y2="16.1" stroke="#1F2933" strokeWidth="0.9" strokeLinecap="round" />
          <path d="M17.5 21.5c1.5-.8 3.5-.8 5 0" fill="none" stroke="#1F2933" strokeWidth="1.1" strokeLinecap="round" />
        </>
      ) : (
        <path d="M17.5 20.8c1.4 1 3.6 1 5 0" fill="none" stroke="#1F2933" strokeWidth="1.1" strokeLinecap="round" />
      )}
    </svg>
  )
}
