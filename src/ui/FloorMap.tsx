import { useState } from 'react'
import { Motion } from '../a11y/Motion'
import { FloorPlanSvg } from '../art/FloorPlanSvg'
import { HazeOverlay } from '../art/HazeOverlay'
import Particles from '../components/reactbits/Particles'
import { useSimStore } from '../engine/store'
import { getScenario } from '../engine/timeline'
import { Floor4Interior3D } from '../scene3d/Floor4Interior3D'

const SPATIAL_HOTSPOTS = [
  { id: 'user-desk', ariaLabel: 'Your workstation desk and chair', label: 'Your Desk', left: '14%', top: '68%' },
  { id: 'colleague-desk', ariaLabel: 'Colleagues Priya and Meera desks', label: 'Priya · Meera', left: '36%', top: '68%' },
  { id: 'corridor-door', ariaLabel: 'Main corridor fire door', label: 'Corridor Door', left: '46%', top: '48%' },
  { id: 'alarm-pull', ariaLabel: 'Wall manual alarm pull station', label: 'Pull Station', left: '61%', top: '51%' },
  { id: 'haris-room', ariaLabel: 'Room 4B colleague workstation', label: 'Room 4B · Haris', left: '78%', top: '26%' },
  { id: 'lift', ariaLabel: 'Passenger lifts lobby', label: 'Lifts (A & B)', left: '34%', top: '25%' },
  { id: 'stairwell', ariaLabel: 'West stairwell exit', label: 'Stairwell West', left: '14%', top: '25%' },
  { id: 'other-exit', ariaLabel: 'East alternate stairwell exit', label: 'Other Exit', left: '80%', top: '70%' },
] as const

export function FloorMap() {
  const phase = useSimStore((s) => s.phase)
  const scenarioId = useSimStore((s) => s.scenarioId)
  const cameraPerspective = useSimStore((s) => s.cameraPerspective)
  const setCameraPerspective = useSimStore((s) => s.setCameraPerspective)
  const hazardLevel = useSimStore((s) => s.hazardLevel)
  const harisCueVisible = useSimStore((s) => s.harisCueVisible)
  const latestAmbientCaption = useSimStore((s) => s.latestAmbientCaption)
  const lastInitiativeTarget = useSimStore((s) => s.lastInitiativeTarget)
  const activeDecision = useSimStore((s) => s.activeDecision)
  const recordInitiative = useSimStore((s) => s.recordInitiative)

  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d')
  const scenario = getScenario(scenarioId)
  const isSilence = phase === 'silence'

  return (
    <section
      className="relative flex h-full flex-col rounded-xl border border-[#D5CEC0] bg-[#FAF6EE] p-3 shadow-sm overflow-hidden"
      aria-label="Floor 4 workspace view"
    >
      {/* Screen-reader static line during 15 s silence (Section 2 & 11: aria-live off during silence) */}
      {isSilence && (
        <p className="sr-only" data-testid="silence-sr-description">
          {scenario.screenReaderSilenceLine}
        </p>
      )}

      <div className="flex items-center justify-between gap-2 pb-2 text-xs text-[#475569]">
        <span className="font-semibold text-[#1F2933]">{scenario.locationLabel}</span>
        {!isSilence && (
          <div className="flex items-center gap-2">
            {viewMode === '3d' && (
              <div
                className="inline-flex items-center rounded-lg border border-[#D5CEC0] bg-[#EFE8DA] p-0.5 text-[11px]"
                role="group"
                aria-label="Camera perspective"
              >
                {(['1st', '2nd', '3rd'] as const).map((persp) => (
                  <button
                    key={persp}
                    type="button"
                    data-testid={`persp-${persp}`}
                    onClick={() => setCameraPerspective(persp)}
                    className={`rounded-md px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                      cameraPerspective === persp
                        ? 'bg-[#4A6FA5] text-white shadow-2xs'
                        : 'text-[#475569] hover:text-[#1F2933]'
                    }`}
                  >
                    {persp}
                  </button>
                ))}
              </div>
            )}
            <div className="inline-flex items-center rounded-lg border border-[#D5CEC0] bg-[#EFE8DA] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`rounded-md px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                  viewMode === '3d' ? 'bg-white text-[#1F2933] shadow-2xs' : 'text-[#475569] hover:text-[#1F2933]'
                }`}
              >
                3D View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('2d')}
                className={`rounded-md px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                  viewMode === '2d' ? 'bg-white text-[#1F2933] shadow-2xs' : 'text-[#475569] hover:text-[#1F2933]'
                }`}
              >
                2D Plan
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="relative flex-1 min-h-0 flex items-center justify-center rounded-lg overflow-hidden border border-[#E5DEC9] bg-[#EFE9DC]">
        {/* Faintest ambient dust motes during silence & live, disabled in Calm Mode (R3, Section 11) */}
        <Motion fallback={null}>
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
            <Particles
              particleCount={22}
              particleSpread={10}
              speed={0.03}
              particleColors={['#94A3B8', '#CBD5E1']}
              alphaParticles
              particleBaseSize={44}
              sizeRandomness={0.6}
              disableRotation
              twinkle={0}
              glow={0}
              connections={false}
              drift="up"
              driftSpeed={0.04}
              opacity={0.2}
              lightMode
              pixelRatio={1}
            />
          </div>
        </Motion>

        {viewMode === '3d' ? (
          <>
            <Floor4Interior3D
              phase={phase}
              scenarioId={scenarioId}
              cameraPerspective={cameraPerspective}
              hazardLevel={hazardLevel}
              activeDecisionId={activeDecision?.definition.id ?? null}
              lastInitiativeTarget={lastInitiativeTarget}
              onHotspotActivate={(id) => recordInitiative(id)}
            />
            {/* Focusable spatial hotspot overlay: completely unlabeled during silence (R3), clean glass pills in live */}
            <div className="pointer-events-none absolute inset-0 z-20">
              {SPATIAL_HOTSPOTS.map((spot) => {
                const isSelected = lastInitiativeTarget === spot.id
                return (
                  <button
                    key={spot.id}
                    type="button"
                    tabIndex={0}
                    aria-label={spot.ariaLabel}
                    onClick={() => recordInitiative(spot.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        recordInitiative(spot.id)
                      }
                    }}
                    style={{ left: spot.left, top: spot.top }}
                    className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all ${
                      isSilence
                        ? 'h-9 w-9 rounded-full bg-transparent border border-transparent focus:border-[#4A6FA5]'
                        : `rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-xs backdrop-blur-sm ${
                            isSelected
                              ? 'border-[#4A6FA5] bg-[#4A6FA5] text-white'
                              : 'border-white/75 bg-[#F6F1E7]/85 text-[#1F2933] hover:border-[#4A6FA5] hover:bg-white'
                          }`
                    }`}
                  >
                    {isSilence ? null : spot.label}
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <FloorPlanSvg
            phase={phase}
            hazardLevel={hazardLevel}
            harisCueVisible={harisCueVisible}
            lastInitiativeTarget={lastInitiativeTarget}
            onHotspotActivate={(id) => recordInitiative(id)}
            showAssemblyArrow={false}
          />
        )}

        <HazeOverlay hazardLevel={isSilence ? 0 : hazardLevel} />
      </div>

      {/* Reserved caption strip (never shown during silence; ambient cues only, never reacts to choices) */}
      <div className="h-7 shrink-0 flex items-center justify-between border-t border-[#E5DEC9] pt-1.5 text-xs text-[#475569]">
        {!isSilence && latestAmbientCaption ? (
          <span role="status" className="truncate">
            {latestAmbientCaption}
          </span>
        ) : (
          <span className="text-[#475569]">
            {isSilence ? '' : viewMode === '3d' ? 'Interactive 3D Floor 4 · Drag to orbit, scroll to zoom' : 'Floor 4 architectural plan'}
          </span>
        )}
      </div>
    </section>
  )
}
