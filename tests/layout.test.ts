import { describe, expect, it } from 'vitest'
import {
  CITY_GRID,
  FIRE_STATION_WORLD_POS,
  NEIGHBOUR_WORLD_POS,
  OFFICE_WORLD_POS,
  PLAZA_WORLD_POS,
  getGrassPlacements,
  getRoadPlacements,
} from '../src/scene3d/layout'

describe('Phase 3: 3D city 7x7 grid layout', () => {
  it('matches the 7x7 tile map and positions office, neighbour, fire station, and plaza', () => {
    expect(CITY_GRID.length).toBe(7)
    CITY_GRID.forEach((row) => expect(row.length).toBe(7))

    expect(OFFICE_WORLD_POS).toEqual({ x: 0, z: -2 })
    expect(NEIGHBOUR_WORLD_POS).toEqual({ x: -2, z: -2 })
    expect(FIRE_STATION_WORLD_POS).toEqual({ x: 2, z: -2 })
    expect(PLAZA_WORLD_POS).toEqual({ x: 0, z: 4 })

    const roads = getRoadPlacements()
    expect(roads.length).toBe(14)
    expect(roads.filter((r) => r.model === 'curva').length).toBe(4)
    expect(roads.filter((r) => r.model === 'reta').length).toBe(10)

    const grass = getGrassPlacements()
    expect(grass.length).toBe(31)
  })
})
