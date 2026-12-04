import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh } from 'three'
import { OFFICE_WORLD_POS } from './layout'

interface HazeProps {
  /** Environment hazard value (0..1), never driven by choices (R5, R9) */
  hazardLevel: number
  calm: boolean
  active: boolean
}

const LAYERS = [0, 1, 2, 3]

/**
 * Soft transparent planes rising from the office roof vent (Section 8.4).
 */
export function Haze({ hazardLevel, calm, active }: HazeProps) {
  const refs = useRef<(Mesh | null)[]>([])
  const strength = active ? Math.max(0, Math.min(1, (hazardLevel - 0.1) / 0.85)) : 0

  useFrame((state) => {
    if (calm || !active || strength <= 0.02) return
    const t = state.clock.getElapsedTime()
    refs.current.forEach((mesh, idx) => {
      if (!mesh) return
      const cycle = (t * 0.16 + idx * 0.25) % 1
      mesh.position.y = 2.6 + cycle * 2.1
      mesh.position.x = OFFICE_WORLD_POS.x + Math.sin(t * 0.4 + idx) * 0.18
      const s = 0.45 + cycle * 0.85
      mesh.scale.set(s, s, s)
    })
  })

  if (!active || strength <= 0.02) return null

  return (
    <group>
      {LAYERS.map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            refs.current[idx] = el
          }}
          position={[
            OFFICE_WORLD_POS.x + (idx % 2 === 0 ? -0.08 : 0.08),
            2.7 + idx * 0.45,
            OFFICE_WORLD_POS.z + 0.1,
          ]}
          rotation={[-Math.PI / 2.6, 0, idx * 0.5]}
        >
          <planeGeometry args={[1.15, 1.15]} />
          <meshBasicMaterial
            color="#94A3B8"
            transparent
            opacity={(0.08 + strength * 0.24) * (1 - idx * 0.16)}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}
