import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Vector3, type Group, type Mesh } from 'three'
import { useCalm } from '../a11y/useCalm'

interface Floor4Interior3DProps {
  phase: 'intro' | 'silence' | 'live' | 'report'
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

function Workstation({
  position,
  isUser = false,
  selected = false,
  onClick,
}: {
  position: [number, number, number]
  isUser?: boolean
  selected?: boolean
  onClick?: () => void
}) {
  return (
    <group position={position} onClick={(e) => { if (onClick) { e.stopPropagation(); onClick() } }}>
      {/* Desk top */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.07, 0.78]} />
        <meshStandardMaterial color={selected ? '#DCE7F5' : '#EFE7D8'} roughness={0.65} />
      </mesh>
      {/* Desk legs */}
      {[-0.68, 0.68].map((lx) => (
        <mesh key={lx} position={[lx, 0.36, 0]} castShadow>
          <boxGeometry args={[0.06, 0.72, 0.65]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.3} roughness={0.5} />
        </mesh>
      ))}
      {/* Monitor */}
      <mesh position={[0, 1.02, -0.18]} castShadow>
        <boxGeometry args={[0.62, 0.36, 0.04]} />
        <meshStandardMaterial color="#1E293B" roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.02, -0.155]}>
        <planeGeometry args={[0.56, 0.3]} />
        <meshStandardMaterial
          color="#4A6FA5"
          emissive="#4A6FA5"
          emissiveIntensity={isUser ? 0.55 : 0.25}
        />
      </mesh>
      {/* Chair */}
      <mesh position={[0, 0.44, 0.56]} castShadow>
        <cylinderGeometry args={[0.24, 0.24, 0.08, 16]} />
        <meshStandardMaterial color={isUser ? '#4A6FA5' : '#64748B'} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.76, 0.76]} castShadow>
        <boxGeometry args={[0.42, 0.48, 0.07]} />
        <meshStandardMaterial color={isUser ? '#4A6FA5' : '#64748B'} roughness={0.7} />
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
      {/* Torso */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <capsuleGeometry args={[0.16, 0.28, 6, 12]} />
        <meshStandardMaterial color={shirtColor} roughness={0.65} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.14, 0]} castShadow>
        <sphereGeometry args={[0.14, 14, 14]} />
        <meshStandardMaterial color="#D6A07B" roughness={0.6} />
      </mesh>
      {hasHeadphones && (
        <mesh position={[0, 1.18, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.155, 0.025, 8, 18, Math.PI]} />
          <meshStandardMaterial color="#1F2933" roughness={0.4} />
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
  silenceActive,
  calm,
}: {
  activeDecisionId: string | null
  silenceActive: boolean
  calm: boolean
}) {
  const { camera } = useThree()
  const targetPos = useRef(new Vector3(...CAMERA_TARGETS.overview.pos))
  const targetLook = useRef(new Vector3(...CAMERA_TARGETS.overview.look))
  const currentLook = useRef(new Vector3(...CAMERA_TARGETS.overview.look))

  useEffect(() => {
    const key = !silenceActive && activeDecisionId && CAMERA_TARGETS[activeDecisionId]
      ? activeDecisionId
      : 'overview'
    const cfg = CAMERA_TARGETS[key]
    targetPos.current.set(...cfg.pos)
    targetLook.current.set(...cfg.look)
    if (calm) {
      camera.position.set(...cfg.pos)
      camera.lookAt(...cfg.look)
    }
  }, [activeDecisionId, silenceActive, calm, camera])

  useFrame((_, delta) => {
    if (calm) return
    const alpha = Math.min(1, delta * 2.6)
    camera.position.lerp(targetPos.current, alpha)
    currentLook.current.lerp(targetLook.current, alpha)
    camera.lookAt(currentLook.current)
  })

  return null
}

function InteriorSceneWorld({
  phase,
  hazardLevel,
  activeDecisionId,
  lastInitiativeTarget,
  onHotspotActivate,
  calm,
}: Floor4Interior3DProps & { calm: boolean }) {
  const isSilence = phase === 'silence'
  const hazeStrength = isSilence ? 0 : Math.max(0, Math.min(1, (hazardLevel - 0.14) / 0.8))

  return (
    <>
      <InteriorCameraRig
        activeDecisionId={activeDecisionId}
        silenceActive={isSilence}
        calm={calm}
      />

      <hemisphereLight args={['#FAF6EE', '#94A3B8', 0.95]} />
      <directionalLight
        position={[6, 10, 5]}
        intensity={1.25}
        color="#FFF9ED"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Floor 4 architectural slab */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[12.5, 8.6]} />
        <meshStandardMaterial color="#F4EFE4" roughness={0.85} />
      </mesh>

      {/* Main horizontal corridor strip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -0.3]} receiveShadow>
        <planeGeometry args={[12.0, 1.35]} />
        <meshStandardMaterial color="#E5DEC9" roughness={0.8} />
      </mesh>

      {/* Perimeter walls (cutaway low architectural height) */}
      <mesh position={[0, 1.1, -4.2]} castShadow receiveShadow>
        <boxGeometry args={[12.4, 2.2, 0.16]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.75} />
      </mesh>
      <mesh position={[-6.12, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 2.2, 8.5]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.75} />
      </mesh>
      <mesh position={[6.12, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 2.2, 8.5]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.75} />
      </mesh>

      {/* Service shaft (top center) */}
      <mesh position={[0, 1.05, -3.45]} castShadow receiveShadow>
        <boxGeometry args={[1.45, 2.1, 1.1]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.7} />
      </mesh>

      {/* Room 4B (Haris) with glass partition */}
      <group
        position={[3.6, 0, -2.55]}
        onClick={(e) => {
          e.stopPropagation()
          onHotspotActivate('haris-room')
        }}
      >
        <mesh position={[0, 1.05, 1.35]}>
          <boxGeometry args={[3.4, 2.1, 0.06]} />
          <meshPhysicalMaterial
            color="#BAE6FD"
            transparent
            opacity={0.28}
            roughness={0.15}
          />
        </mesh>
        <Workstation
          position={[0, 0, 0]}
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

      {/* West Stairwell (Top Left) */}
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
            <meshStandardMaterial color="#4A6FA5" roughness={0.6} />
          </mesh>
        ))}
      </group>

      {/* Passenger Lifts A & B */}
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
            roughness={0.5}
          />
        </mesh>
        {[-0.5, 0.5].map((lx) => (
          <mesh key={lx} position={[lx, 0.95, 0.72]}>
            <boxGeometry args={[0.72, 1.75, 0.05]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.45} roughness={0.35} />
          </mesh>
        ))}
      </group>

      {/* Corridor Fire Door (center) */}
      <group
        position={[-0.35, 0, 0.42]}
        onClick={(e) => {
          e.stopPropagation()
          onHotspotActivate('corridor-door')
        }}
      >
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[1.15, 1.95, 0.1]} />
          <meshStandardMaterial
            color={lastInitiativeTarget === 'corridor-door' ? '#4A6FA5' : '#94A3B8'}
            roughness={0.45}
          />
        </mesh>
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

      {/* Open-plan Workstations: User, Priya/Meera, Dev */}
      <Workstation
        position={[-3.6, 0, 2.0]}
        isUser
        selected={lastInitiativeTarget === 'user-desk'}
        onClick={() => onHotspotActivate('user-desk')}
      />
      <Workstation
        position={[-1.4, 0, 2.0]}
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
      <Workstation position={[0.8, 0, 2.0]} />
      <OfficePerson
        position={[0.8, 0, 2.56]}
        shirtColor="#3B6E6C"
        calm={calm}
        silenceActive={isSilence}
        seedOffset={2.4}
      />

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
            <meshStandardMaterial color="#4A6FA5" roughness={0.6} />
          </mesh>
        ))}
      </group>

      {/* Ambient dust motes during silence & live */}
      <AmbientDustMotes calm={calm} />

      {/* Corridor haze planes linked strictly to environment hazard curve (never choices) */}
      {hazeStrength > 0.02 && (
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

      {!calm && (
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
