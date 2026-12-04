import type { SVGProps } from 'react'

export type SimIconName =
  | 'door'
  | 'lift'
  | 'stairwell'
  | 'pull_station'
  | 'phone'
  | 'bag'
  | 'laptop'
  | 'megaphone'
  | 'clock'

interface SimIconProps extends SVGProps<SVGSVGElement> {
  name: SimIconName
  size?: number
}

export function SimIcon({ name, size = 18, className, ...rest }: SimIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className,
    ...rest,
  }

  switch (name) {
    case 'door':
      return (
        <svg {...common}>
          <path d="M5 20V4h10v16" />
          <path d="M3 20h18" />
          <circle cx="12.5" cy="12" r="1" fill="currentColor" stroke="none" />
          <path d="M15 7h4v13" strokeDasharray="2 2" />
        </svg>
      )
    case 'lift':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <line x1="12" y1="5" x2="12" y2="20" />
          <path d="M8 10l1.5-2L11 10" />
          <path d="M13 13l1.5 2L16 13" />
        </svg>
      )
    case 'stairwell':
      return (
        <svg {...common}>
          <path d="M4 19h4v-4h4v-4h4V7h4" />
          <path d="M4 12l5-5" />
          <path d="M7 7h2v2" />
        </svg>
      )
    case 'pull_station':
      return (
        <svg {...common}>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <rect x="8.5" y="7" width="7" height="5" rx="0.8" />
          <path d="M9 15h6l-1 3h-4z" />
        </svg>
      )
    case 'phone':
      return (
        <svg {...common}>
          <rect x="7" y="2.5" width="10" height="19" rx="2" />
          <line x1="10.5" y1="5.5" x2="13.5" y2="5.5" />
          <circle cx="12" cy="18" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'bag':
      return (
        <svg {...common}>
          <path d="M6 8h12l1 12H5L6 8z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          <line x1="9" y1="12" x2="15" y2="12" />
        </svg>
      )
    case 'laptop':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="10" rx="1.5" />
          <path d="M2 18h20" />
          <path d="M5 15l-1 3h16l-1-3" />
        </svg>
      )
    case 'megaphone':
      return (
        <svg {...common}>
          <path d="M4 11v2l11 4V7L4 11z" />
          <path d="M18 9.5a4 4 0 0 1 0 5" />
          <path d="M7 14.5l1.5 4.5h2l-1-4" />
        </svg>
      )
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        </svg>
      )
  }
}
