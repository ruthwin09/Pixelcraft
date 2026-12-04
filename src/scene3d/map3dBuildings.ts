/**
 * Procedural realistic urban building block generator adapted from cartesiancs/map3d
 * (MIT License, https://github.com/cartesiancs/map3d — footprint triangulation & single-draw-call extrusion).
 * Runs 100% offline from static local block definitions (zero runtime network requests, R1).
 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  RepeatWrapping,
  ShapeUtils,
  SRGBColorSpace,
  Vector2,
} from 'three'

export interface FootprintBuildingSpec {
  /** Counter-clockwise 2D footprint points [x, z] in world units */
  footprint: readonly [number, number][]
  height: number
  baseY?: number
  style: 'glass' | 'concrete' | 'brick'
}

function generateProceduralBuildings(): FootprintBuildingSpec[] {
  const specs: FootprintBuildingSpec[] = []

  // Surrounding urban avenues beyond the core 7x7 (-7..+7) city block
  const ringSlots: Array<{
    cx: number
    cz: number
    w: number
    d: number
    h: number
    style: 'glass' | 'concrete' | 'brick'
    stepped?: boolean
    lShape?: boolean
  }> = [
    // North skyline row (behind office & fire station)
    { cx: -11, cz: -10.5, w: 3.4, d: 2.8, h: 7.4, style: 'glass', stepped: true },
    { cx: -6.2, cz: -10.8, w: 3.0, d: 2.6, h: 5.2, style: 'concrete', lShape: true },
    { cx: -1.6, cz: -11.2, w: 3.6, d: 3.0, h: 9.2, style: 'glass', stepped: true },
    { cx: 3.4, cz: -10.8, w: 3.2, d: 2.8, h: 6.4, style: 'concrete' },
    { cx: 8.2, cz: -10.6, w: 3.5, d: 2.8, h: 8.0, style: 'glass', stepped: true },
    { cx: 12.6, cz: -10.2, w: 2.8, d: 3.0, h: 4.8, style: 'brick', lShape: true },

    // Far North outer skyline
    { cx: -8.5, cz: -16.5, w: 4.2, d: 3.4, h: 11.5, style: 'glass', stepped: true },
    { cx: -2.0, cz: -17.0, w: 4.4, d: 3.6, h: 13.0, style: 'glass', stepped: true },
    { cx: 5.0, cz: -16.2, w: 3.8, d: 3.2, h: 9.8, style: 'concrete', stepped: true },
    { cx: 11.5, cz: -16.0, w: 3.6, d: 3.2, h: 7.6, style: 'glass' },

    // West avenue blocks
    { cx: -10.8, cz: -5.8, w: 2.8, d: 3.4, h: 5.6, style: 'concrete', lShape: true },
    { cx: -11.0, cz: -0.8, w: 3.0, d: 3.2, h: 7.8, style: 'glass', stepped: true },
    { cx: -10.8, cz: 4.4, w: 2.8, d: 3.0, h: 4.6, style: 'brick' },
    { cx: -10.6, cz: 9.4, w: 3.2, d: 2.8, h: 6.2, style: 'concrete' },
    { cx: -16.0, cz: -4.0, w: 3.6, d: 4.0, h: 10.2, style: 'glass', stepped: true },
    { cx: -16.2, cz: 2.5, w: 3.4, d: 3.6, h: 8.4, style: 'concrete' },

    // East avenue blocks
    { cx: 10.8, cz: -5.6, w: 2.8, d: 3.2, h: 6.8, style: 'glass' },
    { cx: 11.2, cz: -0.6, w: 3.2, d: 3.4, h: 8.6, style: 'glass', stepped: true },
    { cx: 10.8, cz: 4.6, w: 2.8, d: 3.0, h: 5.0, style: 'concrete', lShape: true },
    { cx: 10.6, cz: 9.6, w: 3.0, d: 2.8, h: 4.4, style: 'brick' },
    { cx: 16.0, cz: -3.2, w: 3.8, d: 3.6, h: 10.6, style: 'glass', stepped: true },
    { cx: 16.0, cz: 3.4, w: 3.4, d: 3.6, h: 7.2, style: 'concrete' },

    // South blocks (flanking plaza without obstructing Camera 2 / Report sightline)
    { cx: -6.2, cz: 10.6, w: 3.0, d: 2.6, h: 4.2, style: 'concrete' },
    { cx: 6.2, cz: 10.6, w: 3.0, d: 2.6, h: 4.6, style: 'concrete', lShape: true },
  ]

  for (const s of ringSlots) {
    const hw = s.w / 2
    const hd = s.d / 2

    if (s.lShape) {
      specs.push({
        footprint: [
          [s.cx - hw, s.cz - hd],
          [s.cx + hw, s.cz - hd],
          [s.cx + hw, s.cz],
          [s.cx, s.cz],
          [s.cx, s.cz + hd],
          [s.cx - hw, s.cz + hd],
        ],
        height: s.h,
        style: s.style,
      })
    } else {
      specs.push({
        footprint: [
          [s.cx - hw, s.cz - hd],
          [s.cx + hw, s.cz - hd],
          [s.cx + hw, s.cz + hd],
          [s.cx - hw, s.cz + hd],
        ],
        height: s.h,
        style: s.style,
      })
    }

    if (s.stepped) {
      const shw = hw * 0.66
      const shd = hd * 0.66
      specs.push({
        footprint: [
          [s.cx - shw, s.cz - shd],
          [s.cx + shw, s.cz - shd],
          [s.cx + shw, s.cz + shd],
          [s.cx - shw, s.cz + shd],
        ],
        baseY: s.h,
        height: s.h * 0.34,
        style: s.style,
      })
      // Rooftop mechanical penthouse
      const phw = shw * 0.45
      const phd = shd * 0.45
      specs.push({
        footprint: [
          [s.cx - phw, s.cz - phd],
          [s.cx + phw, s.cz - phd],
          [s.cx + phw, s.cz + phd],
          [s.cx - phw, s.cz + phd],
        ],
        baseY: s.h * 1.34,
        height: 0.45,
        style: 'concrete',
      })
    }
  }

  return specs
}

/**
 * Triangulates and extrudes all footprints into a single indexed BufferGeometry
 * (single draw call for the entire surrounding skyline, following map3d's buildBuildingTile pattern).
 */
export function buildSurroundingCityGeometry(
  specs: readonly FootprintBuildingSpec[] = generateProceduralBuildings(),
): BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const colors: number[] = []
  const indices: number[] = []

  const palette: Record<FootprintBuildingSpec['style'], [number, number, number]> = {
    glass: [0.64, 0.72, 0.81],
    concrete: [0.76, 0.75, 0.72],
    brick: [0.72, 0.65, 0.59],
  }

  for (const spec of specs) {
    const pts = spec.footprint
    const n = pts.length
    if (n < 3) continue
    const y0 = spec.baseY ?? 0
    const y1 = y0 + spec.height
    const [cr, cg, cb] = palette[spec.style]

    // Emit dedicated wall quads with architectural UVs so facade window grid tiles cleanly
    for (let i = 0; i < n; i += 1) {
      const [ax, az] = pts[i]
      const [bx, bz] = pts[(i + 1) % n]
      const segLen = Math.hypot(bx - ax, bz - az)
      const baseIdx = positions.length / 3

      positions.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az)
      uvs.push(0, 0, segLen * 0.85, 0, segLen * 0.85, spec.height * 0.7, 0, spec.height * 0.7)

      for (let v = 0; v < 4; v += 1) {
        colors.push(cr, cg, cb)
      }

      indices.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3)
    }

    // Roof cap using ShapeUtils.triangulateShape (map3d approach)
    const contour = pts.map(([x, z]) => new Vector2(x, -z))
    const roofBase = positions.length / 3
    for (let i = 0; i < n; i += 1) {
      positions.push(pts[i][0], y1, pts[i][1])
      uvs.push(0.05, 0.05) // roof sits on solid parapet band
      colors.push(cr * 0.92, cg * 0.92, cb * 0.92)
    }

    const tris = ShapeUtils.triangulateShape(contour, [])
    for (const [a, b, c] of tris) {
      indices.push(roofBase + a, roofBase + b, roofBase + c)
    }
  }

  const geom = new BufferGeometry()
  geom.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geom.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  geom.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}

/**
 * Creates a crisp offline architectural facade texture (glass curtain-wall + mullions + subtle lit rooms).
 */
export function createFacadeTexture(nightMode = false): CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Spandrel / concrete base
  ctx.fillStyle = nightMode ? '#2B3340' : '#D9DFE6'
  ctx.fillRect(0, 0, 128, 128)

  // Subtle horizontal floor slabs
  ctx.fillStyle = nightMode ? '#1F2630' : '#C2CAD4'
  for (let y = 0; y < 128; y += 32) {
    ctx.fillRect(0, y, 128, 6)
  }

  // Window panes grid
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const x = col * 32 + 5
      const y = row * 32 + 9
      const lit = ((row * 7 + col * 11) % 5 === 0)
      if (nightMode) {
        ctx.fillStyle = lit ? '#E0A33A' : '#16202C'
      } else {
        ctx.fillStyle = lit ? '#8EB2D9' : '#58789E'
      }
      ctx.fillRect(x, y, 22, 18)
    }
  }

  const tex = new CanvasTexture(canvas)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}
