export type TileCode = 'G' | 'R' | 'P' | 'B' | 'N' | 'F'

export const LOT_SIZE = 2

/**
 * 7x7 city block layout from Section 8.4.
 * G = grass, R = road, P = assembly plaza, B = office (Floor 4), N = neighbour tower, F = fire station.
 */
export const CITY_GRID: readonly (readonly TileCode[])[] = [
  ['G', 'G', 'G', 'G', 'G', 'G', 'G'],
  ['G', 'R', 'R', 'R', 'R', 'R', 'G'],
  ['G', 'R', 'N', 'B', 'F', 'R', 'G'],
  ['G', 'R', 'G', 'G', 'G', 'R', 'G'],
  ['G', 'R', 'R', 'R', 'R', 'R', 'G'],
  ['G', 'G', 'G', 'P', 'G', 'G', 'G'],
  ['G', 'G', 'G', 'G', 'G', 'G', 'G'],
] as const

export interface TilePlacement {
  row: number
  col: number
  code: TileCode
  x: number
  z: number
}

export interface RoadPlacement {
  x: number
  z: number
  model: 'reta' | 'curva' | 't' | 'cruzamento'
  rotY: number
}

export function gridToWorld(row: number, col: number): { x: number; z: number } {
  return {
    x: (col - 3) * LOT_SIZE,
    z: (row - 3) * LOT_SIZE,
  }
}

export const OFFICE_WORLD_POS = gridToWorld(2, 3) // (0, -2)
export const NEIGHBOUR_WORLD_POS = gridToWorld(2, 2) // (-2, -2)
export const FIRE_STATION_WORLD_POS = gridToWorld(2, 4) // (2, -2)
export const PLAZA_WORLD_POS = gridToWorld(5, 3) // (0, 4)

function isRoad(row: number, col: number): boolean {
  if (row < 0 || row >= CITY_GRID.length || col < 0 || col >= CITY_GRID[0].length) {
    return false
  }
  return CITY_GRID[row][col] === 'R'
}

export function getRoadPlacements(): RoadPlacement[] {
  const result: RoadPlacement[] = []
  for (let r = 0; r < CITY_GRID.length; r += 1) {
    for (let c = 0; c < CITY_GRID[r].length; c += 1) {
      if (CITY_GRID[r][c] !== 'R') continue
      const n = isRoad(r - 1, c)
      const s = isRoad(r + 1, c)
      const w = isRoad(r, c - 1)
      const e = isRoad(r, c + 1)
      const count = Number(n) + Number(s) + Number(w) + Number(e)
      const { x, z } = gridToWorld(r, c)

      if (count >= 4) {
        result.push({ x, z, model: 'cruzamento', rotY: 0 })
      } else if (count === 3) {
        // asfalto_t default connects N, S, E (rotY = 0)
        let rotY = 0
        if (!w) rotY = 0
        else if (!n) rotY = -Math.PI / 2
        else if (!e) rotY = Math.PI
        else if (!s) rotY = Math.PI / 2
        result.push({ x, z, model: 't', rotY })
      } else if (count === 2 && ((n && s) || (e && w))) {
        // asfalto_reta default connects N & S (rotY = 0)
        result.push({ x, z, model: 'reta', rotY: e && w ? Math.PI / 2 : 0 })
      } else {
        // asfalto_curva default connects S (+Z) and E (+X) at rotY = 0
        let rotY = 0
        if (s && e) rotY = 0
        else if (n && e) rotY = Math.PI / 2
        else if (n && w) rotY = Math.PI
        else if (s && w) rotY = -Math.PI / 2
        result.push({ x, z, model: 'curva', rotY })
      }
    }
  }
  return result
}

export function getGrassPlacements(): TilePlacement[] {
  const result: TilePlacement[] = []
  for (let r = 0; r < CITY_GRID.length; r += 1) {
    for (let c = 0; c < CITY_GRID[r].length; c += 1) {
      const code = CITY_GRID[r][c]
      if (code === 'G') {
        const { x, z } = gridToWorld(r, c)
        result.push({ row: r, col: c, code, x, z })
      }
    }
  }
  return result
}

export const TREE_POSITIONS: readonly [number, number, number][] = [
  [-6, 0, -6],
  [-4, 0, -6],
  [2, 0, -6],
  [6, 0, -4],
  [-6, 0, 2],
  [6, 0, 4],
  [-4, 0, 6],
  [4, 0, 6],
]

export const SHRUB_POSITIONS: readonly [number, number, number][] = [
  [-5.4, 0, -4.4],
  [5.4, 0, -5.6],
  [-5.6, 0, 5.4],
  [5.5, 0, 5.5],
  [-1.3, 0, 3.3],
  [1.3, 0, 3.3],
]
