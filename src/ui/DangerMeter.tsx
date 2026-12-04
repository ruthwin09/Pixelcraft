import { useCalm } from '../a11y/useCalm'
import { getHazardBand } from '../engine/timeline'

interface DangerMeterProps {
  hazardLevel: number
  mutedChrome?: boolean
}

/**
 * Live environment danger meter (R5, R9).
 * Shows the environment hazard curve ONLY, never reacts to user choices.
 * Uses soft blue/amber tones (no red anywhere in live phase, Section 8.1).
 */
export function DangerMeter({ hazardLevel, mutedChrome = false }: DangerMeterProps) {
  const { calm } = useCalm()
  const band = getHazardBand(hazardLevel)
  const pct = Math.round(Math.max(5, Math.min(98, hazardLevel * 100)))

  const fillColor =
    band === 'Low'
      ? '#4A6FA5'
      : band === 'Moderate'
        ? '#5B7BA6'
        : band === 'Elevated'
          ? '#B7883E'
          : '#C78A28'

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-2 py-1 min-w-[148px] lg:min-w-[195px] shrink ${
        mutedChrome ? 'border-[#D5CEC0] bg-[#FAF6EE]/80 opacity-85' : 'border-[#CBD5E1] bg-white'
      }`}
      data-testid="danger-meter"
      aria-label={`Hazard level (environment): ${band}`}
    >
      <span
        className={`h-2.5 w-2.5 rounded-full shrink-0 ${!calm && !mutedChrome ? 'hazard-pulse' : ''}`}
        style={{ backgroundColor: fillColor }}
        aria-hidden="true"
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-[#475569] font-medium">
          <span>Hazard level (environment)</span>
          <span className="font-semibold text-[#1F2933]">{band}</span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
          <div
            className="h-full rounded-full"
            style={{
              width: `${pct}%`,
              backgroundColor: fillColor,
              transition: calm ? 'none' : 'width 240ms linear, background-color 600ms ease',
            }}
          />
        </div>
      </div>
    </div>
  )
}
