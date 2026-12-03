import { describe, expect, it } from 'vitest'
import { computeTerrainHeights, TERRAIN_KIND_ID } from '../logic/terrainRelief'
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
  it('separa malha de água, gera paredes verticais nos desníveis e 4 degraus 3D em escadas', () => {
    // 4x1 strip: [water, grass, stairs, cliff]
    const ground = [1, 2, 3, 4]
    const kinds = [
      TERRAIN_KIND_ID.water,
      TERRAIN_KIND_ID.grass,
      TERRAIN_KIND_ID.stairs,
      TERRAIN_KIND_ID.cliff,
    ]
    const heights = computeTerrainHeights(kinds, [0x15, 0, 0, 0], 4, 1)

    const { landGeometry, waterGeometry, wallsGeometry } = buildTerrainReliefGeometries(
      ground,
      4,
      1,
      sampleAtlas,
      kinds,
      heights,
      1.0,
      0.35,
    )

    try {
      // Water has 1 quad (4 verts)
      expect(waterGeometry.getAttribute('position').count).toBe(4)
      // Land has grass (1 quad) + cliff (1 quad) + stairs (4 step quads) = 6 quads = 24 verts
      expect(landGeometry.getAttribute('position').count).toBe(24)
      // Walls has vertical skirts for drops between heights + 4 stair risers
      expect(wallsGeometry.getAttribute('position').count).toBeGreaterThanOrEqual(4 * 8)
    } finally {
      landGeometry.dispose()
      waterGeometry.dispose()
      wallsGeometry.dispose()
    }
  })
})
