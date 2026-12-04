import { Component, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type { PointLight } from 'three'
import { useCalm } from '../a11y/useCalm'
import { useSimStore } from '../engine/store'
import { VrmHumanoidMesh } from '../scene3d/VrmDemonstrator'

class CompanionErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) return this.props.fallback
    return this.props.children
  }
}

function CompanionCamera() {
  const { camera } = useThree()
  useEffect(() => {
    camera.position.set(0.06, 1.15, 2.02)
    camera.lookAt(0, 1.04, 0)
  }, [camera])
  return null
}

function DynamicAlertLight({ calm }: { calm: boolean }) {
  const lightRef = useRef<PointLight | null>(null)
  useFrame((state) => {
    if (!lightRef.current) return
    const { floorPanicLevel, lastOutcome, phase } = useSimStore.getState()
    if (phase === 'silence') {
      lightRef.current.intensity = 0
      return
    }
    const isCritical = lastOutcome?.severity === 'critical' || floorPanicLevel >= 0.45
    const t = state.clock.getElapsedTime()
    if (isCritical) {
      const pulse = calm ? 0.8 : 0.75 + Math.sin(t * 2.4) * 0.45
      lightRef.current.color.set('#E05248')
      lightRef.current.intensity = pulse
    } else if (lastOutcome?.severity === 'good') {
      lightRef.current.color.set('#3E8E63')
      lightRef.current.intensity = 0.65
    } else {
      lightRef.current.color.set('#4A6FA5')
      lightRef.current.intensity = 0.35
    }
  })
  return <pointLight ref={lightRef} position={[-1.2, 1.8, 1.4]} intensity={0} distance={6} />
}

function describeFloorReaction(tag: string | undefined, panic: number, harisStatus: string): string {
  if (tag === 'used-lift') {
    return 'Dev rushed to the lift lobby, hit a lockout warning, and is sprinting back toward stairs.'
  }
  if (tag === 'stayed-put') {
    return 'Colleagues hesitated at their desks while conditions worsened around Floor 4.'
  }
  if (tag === 'went-back') {
    return 'Going back for items pulled an occupant deeper into the floor hazard zone.'
  }
  if (harisStatus === 'ignored' || tag === 'ignored-haris') {
    return 'Haris still has headphones on in Room 4B as people run past the glass.'
  }
  if (panic >= 0.52 || tag === 'panicked') {
    return 'Floor 4 occupants are alarmed and running toward the stairwell exits.'
  }
  if (tag === 'safe-alert' || tag === 'door-checked') {
    return 'Nearby colleagues noticed your cue early and are moving steadily toward exits.'
  }
  return 'Occupants on Floor 4 are watching your lead.'
}

export function VrmLiveCompanion() {
  const { calm } = useCalm()
  const phase = useSimStore((s) => s.phase)
  const liveConsequences = useSimStore((s) => s.liveConsequences)
  const toggleLiveConsequences = useSimStore((s) => s.toggleLiveConsequences)
  const lastOutcome = useSimStore((s) => s.lastOutcome)
  const floorPanicLevel = useSimStore((s) => s.floorPanicLevel)
  const harisStatus = useSimStore((s) => s.hidden.harisStatus)
  const ttsEnabled = useSimStore((s) => s.ttsEnabled)
  const lastSpokenKeyRef = useRef<string | null>(null)

  const isSilence = phase === 'silence'
  const showLiveDom = !isSilence && liveConsequences

  useEffect(() => {
    if (!showLiveDom || !lastOutcome || !ttsEnabled) return
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const key = `${lastOutcome.decisionId}-${lastOutcome.optionId}-${lastOutcome.atMs}`
    if (lastSpokenKeyRef.current === key) return
    lastSpokenKeyRef.current = key
    try {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(`${lastOutcome.headline}. ${lastOutcome.detail}`)
      utterance.rate = 1.0
      utterance.pitch = 1.05
      window.speechSynthesis.speak(utterance)
    } catch {
      // ignore unavailable TTS engines
    }
  }, [showLiveDom, lastOutcome, ttsEnabled])

  const badgeClass =
    lastOutcome?.severity === 'critical'
      ? 'border-[#C94A4A]/35 bg-[#FEECEE] text-[#9E2B2B]'
      : lastOutcome?.severity === 'good'
        ? 'border-[#3E8E63]/35 bg-[#ECF7F0] text-[#236140]'
        : 'border-[#B45309]/30 bg-[#FEF6E8] text-[#92400E]'

  const fallback = (
    <div className="h-full w-full flex items-center justify-center text-xs text-[#475569] bg-[#EAE3D5]">
      Victoria · 3D Guide
    </div>
  )

  return (
    <aside
      className="w-[218px] xl:w-[242px] shrink-0 h-full flex flex-col rounded-xl border border-[#D5CEC0] bg-[#FAF6EE] shadow-sm overflow-hidden"
      aria-label="Live 3D guide Victoria"
      data-testid="vrm-live-companion"
    >
      {/* Top Header */}
      <div className="shrink-0 flex items-center justify-between gap-1.5 border-b border-[#E5DEC9] bg-white/75 px-2.5 py-2 text-xs">
        <div className="min-w-0">
          <div className="font-semibold text-[#1F2933] truncate">Victoria · 3D Guide</div>
          <div className="text-[10px] text-[#64748B] truncate">
            {isSilence ? 'Observing Floor 4' : 'Live Decision Coach'}
          </div>
        </div>
        {!isSilence && (
          <button
            type="button"
            data-testid="companion-live-toggle"
            onClick={() => toggleLiveConsequences()}
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              liveConsequences
                ? 'border-[#4A6FA5] bg-[#4A6FA5] text-white'
                : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#1F2933]'
            }`}
          >
            {liveConsequences ? 'Live: ON' : 'Live: OFF'}
          </button>
        )}
      </div>

      {/* 3D VRM Portrait Canvas */}
      <div
        className="relative flex-1 min-h-0 bg-gradient-to-b from-[#E3EAF3] via-[#ECE7DA] to-[#DDD5C5]"
        data-testid="vrm-companion-canvas-wrap"
        data-frameloop={calm ? 'demand' : 'always'}
      >
        <CompanionErrorBoundary fallback={fallback}>
          <Canvas
            dpr={[1, 1.25]}
            frameloop={calm ? 'demand' : 'always'}
            camera={{ fov: 35, near: 0.1, far: 25, position: [0.06, 1.15, 2.02] }}
            gl={{ antialias: true, alpha: true }}
          >
            <CompanionCamera />
            <hemisphereLight args={['#F8FAFC', '#94A3B8', 1.05]} />
            <directionalLight position={[1.8, 3.6, 2.8]} intensity={1.35} color="#FFF8EC" />
            <directionalLight position={[-2.4, 2.0, 1.6]} intensity={0.65} color="#D8E8FA" />
            <DynamicAlertLight calm={calm} />

            {/* Studio pedestal */}
            <mesh position={[0, -0.02, 0]} receiveShadow>
              <cylinderGeometry args={[0.68, 0.74, 0.04, 28]} />
              <meshStandardMaterial color="#D5CEC0" roughness={0.5} />
            </mesh>

            <Suspense fallback={null}>
              <VrmHumanoidMesh
                pose="live-listen"
                liveStoreSync
                calm={calm}
                position={[0, 0, 0]}
                rotationY={0.08}
              />
            </Suspense>
          </Canvas>
        </CompanionErrorBoundary>

        {showLiveDom && (
          <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1 rounded-lg border border-white/70 bg-white/85 px-2 py-1 text-[10px] backdrop-blur-xs">
            <span className="font-medium text-[#475569]">Crowd State</span>
            <span
              className={`font-semibold ${
                floorPanicLevel >= 0.45
                  ? 'text-[#B91C1C]'
                  : floorPanicLevel >= 0.25
                    ? 'text-[#B45309]'
                    : 'text-[#236140]'
              }`}
            >
              {floorPanicLevel >= 0.45 ? 'Panicking & Running' : floorPanicLevel >= 0.25 ? 'Restless' : 'Orderly'}
            </span>
          </div>
        )}
      </div>

      {/* Live Response Dialogue Box */}
      <div
        className="shrink-0 min-h-[138px] max-h-[186px] overflow-y-auto border-t border-[#E5DEC9] bg-white p-2.5 flex flex-col justify-between gap-1.5"
        data-testid="vrm-live-response"
      >
        {isSilence ? (
          <p className="text-[11px] leading-relaxed text-[#64748B]">
            Watching Floor 4 silently. You can inspect desks, doors, or exits first.
          </p>
        ) : !showLiveDom ? (
          <div className="space-y-1.5">
            <span className="inline-block rounded-full border border-[#CBD5E1] bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
              Training Mode
            </span>
            <p className="text-[11px] leading-relaxed text-[#475569]">
              Watch Floor 4 occupants react in 3D as time advances. Toggle{' '}
              <span className="font-semibold text-[#1F2933]">Live: ON</span> above for direct decision
              feedback.
            </p>
          </div>
        ) : lastOutcome ? (
          <div className="space-y-1.5" data-testid="vrm-outcome-card">
            <span
              className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}
            >
              {lastOutcome.headline}
            </span>
            <p className="text-[11px] leading-snug font-medium text-[#1F2933]">{lastOutcome.detail}</p>
            <p className="text-[10px] leading-snug text-[#64748B] border-t border-[#EFE8DA] pt-1">
              {describeFloorReaction(lastOutcome.consequenceTag, floorPanicLevel, harisStatus)}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            <span className="inline-block rounded-full border border-[#4A6FA5]/30 bg-[#EDF3FA] px-2 py-0.5 text-[10px] font-semibold text-[#2B4B9B]">
              Live Coach Active
            </span>
            <p className="text-[11px] leading-relaxed text-[#475569]">
              Choose your actions on the right or click hotspots in 3D. Wrong calls will trigger crowd
              panic on Floor 4.
            </p>
          </div>
        )}
      </div>
    </aside>
  )
}
