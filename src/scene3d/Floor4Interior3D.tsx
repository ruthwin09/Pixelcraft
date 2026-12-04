import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import {
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type Group,
  type Mesh,
} from 'three'
import { useCalm } from '../a11y/useCalm'

import type { CameraPerspective } from '../engine/store'

interface Floor4Interior3DProps {
  phase: 'intro' | 'silence' | 'live' | 'report'
  scenarioId?: 'fire' | 'earthquake' | 'flood'
  cameraPerspective?: CameraPerspective
  hazardLevel: number
  activeDecisionId: string | null
  lastInitiativeTarget: string | null
  onHotspotActivate: (id: string) => void
}

const CAMERA_TARGETS: Record<string, { pos: [number, number, number]; look: [number, number, number] }> = {
  overview: { pos: [0.4, 7.6, 8.6], look: [0, 0.6, 0.2] },
  D1: { pos: [-2.8, 4.4, 5.6], look: [-2.2, 0.7, 1.4] },
  D2: { pos: [-2.4, 4.2, 1.8], look: [-2.6, 0.9, -2.5] },
  D3: { pos: [2.4, 3.8, 2.2], look: [3.2, 0.9, -2.2] },
  D4: { pos: [0.0, 3.5, 3.4], look: [-0.4, 0.9, 0.0] },
  D5: { pos: [0.6, 4.8, 5.2], look: [0.0, 0.8, 0.0] },
  D6: { pos: [-4.4, 4.5, 2.4], look: [-4.8, 0.8, -2.4] },
  D7: { pos: [3.4, 5.2, 6.4], look: [3.8, 0.8, 1.8] },
}

function createCarpetTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#EAE4D7'
  ctx.fillRect(0, 0, 128, 128)
  // Subtle carpet tile seam & woven grain
  ctx.strokeStyle = '#DDD5C4'
  ctx.lineWidth = 2
  ctx.strokeRect(0, 0, 64, 64)
  ctx.strokeRect(64, 64, 64, 64)
  ctx.fillStyle = 'rgba(100,116,139,0.05)'
  for (let i = 0; i < 180; i += 1) {
    ctx.fillRect((i * 37) % 128, (i * 53) % 128, 2, 2)
  }
  const tex = new CanvasTexture(canvas)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.repeat.set(10, 7)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function createOakTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#DFCBB2'
  ctx.fillRect(0, 0, 128, 64)
  ctx.strokeStyle = 'rgba(130, 96, 62, 0.16)'
  ctx.lineWidth = 1.5
  for (let y = 4; y < 64; y += 7) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(42, y + 2, 86, y - 2, 128, y + 1)
    ctx.stroke()
  }
  const tex = new CanvasTexture(canvas)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.colorSpace = SRGBColorSpace
  return tex
}

function Workstation({
  position,
  oakTexture,
  isUser = false,
  selected = false,
  onClick,
}: {
  position: [number, number, number]
  oakTexture: CanvasTexture | null
  isUser?: boolean
  selected?: boolean
  onClick?: () => void
}) {
  return (
    <group position={position} onClick={(e) => { if (onClick) { e.stopPropagation(); onClick() } }}>
      {/* Oak/laminate desk surface with acoustic modesty panel */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.06, 0.8]} />
        <meshStandardMaterial
          color={selected ? '#DCE7F5' : '#EFE7D8'}
          map={selected ? undefined : oakTexture ?? undefined}
          roughness={0.55}
        />
      </mesh>
      <mesh position={[0, 0.9, -0.39]} castShadow>
        <boxGeometry args={[1.55, 0.34, 0.04]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.85} />
      </mesh>
      {/* Brushed steel legs */}
      {[-0.7, 0.7].map((lx) => (
        <mesh key={lx} position={[lx, 0.36, 0]} castShadow>
          <boxGeometry args={[0.05, 0.72, 0.68]} />
          <meshStandardMaterial color="#64748B" metalness={0.55} roughness={0.35} />
        </mesh>
      ))}
      {/* Monitor stand + curved ultrawide monitor */}
      <mesh position={[0, 0.82, -0.22]} castShadow>
        <boxGeometry args={[0.08, 0.16, 0.06]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.03, -0.2]} castShadow>
        <boxGeometry args={[0.68, 0.38, 0.035]} />
        <meshStandardMaterial color="#1E293B" roughness={0.3} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.03, -0.18]}>
        <planeGeometry args={[0.62, 0.32]} />
        <meshStandardMaterial
          color="#4A6FA5"
          emissive="#4A6FA5"
          emissiveIntensity={isUser ? 0.65 : 0.3}
          roughness={0.2}
        />
      </mesh>
      {/* Keyboard + notebook prop */}
      <mesh position={[0, 0.76, 0.05]}>
        <boxGeometry args={[0.38, 0.015, 0.14]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0.46, 0.76, 0.08]} rotation={[0, 0.15, 0]}>
        <boxGeometry args={[0.18, 0.02, 0.24]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.8} />
      </mesh>
      {/* Ergonomic task chair (5-star base + seat + contoured back) */}
      <mesh position={[0, 0.1, 0.58]} castShadow>
        <cylinderGeometry args={[0.26, 0.28, 0.04, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.28, 0.58]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.34, 10]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.46, 0.56]} castShadow>
        <boxGeometry args={[0.44, 0.07, 0.44]} />
        <meshStandardMaterial color={isUser ? '#4A6FA5' : '#475569'} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.8, 0.76]} castShadow>
        <boxGeometry args={[0.42, 0.52, 0.06]} />
        <meshStandardMaterial color={isUser ? '#4A6FA5' : '#334155'} roughness={0.78} />
      </mesh>
    </group>
  )
}

function OfficePlant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.16, 0.48, 12]} />
        <meshStandardMaterial color="#D6CFC2" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.65, 0]} castShadow>
        <dodecahedronGeometry args={[0.26, 1]} />
        <meshStandardMaterial color="#5A8268" roughness={0.8} />
      </mesh>
    </group>
  )
}

function OfficePerson({
  position,
  shirtColor,
  hasHeadphones = false,
  calm,
  silenceActive,
  seedOffset = 0,
}: {
  position: [number, number, number]
  shirtColor: string
  hasHeadphones?: boolean
  calm: boolean
  silenceActive: boolean
  seedOffset?: number
}) {
  const groupRef = useRef<Group | null>(null)

  useFrame((state) => {
    if (calm || silenceActive || !groupRef.current) return
    const t = state.clock.getElapsedTime()
    groupRef.current.position.y = position[1] + Math.sin(t * 1.4 + seedOffset) * 0.015
  })

  return (
    <group ref={groupRef} position={position}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <capsuleGeometry args={[0.16, 0.28, 6, 12]} />
        <meshStandardMaterial color={shirtColor} roughness={0.68} />
      </mesh>
      <mesh position={[0, 1.14, 0]} castShadow>
        <sphereGeometry args={[0.14, 14, 14]} />
        <meshStandardMaterial color="#D6A07B" roughness={0.55} />
      </mesh>
      {hasHeadphones && (
        <mesh position={[0, 1.18, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.155, 0.025, 8, 18, Math.PI]} />
          <meshStandardMaterial color="#1F2933" roughness={0.35} metalness={0.3} />
        </mesh>
      )}
    </group>
  )
}

function AmbientDustMotes({ calm }: { calm: boolean }) {
  const pointsRef = useRef<Mesh | null>(null)
  const motes = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        x: Math.sin(i * 1.7) * 4.5,
        y: 0.6 + ((i * 0.37) % 2.2),
        z: Math.cos(i * 2.1) * 3.2,
      })),
    [],
  )

  const groupRef = useRef<Group | null>(null)
  useFrame((state) => {
    if (calm || !groupRef.current) return
    const t = state.clock.getElapsedTime()
    groupRef.current.position.y = Math.sin(t * 0.22) * 0.08
    groupRef.current.rotation.y = t * 0.015
  })

  if (calm) return null

  return (
    <group ref={groupRef}>
      {motes.map((m, idx) => (
        <mesh key={idx} ref={idx === 0 ? pointsRef : undefined} position={[m.x, m.y, m.z]}>
          <sphereGeometry args={[0.022, 6, 6]} />
          <meshBasicMaterial color="#FFFDF8" transparent opacity={0.38} />
        </mesh>
      ))}
    </group>
  )
}

function InteriorCameraRig({
  activeDecisionId,
  cameraPerspective,
  silenceActive,
  calm,
}: {
  activeDecisionId: string | null
  cameraPerspective: CameraPerspective
  silenceActive: boolean
  calm: boolean
}) {
  const { camera } = useThree()
  const targetPos = useRef(new Vector3(...CAMERA_TARGETS.overview.pos))
  const targetLook = useRef(new Vector3(...CAMERA_TARGETS.overview.look))
  const currentLook = useRef(new Vector3(...CAMERA_TARGETS.overview.look))

  useEffect(() => {
    let cfg = CAMERA_TARGETS.overview
    if (!silenceActive) {
      if (cameraPerspective === '1st') {
        // Eye-level first-person inside Floor 4 looking toward corridor, Room 4B & colleagues
        const lookMap: Record<string, [number, number, number]> = {
          D2: [-2.2, 1.25, -2.5],
          D3: [3.4, 1.3, -2.2],
          D4: [-0.35, 1.25, 0.3],
          D6: [-4.6, 1.2, -2.3],
        }
        cfg = {
          pos: [-3.55, 1.48, 2.2],
          look: (activeDecisionId && lookMap[activeDecisionId]) || [0.5, 1.28, -0.8],
        }
      } else if (cameraPerspective === '2nd') {
        // Second-person facing colleague & workstation cluster across the desks
        cfg = {
          pos: [-1.05, 1.56, 0.45],
          look: [-2.7, 1.05, 2.05],
        }
      } else if (activeDecisionId && CAMERA_TARGETS[activeDecisionId]) {
        cfg = CAMERA_TARGETS[activeDecisionId]
      }
    }

    targetPos.current.set(...cfg.pos)
    targetLook.current.set(...cfg.look)
    if (calm) {
      camera.position.set(...cfg.pos)
      camera.lookAt(...cfg.look)
    }
  }, [activeDecisionId, cameraPerspective, silenceActive, calm, camera])

  useFrame((_, delta) => {
    if (calm) return
    const alpha = Math.min(1, delta * 3.0)
    camera.position.lerp(targetPos.current, alpha)
    currentLook.current.lerp(targetLook.current, alpha)
    camera.lookAt(currentLook.current)
  })

  return null
}

function InteriorSceneWorld({
  phase,
  scenarioId = 'fire',
  cameraPerspective = '3rd',
  hazardLevel,
  activeDecisionId,
  lastInitiativeTarget,
  onHotspotActivate,
  calm,
}: Floor4Interior3DProps & { calm: boolean }) {
  const isSilence = phase === 'silence'
  const hazeStrength = isSilence ? 0 : Math.max(0, Math.min(1, (hazardLevel - 0.14) / 0.8))
  const waterRef = useRef<Mesh | null>(null)
  const floorGroupRef = useRef<Group | null>(null)
  const doorRef = useRef<Group | null>(null)

  useFrame((state, delta) => {
    if (doorRef.current) {
      const targetRot = lastInitiativeTarget === 'corridor-door' ? -Math.PI / 3.2 : 0
      doorRef.current.rotation.y += (targetRot - doorRef.current.rotation.y) * Math.min(1, delta * 6)
    }
    if (calm || isSilence) return
    const t = state.clock.getElapsedTime()
    if (scenarioId === 'flood' && waterRef.current) {
      waterRef.current.position.y = 0.02 + hazeStrength * 0.42 + Math.sin(t * 2.0) * 0.014
    }
    if (scenarioId === 'earthquake' && floorGroupRef.current) {
      const amp = 0.018 * hazeStrength
      floorGroupRef.current.position.x = Math.sin(t * 18) * amp
      floorGroupRef.current.position.z = Math.cos(t * 15) * amp * 0.6
    } else if (floorGroupRef.current) {
      floorGroupRef.current.position.set(0, 0, 0)
    }
  })

  const carpetTex = useMemo(() => createCarpetTexture(), [])
  const oakTex = useMemo(() => createOakTexture(), [])

  useEffect(() => {
    return () => {
      carpetTex?.dispose()
      oakTex?.dispose()
    }
  }, [carpetTex, oakTex])

  return (
    <>
      <InteriorCameraRig
        activeDecisionId={activeDecisionId}
        cameraPerspective={cameraPerspective}
        silenceActive={isSilence}
        calm={calm}
      />

      {/* Offline procedural IBL for realistic glass/metal reflections (zero network requests, R1) */}
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={1.3} position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 10, 1]} color="#FFFDF9" />
        <Lightformer form="rect" intensity={0.8} position={[-8, 3, 4]} rotation={[0, Math.PI / 2, 0]} scale={[8, 4, 1]} color="#E6F0FA" />
        <Lightformer form="rect" intensity={0.7} position={[8, 3, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 4, 1]} color="#FFF3DF" />
      </Environment>

      <hemisphereLight args={['#FAF6EE', '#8C8270', 0.85]} />
      <directionalLight
        position={[6, 11, 5]}
        intensity={1.35}
        color="#FFF9ED"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Carpet-tiled Floor 4 slab */}
      <group ref={floorGroupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[12.5, 8.6]} />
        <meshStandardMaterial
          color="#EAE4D7"
          map={carpetTex ?? undefined}
          roughness={0.9}
        />
      </mesh>

      {/* Main horizontal polished stone corridor strip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, -0.3]} receiveShadow>
        <planeGeometry args={[12.0, 1.38]} />
        <meshStandardMaterial color="#DDD6C7" roughness={0.42} metalness={0.05} />
      </mesh>

      {/* Perimeter plaster walls with dark aluminum skirting */}
      <mesh position={[0, 1.1, -4.2]} castShadow receiveShadow>
        <boxGeometry args={[12.4, 2.2, 0.16]} />
        <meshStandardMaterial color="#D8DEE6" roughness={0.8} />
      </mesh>
      <mesh position={[-6.12, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 2.2, 8.5]} />
        <meshStandardMaterial color="#D8DEE6" roughness={0.8} />
      </mesh>
      <mesh position={[6.12, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 2.2, 8.5]} />
        <meshStandardMaterial color="#D8DEE6" roughness={0.8} />
      </mesh>

      {/* Service shaft (top center) with recessed louver vent */}
      <group position={[0, 1.05, -3.45]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.45, 2.1, 1.1]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.4, 0.56]}>
          <boxGeometry args={[0.8, 0.45, 0.04]} />
          <meshStandardMaterial color="#475569" metalness={0.4} roughness={0.4} />
        </mesh>
      </group>

      {/* Room 4B (Haris) with mullioned acoustic glass partition */}
      <group
        position={[3.6, 0, -2.55]}
        onClick={(e) => {
          e.stopPropagation()
          onHotspotActivate('haris-room')
        }}
      >
        <mesh position={[0, 1.05, 1.35]}>
          <boxGeometry args={[3.4, 2.1, 0.05]} />
          <meshPhysicalMaterial
            color="#D0E8F8"
            transparent
            opacity={0.32}
            roughness={0.08}
            metalness={0.05}
          />
        </mesh>
        {/* Aluminum mullions */}
        {[-1.68, 0, 1.68].map((mx) => (
          <mesh key={mx} position={[mx, 1.05, 1.35]}>
            <boxGeometry args={[0.05, 2.12, 0.08]} />
            <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        <Workstation
          position={[0, 0, 0]}
          oakTexture={oakTex}
          selected={lastInitiativeTarget === 'haris-room'}
        />
        <OfficePerson
          position={[0, 0, 0.56]}
          shirtColor="#6C6458"
          hasHeadphones
          calm={calm}
          silenceActive={isSilence}
          seedOffset={1.2}
        />
      </group>

      {/* West Stairwell with architectural steps & handrail */}
      <group
        position={[-4.8, 0, -2.55]}
        onClick={(e) => {
          e.stopPropagation()
          onHotspotActivate('stairwell')
        }}
      >
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[2.1, 0.04, 2.5]} />
          <meshStandardMaterial
            color={lastInitiativeTarget === 'stairwell' ? '#DCE7F5' : '#EBF2FA'}
          />
        </mesh>
        {[0, 1, 2, 3, 4].map((step) => (
          <mesh key={step} position={[0, 0.14 + step * 0.2, -0.7 + step * 0.34]} castShadow>
            <boxGeometry args={[1.5, 0.16, 0.34]} />
            <meshStandardMaterial color="#4A6FA5" roughness={0.55} />
          </mesh>
        ))}
        <mesh position={[0.7, 1.0, 0]} rotation={[0.48, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 1.8, 8]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.25} />
        </mesh>
      </group>

      {/* Passenger Lifts A & B with brushed steel doors & floor indicator */}
      <group
        position={[-2.2, 0, -2.7]}
        onClick={(e) => {
          e.stopPropagation()
          onHotspotActivate('lift')
        }}
      >
        <mesh position={[0, 1.05, 0]} castShadow>
          <boxGeometry args={[2.2, 2.1, 1.4]} />
          <meshStandardMaterial
            color={lastInitiativeTarget === 'lift' ? '#CBD5E1' : '#E2E8F0'}
            roughness={0.45}
          />
        </mesh>
        {[-0.5, 0.5].map((lx) => (
          <mesh key={lx} position={[lx, 0.95, 0.72]}>
            <boxGeometry args={[0.72, 1.75, 0.05]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.72} roughness={0.25} />
          </mesh>
        ))}
      </group>

      {/* Corridor Fire Door with vision glass & push bar (swings open on click) */}
      <group
        position={[-0.92, 0, 0.42]}
        onClick={(e) => {
          e.stopPropagation()
          onHotspotActivate('corridor-door')
        }}
      >
        <group ref={doorRef}>
          <mesh position={[0.57, 1.0, 0]} castShadow>
            <boxGeometry args={[1.15, 1.95, 0.1]} />
            <meshStandardMaterial
              color={lastInitiativeTarget === 'corridor-door' ? '#4A6FA5' : '#94A3B8'}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0.79, 1.32, 0.06]}>
            <planeGeometry args={[0.24, 0.56]} />
            <meshPhysicalMaterial color="#BAE6FD" transparent opacity={0.55} roughness={0.1} />
          </mesh>
          <mesh position={[0.57, 0.95, 0.07]}>
            <boxGeometry args={[0.8, 0.06, 0.04]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.7} roughness={0.25} />
          </mesh>
        </group>
      </group>

      {/* Manual Alarm Pull Station */}
      <group
        position={[1.35, 1.15, 0.42]}
        onClick={(e) => {
          e.stopPropagation()
          onHotspotActivate('alarm-pull')
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.24, 0.32, 0.08]} />
          <meshStandardMaterial
            color={lastInitiativeTarget === 'alarm-pull' ? '#4A6FA5' : '#E2E8F0'}
          />
        </mesh>
      </group>

      {/* Open-plan Workstations: User, Priya/Meera, Dev + Office Plants */}
      <Workstation
        position={[-3.6, 0, 2.0]}
        oakTexture={oakTex}
        isUser
        selected={lastInitiativeTarget === 'user-desk'}
        onClick={() => onHotspotActivate('user-desk')}
      />
      <Workstation
        position={[-1.4, 0, 2.0]}
        oakTexture={oakTex}
        selected={lastInitiativeTarget === 'colleague-desk'}
        onClick={() => onHotspotActivate('colleague-desk')}
      />
      <OfficePerson
        position={[-1.4, 0, 2.56]}
        shirtColor="#4A6FA5"
        calm={calm}
        silenceActive={isSilence}
        seedOffset={0.3}
      />
      <Workstation position={[0.8, 0, 2.0]} oakTexture={oakTex} />
      <OfficePerson
        position={[0.8, 0, 2.56]}
        shirtColor="#3B6E6C"
        calm={calm}
        silenceActive={isSilence}
        seedOffset={2.4}
      />

      <OfficePlant position={[-5.45, 0, 3.4]} />
      <OfficePlant position={[2.25, 0, 3.4]} />

      {/* East Alternate Exit */}
      <group
        position={[4.2, 0, 2.1]}
        onClick={(e) => {
          e.stopPropagation()
          onHotspotActivate('other-exit')
        }}
      >
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[2.5, 0.04, 2.8]} />
          <meshStandardMaterial
            color={lastInitiativeTarget === 'other-exit' ? '#DCE7F5' : '#EBF2FA'}
          />
        </mesh>
        {[0, 1, 2, 3, 4].map((step) => (
          <mesh key={step} position={[0, 0.14 + step * 0.2, -0.7 + step * 0.35]} castShadow>
            <boxGeometry args={[1.6, 0.16, 0.34]} />
            <meshStandardMaterial color="#4A6FA5" roughness={0.55} />
          </mesh>
        ))}
      </group>

      <AmbientDustMotes calm={calm} />

      {scenarioId === 'fire' && hazeStrength > 0.02 && (
        <group position={[0, 1.45, -0.8]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[i * 0.8 - 0.8, i * 0.18, 0]} rotation={[-Math.PI / 3, 0, 0]}>
              <planeGeometry args={[6.5, 2.6]} />
              <meshBasicMaterial
                color="#94A3B8"
                transparent
                opacity={0.14 * hazeStrength}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {scenarioId === 'flood' && hazeStrength > 0.02 && (
        <mesh
          ref={waterRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.02 + hazeStrength * 0.36, 0]}
        >
          <planeGeometry args={[12.3, 8.4]} />
          <meshPhysicalMaterial
            color="#3B82A6"
            transparent
            opacity={0.48}
            roughness={0.12}
            metalness={0.08}
          />
        </mesh>
      )}
      </group>

      {!calm && cameraPerspective === '3rd' && (
        <OrbitControls
          enablePan={false}
          enableZoom
          minDistance={5}
          maxDistance={13}
          maxPolarAngle={Math.PI / 2.25}
          minPolarAngle={0.35}
        />
      )}
    </>
  )
}

class InteriorErrorBoundary extends Component<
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

export function Floor4Interior3D(props: Floor4Interior3DProps) {
  const { calm } = useCalm()
  const fallback = (
    <div className="h-full w-full flex items-center justify-center text-xs text-[#475569] bg-[#F6F1E7]">
      Floor 4 Architectural 3D View
    </div>
  )

  return (
    <InteriorErrorBoundary fallback={fallback}>
      <div
        className="h-full w-full rounded-lg overflow-hidden"
        data-testid="floor4-3d"
        data-frameloop={calm ? 'demand' : 'always'}
      >
        <Canvas
          shadows
          dpr={[1, 1.5]}
          frameloop={calm ? 'demand' : 'always'}
          camera={{ fov: 40, near: 0.2, far: 80, position: CAMERA_TARGETS.overview.pos }}
          gl={{ antialias: true, powerPreference: 'default' }}
        >
          <color attach="background" args={['#EFE9DC']} />
          <fog attach="fog" args={['#EFE9DC', 14, 34]} />
          <Suspense fallback={null}>
            <InteriorSceneWorld {...props} calm={calm} />
          </Suspense>
        </Canvas>
      </div>
    </InteriorErrorBoundary>
  )
}
