import { useCalm } from '../a11y/useCalm'

interface HazeOverlayProps {
  /** Environment hazard value (0..1), never driven by user choices */
  hazardLevel: number
}

/**
 * Stacked low-opacity SVG haze layers (Section 8.3 #4).
 */
export function HazeOverlay({ hazardLevel }: HazeOverlayProps) {
  const { calm } = useCalm()
  const strength = Math.max(0, Math.min(1, (hazardLevel - 0.14) / 0.8))
  if (strength <= 0.02) return null

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 800 500"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="haze-band-a" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#94A3B8" stopOpacity="0" />
          <stop offset="50%" stopColor="#94A3B8" stopOpacity={0.22 * strength} />
          <stop offset="100%" stopColor="#CBD5E1" stopOpacity={0.08 * strength} />
        </linearGradient>
        <linearGradient id="haze-band-b" x1="0.8" y1="0" x2="0.1" y2="1">
          <stop offset="0%" stopColor="#64748B" stopOpacity={0.2 * strength} />
          <stop offset="65%" stopColor="#94A3B8" stopOpacity={0.1 * strength} />
          <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="800" height="500" fill="url(#haze-band-a)" />
      <rect
        x="0"
        y="0"
        width="800"
        height="500"
        fill="url(#haze-band-b)"
        style={calm ? undefined : { transition: 'opacity 1s ease-out' }}
      />
    </svg>
  )
}
