import { describe, expect, it } from 'vitest'
import { computeTerrainHeights, TERRAIN_KIND_ID, WATER_LEVEL } from '../logic/terrainRelief'
import type { MapAtlasInfo } from '../logic/types'
import { buildTerrainReliefGeometries } from './terrainGeometry'

const sampleAtlas: MapAtlasInfo = {
  groundUrl: '/ground.png',
  overheadUrl: '/overhead.png',
  cols: 4,
  rows: 2,
  tilePx: 16,
  paddingPx: 1,
  animations: [],
}

describe('buildTerrainReliefGeometries', () => {
  it('gera encosta inclinada descendente nos barrancos, 4 degraus 3D nas escadas e malha de água separada', () => {
    // 1x5 vertical slice (north to south): [upper grass, stairs, main grass, cliff, water]
    const ground = [1, 2, 3, 4, 5]
    const kinds = [
      TERRAIN_KIND_ID.grass,
      TERRAIN_KIND_ID.stairs,
      TERRAIN_KIND_ID.grass,
      TERRAIN_KIND_ID.cliff,
      TERRAIN_KIND_ID.water,
    ]
    const heights = computeTerrainHeights(kinds, [0, 0, 0, 0, 0x15], 1, 5, { x: 0, y: 2 })

    const { landGeometry, waterGeometry, wallsGeometry } = buildTerrainReliefGeometries(
      ground,
      1,
      5,
      sampleAtlas,
      kinds,
      heights,
      1.0,
      0.0,
    )

    try {
      // Water has 1 quad (4 verts) at WATER_LEVEL
      const waterPos = waterGeometry.getAttribute('position')
      expect(waterPos.count).toBe(4)
      expect(waterPos.getY(0)).toBeCloseTo(WATER_LEVEL, 4)

      // Land has: upper grass (1) + stairs (4 treads) + main grass (1) + sloped cliff (1) = 7 quads = 28 verts
      const landPos = landGeometry.getAttribute('position')
      expect(landPos.count).toBe(28)

      // Cliff quad is the last quad (verts 24..27): NW/NE sit at main grass (0), SW/SE plunge to WATER_LEVEL!
      expect(landPos.getY(24)).toBeCloseTo(0, 4) // NW
      expect(landPos.getY(25)).toBeCloseTo(WATER_LEVEL, 4) // SW
      expect(landPos.getY(26)).toBeCloseTo(WATER_LEVEL, 4) // SE
      expect(landPos.getY(27)).toBeCloseTo(0, 4) // NE

      // Walls includes the 4 stair risers
      expect(wallsGeometry.getAttribute('position').count).toBeGreaterThanOrEqual(16)
    } finally {
      landGeometry.dispose()
      waterGeometry.dispose()
      wallsGeometry.dispose()
    }
  })
})
