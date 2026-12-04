import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Mesh, PointLight } from 'three'

/**
 * Procedural animated 3D flames, rising embers, and warm firelight glow
 * shared between Floor 4 Interior (service shaft/corridor) and Exterior City Tower.
 */
export function FireFlames3D({
  position = [0, 0, 0],
  scale = 1,
  intensity = 0.6,
  calm = false,
  visible = true,
}: {
  position?: [number, number, number]
  scale?: number
  intensity?: number
  calm?: boolean
  visible?: boolean
}) {
  const outerGroupRef = useRef<Group | null>(null)
  const lightRef = useRef<PointLight | null>(null)
  const emberRefs = useRef<Array<Mesh | null>>([])

  const flames = [
    { x: 0, z: 0, h: 0.95, r: 0.24, phase: 0.2 },
    { x: -0.26, z: 0.12, h: 0.72, r: 0.19, phase: 1.4 },
    { x: 0.28, z: -0.08, h: 0.78, r: 0.2, phase: 2.6 },
    { x: 0.08, z: 0.24, h: 0.6, r: 0.16, phase: 3.9 },
  ]

  useFrame((state) => {
    if (!visible || !outerGroupRef.current) return
    const clamped = Math.max(0.2, Math.min(1.5, intensity))
    const t = calm ? 0 : state.clock.getElapsedTime()

    outerGroupRef.current.children.forEach((child, idx) => {
      if (idx < flames.length) {
        const wobble = calm ? 1 : 0.85 + Math.sin(t * 7.5 + flames[idx].phase) * 0.22
        child.scale.set(1, wobble * clamped, 1)
        child.rotation.z = calm ? 0 : Math.sin(t * 5.2 + flames[idx].phase) * 0.12
      }
    })

    emberRefs.current.forEach((mesh, idx) => {
      if (!mesh) return
      if (calm) {
        mesh.position.y = 0.55 + idx * 0.18
        return
      }
      const cycle = ((t * 0.55 + idx * 0.21) % 1)
      mesh.position.y = 0.2 + cycle * 1.35
      mesh.position.x = Math.sin(t * 2.5 + idx * 1.7) * 0.32
    })

    if (lightRef.current) {
      lightRef.current.intensity = (calm ? 1.1 : 1.1 + Math.sin(t * 8.2) * 0.3) * clamped
    }
  })

  if (!visible || intensity <= 0.05) return null

  return (
    <group position={position} scale={scale}>
      <group ref={outerGroupRef}>
        {flames.map((f, i) => (
          <group key={i} position={[f.x, 0, f.z]}>
            <mesh position={[0, f.h * 0.45, 0]}>
              <coneGeometry args={[f.r, f.h, 8]} />
              <meshStandardMaterial
                color="#EA580C"
                emissive="#F97316"
                emissiveIntensity={1.6}
                transparent
                opacity={0.86}
                roughness={0.4}
              />
            </mesh>
            <mesh position={[0, f.h * 0.34, 0]}>
              <coneGeometry args={[f.r * 0.58, f.h * 0.65, 8]} />
              <meshStandardMaterial
                color="#FACC15"
                emissive="#FDE047"
                emissiveIntensity={2.0}
                transparent
                opacity={0.92}
              />
            </mesh>
          </group>
        ))}
      </group>

      {[0, 1, 2, 3, 4].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            emberRefs.current[idx] = el
          }}
          position={[((idx % 3) - 1) * 0.18, 0.5 + idx * 0.16, ((idx % 2) - 0.5) * 0.2]}
        >
          <sphereGeometry args={[0.035, 6, 6]} />
          <meshBasicMaterial color="#FDBA74" />
        </mesh>
      ))}

      <pointLight ref={lightRef} position={[0, 0.6, 0.3]} color="#FF6B1A" intensity={1.2} distance={6.5} />
    </group>
  )
}

/**
 * Procedural 3D structural wall/road cracks, fallen debris tiles, and dust clouds for Earthquake scenario.
 */
export function EarthquakeEffects3D({
  mode,
  severity = 0.5,
  calm = false,
  visible = true,
}: {
  mode: 'interior' | 'exterior'
  severity?: number
  calm?: boolean
  visible?: boolean
}) {
  const dustRef = useRef<Group | null>(null)

  useFrame((state) => {
    if (!visible || !dustRef.current || calm) return
    const t = state.clock.getElapsedTime()
    dustRef.current.children.forEach((p, idx) => {
      const s = 0.85 + Math.sin(t * 1.4 + idx) * 0.14
      p.scale.set(s, s * 0.72, s)
    })
  })

  if (!visible || severity <= 0.1) return null

  if (mode === 'interior') {
    const showHeavy = severity >= 0.26
    return (
      <group>
        {/* Jagged dark structural fracture lines along West wall & Service shaft */}
        {[
          { pos: [-6.02, 1.25, -1.1] as [number, number, number], rot: [0, Math.PI / 2, 0.42] as [number, number, number], len: 1.4 },
          { pos: [-6.02, 0.9, 1.3] as [number, number, number], rot: [0, Math.PI / 2, -0.35] as [number, number, number], len: 1.1 },
          { pos: [-0.25, 1.2, -2.88] as [number, number, number], rot: [0, 0, 0.38] as [number, number, number], len: 1.25 },
        ].map((c, idx) => (
          <mesh key={idx} position={c.pos} rotation={c.rot}>
            <boxGeometry args={[0.045, c.len, 0.025]} />
            <meshBasicMaterial color="#1E293B" />
          </mesh>
        ))}

        {/* Fallen ceiling acoustic panels & structural rubble on corridor floor */}
        {showHeavy && (
          <group position={[-0.4, 0.025, -0.3]}>
            {[
              [-1.9, 0.01, -0.25, 0.25],
              [-0.6, 0.02, 0.2, -0.35],
              [0.8, 0.01, -0.15, 0.65],
              [2.1, 0.02, 0.12, -0.5],
              [-2.8, 0.03, 1.1, 0.85],
            ].map(([x, y, z, r], i) => (
              <mesh key={i} position={[x, y, z]} rotation={[-Math.PI / 2, 0, r]} receiveShadow castShadow>
                <boxGeometry args={[0.52, 0.48, 0.03]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#CBD5E1' : '#94A3B8'} roughness={0.88} />
              </mesh>
            ))}
          </group>
        )}
      </group>
    )
  }

  // Exterior road crack fissures + concrete dust billows at building bases
  return (
    <group>
      {[
        { pos: [-0.2, 0.025, -1.6] as [number, number, number], rotY: 0.35, len: 3.2 },
        { pos: [1.3, 0.025, 0.4] as [number, number, number], rotY: -0.62, len: 2.6 },
        { pos: [-1.7, 0.025, 1.2] as [number, number, number], rotY: 0.9, len: 2.4 },
      ].map((f, i) => (
        <mesh key={i} position={f.pos} rotation={[-Math.PI / 2, 0, f.rotY]}>
          <planeGeometry args={[f.len, 0.14]} />
          <meshBasicMaterial color="#1C1917" />
        </mesh>
      ))}

      <group ref={dustRef} position={[0, 0.22, 0]}>
        {[
          [-1.5, 0.1, -1.2],
          [0.2, 0.15, -1.8],
          [1.6, 0.12, -0.6],
          [-1.8, 0.14, 0.8],
          [0.4, 0.1, 1.4],
        ].map((p, i) => (
          <mesh key={i} position={[p[0], p[1], p[2]]}>
            <dodecahedronGeometry args={[0.45 + severity * 0.28, 1]} />
            <meshStandardMaterial
              color="#B8AEA1"
              transparent
              opacity={Math.min(0.45, 0.25 + severity * 0.25)}
              roughness={1}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}
