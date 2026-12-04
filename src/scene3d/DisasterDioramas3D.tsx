import { Component, Suspense, useRef, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { Group, Mesh } from 'three'
import { useCalm } from '../a11y/useCalm'

class DioramaErrorBoundary extends Component<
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

function FireScene({ calm }: { calm: boolean }) {
  const smokeRefs = useRef<(Mesh | null)[]>([])
  const glowRef = useRef<Mesh | null>(null)

  useFrame((state) => {
    if (calm) return
    const t = state.clock.getElapsedTime()
    smokeRefs.current.forEach((m, idx) => {
      if (!m) return
      const cycle = (t * 0.25 + idx * 0.25) % 1
      m.position.y = 2.0 + cycle * 1.4
      m.position.x = Math.sin(t * 0.8 + idx) * 0.14
      const s = 0.7 + cycle * 0.9
      m.scale.set(s, s, s)
    })
    if (glowRef.current) {
      const s = 1 + Math.sin(t * 2.2) * 0.08
      glowRef.current.scale.set(s, s, s)
    }
  })

  return (
    <>
      <hemisphereLight args={['#3A242B', '#140C10', 0.9]} />
      <directionalLight position={[4, 6, 4]} intensity={1.1} color="#F4B86A" castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial color="#181116" roughness={0.9} />
      </mesh>
      {/* Surrounding skyline towers */}
      <mesh position={[-1.4, 0.9, -0.3]} castShadow>
        <boxGeometry args={[0.9, 1.8, 0.9]} />
        <meshStandardMaterial color="#1F161D" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[1.15, 2.3, 1.1]} />
        <meshStandardMaterial color="#2A1D24" roughness={0.65} />
      </mesh>
      <mesh position={[1.45, 0.75, -0.2]} castShadow>
        <boxGeometry args={[0.85, 1.5, 0.85]} />
        <meshStandardMaterial color="#1F161D" roughness={0.7} />
      </mesh>
      {/* Warm upper windows */}
      {[-0.25, 0.25].map((wx) => (
        <mesh key={wx} position={[wx, 1.55, 0.56]}>
          <planeGeometry args={[0.24, 0.3]} />
          <meshStandardMaterial color="#E0A33A" emissive="#E0A33A" emissiveIntensity={0.85} />
        </mesh>
      ))}
      {/* Rooftop thermal glow + rising 3D smoke spheres */}
      <mesh ref={glowRef} position={[0, 2.4, 0]}>
        <sphereGeometry args={[0.28, 12, 12]} />
        <meshStandardMaterial color="#E07A3A" emissive="#E07A3A" emissiveIntensity={0.9} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            smokeRefs.current[i] = el
          }}
          position={[0, 2.1 + i * 0.35, 0]}
        >
          <sphereGeometry args={[0.28, 10, 10]} />
          <meshStandardMaterial color="#94A3B8" transparent opacity={0.42 - i * 0.08} />
        </mesh>
      ))}
    </>
  )
}

function QuakeScene({ calm }: { calm: boolean }) {
  const towersRef = useRef<Group | null>(null)
  const dustRefs = useRef<(Mesh | null)[]>([])

  useFrame((state) => {
    if (calm) return
    const t = state.clock.getElapsedTime()
    if (towersRef.current) {
      towersRef.current.rotation.z = Math.sin(t * 9.5) * 0.025
      towersRef.current.position.x = Math.sin(t * 14) * 0.03
    }
    dustRefs.current.forEach((m, idx) => {
      if (!m) return
      const cycle = (t * 0.28 + idx * 0.33) % 1
      m.position.y = 0.15 + cycle * 0.85
      const s = 0.6 + cycle * 1.1
      m.scale.set(s, s * 0.7, s)
    })
  })

  return (
    <>
      <hemisphereLight args={['#E7D5B3', '#4D4133', 1.0]} />
      <directionalLight position={[4, 7, 5]} intensity={1.3} color="#FFF3DC" castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial color="#3A3027" roughness={0.92} />
      </mesh>
      {/* Fault crack */}
      <mesh rotation={[-Math.PI / 2, 0, 0.2]} position={[0, 0.01, 0.9]}>
        <planeGeometry args={[3.4, 0.09]} />
        <meshBasicMaterial color="#D8C29A" />
      </mesh>
      <group ref={towersRef}>
        <mesh position={[-1.25, 0.95, 0]} rotation={[0, 0, 0.06]} castShadow>
          <boxGeometry args={[0.85, 1.9, 0.85]} />
          <meshStandardMaterial color="#574B3E" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.35, -0.1]} rotation={[0, 0, -0.05]} castShadow>
          <boxGeometry args={[1.0, 2.7, 1.0]} />
          <meshStandardMaterial color="#463C32" roughness={0.75} />
        </mesh>
        <mesh position={[1.28, 0.85, 0.1]} rotation={[0, 0, 0.08]} castShadow>
          <boxGeometry args={[0.82, 1.7, 0.82]} />
          <meshStandardMaterial color="#574B3E" roughness={0.75} />
        </mesh>
      </group>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            dustRefs.current[i] = el
          }}
          position={[(i - 1) * 1.0, 0.25, 0.65]}
        >
          <sphereGeometry args={[0.25, 10, 10]} />
          <meshStandardMaterial color="#E6D3AE" transparent opacity={0.45} />
        </mesh>
      ))}
    </>
  )
}

function FloodScene({ calm }: { calm: boolean }) {
  const waterRef = useRef<Mesh | null>(null)

  useFrame((state) => {
    if (calm || !waterRef.current) return
    const t = state.clock.getElapsedTime()
    waterRef.current.position.y = 0.62 + Math.sin(t * 1.6) * 0.08
  })

  return (
    <>
      <hemisphereLight args={['#94B5CF', '#1C3554', 1.0]} />
      <directionalLight position={[4, 7, 4]} intensity={1.2} color="#E6F3FF" castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial color="#1A2636" roughness={0.9} />
      </mesh>
      {/* Two pitched-roof buildings partially submerged */}
      {[
        { x: -0.95, h: 1.05, w: 0.95 },
        { x: 0.75, h: 1.35, w: 1.15 },
      ].map((b, idx) => (
        <group key={idx} position={[b.x, 0, 0]}>
          <mesh position={[0, b.h / 2, 0]} castShadow>
            <boxGeometry args={[b.w, b.h, b.w]} />
            <meshStandardMaterial color="#28384D" roughness={0.7} />
          </mesh>
          <mesh position={[0, b.h + 0.28, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[b.w * 0.78, 0.56, 4]} />
            <meshStandardMaterial color="#475569" roughness={0.65} />
          </mesh>
        </group>
      ))}
      {/* Rising translucent 3D floodwater */}
      <mesh ref={waterRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.62, 0]}>
        <planeGeometry args={[7.8, 7.8]} />
        <meshPhysicalMaterial
          color="#3A8CB8"
          transparent
          opacity={0.78}
          roughness={0.14}
          metalness={0.1}
        />
      </mesh>
    </>
  )
}

export function DisasterDiorama3D({
  kind,
}: {
  kind: 'fire' | 'quake' | 'flood'
}) {
  const { calm } = useCalm()
  const bg = kind === 'fire' ? '#24141A' : kind === 'quake' ? '#6D5D49' : '#243C58'

  return (
    <DioramaErrorBoundary
      fallback={
        <div
          className="h-full w-full flex items-center justify-center text-xs text-white/80"
          style={{ backgroundColor: bg }}
        >
          3D {kind} diorama
        </div>
      }
    >
      <div className="h-full w-full" data-testid={`diorama-3d-${kind}`}>
        <Canvas
          shadows
          dpr={[1, 1.25]}
          frameloop={calm ? 'demand' : 'always'}
          camera={{ fov: 38, near: 0.2, far: 30, position: [2.6, 2.2, 4.1] }}
          gl={{ antialias: true, powerPreference: 'default' }}
        >
          <color attach="background" args={[bg]} />
          <fog attach="fog" args={[bg, 6, 16]} />
          <Suspense fallback={null}>
            {kind === 'fire' && <FireScene calm={calm} />}
            {kind === 'quake' && <QuakeScene calm={calm} />}
            {kind === 'flood' && <FloodScene calm={calm} />}
            {!calm && (
              <OrbitControls
                enablePan={false}
                enableZoom={false}
                autoRotate
                autoRotateSpeed={0.5}
                maxPolarAngle={Math.PI / 2.2}
                minPolarAngle={0.4}
              />
            )}
          </Suspense>
        </Canvas>
      </div>
    </DioramaErrorBoundary>
  )
}
