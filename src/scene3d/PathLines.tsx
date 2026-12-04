import { Line } from '@react-three/drei'
import { OFFICE_WORLD_POS, PLAZA_WORLD_POS } from './layout'

interface PathLinesProps {
  visible: boolean
  evacuatedCount?: number
}

const ROUTE_POINTS: [number, number, number][] = [
  [OFFICE_WORLD_POS.x, 0.14, OFFICE_WORLD_POS.z + 0.95],
  [OFFICE_WORLD_POS.x - 1.2, 0.14, OFFICE_WORLD_POS.z + 1.15],
  [-4.0, 0.14, -0.8],
  [-4.0, 0.14, 2.0],
  [PLAZA_WORLD_POS.x - 0.3, 0.14, 2.2],
  [PLAZA_WORLD_POS.x, 0.14, PLAZA_WORLD_POS.z],
]

const DOT_OFFSETS: readonly [number, number][] = [
  [-0.35, -0.25],
  [0.32, -0.22],
  [-0.18, 0.28],
  [0.24, 0.3],
  [0.0, 0.0],
]

/**
 * Report 3D route lines & plaza marker dots for colleagues who got out (Section 8.4).
 */
export function PathLines({ visible, evacuatedCount = 5 }: PathLinesProps) {
  if (!visible) return null

  const dots = DOT_OFFSETS.slice(0, Math.max(1, Math.min(5, evacuatedCount)))

  return (
    <group>
      <Line
        points={ROUTE_POINTS}
        color="#E0A33A"
        lineWidth={3}
        dashed
        dashSize={0.35}
        gapSize={0.2}
      />

      {dots.map(([dx, dz], idx) => (
        <mesh
          key={idx}
          position={[PLAZA_WORLD_POS.x + dx, 0.14, PLAZA_WORLD_POS.z + dz]}
        >
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial color="#E0A33A" emissive="#E0A33A" emissiveIntensity={0.35} />
        </mesh>
      ))}
    </group>
  )
}
