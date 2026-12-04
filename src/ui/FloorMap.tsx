import { FloorPlanSvg } from '../art/FloorPlanSvg'
import { HazeOverlay } from '../art/HazeOverlay'
import { useSimStore } from '../engine/store'
import { getScenario } from '../engine/timeline'

export function FloorMap() {
  const phase = useSimStore((s) => s.phase)
  const scenarioId = useSimStore((s) => s.scenarioId)
  const hazardLevel = useSimStore((s) => s.hazardLevel)
  const harisCueVisible = useSimStore((s) => s.harisCueVisible)
  const latestAmbientCaption = useSimStore((s) => s.latestAmbientCaption)
  const lastInitiativeTarget = useSimStore((s) => s.lastInitiativeTarget)
  const recordInitiative = useSimStore((s) => s.recordInitiative)

  const scenario = getScenario(scenarioId)
  const isSilence = phase === 'silence'

  return (
    <section
      className="relative flex h-full flex-col rounded-xl border border-[#D5CEC0] bg-[#FAF6EE] p-3 shadow-xs overflow-hidden"
      aria-label="Floor 4 workspace view"
    >
      {/* Screen-reader static line during 15 s silence (Section 2 & 11: aria-live off during silence) */}
      {isSilence && (
        <p className="sr-only" data-testid="silence-sr-description">
          {scenario.screenReaderSilenceLine}
        </p>
      )}

      <div className="flex items-center justify-between gap-2 pb-2 text-xs text-[#64748B]">
        <span className="font-medium text-[#1F2933]">{scenario.locationLabel}</span>
        {!isSilence && <span>Architectural Plan · Corridor &amp; Exits</span>}
      </div>

      <div className="relative flex-1 min-h-0 flex items-center justify-center">
        <FloorPlanSvg
          phase={phase}
          hazardLevel={hazardLevel}
          harisCueVisible={harisCueVisible}
          lastInitiativeTarget={lastInitiativeTarget}
          onHotspotActivate={(id) => recordInitiative(id)}
          showAssemblyArrow={false}
        />
        <HazeOverlay hazardLevel={isSilence ? 0 : hazardLevel} />
      </div>

      {/* Reserved caption strip (never shown during silence; ambient cues only, never reacts to choices) */}
      <div className="h-7 shrink-0 flex items-center justify-between border-t border-[#E5DEC9] pt-1.5 text-xs text-[#475569]">
        {!isSilence && latestAmbientCaption ? (
          <span role="status" className="truncate">
            {latestAmbientCaption}
          </span>
        ) : (
          <span className="text-[#64748B]">
            {isSilence ? '' : 'Floor 4 live layout'}
          </span>
        )}
      </div>
    </section>
  )
}
